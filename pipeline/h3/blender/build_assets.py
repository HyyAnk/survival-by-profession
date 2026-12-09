# H3 rig v3 (variant D) accessories, sculpted with Blender and exported as GLB:
#   cap · shoe (upper + sole) · fist · hand, hand_* (open hand shapes, table HAND_SHAPES) · claw, claw_reach, claw_limp (the hand of the dead, CLAW_SHAPES) · backpack, pack_cube, pack_tank, pack_tube (pack + flap + strap) · scarf, scarf_hoodie, lanyard, towel, stole, apron (cloth worn over a garment, skinned by the engine) · hood (hood + collar) · hoodie, tee, shirtlong, coat, jacket, suit (+ its shirt front), robe, dress, coverall, trousers (whole garments with cloth folds, skinned by the engine; need node on PATH)
#
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python pipeline/h3/blender/build_assets.py -- channel/h3/models [names…]
#
# Every part is authored in RIG coordinates (x = the figure's left, y = up, z = front; metres) in the
# local frame of the joint it hangs on (head centre, ankle, wrist, upper-chest joint). V() maps them to
# Blender's Z-up; the glTF exporter (Y-up) maps them straight back, so the GLB is in rig coordinates.
# Left-hand parts are authored; the engine mirrors them for the right hand.
# No bpy.ops on objects (they need a UI context): meshes are built from data, modifiers are read back
# through the dependency graph.
# Soft parts (hands, pack, hood) are unions of simple closed shapes fused by a voxel remesh + smoothing
# (fuse()), then touched up vertex by vertex (sculpt()): the same result on every run, no hand edits.
# Shapes were tuned live against the engine's own skins through the Blender MCP server (2026-12-08);
# this file stays the only source — one headless run rebuilds every GLB.
import bpy
import bmesh
import math
import os
import sys
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(ARGS[0]) if ARGS else os.path.abspath("channel/h3/models")
ONLY = set(ARGS[1:])  # asset names to build; none = all
os.makedirs(OUT, exist_ok=True)
DEG = math.pi / 180


def V(x, y, z):
    return (x, -z, y)


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make(name, verts, faces=(), edges=()):
    me = bpy.data.meshes.new(name)
    me.from_pydata([V(*v) for v in verts], list(edges), list(faces))
    me.update()
    if faces:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mod(ob, kind, **kw):
    m = ob.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(m, k, v)
    return m


def grid(rows, wrap=True, cap_start=False, cap_end=False):
    """rows of rig points -> (verts, quad faces); optional n-gon caps."""
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    faces = []
    for r in range(len(rows) - 1):
        for s in range(n if wrap else n - 1):
            a = r * n + s
            b = r * n + (s + 1) % n
            faces.append((a, b, b + n, a + n))
    if cap_start:
        faces.append(tuple(range(n)))
    if cap_end:
        faces.append(tuple(range((len(rows) - 1) * n, len(rows) * n)))
    return verts, faces


