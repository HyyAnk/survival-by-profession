// Film's existing Phong pass receives albedo, relief and specular changes together.
// Distance filtering keeps grout and scratches from shimmering on a moving camera.
export const layerInputs = /* glsl */ `
  varying vec3 vFinishPos;
  varying vec3 vFinishNormal;
  varying vec2 vFinishUV;
  uniform sampler2D uGrain;
  uniform vec4 uAge;
  uniform vec4 uFace, uBack, uLimits;
  uniform vec4 uMarks[4], uWater[4];
  #ifdef H3_INGRESS
    uniform vec4 uWindows[4];
    uniform float uIngress;
  #endif
  float tileValue(vec2 cell) {
    vec3 p = fract(vec3(cell.xyx) * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
`;

export const layerColor = /* glsl */ `
  vec2 coord = vFinishUV;
  vec4 room = uFace;
  float groundEdge = 0., threshold = 0., seep = 0., rain = 0., sill = 0.;
  #ifdef H3_FLOOR
    coord = vFinishPos.xz;
    vec2 edge = min(coord - uLimits.xy, uLimits.zw - coord);
    groundEdge = 1. - smoothstep(.02, .56, min(edge.x, edge.y));
    for (int i=0; i<4; i++) {
      vec4 door = uMarks[i], tap = uWater[i];
      threshold = max(threshold, door.w * (1. - smoothstep(.15, 1.2 + door.z*.45, distance(coord,door.xy))));
      float spread = 1. - smoothstep(.05, .05 + max(.01, tap.z) * 1.48, distance(coord,tap.xy));
      seep = max(seep,spread * tap.w);
      #ifdef H3_INGRESS
        vec4 opening = uWindows[i];
        float splash = 1. - smoothstep(.05, .05 + max(.01, opening.z) * 1.48, distance(coord,opening.xy));
        rain = max(rain, splash * opening.w * uIngress);
      #endif
    }
  #elif defined(H3_WALL)
    bool alongX = abs(vFinishNormal.z) > abs(vFinishNormal.x);
    float outward = alongX ? vFinishNormal.z : vFinishNormal.x;
    room = outward < 0. ? uBack : uFace;
    coord = vec2(alongX ? vFinishPos.x : vFinishPos.z, vFinishPos.y - room.w);
    groundEdge = 1. - smoothstep(.06, .82, coord.y);
    for (int i=0; i<4; i++) {
      vec4 win = uMarks[i];
      float d = abs(coord.x - (alongX ? win.x : win.y));
      float drop = win.w - vFinishPos.y;
      float below = step(0., drop) * (1. - smoothstep(.02, 1.35, drop));
      float side = 1. - smoothstep(win.z-.09,win.z+.09,d);
      sill = max(sill, below * side * step(.01,win.z));
    }
  #endif
  #ifdef H3_PORCELAIN
    coord = abs(vFinishNormal.y) > .5 ? vFinishPos.xz :
      (abs(vFinishNormal.x) > .5 ? vFinishPos.zy : vFinishPos.xy);
  #endif
  vec2 uvF = coord + uAge.zw;
  vec4 broad = texture2D(uGrain, uvF * .237);
  vec4 grain = texture2D(uGrain, uvF * 1.39);
  vec4 streak = texture2D(uGrain, uvF * vec2(2.17, .146));
  float patchiness = dot(broad.rgb,vec3(.52,.31,.17)) + (grain.g-.5)*.22;
  float detail = 1. - smoothstep(.008, .048, max(fwidth(coord.x), fwidth(coord.y)));
  float age = uAge.x, moisture = uAge.y;
  float heightF = .0008 * grain.b + .0004 * grain.a;
  float gloss = 1., shine = 1., wetF = 0.;
  vec3 tint = vec3(1.);
  #if defined(H3_WALL) || defined(H3_FLOOR)
    float tile = room.x;
    #ifdef H3_WALL
      tile *= 1. - smoothstep(1.597,1.603,coord.y);
    #endif
    #if defined(H3_WOOD) || defined(H3_BRICK) || defined(H3_LINO)
      tile = 0.;
    #endif
    float pore = smoothstep(.63, .9, grain.b*.56+grain.a*.44);
    tint *= 1. + (patchiness-.5)*.20 + (grain.a-.5)*.075 - .13*pore;
    float joint = 0.;
    #ifdef H3_TILE
    vec2 grid = coord / .20;
    #ifdef H3_FLOOR
      grid = coord / .32;
    #endif
    vec2 footprint = max(fwidth(grid), vec2(.0001));
    vec2 lip = (.5 - abs(fract(grid) - .5));
    vec2 inset = smoothstep(vec2(.009) - footprint*.52, vec2(.018) + footprint*.52, lip);
    float fade = 1. - smoothstep(.07,.34,max(footprint.x,footprint.y));
    joint = (1. - inset.x * inset.y) * fade * tile;
    float tone = tileValue(floor(grid) + floor(uAge.zw * 10.));
    #ifdef H3_WALL
      vec3 glaze = mix(vec3(.48,.76,.69),vec3(.88,.97,.87),tone*.55 + .24);
      float trim = 1. - smoothstep(.017,.023,abs(coord.y-1.52));
      glaze *= mix(vec3(1.),vec3(.25,.48,.49),trim);
    #else
      vec3 glaze = vec3(.92,1.,.94) * (.84 + tone*.24);
    #endif
    tint *= mix(vec3(1.),glaze,tile*fade);
    tint *= 1. - joint * (.45 + age*.24);
    heightF -= .0026*joint;
    #endif
    float deposits = clamp(patchiness + .35*groundEdge + .28*seep + .17*sill,0.,1.);
    float damp = moisture * room.y * smoothstep(.58, .94, deposits);
    float wet = max(rain, seep * moisture) * smoothstep(.28,.61,patchiness);
    wetF = wet * (1. - joint);
    float runoff = sill * (.21 + .79*smoothstep(.37,.82,streak.r*.55+streak.g*.45));
    float dust = age * (.17 + .48*groundEdge + .32*patchiness) * (.42 + .58*grain.r);
    float flakes = age * smoothstep(.71,.86,patchiness*.59+grain.g*.23+grain.a*.18 + .16*groundEdge);
    #ifdef H3_WALL
      float peeling = smoothstep(.67,.81,.52*broad.r+.18*broad.b+.2*grain.g+.10*grain.a+.08*streak.r);
      flakes = max(flakes, peeling * age * (1.-tile) * .74);
    #endif
    float mold = damp * smoothstep(.39,.72,grain.r*.42+broad.b*.35+grain.a*.23);
    tint *= mix(vec3(1.),vec3(.54,.46,.36),dust);
    tint *= mix(vec3(1.),vec3(.45,.33,.19),age*runoff);
    tint *= mix(vec3(1.),vec3(.27,.35,.23),clamp(.48*damp + mold,0.,1.));
    tint *= mix(vec3(1.),vec3(.38,.32,.25),flakes);
    tint *= 1. - wet*.29;
    heightF -= .0018*flakes + .001*pore;
    gloss = mix(.58,2.1,tile) * (1. - .8*joint) * (1. - dust*.5) + wet*4.;
    shine = 1. + tile*1.5 + wet*3.;
    #ifdef H3_FLOOR
      float traffic = age * threshold * (.56 + .44*room.z);
      tint *= 1. - traffic * (.09+.30*grain.r);
      gloss += traffic*.65;
    #endif
  #endif
  #ifdef H3_WOOD
    float fibre = texture2D(uGrain,uvF * vec2(.34,4.7) + broad.r*.059).g;
    tint *= 1. + (fibre-.5)*.36;
    tint *= 1. - age*.33*smoothstep(.66,.83,streak.g*.5+grain.r*.5);
    tint *= mix(vec3(1.),vec3(.72,.58,.43),age*patchiness);
    heightF += .001*fibre;
    gloss *= 1.2 - age*.52;
  #endif
  #ifdef H3_PORCELAIN
    float scaleF = 1. - smoothstep(.02,.33,vFinishPos.y);
    float crust = age * smoothstep(.45,.82,.27*streak.g+.32*grain.g+.41*broad.b + .19*scaleF);
    tint *= mix(vec3(1.),vec3(.53,.43,.29),crust);
    gloss = 1.3 - .85*crust;
    heightF *= .38;
  #endif
  #ifdef H3_STEEL
    float rim = 1. - smoothstep(.01,.08,min(min(coord.x,1.-coord.x),min(coord.y,1.-coord.y)));
    #ifdef H3_LOCAL
      rim = 0.;
    #endif
    float rust = age*smoothstep(.53,.76,patchiness*.70 + grain.b*.30 + rim*.17);
    tint *= mix(vec3(1.),vec3(1.02,.42,.19),rust);
    gloss = (1. - rust*.85) * (.75 + .6*grain.r);
    heightF += rust*.0012;
  #endif
  #ifdef H3_GLASS
    float filmDirt = age * smoothstep(.31,.74,.45*streak.r+.35*streak.g+.2*grain.b);
    diffuseColor.a = min(.94, diffuseColor.a + filmDirt*.26);
    tint *= 1. - filmDirt*.42;
    heightF = 0.;
    gloss = 1. - filmDirt*.68;
  #endif
  diffuseColor.rgb *= tint;
`;

// Derivatives in view space avoid vertex tangents and work on extruded walls.
export const layerNormal = /* glsl */ `
  vec3 dxF = dFdx(-vViewPosition), dyF = dFdy(-vViewPosition);
  vec3 rxF = cross(dyF, normal), ryF = cross(normal, dxF);
  float detF = dot(dxF,rxF);
  vec3 slopeF = (dFdx(heightF)*rxF + dFdy(heightF)*ryF) * sign(detF) / max(abs(detF),1.e-8);
  normal = normalize(normal - detail * clamp(slopeF,vec3(-.22),vec3(.22)));
`;
