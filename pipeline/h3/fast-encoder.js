// Evaluated once per mounted scene. Only the encoder and frame counters reset at a block boundary.
({ width, height, drawBar }) => {
  const W = width || 1920, H = height || 1080;
  const PW = W >> 2, PH = (H * 3) >> 1; // 480x1620 RGBA = I420 planar buffer (1.5 bytes/px)
  document.addEventListener("webglcontextlost", () => { throw new Error("H3 scene context lost"); }, true);
  const off = document.createElement("canvas");
  off.width = PW;
  off.height = PH;
  const gl = off.getContext("webgl2", { antialias: false, depth: false, stencil: false });
  if (!gl) throw new Error("WebGL2 unavailable for fast I420 packer");

  const vs = `#version 300 es
  in vec2 aPos;
  void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const fs = `#version 300 es
  precision highp float;
  uniform sampler2D uTex0;
  uniform sampler2D uTex1;
  uniform int uHasShow;
  uniform float uBlack;
  uniform float uFlipY;
  out vec4 oCol;

  float rgb2y(vec3 c) { return (16.0 + 46.5594 * c.r + 156.6288 * c.g + 15.8118 * c.b) / 255.0; }
  float rgb2u(vec3 c) { return (128.0 - 25.6644 * c.r - 86.3356 * c.g + 112.0 * c.b) / 255.0; }
  float rgb2v(vec3 c) { return (128.0 + 112.0 * c.r - 101.7303 * c.g - 10.2697 * c.b) / 255.0; }

  vec3 sampAt(vec2 uv) {
    vec3 c = texture(uTex0, uv).rgb;
    if (uHasShow == 1) {
      vec4 ov = texture(uTex1, uv);
      // 2D canvas uploads as premultiplied RGB; clamp avoids >1 overshoot
      c = clamp(c * (1.0 - ov.a) + ov.rgb, 0.0, 1.0);
    }
    return c * (1.0 - uBlack);
  }

  vec3 samp(float x, float y) {
    float ty = uFlipY > 0.5 ? (1.0 - (y + 0.5) / 1080.0) : ((y + 0.5) / 1080.0);
    return sampAt(vec2((x + 0.5) / 1920.0, ty));
  }

  vec3 samp2x2(float x, float y) {
    float ty = uFlipY > 0.5 ? (1.0 - (y + 1.0) / 1080.0) : ((y + 1.0) / 1080.0);
    return sampAt(vec2((x + 1.0) / 1920.0, ty));
  }

  void main() {
    float px = floor(gl_FragCoord.x);
    float r = floor(gl_FragCoord.y);
    if (r < 1080.0) {
      float x0 = px * 4.0;
      oCol = vec4(
        rgb2y(samp(x0, r)),
        rgb2y(samp(x0 + 1.0, r)),
        rgb2y(samp(x0 + 2.0, r)),
        rgb2y(samp(x0 + 3.0, r))
      );
    } else if (r < 1350.0) {
      float k = (r - 1080.0) * ${PW}.0 + px;
      float uIdx = k * 4.0;
      float uy = floor(uIdx / 960.0);
      float ux0 = uIdx - uy * 960.0;
      oCol = vec4(
        rgb2u(samp2x2(ux0 * 2.0, uy * 2.0)),
        rgb2u(samp2x2((ux0 + 1.0) * 2.0, uy * 2.0)),
        rgb2u(samp2x2((ux0 + 2.0) * 2.0, uy * 2.0)),
        rgb2u(samp2x2((ux0 + 3.0) * 2.0, uy * 2.0))
      );
    } else {
      float k = (r - 1350.0) * ${PW}.0 + px;
      float vIdx = k * 4.0;
      float vy = floor(vIdx / 960.0);
      float vx0 = vIdx - vy * 960.0;
      oCol = vec4(
        rgb2v(samp2x2(vx0 * 2.0, vy * 2.0)),
        rgb2v(samp2x2((vx0 + 1.0) * 2.0, vy * 2.0)),
        rgb2v(samp2x2((vx0 + 2.0) * 2.0, vy * 2.0)),
        rgb2v(samp2x2((vx0 + 3.0) * 2.0, vy * 2.0))
      );
    }
  }`;

  const mkShader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, mkShader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, mkShader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const mkTex = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const tex0 = mkTex(0);
  const tex1 = mkTex(1);
  gl.uniform1i(gl.getUniformLocation(prog, "uTex0"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uTex1"), 1);
  const uHasShowLoc = gl.getUniformLocation(prog, "uHasShow");
  const uBlackLoc = gl.getUniformLocation(prog, "uBlack");
  const uFlipYLoc = gl.getUniformLocation(prog, "uFlipY");

  const BYTES = PW * PH * 4;
  const pbos = [gl.createBuffer(), gl.createBuffer()];
  for (const pb of pbos) {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, BYTES, gl.STREAM_READ);
  }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  const yuvBuf = new Uint8Array(BYTES);

  window.__h3FastInit = async ({ f0, fps, bitrate }) => {
    const cfg = {
      codec: "avc1.640028",
      width: W,
      height: H,
      bitrate: bitrate || 25000000,
      framerate: fps || 30,
      hardwareAcceleration: "prefer-hardware",
      avc: { format: "annexb" },
    };
    const sup = await VideoEncoder.isConfigSupported(cfg);
    if (!sup.supported) throw new Error("WebCodecs avc1.640028 not supported");

    const pending = [];
    let encError = null;
    const enc = new VideoEncoder({
      output: (chunk) => {
        const u8 = new Uint8Array(chunk.byteLength);
        chunk.copyTo(u8);
        pending.push(u8);
      },
      error: (e) => { encError = e; },
    });
    enc.configure(cfg);

    const flushToHost = async (force = false) => {
      if (encError) throw encError;
      const total = pending.reduce((a, b) => a + b.length, 0);
      if (!total || (!force && total < 262144)) return;
      const merged = new Uint8Array(total);
      let off = 0;
      for (const c of pending) { merged.set(c, off); off += c.length; }
      pending.length = 0;
      let bin = "";
      const STEP = 0x8000;
      for (let i = 0; i < merged.length; i += STEP) {
        bin += String.fromCharCode.apply(null, merged.subarray(i, i + STEP));
      }
      await window.__h3WriteChunk(btoa(bin));
    };

    const mainEl = document.getElementById("main");
    const showCanvas = document.getElementById("show-canvas");
    const blackEl = document.getElementById("black");
    const fadeInEl = document.getElementById("fade-in-fill");
    const fadeOutEl = document.getElementById("fade-out-fill");
    const fadeInClip = document.getElementById("fade-in-clip");
    const fadeOutClip = document.getElementById("fade-out-clip");
    const singleCanvas = document.getElementById("h3-canvas");
    const multiCanvases = Array.from(document.querySelectorAll("canvas.h3-canvas"));

    // Overlay DOM elements inside #main that cannot be captured from WebGL+showCanvas alone
    const SKIP_IDS = new Set(["show-clip", "black-clip", "fade-in-clip", "fade-out-clip", "stage-clip"]);
    const domOverlayEls = Array.from(mainEl ? mainEl.children : []).filter((el) => {
      if (el.tagName !== "DIV") return false;
      if (SKIP_IDS.has(el.id)) return false;
      if (el.id && el.id.startsWith("clip-")) return false;
      return true;
    });

    const activeWebglCanvas = () => {
      if (singleCanvas) return singleCanvas;
      for (const cv of multiCanvases) {
        if (cv.style.visibility === "visible") return cv;
      }
      return null;
    };

    const domOverlayMode = (t) => {
      const looks = document.querySelectorAll(".h3-look");
      for (const lk of looks) {
        if (lk.style.display !== "none") return { full: true };
      }
      const visible = domOverlayEls.filter((el) => el.style.visibility === "visible");
      if (!visible.length) return null;
      // The photo is only the first child. Cropping to it discards the paper,
      // the scores and the stamp, then leaves black after the last scene.
      if (visible.some((el) => el.classList.contains("score"))) return { full: true };
      if (drawBar && visible.length === 1 && !showCanvas?._h3ShowDirty && !currentBlack(t) && activeWebglCanvas()) {
        const bar = drawBar(visible[0]);
        if (bar) return { bar };
      }
      let minX = W, minY = H, maxX = 0, maxY = 0, any = false;
      for (const el of visible) {
        let target = el;
        const er = el.getBoundingClientRect();
        if (er.width >= W - 2 && er.height >= H - 2 && el.firstElementChild) {
          target = el.firstElementChild;
        }
        const r = target.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        any = true;
        minX = Math.min(minX, r.left - 18);
        minY = Math.min(minY, r.top - 18);
        maxX = Math.max(maxX, r.right + 22);
        maxY = Math.max(maxY, r.bottom + 22);
      }
      if (!any) return null;
      const x0 = Math.max(0, Math.floor(minX) & ~1);
      const y0 = Math.max(0, Math.floor(minY) & ~1);
      const x1 = Math.min(W, (Math.ceil(maxX) + 1) & ~1);
      const y1 = Math.min(H, (Math.ceil(maxY) + 1) & ~1);
      const cw = x1 - x0, ch = y1 - y0;
      if (cw <= 0 || ch <= 0 || cw * ch > W * H * 0.35 || currentBlack(t) > 0.001 || (showCanvas && showCanvas._h3ShowDirty)) {
        return { full: true };
      }
      return { full: false, clip: { x: x0, y: y0, width: cw, height: ch, scale: 1 } };
    };

    const currentBlack = (t) => {
      if (blackEl) return Math.max(0, Math.min(1, parseFloat(blackEl.style.opacity || "0") || 0));
      let b = 0;
      if (fadeInEl && fadeInClip) {
        const s = parseFloat(fadeInClip.dataset.start || "0"), d = parseFloat(fadeInClip.dataset.duration || "0");
        if (t >= s - 1e-4 && t < s + d - 1e-4) b = Math.max(b, parseFloat(fadeInEl.style.opacity || "0") || 0);
      }
      if (fadeOutEl && fadeOutClip) {
        const s = parseFloat(fadeOutClip.dataset.start || "0"), d = parseFloat(fadeOutClip.dataset.duration || "0");
        if (t >= s - 1e-4 && t < s + d - 1e-4) b = Math.max(b, parseFloat(fadeOutEl.style.opacity || "0") || 0);
      }
      return Math.max(0, Math.min(1, b));
    };

    let pboIdx = 0;
    let queued = false;
    let queuedFrame = -1;
    let domFrames = 0;
    let barFrames = 0;
    let gpuFrames = 0;
    let gpuMs = 0;
    let domEncMs = 0;
    const frameDurUs = Math.round(1000000 / fps);

    const encodePbo = async () => {
      if (gl.isContextLost()) throw new Error("WebGL packer context lost");
      if (!queued) return;
      const readIdx = 1 - pboIdx;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbos[readIdx]);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, yuvBuf);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const localIdx = queuedFrame - f0;
      const vf = new VideoFrame(yuvBuf, {
        format: "I420",
        codedWidth: W,
        codedHeight: H,
        timestamp: localIdx * frameDurUs,
        duration: frameDurUs,
        colorSpace: { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false },
      });
      enc.encode(vf, { keyFrame: localIdx % fps === 0 });
      vf.close();
      queued = false;
      if (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
      await flushToHost(false);
    };

    const packSource = (src0, overlay, black, flipY, frameIdx) => {
      gl.viewport(0, 0, PW, PH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex0);
      if (src0) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src0);
      if (overlay) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tex1);
        // Preserve the existing show canvas upload. Only the isolated bar needs premultiplication.
        if (overlay !== showCanvas) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, overlay);
        if (overlay !== showCanvas) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      gl.uniform1i(uHasShowLoc, overlay ? 1 : 0);
      gl.uniform1f(uBlackLoc, src0 ? black : 1.0);
      gl.uniform1f(uFlipYLoc, flipY ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbos[pboIdx]);
      gl.readPixels(0, 0, PW, PH, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      pboIdx = 1 - pboIdx;
      queued = true;
      queuedFrame = frameIdx;
    };

    window.__h3RunBatch = async (startF, endF) => {
      const tb = performance.now();
      for (let i = startF; i < endF; i++) {
        const t = i / fps;
        window.dispatchEvent(new CustomEvent("hf-seek", { detail: { time: t } }));
        const dom = domOverlayMode(t);
        if (dom && !dom.bar) {
          await encodePbo();
          domFrames++;
          gpuMs += performance.now() - tb;
          return { done: false, domFrame: i, clip: dom.full ? null : dom.clip };
        }
        const cv = activeWebglCanvas();
        const black = cv ? currentBlack(t) : 1.0;
        const overlay = dom?.bar ?? (showCanvas?._h3ShowDirty ? showCanvas : null);
        if (dom?.bar) barFrames++;
        await encodePbo();
        packSource(cv, overlay, black, false, i);
        gpuFrames++;
      }
      gpuMs += performance.now() - tb;
      return { done: true };
    };

    window.__h3SubmitDomPng = async (b64, frameIdx, clip = null) => {
      const td = performance.now();
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const bmp = await createImageBitmap(new Blob([arr], { type: "image/png" }));
      await encodePbo();
      if (clip) {
        const cv = activeWebglCanvas();
        gl.viewport(0, 0, PW, PH);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex0);
        if (cv) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, clip.x, clip.y, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        gl.uniform1i(uHasShowLoc, 0);
        gl.uniform1f(uBlackLoc, 0.0);
        gl.uniform1f(uFlipYLoc, 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbos[pboIdx]);
        gl.readPixels(0, 0, PW, PH, gl.RGBA, gl.UNSIGNED_BYTE, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        pboIdx = 1 - pboIdx;
        queued = true;
        queuedFrame = frameIdx;
      } else {
        packSource(bmp, null, 0.0, false, frameIdx);
      }
      bmp.close();
      domEncMs += performance.now() - td;
    };

    window.__h3FastFinish = async () => {
      await encodePbo();
      await enc.flush();
      await flushToHost(true);
      enc.close();
      return { gpuFrames, domFrames, barFrames, gpuMs: Math.round(gpuMs), domEncMs: Math.round(domEncMs) };
    };
  };
};