def box(name, centre, size, bevel=0.01, seg=3, rot=None):
    hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    corners = [Vector((sx * hx, sy * hy, sz * hz)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    if rot:
        e = Euler(rot, "XYZ")
        for c in corners:
            c.rotate(e)
    verts = [(centre[0] + c.x, centre[1] + c.y, centre[2] + c.z) for c in corners]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    ob = make(name, verts, faces)
    mod(ob, "BEVEL", width=bevel, segments=seg, limit_method="NONE")
    return ob


def bake(name, objs):
    """Evaluate the modifiers of every object and merge the results into one smooth-shaded mesh object."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for ob in objs:
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        bm.from_mesh(me)
        ev.to_mesh_clear()
    out = bpy.data.meshes.new(name)
    bm.to_mesh(out)
    bm.free()
    for p in out.polygons:
        p.use_smooth = True
    for ob in objs:
        bpy.data.objects.remove(ob, do_unlink=True)
    res = bpy.data.objects.new(name, out)
    bpy.context.scene.collection.objects.link(res)
    return res


def export(name, attributes=False):
    path = os.path.join(OUT, name + ".glb")
    kw = dict(filepath=path, export_format="GLB", export_apply=True, export_yup=True)
    if attributes:
        kw["export_attributes"] = True  # mesh attributes named _XXX go out as custom vertex attributes
    # the active colour attribute (shade_creases) goes out as COLOR_0
    for extra in (dict(export_materials="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=True), dict(export_materials="NONE"), {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **extra)
            break
        except TypeError:
            continue
    parts = {o.name: len(o.data.vertices) for o in bpy.context.scene.objects if o.type == "MESH"}
    raw = os.path.getsize(path)
    if not os.environ.get("H3_NO_PACK"):
        pack_glb(path)
    print(f"[ASSET] {name}.glb  {parts}  {os.path.getsize(path) // 1024} KB (as exported {raw // 1024} KB)")


def pack_glb(path):
    """Rewrite an exported GLB with compact vertex data (glTF KHR_mesh_quantization — three.js reads it as it is,
    assets.js turns it back into floats): positions as 16-bit steps of one common size (under 0.03 mm, x kept
    symmetric about 0 so a mirrored model stays exactly mirrored) with the scale and offset on the node, normals
    as 8-bit, the baked shading as 8-bit, indices as 16-bit where the part has fewer than 65 536 vertices.
    Custom attributes (_RIGID, _SKIRT) stay as they are. A file it does not understand is left untouched."""
    import json
    import struct
    import numpy as np

    data = open(path, "rb").read()
    if data[:4] != b"glTF":
        return
    jlen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + jlen])
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    blob = data[28 + jlen:28 + jlen + blen]
    if any(k in js for k in ("animations", "skins", "images", "cameras")) or len(js.get("buffers", [])) != 1:
        return
    CT = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
    NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def read(i):
        a = js["accessors"][i]
        bv = js["bufferViews"][a["bufferView"]]
        dt = np.dtype(CT[a["componentType"]])
        n = NC[a["type"]]
        start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = bv.get("byteStride") or dt.itemsize * n
        raw = np.frombuffer(blob, np.uint8, (a["count"] - 1) * stride + dt.itemsize * n, start)
        rows = np.lib.stride_tricks.as_strided(raw, (a["count"], dt.itemsize * n), (stride, 1))
        arr = np.ascontiguousarray(rows).view(dt).reshape(a["count"], n)
        if a.get("normalized"):
            arr = np.maximum(arr.astype(np.float64) / np.iinfo(dt).max, -1.0)
        return arr

    out = bytearray()
    views, accs = [], []

    def write(arr, ctype, kind, target, normalized=False, stride=None, minmax=False):
        while len(out) % 4:
            out.append(0)
        raw = np.ascontiguousarray(arr.astype(np.dtype(CT[ctype])))
        body = raw.tobytes()
        if stride:
            width = raw.dtype.itemsize * raw.shape[1]
            body = b"".join(body[k:k + width] + bytes(stride - width) for k in range(0, len(body), width))
        view = {"buffer": 0, "byteOffset": len(out), "byteLength": len(body), "target": target}
        if stride:
            view["byteStride"] = stride
        out.extend(body)
        views.append(view)
        acc = {"bufferView": len(views) - 1, "componentType": ctype, "count": int(raw.shape[0]), "type": kind}
        if normalized:
            acc["normalized"] = True
        if minmax:
            acc["min"] = [x.item() for x in raw.min(axis=0)]
            acc["max"] = [x.item() for x in raw.max(axis=0)]
        accs.append(acc)
        return len(accs) - 1

    users = {}
    for node in js.get("nodes", []):
        if "mesh" in node:
            users.setdefault(node["mesh"], []).append(node)
    for mi, mesh in enumerate(js["meshes"]):
        nodes = users.get(mi, [])
        plain = len(nodes) == 1 and len(mesh["primitives"]) == 1 and not any(k in nodes[0] for k in ("matrix", "translation", "rotation", "scale"))
        for prim in mesh["primitives"]:
            if prim.get("mode", 4) != 4 or "targets" in prim:
                return
            attrs = {}
            for key, ai in prim["attributes"].items():
                a = js["accessors"][ai]
                arr = read(ai)
                if key == "POSITION" and plain and a["componentType"] == 5126:
                    lo, hi = arr.min(axis=0), arr.max(axis=0)
                    centre = np.array([0.0, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2])
                    scale = float(max(np.abs(arr - centre).max(), 1e-6))
                    attrs[key] = write(np.round((arr - centre) / scale * 32767), 5122, "VEC3", 34962, normalized=True, stride=8, minmax=True)
                    nodes[0]["scale"] = [scale, scale, scale]
                    nodes[0]["translation"] = [float(c) for c in centre]
                elif key == "NORMAL":
                    attrs[key] = write(np.round(arr * 127), 5120, "VEC3", 34962, normalized=True, stride=4)
                elif key.startswith("COLOR_"):
                    attrs[key] = write(np.round(np.clip(arr, 0, 1) * 255), 5121, a["type"], 34962, normalized=True, stride=4 if a["type"] == "VEC3" else None)
                else:
                    raw = js["accessors"][ai]
                    attrs[key] = write(read(ai) if not raw.get("normalized") else np.round(arr * np.iinfo(np.dtype(CT[raw["componentType"]])).max), raw["componentType"], raw["type"], 34962,
                                       normalized=bool(raw.get("normalized")), minmax=key == "POSITION")
            prim["attributes"] = attrs
            if "indices" in prim:
                idx = read(prim["indices"])
                prim["indices"] = write(idx, 5123 if idx.max() < 65536 else 5125, "SCALAR", 34963)
    while len(out) % 4:
        out.append(0)
    js["accessors"], js["bufferViews"] = accs, views
    js["buffers"] = [{"byteLength": len(out)}]
    for key in ("extensionsUsed", "extensionsRequired"):
        js[key] = sorted(set(js.get(key, [])) | {"KHR_mesh_quantization"})
    text = json.dumps(js, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    total = 12 + 8 + len(text) + 8 + len(out)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total))
        f.write(struct.pack("<I4s", len(text), b"JSON"))
        f.write(text)
        f.write(struct.pack("<I4s", len(out), b"BIN\0"))
        f.write(out)


def unV(p):
    """Blender point -> rig point (inverse of V)."""
    return Vector((p[0], p[2], -p[1]))


def ellipsoid(name, c, r, rot=None, seg=20, rings=10, power=2.0):
    """closed ellipsoid, centre c, radii r (rig axes), optional Euler XYZ rotation in rig space.
    power > 2 squares it toward a rounded box (a superellipsoid)."""
    e = Euler(rot, "XYZ") if rot else None
    sq = lambda t: math.copysign(abs(t) ** (2.0 / power), t)
    rows = []
    for k in range(rings + 1):
        th = (3 + 174 * k / rings) * DEG
        row = []
        for s in range(seg):
            ph = s / seg * 2 * math.pi
            q = Vector((r[0] * sq(math.sin(th)) * sq(math.cos(ph)), r[1] * sq(math.cos(th)), r[2] * sq(math.sin(th)) * sq(math.sin(ph))))
            if e:
                q.rotate(e)
            row.append((c[0] + q.x, c[1] + q.y, c[2] + q.z))
        rows.append(row)
    return make(name, *grid(rows, wrap=True, cap_start=True, cap_end=True))


def tube(name, pts, radii, seg=12, closed=False, ref=(0.0, 1.0, 0.0)):
    """tube along a polyline of rig points; radii = one number, or per point a number or (across ref, along ref).
    The cross-section frame is taken from `ref` (never parallel to the path), so a closed ring has no twist."""
    P = [Vector(p) for p in pts]
    n = len(P)
    rf = Vector(ref)
    rows = []
    for i in range(n):
        if closed:
            t = (P[(i + 1) % n] - P[(i - 1) % n]).normalized()
        else:
            t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        u = (rf - t * rf.dot(t)).normalized()
        v = t.cross(u)
        r = radii if isinstance(radii, (int, float)) else radii[i]
        rv, ru = r if isinstance(r, tuple) else (r, r)
        rows.append([tuple(P[i] + u * (ru * math.cos(a)) + v * (rv * math.sin(a))) for a in [s / seg * 2 * math.pi for s in range(seg)]])
    verts, faces = grid(rows, wrap=True, cap_start=not closed, cap_end=not closed)
    if closed:
        b = (n - 1) * seg
        faces += [(b + s, b + (s + 1) % seg, (s + 1) % seg, s) for s in range(seg)]
    return make(name, verts, faces)


def limb(name, pts, radii, seg=12, ref=(1.0, 0.0, 0.0), knuckle=0.0):
    """a jointed finger: a tube through pts with a ball at every point (ends rounded, joints a little bony)."""
    parts = [tube(name, pts, radii, seg=seg, ref=ref)]
    for i, (p, r) in enumerate(zip(pts, radii)):
        k = r + (knuckle if 0 < i < len(pts) - 1 else 0.0)
        parts.append(ellipsoid(f"{name}_j{i}", p, (k, k, k), seg=12, rings=6))
    return parts


def fuse(name, parts, voxel, smooth_it=6, smooth_f=0.5, keep=1.0):
    """union of closed shapes as one soft surface: voxel remesh, then smoothing (rounds every inner corner).
    keep < 1 thins the result to that share of its faces (a fine voxel grid is only needed to cut the shape)."""
    raw = bake(name + "_raw", parts)
    mod(raw, "REMESH", mode="VOXEL", voxel_size=voxel, use_smooth_shade=True)
    if smooth_it:
        mod(raw, "SMOOTH", factor=smooth_f, iterations=smooth_it)
    if keep < 1.0:
        mod(raw, "DECIMATE", decimate_type="COLLAPSE", ratio=keep)
    return outer_shell(bake(name, [raw]))


def outer_shell(ob):
    """keep the largest connected shell only (a voxel union leaves small closed shells around enclosed air),
    drop degenerate faces."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    seen, shells = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        stack, shell = [v], []
        seen.add(v.index)
        while stack:
            q = stack.pop()
            shell.append(q)
            for e in q.link_edges:
                o = e.other_vert(q)
                if o.index not in seen:
                    seen.add(o.index)
                    stack.append(o)
        shells.append(shell)
    shells.sort(key=len, reverse=True)
    for shell in shells[1:]:
        bmesh.ops.delete(bm, geom=shell, context="VERTS")
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    me.update()
    return ob


def sculpt(ob, fn, relax=0):
    """move every vertex: fn(rig point, rig normal) -> rig point; then `relax` smoothing passes."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    for v in bm.verts:
        q = fn(unV(v.co), unV(v.normal))
        v.co = V(q[0], q[1], q[2])
    for _ in range(relax):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(me)
    bm.free()
    me.update()


def shade_creases(ob, reach=0.02, strength=0.7, rays=32, lo=0.13, hi=0.6, blur=0):
    """drawn-in shading for the gaps of a part (between fingers, under a fold): per vertex, the share of the
    half-space above it that the part itself blocks within `reach`, remapped lo..hi -> 0..strength and written
    as the colour attribute "Color" (1 = open, darker = deeper in a crease). The engine multiplies it into the material, so the creases read
    under any light."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    tree = BVHTree.FromBMesh(bm)
    golden = math.pi * (3 - 5 ** 0.5)
    dirs = []
    for i in range(rays):
        z = 1 - (i + 0.5) / rays  # even over the hemisphere
        r = (1 - z * z) ** 0.5
        dirs.append((r * math.cos(golden * i), r * math.sin(golden * i), z))
    occ = []
    for v in bm.verts:
        n = v.normal
        t = n.orthogonal().normalized()
        b = n.cross(t)
        o = v.co + n * 0.0006
        hit = 0.0
        for dx, dy, dz in dirs:
            d = t * dx + b * dy + n * dz
            h = tree.ray_cast(o, d, reach)
            if h[0] is not None:
                hit += 1.0
        occ.append(hit / rays)
    for _ in range(blur):  # soften the shading across neighbours (a coarse mesh would show it as saw teeth along a crease)
        occ = [0.5 * occ[v.index] + 0.5 * sum(occ[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges)) for v in bm.verts]
    bm.free()
    col = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    for i, a in enumerate(occ):
        k = 1 - strength * smooth(lo, hi, a)
        col.data[i].color = (k, k, k, 1.0)
    me.color_attributes.active_color = col
    me.update()
    return ob


def seg_dist(p, a, b):
    """distance from point p to the segment a-b (Vectors)."""
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length


# ---------------------------------------------------------------------------
# Cap — head-local (origin = head centre, head radius 0.215)
# ---------------------------------------------------------------------------
R = 0.215


def cap_edge(phi):
    """polar angle (deg, from the top) of the cap's lower edge at azimuth phi (0 = front)."""
    f = abs(phi) / math.pi
    return 55 + 22 * smooth(0.12, 0.5, f) + 16 * smooth(0.5, 1.0, f)


def cap_point(phi, th_deg, r=1.075 * R):
    th = th_deg * DEG
    # the front panel stands a little fuller than the rest of the crown (a structured baseball cap)
    r = r * (1 + 0.04 * max(0.0, math.cos(phi)) ** 2 * math.sin(min(th, 70 * DEG) * 90 / 70) ** 2)
    return (r * math.sin(th) * math.sin(phi), r * math.cos(th) * 1.06, r * math.sin(th) * math.cos(phi))


def build_cap():
    reset()
    segs, rings = 48, 10
    rows = []
    for k in range(1, rings + 1):
        row = []
        for s in range(segs):
            phi = s / segs * 2 * math.pi
            pf = phi - 2 * math.pi if phi > math.pi else phi
            row.append(cap_point(phi, cap_edge(pf) * k / rings))
        rows.append(row)
    dome = make("dome", *grid(rows, wrap=True, cap_start=True))
    mod(dome, "SOLIDIFY", thickness=0.011, offset=-1.0)
    mod(dome, "SUBSURF", levels=1, render_levels=1)

    # rolled rim along the lower edge of the crown
    rim = []
    for s in range(64):
        phi = s / 64 * 2 * math.pi
        pf = phi - 2 * math.pi if phi > math.pi else phi
        rim.append(cap_point(phi, cap_edge(pf) - 1.2, r=1.068 * R))
    piping = tube("piping", rim, 0.0078, seg=8, closed=True)

    # bill: a thin curved peak — round outline, sides bending down, tipped a little toward the ground
    us, vs = 25, 9
    half, length = 47 * DEG, 0.14
    rows = []
    for j in range(vs):
        v = -0.1 + 1.1 * j / (vs - 1)
        row = []
        for i in range(us):
            u = -1 + 2 * i / (us - 1)
            phi = u * half
            e = cap_point(phi, cap_edge(phi))
            ln = 0.014 + (length - 0.014) * (1 - abs(u) ** 2.6) ** (1 / 2.6)  # never zero: the corners stay a clean edge
            vv = max(v, 0.0)
            row.append((
                e[0] + v * ln * 0.3 * math.sin(phi),
                e[1] - 0.004 - v * ln * 0.17 - 0.026 * u * u * vv + 0.007 * math.sin(math.pi * vv),
                e[2] + v * ln * (0.7 + 0.3 * math.cos(phi)),
            ))
        rows.append(row)
    visor = make("visor", *grid(rows, wrap=False))
    mod(visor, "SOLIDIFY", thickness=0.0085, offset=0.0)
    mod(visor, "SUBSURF", levels=2, render_levels=2)

    # button on top
    rows = [[(0.016 * math.sin(t * DEG) * math.sin(p), 1.075 * R * 1.06 + 0.002 + 0.009 * math.cos(t * DEG), 0.016 * math.sin(t * DEG) * math.cos(p)) for p in [s / 12 * 2 * math.pi for s in range(12)]] for t in (25, 55, 90, 120)]
    button = make("button", *grid(rows, wrap=True, cap_start=True, cap_end=True))
    mod(button, "SUBSURF", levels=1, render_levels=1)
    bake("cap", [dome, piping, visor, button])
    export("cap")


# ---------------------------------------------------------------------------
# Shoe — ankle-local (origin = ankle joint, sole bottom at y = -0.034, toe to +z)
# ---------------------------------------------------------------------------
SOLE_Y = -0.034


def build_shoe():
    reset()
    ys = SOLE_Y + 0.016
    # (z, half width, height) of the upper's cross-sections, heel -> toe
    secs = [(-0.070, 0.026, 0.046), (-0.054, 0.045, 0.082), (-0.022, 0.053, 0.096), (0.02, 0.055, 0.086), (0.06, 0.057, 0.068), (0.105, 0.058, 0.058), (0.148, 0.049, 0.05), (0.172, 0.028, 0.032)]
    rows = []
    for z, w, h in secs:
        row = []
        for s in range(18):
            a = s / 18 * 2 * math.pi
            sy = math.sin(a)
            row.append((w * math.cos(a), ys + h * (0.5 + 0.5 * math.copysign(abs(sy) ** 0.8, sy)), z))
        rows.append(row)
    body = make("upper_body", *grid(rows, wrap=True, cap_start=True, cap_end=True))
    # ankle shaft, leaning a little forward; the trouser cuff covers its top
    rows = []
    for y, r in ((-0.005, 0.05), (0.03, 0.05), (0.07, 0.052), (0.09, 0.05)):
        zc = -0.014 + 0.05 * y
        rows.append([(r * math.cos(s / 18 * 2 * math.pi), y, zc + r * 1.04 * math.sin(s / 18 * 2 * math.pi)) for s in range(18)])
    shaft = make("upper_shaft", *grid(rows, wrap=True, cap_start=True, cap_end=True))
    upper = bake("upper_raw", [body, shaft])
    # fuse the two volumes into one soft shape
    mod(upper, "REMESH", mode="VOXEL", voxel_size=0.0055, use_smooth_shade=True)
    mod(upper, "SMOOTH", factor=0.6, iterations=8)
    upper = bake("upper", [upper])

    # sole: an egg-shaped footprint, a little wider than the upper, bevelled edges
    foot = []
    for s in range(28):
        t = s / 28 * 2 * math.pi
        foot.append(((0.057 + 0.006 * math.sin(t)) * math.cos(t), 0.051 + 0.128 * math.sin(t)))
    rows = [[(x, y, z) for x, z in foot] for y in (SOLE_Y, SOLE_Y + 0.024)]
    sole = make("sole", *grid(rows, wrap=True, cap_start=True, cap_end=True))
    mod(sole, "BEVEL", width=0.006, segments=3, limit_method="ANGLE")
    bake("sole", [sole])
    export("shoe")


# ---------------------------------------------------------------------------
# Fist — LEFT hand, wrist at the origin, hand hanging to -y. Neutral grip: thumb to the front,
# palm toward the body (-x), fingers curled — so a bent elbow shows the thumb on top.
# A real closed hand, kept soft: the back of the hand, four separate fingers of three joints each curled
# into the palm (knuckle row along the bottom edge, middle joints on the palm side, tips tucked in), the
# thumb folded across the index finger. The wrist is a ball at the joint, hidden in the cuff (or in the end of a bare arm).
# ---------------------------------------------------------------------------
def build_fist():
    reset()
    parts = [
        ellipsoid("wrist", (0.0, 0.0, 0.0), (0.027, 0.03, 0.031), seg=20, rings=10),  # a ball: the wrist joint turns in it
        tube("neck", [(0.0, 0.0, 0.0), (0.0, -0.02, 0.0)], [(0.031, 0.027), (0.029, 0.0245)], seg=24, ref=(1.0, 0.0, 0.0)),
        ellipsoid("back", (0.002, -0.038, 0.0), (0.0235, 0.033, 0.039), power=2.6, seg=24, rings=14),
        ellipsoid("palm", (-0.005, -0.046, -0.001), (0.017, 0.02, 0.035)),
    ]
    # (z, length factor, radius factor, drop of the knuckle) index -> little finger
    fingers = ((0.0292, 0.95, 1.0, 0.0), (0.0098, 1.0, 1.03, 0.0032), (-0.0096, 0.95, 0.98, 0.0018), (-0.0282, 0.8, 0.88, -0.003))
    for i, (z, k, kr, drop) in enumerate(fingers):
        mcp = Vector((0.0162, -0.0595 - drop, z))
        pip = mcp + Vector((-0.0355 * k, -0.0075, 0.0))  # first joint: across the bottom of the fist
        dip = pip + Vector((-0.0055, 0.027 * k, 0.0))  # second joint: up the palm side
        tip = dip + Vector((0.015 * k, 0.009, 0.0))  # fingertip tucked into the palm
        parts += limb(f"finger{i}", [tuple(mcp), tuple(pip), tuple(dip), tuple(tip)], [0.0105 * kr, 0.0102 * kr, 0.0098 * kr, 0.0092 * kr], ref=(0.0, 0.0, 1.0), knuckle=0.0004)
    # thumb: from the front edge of the palm down and across the index finger
    parts += limb("thumb", [(0.003, -0.022, 0.031), (-0.01, -0.039, 0.0415), (-0.0245, -0.054, 0.0355), (-0.032, -0.06, 0.02)], [0.0148, 0.0138, 0.0126, 0.0112], ref=(1.0, 0.0, 0.0))
    fist = fuse("fist", parts, voxel=0.0019, smooth_it=3, smooth_f=0.5, keep=0.6)  # little smoothing: the gaps between the fingers stay deep
    shade_creases(fist)
    export("fist")


# ---------------------------------------------------------------------------
# Open hands — LEFT hand, same frame as the fist (wrist at the origin, hanging to -y, palm toward the body
# (-x), thumb to the front (+z)). One builder, several shapes (HAND_SHAPES): every finger is three segments,
# each given as its direction angle from "straight down" toward the palm, plus a fan angle; the thumb is a
# path. Finger thickness and lengths match the fist, so the engine can swap shapes on the same wrist
# (cast / track "hands": "fist" | "open" | "flat" | "spread" | "point" | "thumb" | "two" | "grip" | "pinch" |
# "trigger" | "cup" | "grab").
# ---------------------------------------------------------------------------
# (z at the knuckle, drop of the knuckle, segment lengths, radius factor) index -> little finger
HAND_FINGERS = (
    (0.0295, 0.0, (0.031, 0.022, 0.018), 1.0),
    (0.01, 0.0035, (0.034, 0.024, 0.019), 1.03),
    (-0.0096, 0.002, (0.032, 0.022, 0.018), 0.98),
    (-0.0285, -0.004, (0.025, 0.017, 0.015), 0.88),
)
CURLED = (80.0, 168.0, 239.0)  # a finger folded into the palm (the angles of the fist)
HAND_SHAPES = {
    # asset name: bends per finger (deg), fan per finger (deg, + = toward the thumb side), thumb path, thumb frame
    # relaxed: the fingers hang close together, a little apart at the tips, and curl gently (the little finger most)
    "hand": dict(
        bends=[(5.0 * (1 + 0.1 * i), 12.0 * (1 + 0.1 * i), 20.0 * (1 + 0.1 * i)) for i in range(4)],
        fans=(5.0, 1.5, -2.0, -6.5),
        thumb=[(-0.004, -0.04, 0.031), (-0.009, -0.056, 0.047), (-0.013, -0.071, 0.056), (-0.0155, -0.081, 0.0595)],
        ref=(1.0, 0.0, 0.0),
    ),
    # flat: fingers straight and together, thumb laid along the index (stop, push, a hand on a door)
    "hand_flat": dict(
        bends=[(1.5, 3.0, 4.5)] * 4,
        fans=(1.8, 0.5, -0.8, -2.6),
        thumb=[(-0.004, -0.04, 0.031), (-0.006, -0.058, 0.0425), (-0.007, -0.075, 0.0465), (-0.008, -0.087, 0.0475)],
        ref=(1.0, 0.0, 0.0),
    ),
    # spread: five fingers wide apart and a little bent back (fright, surrender, "wait")
    "hand_spread": dict(
        bends=[(-5.0, -3.0, 1.0)] * 4,
        fans=(17.0, 5.5, -6.5, -19.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.004, -0.052, 0.052), (-0.003, -0.064, 0.07), (-0.002, -0.072, 0.082)],
        ref=(1.0, 0.0, 0.0),
    ),
    # point: the index straight, the other three folded, the thumb closed over the middle finger
    "hand_point": dict(
        bends=[(2.0, 4.0, 6.0), CURLED, CURLED, CURLED],
        fans=(1.5, 0.0, 0.0, 0.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.024, -0.057, 0.039), (-0.046, -0.07, 0.029), (-0.054, -0.075, 0.01)],
        ref=(0.0, 1.0, 0.0),
    ),
    # thumb: thumbs-up — four fingers folded, the thumb standing straight off the fist
    "hand_thumb": dict(
        bends=[CURLED] * 4,
        fans=(0.0, 0.0, 0.0, 0.0),
        thumb=[(-0.002, -0.036, 0.03), (0.0, -0.041, 0.05), (0.001, -0.044, 0.067), (0.002, -0.046, 0.08)],
        ref=(1.0, 0.0, 0.0),
    ),
    # two: index and middle straight and apart (a V, "two"), ring and little folded under the thumb
    "hand_two": dict(
        bends=[(2.0, 4.0, 6.0), (2.0, 4.0, 6.0), CURLED, CURLED],
        fans=(9.0, -6.0, 0.0, 0.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.024, -0.058, 0.035), (-0.046, -0.071, 0.019), (-0.054, -0.076, -0.003)],
        ref=(0.0, 1.0, 0.0),
    ),
    # pinch: thumb tip on index tip (a key, a pill, a card), the other fingers loosely curled
    "hand_pinch": dict(
        bends=[(40.0, 75.0, 100.0), (32.0, 62.0, 88.0), (36.0, 68.0, 94.0), (40.0, 74.0, 100.0)],
        fans=(4.0, 1.0, -1.0, -3.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.022, -0.06, 0.044), (-0.04, -0.082, 0.044), (-0.052, -0.099, 0.037)],
        ref=(0.0, 0.0, 1.0),
    ),
    # trigger: the pistol hand — three fingers closed on the grip, the index lying forward on the trigger, the
    # thumb forward along the frame (rig3.js seats the pistol in it)
    "hand_trigger": dict(
        bends=[(12.0, 30.0, 48.0), CURLED, CURLED, CURLED],
        fans=(1.0, 0.0, 0.0, 0.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.022, -0.054, 0.045), (-0.036, -0.07, 0.05), (-0.04, -0.086, 0.05)],
        ref=(0.0, 0.0, 1.0),
    ),
    # cup: fingers together, bowed into a shallow bowl (carrying water, taking something handed over)
    "hand_cup": dict(
        bends=[(18.0, 36.0, 52.0)] * 4,
        fans=(1.5, 0.5, -0.5, -2.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.012, -0.058, 0.044), (-0.022, -0.074, 0.047), (-0.031, -0.086, 0.044)],
        ref=(1.0, 0.0, 0.0),
    ),
    # grab: fingers apart and hooked, about to close (snatching, catching an edge, climbing)
    "hand_grab": dict(
        bends=[(20.0, 60.0, 95.0)] * 4,
        fans=(12.0, 4.0, -5.0, -14.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.01, -0.052, 0.054), (-0.022, -0.064, 0.068), (-0.036, -0.072, 0.07)],
        ref=(1.0, 0.0, 0.0),
    ),
    # grip: fingers hooked round a handle about 3 cm thick, the thumb closing the ring over the index
    "hand_grip": dict(
        bends=[(55.0, 130.0, 190.0)] * 4,
        fans=(0.0, 0.0, 0.0, 0.0),
        thumb=[(-0.004, -0.04, 0.031), (-0.02, -0.05, 0.04), (-0.038, -0.057, 0.032), (-0.049, -0.062, 0.016)],
        ref=(0.0, 1.0, 0.0),
    ),
}


def build_hand_shape(asset):
    spec = HAND_SHAPES[asset]
    reset()
    parts = [
        ellipsoid("wrist", (0.0, 0.0, 0.0), (0.027, 0.03, 0.031), seg=20, rings=10),  # a ball: the wrist joint turns in it
        tube("neck", [(0.0, 0.0, 0.0), (0.0, -0.008, 0.0), (0.0, -0.026, 0.0)], [(0.031, 0.026), (0.03, 0.0225), (0.031, 0.017)], seg=24, ref=(1.0, 0.0, 0.0)),
        ellipsoid("palm", (0.001, -0.05, 0.0), (0.0165, 0.041, 0.04), power=2.6, seg=24, rings=14),
        ellipsoid("heel", (-0.004, -0.036, 0.004), (0.016, 0.022, 0.031)),
        ellipsoid("thenar", (-0.008, -0.043, 0.024), (0.0145, 0.022, 0.019)),
    ]
    for i, (z, drop, lens, kr) in enumerate(HAND_FINGERS):
        bends, fan = spec["bends"][i], spec["fans"][i] * DEG
        # a folded finger starts at a knuckle that stands out on the back of the hand
        fold = smooth(30.0, 80.0, bends[0])
        if bends == CURLED:
            # folded fingers lie in one even row, as in the fist: the same segment lengths for all four
            k = (0.95, 1.0, 0.95, 0.8)[i]
            lens = (0.0355 * k, 0.0276 * k, 0.0175 * k)
        p = Vector((0.0015 + 0.012 * fold, -0.082 - drop + 0.006 * fold, z))
        pts = [tuple(p)]
        for a, ln in zip(bends, lens):
            a = a * DEG
            d = Vector((-math.sin(a), -math.cos(a) * math.cos(fan), math.cos(a) * math.sin(fan)))
            p = p + d * ln
            pts.append(tuple(p))
        parts += limb(f"finger{i}", pts, [0.0113 * kr, 0.0108 * kr, 0.0102 * kr, 0.0094 * kr], ref=(0.0, 0.0, 1.0), knuckle=0.0004)
    parts += limb("thumb", spec["thumb"], [0.0148, 0.0137, 0.0125, 0.011], ref=spec["ref"])
    hand = fuse(asset, parts, voxel=0.0019, smooth_it=3, smooth_f=0.5, keep=0.5)
    shade_creases(hand, reach=0.011, strength=0.6, lo=0.22, hi=0.62)  # short reach: only the webbing darkens, not whole fingers
    export(asset)


# ---------------------------------------------------------------------------
# Claws — the LEFT hand of the dead, pronated: palm to the back, long fingers hanging and hooking back,
# so they hook DOWN when the arm reaches forward. Bony: a thin palm with knuckles, three-jointed fingers
# that fan out, every finger ending in a pointed nail; the thumb sits on the body side (-x).
# One builder, three shapes (cast / track "hands": "claw" | "reach" | "limp").
# ---------------------------------------------------------------------------
CLAW_SHAPES = {
    # asset: curl of the three joints + the nail (deg, from straight down toward the back), splay factor, thumb path
    # hooked: the default — walking, standing, clawing
    "claw": dict(curl=(10.0, 34.0, 66.0, 100.0), splay=1.0, thumb=[(-0.03, -0.038, -0.004), (-0.052, -0.066, -0.01), (-0.062, -0.09, -0.026), (-0.062, -0.106, -0.047)]),
    # reach: fingers thrown wide open, only the tips hooked — the lunge, the grab
    "claw_reach": dict(curl=(-8.0, 6.0, 30.0, 62.0), splay=1.85, thumb=[(-0.03, -0.038, -0.004), (-0.06, -0.056, -0.004), (-0.084, -0.072, -0.012), (-0.098, -0.084, -0.03)]),
    # limp: fingers slack and close together — a body that is down
    "claw_limp": dict(curl=(5.0, 15.0, 27.0, 40.0), splay=0.5, thumb=[(-0.03, -0.038, -0.004), (-0.045, -0.068, -0.007), (-0.051, -0.094, -0.014), (-0.053, -0.112, -0.024)]),
}


def build_claw_shape(asset):
    spec = CLAW_SHAPES[asset]
    reset()
    parts = [
        ellipsoid("wrist", (0.0, 0.0, 0.0), (0.03, 0.03, 0.026), seg=20, rings=10),  # a ball: the wrist joint turns in it
        tube("neck", [(0.0, 0.0, 0.0), (0.0, -0.024, -0.001)], [(0.026, 0.03), (0.018, 0.031)], seg=16, ref=(1.0, 0.0, 0.0)),
        ellipsoid("palm", (0.001, -0.05, -0.003), (0.04, 0.037, 0.0185)),
    ]
    # (x at the knuckle, length factor, splay in rad) index -> little finger
    fingers = ((-0.0295, 0.94, -0.2), (-0.0098, 1.04, -0.065), (0.0098, 1.0, 0.065), (0.0288, 0.84, 0.21))
    seg_len = (0.041, 0.031, 0.025, 0.024)
    for i, (x0, k, splay) in enumerate(fingers):
        splay *= spec["splay"]
        p = Vector((x0, -0.081 + 0.004 * abs(i - 1.5), -0.004))
        pts = [tuple(p)]
        for a, ln in zip(spec["curl"], seg_len):
            a = a * DEG
            d = Vector((math.sin(splay) * math.cos(a * 0.6), -math.cos(a), -math.sin(a)))
            p = p + d.normalized() * (ln * k)
            pts.append(tuple(p))
        parts += limb(f"finger{i}", pts[:4], [0.0124, 0.011, 0.0097, 0.0084], knuckle=0.0018)
        parts.append(tube(f"nail{i}", [pts[3], pts[4]], [0.0078, 0.003], seg=10, ref=(1.0, 0.0, 0.0)))
    th = spec["thumb"]
    parts += limb("thumb", th[:3], [0.014, 0.012, 0.0098], knuckle=0.0018)
    parts.append(tube("thumb_nail", [th[2], th[3]], [0.008, 0.003], seg=10, ref=(1.0, 0.0, 0.0)))
    fuse(asset, parts, voxel=0.0026, smooth_it=3, smooth_f=0.5, keep=0.6)
    export(asset)


# ---------------------------------------------------------------------------
# Backpack — upper-chest-joint local (the joint sits at y 1.14; the back of the hoodie is near z = -0.1).
# A soft rucksack: a puffy body that sags a little, a thick flap over the top and down the outer face,
# one closing band. No pockets, buckles or logos. It sits low enough for the hood to rest on its top.
# ---------------------------------------------------------------------------
PACK_BACK = -0.097


TORSO = (0.13, 0.182, 0.168, 0.112)  # the torso under a strap, upper-chest local: centre height, radii x / y / z


CHEST_Y = 1.14  # the upper-chest joint's height: the packs are authored in its frame


def strap_guides():
    """the two shoulder straps as rough centre lines (upper-chest local): from the top of the pack over the
    shoulder — outside the collar of a hood — and down the chest, the end tucking in under the arm"""
    cy, rx, ry, rz = TORSO
    out = []
    for side in (1, -1):
        line = []
        for j in range(19):
            t = (-112 + 272 * j / 18) * DEG  # angle in the y-z plane: -90 = back, 0 = top, +90 = front
            x = side * (0.121 + 0.02 * smooth(40 * DEG, 150 * DEG, t))
            k = max(0.2, 1 - (x / rx) ** 2) ** 0.5
            line.append(Vector((x, cy + ry * k * math.cos(t), rz * k * math.sin(t))))
        out.append(line)
    return out


def strap_part(guides, width):
    """the part "strap" of a pack: every guide line is pressed onto the coat's own surface (A-pose) and becomes a
    padded band lying on it, in the SKIN's coordinates — the engine skins this part with the cloth under it, so a
    raised arm lifts the strap instead of cutting through it. _RIGID: the back end stays with the pack."""
    tree, _ = surface("coat")
    bands = [band_on(f"strap{i}", tree, [(p.x, p.y + CHEST_Y, p.z) for p in line], width, 0.012, lift=0.002, step=0.01) for i, line in enumerate(guides)]
    ob = bake("strap", bands)
    attr = ob.data.attributes.new("_RIGID", "FLOAT", "POINT")
    for i, v in enumerate(ob.data.vertices):
        attr.data[i].value = smooth(0.02, -0.085, unV(v.co).z)
    return ob


def build_backpack():
    reset()
    zc = PACK_BACK - 0.054
    fuse(
        "pack",
        [
            box("body", (0, -0.03, zc), (0.25, 0.296, 0.108), bevel=0.046, seg=5),
            ellipsoid("sag", (0, -0.092, zc - 0.007), (0.13, 0.086, 0.064)),
            ellipsoid("top", (0, 0.062, zc + 0.002), (0.114, 0.052, 0.052)),
        ],
        voxel=0.0058,
        smooth_it=8,
        smooth_f=0.6,
    )

    # flap: a sheet from the wearer side over the top and down the outer face, corners rounded by the subsurf;
    # a short closing tab hangs from its lower edge
    path = [(0.094, zc + 0.052), (0.122, zc + 0.032), (0.131, zc - 0.006), (0.119, zc - 0.047), (0.08, zc - 0.066), (0.02, zc - 0.069), (-0.036, zc - 0.068)]
    rows = []
    for j, (y, z) in enumerate(path):
        w = 0.121 - 0.008 * smooth(3, 6, j)
        rows.append([(w * (-1 + 2 * i / 8), y, z) for i in range(9)])
    flap = make("flap_sheet", *grid(rows, wrap=False))
    mod(flap, "SOLIDIFY", thickness=0.013, offset=0.0)
    mod(flap, "SUBSURF", levels=2, render_levels=2)
    tab = box("tab", (0, -0.058, zc - 0.065), (0.036, 0.062, 0.011), bevel=0.005, seg=3)
    bake("flap", [flap, tab])

    strap_part(strap_guides(), 0.04)
    export("backpack", attributes=True)


# ---------------------------------------------------------------------------
# Hood + collar — upper-chest-joint local, rigid on the upper chest. The hood lies down on the upper back,
# its rim rings the neck as a thick rolled collar (lower in front with a small V, tucked under the head).
# Authored at world heights (chest-local y + 1.14) against the hoodie skin of the engine; the hood lump of
# that skin is switched off when this part is loaded (skinmesh.js opts.hood = false).
# ---------------------------------------------------------------------------
def cowl_rows(Y0, fill=False):
    """cross-sections of the hood cushion, top to tip. fill = the same outline pushed on into the back instead
    of out of it: the wedge of air under the cushion's edge (the one-piece hoodie fuses it in)."""
    top, height = 1.404, 0.172
    rows = []
    for j in range(15):
        sj = 0.965 * j / 14  # stops short of a sharp tip: the point of the hood stays round
        y = top - height * sj
        zb = -0.104 * max(0.1, 1 - ((y - 1.27) / 0.16) ** 2) ** 0.5  # the back of the hoodie skin at this height
        w = 0.004 + 0.118 * (1 - sj ** 2.6) ** (1 / 2.2)
        t = (0.031 - 0.013 * sj + 0.011 * math.exp(-((sj / 0.13) ** 2))) * min(1.0, w / 0.03)
        if fill:
            rows.append([(0.97 * w * math.cos(a), y - Y0, zb - 0.01 + (0.03 if math.sin(a) > 0 else 0.25 * t) * math.sin(a)) for a in [k / 24 * 2 * math.pi for k in range(24)]])
        else:
            rows.append([(w * math.cos(a), y - Y0, zb - 0.01 + t * math.sin(a)) for a in [k / 24 * 2 * math.pi for k in range(24)]])
    return rows


def hood_mesh(Y0):
    """the sculpted hood + collar, origin at rig height Y0 (1.14 = the upper-chest joint, 0 = the figure's frame)"""
    ring, radii = [], []
    for k in range(36):
        phi = k / 36 * 2 * math.pi  # 0 = front, pi = back
        pf = phi - 2 * math.pi if phi > math.pi else phi
        f = 0.5 + 0.5 * math.cos(phi)  # 1 front .. 0 back
        y = 1.4 - 0.022 * f - 0.022 * math.exp(-((pf / 0.36) ** 2))
        ring.append((0.084 * math.sin(phi), y - Y0, 0.004 + 0.077 * math.cos(phi)))
        radii.append(0.025 + 0.007 * (1 - f) ** 1.5)
    parts = [
        tube("collar", ring, radii, seg=14, closed=True),
        # the neckline inside the rim: closes the gap between the V of the collar and the head (its top ends just
        # inside the head, so the neck never shows as a dark ring)
        tube("neckline", [(0, 1.35 - Y0, 0.004), (0, 1.39 - Y0, 0.002), (0, 1.437 - Y0, 0.0)], [0.068, 0.065, 0.062], seg=20, ref=(1.0, 0.0, 0.0)),
    ]
    # the hood lying on the upper back: ONE shield-shaped cushion that follows the back of the hoodie — wide under
    # the rim (it runs in under the pack straps), rounding in to a soft point; thickest along the rim roll
    parts.append(make("cowl", *grid(cowl_rows(Y0), wrap=True, cap_start=True, cap_end=True)))
    hood = fuse("hood", parts, voxel=0.0045, smooth_it=10, smooth_f=0.6)

    # cloth folds on the cowl: one crease under the rim roll, two from its rear corners down to the point, so
    # the middle stays a soft puff
    creases = [(Vector((sx * 0.096, 1.366 - Y0, -0.1)), Vector((sx * 0.01, 1.238 - Y0, -0.125))) for sx in (1, -1)]

    def folds(p, n):
        if p.z > -0.07:
            return p
        back = smooth(-0.07, -0.092, p.z)
        d = sum(0.0052 * math.exp(-((seg_dist(p, a, b) / 0.012) ** 2)) for a, b in creases)
        d += 0.0042 * math.exp(-(((p.y - (1.368 - Y0) - 0.012 * (p.x / 0.1) ** 2) / 0.008) ** 2)) * smooth(0.112, 0.085, abs(p.x))
        return p - n * (d * back)

    sculpt(hood, folds, relax=2)
    return hood


def build_hood():
    reset()
    hood_mesh(1.14)
    export("hood")


# ---------------------------------------------------------------------------
# Hoodie — the whole garment as ONE skinned surface (variant D), in the figure's frame, in the A-pose the
# engine binds its one-piece skins in. Base = the engine's own distance-field hoodie (export_skin_base.mjs),
# so it sits on the body exactly as before; Blender fuses the sculpted hood onto it and models the cloth:
# cuff and hem bands with the fabric stacking above them, sleeve and elbow folds, tension folds from the
# armpit, compression folds on the flanks. No weights here: the engine skins it with the same weight
# function as the body (skinmesh.js skinAssetGeometry); attribute _RIGID marks the hood (follows the chest).
# ---------------------------------------------------------------------------
SH_X, Y_SH, L1_ARM, L2_ARM = 0.15, 1.36, 0.28, 0.26
A_SH = 0.8  # skinmesh.js APOSE.shZ


def arm_frame(p):
    """sleeve coordinates of a rig point in the A-pose (either side): distance along the arm from the shoulder,
    distance from its axis, angle around it (0 = top of the sleeve, +pi/2 = front, +-pi = underside)."""
    ax, ay = abs(p.x) - SH_X, p.y - Y_SH
    sT, cT = math.sin(A_SH), math.cos(A_SH)
    perp = ax * cT + ay * sT
    return ax * sT - ay * cT, math.hypot(perp, p.z), math.atan2(p.z, perp)


def gauss(t):
    return math.exp(-t * t)


def fold(t):
    """a cloth fold across t: a round ridge with its shadowed valley right below it"""
    return gauss(t) - 0.6 * gauss(t - 1.5)


def mirror_x(name, ob):
    """exactly left/right symmetric: keep the figure's left half (x >= 0) and mirror it"""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True, dist=1e-6)
    bm.to_mesh(ob.data)
    bm.free()
    mod(ob, "MIRROR", use_axis=(True, False, False), use_clip=True, merge_threshold=0.0005)
    return bake(name, [ob])


def skin_base(name):
    """the engine's own garment for rig D as the base mesh (export_skin_base.mjs, needs node) -> (object "shell",
    meta: the variant's measures)"""
    import json
    import subprocess
    import tempfile

    here = os.path.dirname(os.path.abspath(__file__))
    tmp = tempfile.mkdtemp(prefix="h3_base_")
    subprocess.run(["node", os.path.join(here, "export_skin_base.mjs"), tmp, "d", name], check=True)
    with open(os.path.join(tmp, name + "_d.json")) as f:
        base = json.load(f)
    os.remove(os.path.join(tmp, name + "_d.json"))
    os.rmdir(tmp)
    pos, idx = base["positions"], base["indices"]
    shell = make("shell", [pos[i:i + 3] for i in range(0, len(pos), 3)], [idx[i:i + 3] for i in range(0, len(idx), 3)])
    return shell, base["meta"]


def build_hoodie():
    reset()
    shell, _ = skin_base("hoodie")

    hood = hood_mesh(0.0)
    hood_tree = BVHTree.FromPolygons([v.co.copy() for v in hood.data.vertices], [tuple(q.vertices) for q in hood.data.polygons])
    shell_tree = BVHTree.FromPolygons([v.co.copy() for v in shell.data.vertices], [tuple(q.vertices) for q in shell.data.polygons])

    def hoodness(co, near=0.004, far=0.022):
        hit = hood_tree.find_nearest(co, far)
        return smooth(far, near, hit[3]) if hit[0] is not None else 0.0

    under = make("under", *grid(cowl_rows(0.0, fill=True), wrap=True, cap_start=True, cap_end=True))
    raw = fuse("hoodie_fused", [shell, hood, under], voxel=0.004, smooth_it=4, smooth_f=0.5)


    def on_seam(co, reach):
        return hood_tree.find_nearest(co, reach)[0] is not None and shell_tree.find_nearest(co, reach)[0] is not None

    # the line where the hood meets the back is a sharp inner crease, and thinning the mesh would leave it
    # saw-toothed: it is relaxed into a soft sewn-on fillet here and kept dense by the decimation below
    bm = bmesh.new()
    bm.from_mesh(raw.data)
    seam = [v for v in bm.verts if on_seam(v.co, 0.011)]
    for _ in range(30):
        bmesh.ops.smooth_vert(bm, verts=seam, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(raw.data)
    bm.free()
    cloth = mirror_x("hoodie_sym", raw)

    cuff = L1_ARM + L2_ARM - 0.02
    armpit = Vector((0.172, 1.238))
    tension = [Vector((0.062, 1.305)), Vector((0.045, 1.21)), Vector((0.085, 1.125))]

    def folds(p, n):
        d = 0.0
        along, r, phi = arm_frame(p)
        sleeve = smooth(0.105, 0.082, r) * smooth(0.05, 0.11, along)
        if sleeve > 0.0:
            under = 0.5 - 0.5 * math.cos(phi)  # 1 under the arm
            front = max(0.0, math.sin(phi))
            ds = 0.0048 * gauss((along - (cuff - 0.085)) / 0.028)  # the sleeve stacks up above the cuff band
            ds -= 0.0025 * gauss((along - (cuff - 0.042)) / 0.007)  # … which starts at a crease
            # stack folds on the forearm: each one a tilted arc that fades out on the far side of the sleeve, so
            # they never line up as rings
            for a0, ph0, amp, tilt in ((0.338, 2.5, 0.0036, 0.02), (0.372, -0.4, 0.0027, -0.016), (0.402, -2.3, 0.0031, 0.012)):
                ds += amp * fold((along - a0 - tilt * math.cos(phi - ph0)) / 0.0125) * (0.3 + 0.7 * math.cos(0.5 * (phi - ph0)) ** 2)
            # elbow: two creases in the crook, the fabric bagging behind it
            ds -= 0.0038 * (gauss((along - 0.267) / 0.007) + gauss((along - 0.298) / 0.007)) * front ** 1.5
            ds += 0.003 * gauss((along - 0.2825) / 0.008) * front ** 1.5
            ds += 0.0045 * gauss((along - 0.285) / 0.04) * max(0.0, -math.sin(phi)) ** 2
            # upper arm: one soft diagonal fold, deepest underneath
            ds += 0.003 * fold((along - 0.17 - 0.03 * math.cos(phi + 0.6)) / 0.014) * under
            d += ds * sleeve
        body = (1.0 - sleeve) * (1.0 - hoodness(Vector(V(*p))))
        if body > 0.0:
            y, ax = p.y, abs(p.x)
            flank = smooth(0.03, 0.11, ax)
            db = -0.0025 * gauss((y - 0.892) / 0.007)  # the hem band starts at a crease
            db += 0.0065 * gauss((y - 0.93) / 0.03) * (0.55 + 0.45 * flank)  # … and the body blouses over it
            zs = 1.0 if p.z >= 0 else -1.0
            for y0, amp, tilt in ((1.0, 0.0038, 0.3), (1.075, 0.0032, -0.25)):  # flank folds
                db += amp * fold((y - y0 - tilt * (0.13 - ax) - 0.014 * zs) / 0.015) * flank ** 2
            q = Vector((ax, y))
            for end in tension:  # tension folds fanning out of the armpit
                ab = end - armpit
                t = max(0.0, min(1.0, (q - armpit).dot(ab) / ab.length_squared))
                dist = (q - (armpit + ab * t)).length
                db -= 0.0032 * gauss(dist / 0.008) * (1.0 - t) * smooth(0.0, 0.12, t)
            d += db * body
        return p + n * d

    sculpt(cloth, folds, relax=1)
    dense = cloth.vertex_groups.new(name="dense")
    dense.add([v.index for v in cloth.data.vertices if on_seam(v.co, 0.016)], 1.0, "REPLACE")
    mod(cloth, "DECIMATE", decimate_type="COLLAPSE", ratio=0.42, use_symmetry=True, symmetry_axis="X", vertex_group="dense", invert_vertex_group=True, vertex_group_factor=8.0)
    hoodie = outer_shell(bake("hoodie", [cloth]))
    shade_creases(hoodie, reach=0.014, strength=0.45, lo=0.2, hi=0.68, blur=2)
    rigid = hoodie.data.attributes.new("_RIGID", "FLOAT", "POINT")
    for i, v in enumerate(hoodie.data.vertices):
        rigid.data[i].value = hoodness(v.co, near=0.006, far=0.04)
    export("hoodie", attributes=True)


# ---------------------------------------------------------------------------
# tee, coat, trousers (rig D, the living): the same way as the hoodie — the engine's own garment as the base,
# cloth folds modelled here, skinned by the engine with the body's weight function. Their bases are the
# `sculpt` variants (skinmesh.js): every opening is hollow behind a thin rim, the coat's skirt wraps both
# thighs and it has a stand collar. Folds only move outward-facing cloth (never the inside of an opening).
# The dead keep the engine's torn garments.
# ---------------------------------------------------------------------------
HIP_X, PELVIS_Y = 0.095, 0.88
A_HIP = 0.06  # skinmesh.js APOSE.hipZ


def leg_frame(p):
    """trouser-leg coordinates of a rig point in the A-pose (either side): distance along the leg from the hip,
    distance from its axis, angle around it (0 = outer side, +pi/2 = front, -pi/2 = back, +-pi = inner side)."""
    ax, ay = abs(p.x) - HIP_X, p.y - PELVIS_Y
    sH, cH = math.sin(A_HIP), math.cos(A_HIP)
    perp = ax * cH + ay * sH
    return ax * sH - ay * cH, math.hypot(perp, p.z), math.atan2(p.z, perp)


def limb_out(p, n, x0, y0, ang):
    """how far a normal points away from a limb's axis (-1..1); the limb leaves (x0, y0) at `ang` from straight
    down, mirrored for the other side"""
    ax, ay = abs(p.x) - x0, p.y - y0
    dx, dy = math.sin(ang), -math.cos(ang)
    t = ax * dx + ay * dy
    rx, ry = ax - t * dx, ay - t * dy
    r = math.sqrt(rx * rx + ry * ry + p.z * p.z) or 1.0
    return ((n.x if p.x >= 0 else -n.x) * rx + n.y * ry + n.z * p.z) / r


def limb_dir(p, n, ang):
    """how far a normal points down a limb, out of its sleeve or trouser leg (-1..1)"""
    return (n.x if p.x >= 0 else -n.x) * math.sin(ang) - n.y * math.cos(ang)


def in_mouth(depth, out, down):
    """0..1: the vertex is inside an opening (sleeve mouth, hem, cuff) - on the inner wall or on the bottom of
    the hollow. depth = how far behind the plane of the opening it lies, out / down = its normal against the
    outward and the out-of-the-opening direction."""
    if depth < 0.002 or depth > 0.045:
        return 0.0
    return max(smooth(0.1, -0.3, out) * smooth(0.002, 0.009, depth), smooth(0.4, 0.8, down) * smooth(0.005, 0.011, depth))


def trunk_out(p, n):
    """how far a normal points away from the spine (-1..1)"""
    r = math.hypot(p.x, p.z) or 1.0
    return (n.x * p.x + n.z * p.z) / r


def seg_valley(q, a, b, width):
    """a tension fold drawn from a to b (2-D Vectors): deepest near a, gone at b"""
    ab = b - a
    t = max(0.0, min(1.0, (q - a).dot(ab) / ab.length_squared))
    return gauss((q - (a + ab * t)).length / width) * (1.0 - t) * smooth(0.0, 0.12, t)


def finish_garment(name, cloth, folds, ratio, is_dense, inside, symmetric=True, rigid=None, rim=None, save=True, skirt=None):
    """folds -> a thinner mesh that stays dense where is_dense(rig point) -> baked crease shading, the inside of
    every opening darkened (inside(rig point, rig normal) 0..1) -> GLB
    (rigid(rig point) 0..1 -> attribute _RIGID: that share of the vertex follows the upper chest only;
    rim(rig point) 0..1 -> the colour's alpha: how much of the engine's rim light the vertex takes;
    skirt(rig point) 0..1 -> attribute _SKIRT: that share is skinned as a long skirt, hanging between the legs)"""
    sculpt(cloth, folds, relax=1)
    rims = [v.index for v in cloth.data.vertices if is_dense(unV(v.co))]
    bm = bmesh.new()
    bm.from_mesh(cloth.data)
    bm.verts.ensure_lookup_table()
    for _ in range(5):  # the lip of every opening: a soft rolled edge instead of the knife edge the cut left
        bmesh.ops.smooth_vert(bm, verts=[bm.verts[i] for i in rims], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(cloth.data)
    bm.free()
    dense = cloth.vertex_groups.new(name="dense")
    dense.add(rims, 1.0, "REPLACE")
    mod(cloth, "DECIMATE", decimate_type="COLLAPSE", ratio=ratio, use_symmetry=symmetric, symmetry_axis="X", vertex_group="dense", invert_vertex_group=True, vertex_group_factor=3.0)
    ob = outer_shell(bake(name, [cloth]))
    ob.data.validate()
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for _ in range(3):  # a fin left where the thinning met the mirror seam: fold it shut
        fins = [e for e in bm.edges if not e.is_manifold]
        if not fins:
            break
        bmesh.ops.collapse(bm, edges=fins)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
        bm.to_mesh(ob.data)
        ob.data.validate()
        for poly in ob.data.polygons:
            poly.use_smooth = True
        bm.free()
        bm = bmesh.new()
        bm.from_mesh(ob.data)
    open_edges = [e for e in bm.edges if not e.is_manifold]
    if open_edges:
        print(f"[ASSET] WARNING {name}: {len(open_edges)} non-manifold edges", [tuple(round(c, 3) for c in unV(e.verts[0].co)) for e in open_edges[:8]])
    bm.free()
    shade_creases(ob, reach=0.014, strength=0.45, lo=0.2, hi=0.68, blur=2)
    col = ob.data.color_attributes["Color"]
    dark = [inside(unV(v.co), unV(v.normal)) for v in ob.data.vertices]
    near = [[] for _ in dark]
    for e in ob.data.edges:
        near[e.vertices[0]].append(e.vertices[1])
        near[e.vertices[1]].append(e.vertices[0])
    for _ in range(2):  # no saw teeth where the dark inside meets the lip
        dark = [0.5 * k + 0.5 * sum(dark[j] for j in near[i]) / max(1, len(near[i])) for i, k in enumerate(dark)]
    if skirt:
        # a long skirt that a knee lifts shows its inside: one even, moderate shade over the whole inner wall, by
        # the normal (so it ends where the rolled lip turns outward) — not a dark strip ending in a ragged line a
        # few centimetres up
        sk = [skirt(unV(v.co)) for v in ob.data.vertices]
        wall = [0.55 * smooth(0.15, -0.35, trunk_out(unV(v.co), unV(v.normal))) for v in ob.data.vertices]
        dark = [(1.0 - s) * k + s * w for k, s, w in zip(dark, sk, wall)]
        for _ in range(3):
            dark = [0.5 * k + 0.5 * sum(dark[j] for j in near[i]) / max(1, len(near[i])) for i, k in enumerate(dark)]
    for i, k in enumerate(dark):
        if k > 0.0:  # the inside of a garment lies in its own shadow
            c = 1.0 - 0.86 * k
            col.data[i].color = (col.data[i].color[0] * c, col.data[i].color[1] * c, col.data[i].color[2] * c, 1.0)
    if rim:
        for i, v in enumerate(ob.data.vertices):
            c = col.data[i].color
            col.data[i].color = (c[0], c[1], c[2], rim(unV(v.co)))
    if rigid:
        attr = ob.data.attributes.new("_RIGID", "FLOAT", "POINT")
        for i, v in enumerate(ob.data.vertices):
            attr.data[i].value = rigid(unV(v.co))
    if skirt:
        attr = ob.data.attributes.new("_SKIRT", "FLOAT", "POINT")
        for i, v in enumerate(ob.data.vertices):
            attr.data[i].value = skirt(unV(v.co))
    if save:
        export(name, attributes=bool(rigid or skirt))
    return ob


ARMPIT = Vector((0.172, 1.238))
ARMPIT_FAN = [Vector((0.1, 1.29)), Vector((0.085, 1.215)), Vector((0.105, 1.145))]
LAP = -0.004  # the front edge of a coat: the wearer's left side closes over the right
WRIST = L1_ARM + L2_ARM  # a long sleeve ends at the wrist


def stand_collar(p):
    """0..1: the vertex belongs to the stand collar of a coat-like base (it follows the chest, takes no folds)"""
    return smooth(1.385, 1.405, p.y) * smooth(0.125, 0.105, math.hypot(p.x, p.z + 0.006))


def long_sleeve(along, phi, mouth):
    """the folds of a sleeve that reaches the wrist, as a displacement along the normal (sleeve coordinates)"""
    under = 0.5 - 0.5 * math.cos(phi)
    front = max(0.0, math.sin(phi))
    ds = -0.0024 * gauss((along - (mouth - 0.032)) / 0.005)  # the cuff's turned hem
    # heavy cloth: two broad folds on the forearm, each a tilted arc that fades out on the far side
    # (each one winds a little way round the sleeve and fades out, so they never read as rings)
    for a0, ph0, amp, pitch in ((0.37, 2.2, 0.0042, 0.04), (0.44, -0.7, 0.0036, -0.034)):
        w = (phi - ph0 + math.pi) % (2 * math.pi) - math.pi
        ds += amp * fold((along - a0 - pitch * w) / 0.017) * math.cos(0.5 * w) ** 4
    # elbow: two creases in the crook, the cloth bagging behind it
    ds -= 0.004 * (gauss((along - 0.265) / 0.008) + gauss((along - 0.3) / 0.008)) * front ** 1.5
    ds += 0.003 * gauss((along - 0.2825) / 0.009) * front ** 1.5
    ds += 0.005 * gauss((along - 0.285) / 0.045) * max(0.0, -math.sin(phi)) ** 2
    ds += 0.0035 * fold((along - 0.17 - 0.03 * math.cos(phi + 0.6)) / 0.016) * under  # upper arm, deepest underneath
    return ds


def top_inside(p, n, mouth, hem):
    """the inside of a top's openings: its hem and its sleeve mouths"""
    along, r, _ = arm_frame(p)
    k = in_mouth(p.y - hem, trunk_out(p, n), -n.y)
    return max(k, in_mouth(mouth - along, limb_out(p, n, SH_X, Y_SH, A_SH), limb_dir(p, n, A_SH))) if r < 0.09 else k


def build_tee(name="tee", long=False):
    """the tee, or (long) the shirt with sleeves to the wrist: the same body, the long sleeve's folds a little lighter"""
    reset()
    shell, _ = skin_base(name)
    cloth = mirror_x(name + "_sym", shell)
    mouth = WRIST if long else 0.17  # the sleeve ends here along the arm (skinmesh.js: 0.15 + the cloth's 2 cm)
    hem = 0.855

    def folds(p, n):
        d = 0.0
        along, r, phi = arm_frame(p)
        sleeve = smooth(0.105, 0.082, r) * smooth(0.05, 0.11, along)
        if sleeve > 0.0:
            if long:
                ds = 0.8 * long_sleeve(along, phi, mouth)
            else:
                under = 0.5 - 0.5 * math.cos(phi)
                ds = -0.002 * gauss((along - (mouth - 0.02)) / 0.004)  # the sleeve hem's stitch line
                ds += 0.003 * smooth(mouth - 0.06, mouth, along) * (0.4 + 0.6 * under)  # the mouth hangs open under the arm
                ds += 0.003 * fold((along - 0.1 - 0.03 * math.cos(phi + 0.6)) / 0.013) * under  # a fold out of the armpit
            d += ds * sleeve * smooth(0.15, 0.55, limb_out(p, n, SH_X, Y_SH, A_SH))
        body = (1.0 - sleeve) * smooth(0.15, 0.55, trunk_out(p, n))
        if body > 0.0:
            y, ax = p.y, abs(p.x)
            flank = smooth(0.03, 0.11, ax)
            at = abs(math.atan2(p.x, p.z))  # around the body: 0 = front, pi = back
            hang = smooth(1.1, 0.87, y)  # the shirt hangs free below the chest
            # hanging folds that open toward the hem, leaning a little; a slightly wavy hem
            db = 0.004 * hang * (gauss((at - 0.62 - 0.5 * (y - hem)) / 0.19) + 0.85 * gauss((at - 2.4 + 0.45 * (y - hem)) / 0.21) - 0.55 * gauss((at - 1.5) / 0.3))
            db += 0.0022 * smooth(0.96, hem, y) * math.cos(4.0 * at)
            db -= 0.0018 * gauss((y - (hem + 0.017)) / 0.004)  # the hem's stitch line
            zs = 1.0 if p.z >= 0 else -1.0
            for y0, amp, tilt in ((1.005, 0.003, 0.3), (1.08, 0.0026, -0.25)):  # folds on the flanks
                db += amp * fold((y - y0 - tilt * (0.13 - ax) - 0.014 * zs) / 0.015) * flank ** 2
            q = Vector((ax, y))
            for end in ARMPIT_FAN:  # soft tension folds fanning out of the armpit
                db -= 0.0022 * seg_valley(q, ARMPIT, end, 0.012)
            # neck band: a low rib around the neck with a crease along its outer edge
            rho = math.hypot(p.x, p.z + 0.006)
            top = smooth(1.34, 1.365, y)
            db += (0.003 * smooth(0.079, 0.071, rho) - 0.002 * gauss((rho - 0.081) / 0.0035)) * top
            d += db * body
        return p + n * d

    def is_dense(p):
        return p.y < hem + 0.014 or arm_frame(p)[0] > mouth - 0.014

    finish_garment(name, cloth, folds, 0.4, is_dense, lambda p, n: top_inside(p, n, mouth, hem))


def build_coat(name="coat", hem=0.62, skirt=(0.93, 0.66), flute=0.0055, vent=(0.83, 0.76), ratio=0.38, skirt_rim=0.35, hem_ankle=0.13, dress=False, long_skirt=False, suit=False):
    """the coat (hem at mid-thigh), the jacket (the same cut at the hip) or the robe (down to the ankles).
    hem None = the robe's, from the variant's ankle. skirt = (where the flutes begin, where they are full),
    flute = their depth, vent = the back vent's (top, full depth) or None. skirt_rim < 1: below the hip the cloth
    takes only that share of the rim light — in the strip between the legs only, where a skirt pulled taut would
    glow; its sides keep the rim. hem None = hem_ankle above the ankle. dress: short sleeves, a neck band instead
    of the stand collar, no front closing. long_skirt: below the hip the cloth is skinned as a skirt that hangs
    between the legs (attribute _SKIRT, skinmesh.js skirtWeights). suit: no stand collar — lapels round a V
    from the neck to a button point, the front closing only below it, and a second part "front" (the shirt in
    the V), which the engine colours with the cast's shirt."""
    reset()
    shell, meta = skin_base(name)
    base = BVHTree.FromPolygons([unV(v.co) for v in shell.data.vertices], [tuple(q.vertices) for q in shell.data.polygons]) if suit else None
    BUTTON, NECK = 1.125, 1.4

    def vee(y):
        """half the width of the suit's V at height y"""
        return 0.06 * min(1.0, max(0.0, (y - BUTTON) / (NECK - BUTTON)))

    if hem is None:
        hem = meta["ankleY"] + hem_ankle  # skinmesh.js HEM.robe / HEM.dress
    cloth = mirror_x(name + "_sym", shell)
    mouth = 0.17 if dress else WRIST
    lap = LAP
    collar = (lambda p: 0.0) if dress or suit else stand_collar

    def lapel_width(y):
        """how far a suit lapel reaches from the edge of the V: widest at the chest, a notch below the collar"""
        u = min(1.0, max(0.0, (y - BUTTON) / (NECK - BUTTON)))
        return (0.024 + 0.026 * math.sin(math.pi * u ** 0.8)) * (1.0 - 0.5 * gauss((y - 1.318) / 0.007))

    def folds(p, n):
        d = 0.0
        along, r, phi = arm_frame(p)
        sleeve = smooth(0.105, 0.082, r) * smooth(0.05, 0.11, along)
        if sleeve > 0.0 and dress:
            under = 0.5 - 0.5 * math.cos(phi)
            ds = -0.002 * gauss((along - (mouth - 0.02)) / 0.004) + 0.003 * smooth(mouth - 0.06, mouth, along) * (0.4 + 0.6 * under)
            d += ds * sleeve * smooth(0.15, 0.55, limb_out(p, n, SH_X, Y_SH, A_SH))
        elif sleeve > 0.0:
            d += long_sleeve(along, phi, mouth) * sleeve * smooth(0.15, 0.55, limb_out(p, n, SH_X, Y_SH, A_SH))
        body = (1.0 - sleeve) * (1.0 - collar(p)) * smooth(0.15, 0.55, trunk_out(p, n))
        if body > 0.0:
            y, ax = p.y, abs(p.x)
            flank = smooth(0.03, 0.11, ax)
            at = abs(math.atan2(p.x, p.z))
            hang = smooth(skirt[0], skirt[1], y)
            # the skirt hangs in flutes that deepen toward the hem
            db = flute * hang * (gauss((at - 0.8) / 0.2) - 0.6 * gauss((at - 1.25) / 0.22) + 0.9 * gauss((at - 1.85) / 0.2) + 0.8 * gauss((at - 2.6) / 0.17))
            db -= 0.0022 * gauss((y - (hem + 0.028)) / 0.005)  # the turned hem
            if vent and p.z < 0:
                db -= 0.0035 * gauss(p.x / 0.004) * smooth(vent[0], vent[1], y)  # back vent
            zs = 1.0 if p.z >= 0 else -1.0
            db += 0.0034 * fold((y - 1.03 - 0.3 * (0.13 - ax) - 0.014 * zs) / 0.017) * flank ** 2  # one fold at the waist
            q = Vector((ax, y))
            for end in ARMPIT_FAN:
                db -= 0.003 * seg_valley(q, ARMPIT, end, 0.012)
            if suit:
                rho = math.hypot(p.x, p.z + 0.006)
                if p.z > 0 and BUTTON - 0.025 < y < NECK + 0.03:
                    front = smooth(0.3, 0.7, n.z)
                    t = ax - vee(y)  # across the lapel, from the edge of the V outward
                    # (the lapels themselves are a part of their own, laid on top: see `lapel` below)
                    db -= 0.002 * smooth(0.0, -0.006, t) * front * smooth(BUTTON, BUTTON + 0.03, y)  # the shirt front lies lower
                else:
                    db += 0.005 * smooth(0.102, 0.088, rho) * smooth(1.375, 1.395, y)  # the collar round the back of the neck
            if p.z > 0 and not dress:
                # the front closing from the collar's V to the hem: the upper side lies on the lower one
                sx = p.x - lap
                run = (smooth(BUTTON + 0.005, BUTTON - 0.025, y) if suit else smooth(1.4, 1.37, y)) * smooth(0.3, 0.7, n.z)
                if sx > 0:
                    db += 0.0038 * math.exp(-sx / 0.05) * run
            if dress:  # a low band round the neck, like the tee's
                rho = math.hypot(p.x, p.z + 0.006)
                db += (0.003 * smooth(0.079, 0.071, rho) - 0.002 * gauss((rho - 0.081) / 0.0035)) * smooth(1.34, 1.365, y)
            d += db * body
        return p + n * d

    def is_dense(p):
        # (p.y > 0.6: far down a robe, "along the arm" means nothing)
        if suit and p.z > 0 and BUTTON - 0.03 < p.y < NECK + 0.03 and abs(p.x) < 0.115:
            return True  # the lapels keep their edges
        return p.y < hem + 0.016 or (arm_frame(p)[0] > mouth - 0.014 and p.y > 0.6) or collar(p) > 0.0 or (p.z > 0 and not dress and abs(p.x - lap) < 0.007)

    finish_garment(name, cloth, folds, ratio, is_dense, lambda p, n: top_inside(p, n, mouth, hem), symmetric=dress, rigid=None if dress or suit else collar, save=not suit,
                   rim=(lambda p: 1.0 - (1.0 - skirt_rim) * smooth(0.92, 0.78, p.y) * smooth(0.1, 0.045, abs(p.x))) if skirt_rim < 1.0 else None,
                   skirt=(lambda p: smooth(0.9, 0.8, p.y)) if long_skirt else None)
    if suit:
        rows = []
        for j in range(26):
            y = NECK - 0.002 - (NECK - BUTTON - 0.006) * j / 25
            half = vee(y) + 0.005
            rows.append([Vector((half * (-1 + 2 * i / 8), y, 0.5)) for i in range(9)])
        bake("front", [sheet_on("front_raw", base, rows, Vector((0.0, 0.0, -1.0)), 0.0035, lift=0.0008, edge=0.0)])
        # the lapels: two real flaps of the suit's own cloth lying on the chest, folded back from the edge of
        # the V — a free outer edge with its own thickness (the engine colours part "lapel" like the suit)
        flaps = []
        for side in (1, -1):
            rows = []
            for j in range(48):
                y = NECK - 0.003 - (NECK - BUTTON - 0.004) * j / 47
                t0 = max(-0.004, 0.0006 - vee(y))
                ts = [t0 + (lapel_width(y) - t0) * i / 7 for i in range(8)]
                row = [Vector((side * (vee(y) + t), y, 0.5)) for t in ts]
                rows.append(row if side > 0 else row[::-1])
            flaps.append(sheet_on(f"lapel_raw{side}", base, rows, Vector((0.0, 0.0, -1.0)), 0.0065, lift=0.0012, edge=0.0))
        lapel = bake("lapel", flaps)
        # its underside and edge walls are drawn darker: the edge reads as a line of shadow under any light
        col = lapel.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        for i, v in enumerate(lapel.data.vertices):
            k = 1.0 if v.normal.y < -0.2 else 0.42  # (Blender -y = the rig's front)
            col.data[i].color = (k, k, k, 1.0)
        lapel.data.color_attributes.active_color = col
        export(name)


CROTCH = Vector((0.012, 0.8))
WHISKERS = [Vector((0.125, 0.872)), Vector((0.142, 0.822)), Vector((0.135, 0.765))]


def leg_folds(p, n, knee, cuff, low):
    """the folds of a trouser leg and its seat, as a displacement along the normal. knee / cuff = their distance
    along the leg; low = how much of the thigh's ridge may show (0 under the hem of a shirt)"""
    y, ax = p.y, abs(p.x)
    along, r, phi = leg_frame(p)
    d = 0.0
    leg = smooth(0.06, 0.13, along) * smooth(0.15, 0.55, limb_out(p, n, HIP_X, PELVIS_Y, A_HIP))
    if leg > 0.0:
        front = max(0.0, math.sin(phi))
        back = max(0.0, -math.sin(phi))
        dl = -0.0022 * gauss((along - (cuff - 0.022)) / 0.004)  # the cuff's stitch line
        # the leg stacks up above the cuff: tilted arcs that fade out on the far side, never rings
        for a0, ph0, amp, tilt in ((cuff - 0.125, 1.9, 0.0034, 0.02), (cuff - 0.085, -0.9, 0.0028, -0.016), (cuff - 0.05, 2.6, 0.0032, 0.012)):
            dl += amp * fold((along - a0 - tilt * math.cos(phi - ph0)) / 0.013) * (0.3 + 0.7 * math.cos(0.5 * (phi - ph0)) ** 2)
        # knee: creases in the hollow behind it, the cloth bagging over the kneecap
        dl -= 0.0032 * (gauss((along - (knee - 0.014)) / 0.008) + gauss((along - (knee + 0.016)) / 0.008)) * back ** 3
        dl += 0.0024 * gauss((along - (knee + 0.001)) / 0.009) * back ** 3
        dl += 0.0048 * gauss((along - (knee + 0.005)) / 0.042) * front ** 2
        # thigh: one long fold running from the inside of the hip down to the outside of the knee
        dl += 0.0032 * fold((along - 0.21 - 0.07 * math.cos(phi - 2.2)) / 0.018) * (0.25 + 0.75 * front) * low
        d += dl * leg
    seat = (1.0 - smooth(0.1, 0.16, along)) if along > 0 else 1.0
    if seat > 0.0 and trunk_out(p, n) > 0.2:
        q = Vector((ax, y))
        ds = 0.0
        if p.z > 0:
            for end in WHISKERS:  # tension folds fanning out of the crotch
                ds -= 0.003 * seg_valley(q, CROTCH, end, 0.0075)
        else:
            ds -= 0.0032 * gauss((y - 0.792) / 0.008) * smooth(0.02, 0.06, ax)  # the fold under the seat
        d += ds * seat
    return d


def build_trousers():
    reset()
    shell, meta = skin_base("trousers")
    cloth = mirror_x("trousers_sym", shell)
    knee = meta["legLen"]
    cuff = (PELVIS_Y - meta["cuffY"]) / math.cos(A_HIP)  # the cuff, measured along the leg

    def folds(p, n):
        if p.y > 0.93:
            return p  # the waist lies under the shirt
        # ridges only below the hem of a shirt or hoodie (nothing may push through it)
        return p + n * leg_folds(p, n, knee, cuff, smooth(0.87, 0.83, p.y))

    def is_dense(p):
        return p.y < meta["cuffY"] + 0.014

    def inside(p, n):
        return in_mouth(p.y - meta["cuffY"], limb_out(p, n, HIP_X, PELVIS_Y, A_HIP), -n.y)

    finish_garment("trousers", cloth, folds, 0.4, is_dense, inside)


def build_coverall():
    """one piece from the stand collar to the ankles: the long sleeves of the coat, the legs of the trousers, a
    waist seam with the top blousing over it, the front closing down to that seam"""
    reset()
    shell, meta = skin_base("coverall")
    cloth = mirror_x("coverall_sym", shell)
    mouth = WRIST
    knee = meta["legLen"]
    cuff = (PELVIS_Y - meta["cuffY"]) / math.cos(A_HIP)
    seam = 0.965

    def folds(p, n):
        d = 0.0
        along, r, phi = arm_frame(p)
        sleeve = smooth(0.105, 0.082, r) * smooth(0.05, 0.11, along)
        if sleeve > 0.0:
            d += 0.85 * long_sleeve(along, phi, mouth) * sleeve * smooth(0.15, 0.55, limb_out(p, n, SH_X, Y_SH, A_SH))
        legs = smooth(0.95, 0.87, p.y)
        if legs > 0.0:
            d += leg_folds(p, n, knee, cuff, 1.0) * legs
        body = (1.0 - sleeve) * (1.0 - legs) * (1.0 - stand_collar(p)) * smooth(0.15, 0.55, trunk_out(p, n))
        if body > 0.0:
            y, ax = p.y, abs(p.x)
            flank = smooth(0.03, 0.11, ax)
            db = -0.0026 * gauss((y - seam) / 0.006)  # the waist seam
            db += 0.0045 * gauss((y - (seam + 0.04)) / 0.028) * (0.5 + 0.5 * flank)  # … and the top blouses over it
            zs = 1.0 if p.z >= 0 else -1.0
            db += 0.003 * fold((y - 1.085 + 0.25 * (0.13 - ax) - 0.014 * zs) / 0.015) * flank ** 2  # one fold on the flank
            q = Vector((ax, y))
            for end in ARMPIT_FAN:
                db -= 0.0028 * seg_valley(q, ARMPIT, end, 0.012)
            if p.z > 0:
                sx = p.x - LAP  # the front closing, from the collar's V down to the waist seam
                if sx > 0:
                    db += 0.0034 * math.exp(-sx / 0.05) * smooth(1.4, 1.37, y) * smooth(seam, seam + 0.04, y) * smooth(0.3, 0.7, n.z)
            d += db * body
        return p + n * d

    def is_dense(p):
        return p.y < meta["cuffY"] + 0.014 or (arm_frame(p)[0] > mouth - 0.014 and p.y > 0.6) or stand_collar(p) > 0.0 or (p.z > 0 and p.y > seam and abs(p.x - LAP) < 0.007)

    def inside(p, n):
        along, r, _ = arm_frame(p)
        if r < 0.09:
            return in_mouth(mouth - along, limb_out(p, n, SH_X, Y_SH, A_SH), limb_dir(p, n, A_SH))
        return in_mouth(p.y - meta["cuffY"], limb_out(p, n, HIP_X, PELVIS_Y, A_HIP), -n.y)

    finish_garment("coverall", cloth, folds, 0.34, is_dense, inside, symmetric=False, rigid=stand_collar)


# ---------------------------------------------------------------------------
# Other things worn on the back (cast `pack`), upper-chest local like the backpack, with its shoulder straps
# (parts: pack = the thing in its own colour; flap, strap = drawn a shade darker by the engine), and the scarf.
# ---------------------------------------------------------------------------
def build_pack_cube():
    """a courier's delivery box: a plain cube with a lid"""
    reset()
    zc = PACK_BACK - 0.112
    fuse("pack", [box("body", (0, 0.0, zc), (0.27, 0.27, 0.225), bevel=0.02, seg=3)], voxel=0.006, smooth_it=3, keep=0.4)
    fuse("flap", [box("lid", (0, 0.142, zc), (0.282, 0.032, 0.237), bevel=0.012, seg=3)], voxel=0.005, smooth_it=3, keep=0.4)
    strap_part(strap_guides(), 0.04)
    export("pack_cube", attributes=True)


def build_pack_tank():
    """a tank carried on a back frame (fuel for a burner, water, air): an upright cylinder with domed ends"""
    reset()
    zc = PACK_BACK - 0.105
    fuse("pack", [ellipsoid("tank", (0, -0.005, zc), (0.092, 0.175, 0.092), seg=28, rings=14, power=3.4)], voxel=0.006, smooth_it=3, keep=0.4)
    fuse("flap", [
        box("frame", (0, -0.01, PACK_BACK - 0.014), (0.2, 0.27, 0.022), bevel=0.01, seg=3),
        ellipsoid("band", (0, -0.085, zc), (0.097, 0.02, 0.097), seg=28, rings=6, power=5.0),
        ellipsoid("cap", (0, 0.168, zc), (0.03, 0.022, 0.03), seg=16, rings=6, power=3.0),
    ], voxel=0.005, smooth_it=3, keep=0.4)
    strap_part(strap_guides(), 0.04)
    export("pack_tank", attributes=True)


def build_pack_tube():
    """a drawing tube slung across the back, from the left hip up over the right shoulder, on one sash"""
    reset()
    z = PACK_BACK - 0.058
    p0, p1 = Vector((0.175, -0.165, z)), Vector((-0.155, 0.275, z))
    d = (p1 - p0).normalized()
    fuse("pack", [tube("tube", [tuple(p0), tuple(p1)], 0.042, seg=20, ref=(0.0, 0.0, 1.0))], voxel=0.005, smooth_it=3, keep=0.4)
    fuse("flap", [tube("cap0", [tuple(p0 - d * 0.004), tuple(p0 + d * 0.036)], 0.047, seg=20, ref=(0.0, 0.0, 1.0)),
                  tube("cap1", [tuple(p1 - d * 0.036), tuple(p1 + d * 0.004)], 0.047, seg=20, ref=(0.0, 0.0, 1.0))], voxel=0.005, smooth_it=3, keep=0.4)
    # the sash: over the right shoulder, down the chest and the back to under the left arm
    cy, rx, ry, rz = TORSO
    line = []
    for j in range(25):
        t = (-148 + 296 * j / 24) * DEG  # around the body in the y-z plane: 0 = top, + = front, - = back
        x = -0.118 + 0.25 * smooth(20 * DEG, 140 * DEG, abs(t))
        k = max(0.2, 1 - (x / rx) ** 2) ** 0.5
        line.append(Vector((x, cy + ry * k * math.cos(t), rz * k * math.sin(t))))
    strap_part([line], 0.038)
    export("pack_tube", attributes=True)


def build_scarf(name="scarf", base="coat", rc0=0.091, ry=1.424, reach=(0.15, 0.13)):
    """a scarf wound once round the neck, one end hanging on the left of the chest. Rig coordinates, A-pose,
    lying on the coat's own surface; skinned by the engine like a garment (the winding follows the chest).
    scarf_hoodie: the same on the hoodie, the winding wide enough to go over the rolled collar of its hood."""
    reset()
    shell, _ = skin_base(base)
    rig = [unV(v.co) for v in shell.data.vertices]
    tree = BVHTree.FromPolygons(rig, [tuple(q.vertices) for q in shell.data.polygons])
    bpy.data.objects.remove(shell, do_unlink=True)

    ring = []
    for i in range(44):
        a = i / 44 * 2 * math.pi  # 0 = front
        rc = rc0 + 0.004 * math.cos(2 * a)
        ring.append((rc * math.sin(a), ry + 0.007 * math.cos(a + 2.6), rc * math.cos(a) - 0.006))
    wrap = tube("wrap", ring, [(0.022, 0.037)] * 44, seg=14, closed=True)

    rows = []
    NT = 22
    for j in range(NT):
        s = j / (NT - 1)
        y = 1.415 - 0.3 * s
        xc = 0.05 + 0.012 * s
        half = 0.036 - 0.004 * s
        front, back = [], []
        for i in range(7):
            x = xc + half * (-1 + 2 * i / 6)
            hit = tree.ray_cast(Vector((x, y, 0.5)), Vector((0, 0, -1)))
            zs = hit[0].z if hit[0] is not None else 0.1
            edge = 1.0 - 0.55 * abs(-1 + 2 * i / 6) ** 3  # rounded long edges
            back.append((x, y, zs + 0.004))
            front.append((x, y, zs + 0.004 + 0.017 * edge))
        rows.append(front + back[::-1])
    tail = make("tail", *grid(rows, wrap=True, cap_start=True, cap_end=True))
    scarf = fuse("scarf_fused", [wrap, tail], voxel=0.004, smooth_it=5, smooth_f=0.5)

    def wound(p):
        return smooth(1.383, 1.4, p.y) * smooth(reach[0], reach[1], math.hypot(p.x, p.z + 0.006))

    def folds(p, n):
        w = wound(p)
        a = math.atan2(p.x, p.z + 0.006)
        d = -0.0038 * gauss((p.y - ry - 0.02 * math.sin(a + 0.9)) / 0.006) * w  # the turn of the cloth on itself
        d -= 0.0022 * (gauss((p.x - 0.04 - 0.012 * (1.415 - p.y) / 0.3) / 0.005) + gauss((p.x - 0.066 - 0.012 * (1.415 - p.y) / 0.3) / 0.005)) * (1.0 - w) * smooth(0.2, 0.7, n.z)
        return p + n * d

    finish_garment(name, scarf, folds, 0.5, lambda p: False, lambda p, n: 0.0, symmetric=False, rigid=wound)


# ---------------------------------------------------------------------------
# More cloth worn over a garment, skinned by the engine like the scarf: each piece is laid on the surface of
# the garment base it belongs on (found by ray casts / nearest points), so it sits where the cloth is and gets
# the same weights. lanyard (band + a plain badge) · towel (a side towel tucked at the left hip) · stole (a
# band over both shoulders, its ends hanging to the thighs) · apron (bib, skirt, neck loop, waist ties).
# ---------------------------------------------------------------------------
def surface(name):
    """the garment base `name` as a search tree in rig coordinates"""
    shell, meta = skin_base(name)
    rig = [unV(v.co) for v in shell.data.vertices]
    tree = BVHTree.FromPolygons(rig, [tuple(q.vertices) for q in shell.data.polygons])
    bpy.data.objects.remove(shell, do_unlink=True)
    return tree, meta


def resample(pts, step):
    """a polyline of rig points as evenly spaced Vectors"""
    P = [Vector(p) for p in pts]
    out = [P[0].copy()]
    for a, b in zip(P, P[1:]):
        n = max(1, int(round((b - a).length / step)))
        out += [a.lerp(b, k / n) for k in range(1, n + 1)]
    return out


def band_on(name, tree, pts, width, thick, lift=0.003, step=0.008):
    """a flat band along a path, pressed onto the surface: every path point goes to the nearest surface point
    and the band lies `lift` above it, `width` across, `thick` high (a closed strip with square ends)"""
    path = []
    for p in resample(pts, step):
        hit = tree.find_nearest(p)
        path.append((hit[0], hit[1]))
    for _ in range(3):  # ease the path: nearest points jump a little from sample to sample
        path = [path[0]] + [((path[i - 1][0] + path[i][0] * 2 + path[i + 1][0]) / 4, (path[i - 1][1] + path[i][1] * 2 + path[i + 1][1]).normalized()) for i in range(1, len(path) - 1)] + [path[-1]]
    rows = []
    for i, (q, n) in enumerate(path):
        tan = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized()
        side = n.cross(tan).normalized() * (width / 2)
        a, b = q + n * lift + side, q + n * lift - side
        rows.append([tuple(a), tuple(a + n * thick), tuple(b + n * thick), tuple(b)])
    ob = make(name, *grid(rows, wrap=True, cap_start=True, cap_end=True))
    mod(ob, "BEVEL", width=min(thick, width) * 0.3, segments=2, limit_method="ANGLE")
    return ob


def sheet_on(name, tree, rows_xy, ray, thick, lift=0.004, edge=0.55):
    """a sheet of cloth hanging on the surface: rows_xy = rows of (origin Vector) points outside the body, each
    cast along `ray` onto it; the sheet lies `lift` above the hits and is `thick` at its middle, thinner at its
    long edges. A ray that misses keeps the depth of the row above it."""
    rows, last = [], None
    for row in rows_xy:
        hits = []
        for i, o in enumerate(row):
            hit = tree.ray_cast(o, ray)
            if hit[0] is None:
                hit_p = (last[i] + (o - row_prev[i])) if last else o + ray * 0.3
            else:
                hit_p = hit[0]
            hits.append(hit_p)
        last, row_prev = hits, row
        m = len(hits)
        front, back = [], []
        for i, h in enumerate(hits):
            u = -1 + 2 * i / (m - 1)
            back.append(tuple(h - ray * lift))
            front.append(tuple(h - ray * (lift + thick * (1.0 - edge * abs(u) ** 3))))
        rows.append(front + back[::-1])
    return make(name, *grid(rows, wrap=True, cap_start=True, cap_end=True))


def on_shoulders(p):
    """0..1: the piece lies round the neck here and follows the chest (never the neck's own turn)"""
    return smooth(1.383, 1.4, p.y) * smooth(0.17, 0.14, math.hypot(p.x, p.z + 0.006))


def build_lanyard():
    """a lanyard round the neck with a plain badge on the chest (parts: band, badge)"""
    reset()
    tree, _ = surface("coat")
    left = [(0.0, 1.43, -0.118), (0.062, 1.435, -0.092), (0.108, 1.425, -0.02), (0.098, 1.395, 0.062), (0.06, 1.33, 0.108), (0.03, 1.26, 0.118), (0.004, 1.2, 0.12)]
    path = [(-x, y, z) for x, y, z in left[::-1]] + left[1:]
    band = band_on("band_raw", tree, path, 0.013, 0.005)
    band = bake("band_cloth", [band])
    finish_garment("band", band, lambda p, n: p, 1.0, lambda p: False, lambda p, n: 0.0, symmetric=False, rigid=on_shoulders, save=False)
    hit = tree.ray_cast(Vector((0.0, 1.165, 0.5)), Vector((0, 0, -1)))
    z = hit[0].z + 0.007
    fuse("badge", [box("card", (0.0, 1.162, z), (0.05, 0.072, 0.007), bevel=0.003, seg=2)], voxel=0.0022, smooth_it=2, keep=0.3)
    export("lanyard", attributes=True)


def build_towel():
    """a side towel folded over the waistband at the left hip, hanging down past a jacket's hem"""
    reset()
    tree, _ = surface("jacket")
    ang = 0.85  # it hangs at the front-left of the hip
    ray = Vector((-math.sin(ang), 0.0, -math.cos(ang)))
    across = Vector((math.cos(ang), 0.0, -math.sin(ang)))
    centre = Vector((0.5 * math.sin(ang) + 0.012, 0.0, 0.5 * math.cos(ang)))
    rows = []
    for j in range(20):
        y = 0.955 - 0.215 * j / 19
        half = 0.036 + 0.004 * smooth(0.9, 0.78, y)
        rows.append([centre + across * (half * (-1 + 2 * i / 6)) + Vector((0, y, 0)) for i in range(7)])
    towel = fuse("towel_fused", [sheet_on("towel_raw", tree, rows, ray, 0.02)], voxel=0.004, smooth_it=4, smooth_f=0.5)

    def folds(p, n):
        u = p.x * math.cos(ang) - p.z * math.sin(ang)  # across the towel
        d = -0.0025 * gauss((u - 0.012) / 0.005) * smooth(0.95, 0.9, p.y)  # the fold down its middle
        d -= 0.002 * gauss((p.y - 0.925) / 0.006)  # … and where it turns over the waistband
        return p + n * d

    finish_garment("towel", towel, folds, 0.6, lambda p: False, lambda p, n: 0.0, symmetric=False)


def build_stole():
    """a stole: one band over both shoulders behind the neck, its two ends hanging down the front to the thighs"""
    reset()
    tree, _ = surface("robe")
    left = [(0.0, 1.43, -0.12), (0.07, 1.44, -0.09), (0.118, 1.425, -0.015), (0.11, 1.39, 0.065), (0.09, 1.3, 0.11)]
    left += [(0.08, y, 0.13) for y in (1.2, 1.1, 1.0, 0.92, 0.84, 0.76, 0.7)]
    path = [(-x, y, z) for x, y, z in left[::-1]] + left[1:]
    raw = band_on("stole_raw", tree, path, 0.066, 0.011, lift=0.004, step=0.012)
    stole = mirror_x("stole_sym", fuse("stole_fused", [raw], voxel=0.004, smooth_it=4, smooth_f=0.5))

    def folds(p, n):
        ax = abs(p.x)
        hang = smooth(1.36, 1.28, p.y) * smooth(0.3, 0.7, n.z)
        d = -0.002 * (gauss((ax - 0.066) / 0.005) + gauss((ax - 0.094) / 0.005)) * hang  # two soft folds down each end
        d -= 0.002 * gauss((p.y - 0.735) / 0.005) * hang  # the hem of each end
        return p + n * d

    finish_garment("stole", stole, folds, 0.6, lambda p: False, lambda p, n: 0.0, rigid=on_shoulders)


def build_apron():
    """a bib apron: bib on the chest, skirt to the knee, a loop round the neck, ties round the waist"""
    reset()
    tree, _ = surface("robe")
    ray = Vector((0.0, 0.0, -1.0))
    rows = []
    for j in range(46):
        y = 1.3 - 0.8 * j / 45
        half = 0.082 + 0.066 * smooth(1.06, 0.9, y)  # the bib is narrow, the skirt wraps the front of the hips
        rows.append([Vector((half * (-1 + 2 * i / 12), y, 0.5)) for i in range(13)])
    panel = sheet_on("panel", tree, rows, ray, 0.011, edge=0.4)
    loop = [(0.072, 1.295, 0.115), (0.095, 1.36, 0.085), (0.114, 1.42, 0.0), (0.068, 1.44, -0.09), (0.0, 1.432, -0.12)]
    neck = band_on("neck", tree, [(-x, y, z) for x, y, z in loop] + loop[::-1][1:], 0.02, 0.009)
    ties = []
    for side in (1, -1):
        ring = [(side * 0.24 * math.sin(a), 1.0, 0.24 * math.cos(a)) for a in [1.0 + 2.2 * k / 14 for k in range(15)]]
        ties.append(band_on(f"tie{side}", tree, ring, 0.02, 0.009))
    apron = mirror_x("apron_sym", fuse("apron_fused", [panel, neck] + ties, voxel=0.0035, smooth_it=4, smooth_f=0.5))

    def folds(p, n):
        ax = abs(p.x)
        skirt = smooth(0.98, 0.8, p.y) * smooth(0.3, 0.7, n.z)
        d = 0.004 * skirt * (gauss((ax - 0.055) / 0.02) - 0.6 * gauss((ax - 0.1) / 0.02))  # the skirt hangs in two soft folds
        d -= 0.002 * gauss((p.y - 0.522) / 0.005) * skirt  # its hem
        d -= 0.0022 * gauss((p.y - 1.0) / 0.007) * smooth(0.3, 0.7, n.z) * smooth(0.16, 0.12, ax)  # where the ties pull it in
        return p + n * d

    finish_garment("apron", apron, folds, 0.5, lambda p: False, lambda p, n: 0.0, rigid=on_shoulders,
                   rim=lambda p: 1.0 - 0.8 * smooth(0.92, 0.78, p.y) * smooth(0.1, 0.045, abs(p.x)))


BUILDERS = {"cap": build_cap, "shoe": build_shoe, "fist": build_fist, "backpack": build_backpack, "hood": build_hood, "hoodie": build_hoodie,
            "tee": build_tee, "coat": lambda: build_coat(long_skirt=True), "trousers": build_trousers,
            "shirtlong": lambda: build_tee("shirtlong", long=True),
            "jacket": lambda: build_coat("jacket", hem=0.79, skirt=(0.93, 0.82), flute=0.003, vent=None, skirt_rim=1.0),
            "robe": lambda: build_coat("robe", hem=None, skirt=(0.95, 0.4), flute=0.007, vent=(0.5, 0.42), ratio=0.3, skirt_rim=0.15, long_skirt=True),
            "suit": lambda: build_coat("suit", hem=0.79, skirt=(0.93, 0.82), flute=0.003, vent=None, skirt_rim=1.0, suit=True),
            "dress": lambda: build_coat("dress", hem=None, hem_ankle=0.29, skirt=(0.95, 0.5), flute=0.0075, vent=None, ratio=0.3, skirt_rim=0.15, dress=True, long_skirt=True),
            "coverall": build_coverall,
            "pack_cube": build_pack_cube, "pack_tank": build_pack_tank, "pack_tube": build_pack_tube, "scarf": build_scarf,
            "scarf_hoodie": lambda: build_scarf("scarf_hoodie", base="hoodie", rc0=0.126, ry=1.44, reach=(0.2, 0.175)),
            "lanyard": build_lanyard, "towel": build_towel, "stole": build_stole, "apron": build_apron}
BUILDERS.update({asset: (lambda asset=asset: build_hand_shape(asset)) for asset in HAND_SHAPES})
BUILDERS.update({asset: (lambda asset=asset: build_claw_shape(asset)) for asset in CLAW_SHAPES})
for name, build in BUILDERS.items():
    if not ONLY or name in ONLY:
        build()
print("[ASSET] done ->", OUT)
