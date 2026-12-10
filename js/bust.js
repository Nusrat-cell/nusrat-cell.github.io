// Hero scene: a real 3D relief of the portrait (displaced mesh, lit per pixel)
// inside a slowly turning network of connected nodes.
import * as THREE from "../assets/vendor/three.module.min.js";

var VERT = [
  "uniform sampler2D map;",
  "varying vec2 vUv;",
  "varying vec3 vPos;",
  "varying float vDepth;",
  "float soft(float a, float b) { return log(exp(6.0 * a) + exp(6.0 * b)) / 6.0; }",
  "void main() {",
  "  vUv = uv;",
  "  vec2 p = vec2(uv.x, 1.0 - uv.y);",
  // head and hair
  "  vec2 h = (p - vec2(0.5, 0.40)) / vec2(0.30, 0.31);",
  "  float zh = 0.50 * sqrt(max(0.0, 1.0 - dot(h, h)));",
  // neck and shoulders
  "  vec2 s = (p - vec2(0.5, 1.02)) / vec2(0.62, 0.50);",
  "  float zs = 0.26 * sqrt(max(0.0, 1.0 - dot(s, s)));",
  "  float zn = 0.20 * smoothstep(0.30, 0.0, abs(p.x - 0.5)) * smoothstep(0.52, 0.66, p.y);",
  "  float z = soft(soft(zh, zs), zn);",
  // nose and brow bump, and fine relief from the photo's own light and shadow
  "  z += 0.07 * exp(-dot((p - vec2(0.5, 0.45)) * vec2(7.0, 6.0), (p - vec2(0.5, 0.45)) * vec2(7.0, 6.0)));",
  "  float lum = dot(textureLod(map, uv, 3.0).rgb, vec3(0.299, 0.587, 0.114));",
  "  z += (lum - 0.5) * 0.045 * smoothstep(0.0, 0.1, z);",
  "  vDepth = z;",
  "  vec3 pos = vec3(position.xy, z);",
  "  vec4 mv = modelViewMatrix * vec4(pos, 1.0);",
  "  vPos = mv.xyz;",
  "  gl_Position = projectionMatrix * mv;",
  "}"
].join("\n");

var FRAG = [
  "uniform sampler2D map;",
  "uniform vec3 uLight;",
  "uniform vec3 uRim;",
  "uniform vec3 uBg;",
  "varying vec2 vUv;",
  "varying vec3 vPos;",
  "varying float vDepth;",
  "void main() {",
  "  vec2 p = vec2(vUv.x, 1.0 - vUv.y);",
  "  vec3 tex = texture2D(map, vUv).rgb;",
  // silhouette: a core that is always kept, and a wider ring where the grey studio backdrop is keyed out
  "  vec2 hc = (p - vec2(0.5, 0.40)) / vec2(0.285, 0.30);",
  "  vec2 hr = (p - vec2(0.5, 0.40)) / vec2(0.40, 0.40);",
  "  vec2 sc = (p - vec2(0.5, 1.02)) / vec2(0.56, 0.46);",
  "  vec2 sr = (p - vec2(0.5, 1.02)) / vec2(0.66, 0.54);",
  "  float core = max(1.0 - smoothstep(0.82, 1.0, length(hc)), 1.0 - smoothstep(0.86, 1.0, length(sc)));",
  "  float ring = max(1.0 - smoothstep(0.9, 1.0, length(hr)), 1.0 - smoothstep(0.92, 1.0, length(sr)));",
  "  float d = distance(tex, uBg);",
  "  float key = smoothstep(0.07, 0.16, d);",
  "  float alpha = max(core, ring * key) * (1.0 - smoothstep(0.84, 0.97, p.y));",
  "  if (alpha < 0.02) discard;",
  // normal from the surface itself
  "  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));",
  "  if (n.z < 0.0) n = -n;",
  "  vec3 l = normalize(uLight);",
  "  float diff = max(dot(n, l), 0.0);",
  "  float wrap = clamp(dot(n, l) * 0.5 + 0.5, 0.0, 1.0);",
  "  vec3 v = normalize(-vPos);",
  "  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);",
  "  vec3 col = tex * (0.50 + 0.38 * diff + 0.32 * wrap) + uRim * rim * 0.55;",
  "  float spec = pow(max(dot(reflect(-l, n), v), 0.0), 40.0) * 0.10;",
  "  col += vec3(spec);",
  "  gl_FragColor = vec4(col, alpha);",
  "  #include <colorspace_fragment>",
  "}"
].join("\n");

export function startHero(canvas, opts) {
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (e) {
    return false;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  // ---- network sphere ----
  var net = new THREE.Group();
  scene.add(net);
  var N = 150, R = 2.9, pts = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var rad = Math.sqrt(1 - y * y);
    var th = golden * i;
    var j = 1 + Math.sin(i * 12.9898) * 0.09;
    pts.push(new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).multiplyScalar(R * j));
  }
  var dc = document.createElement("canvas");
  dc.width = dc.height = 64;
  var dx = dc.getContext("2d");
  var gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.4, "rgba(255,255,255,0.9)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  dx.fillStyle = gr; dx.fillRect(0, 0, 64, 64);
  var sprite = new THREE.CanvasTexture(dc);

  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  pts.forEach(function (p, i) { pos.set([p.x, p.y, p.z], i * 3); });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  var dotMat = new THREE.PointsMaterial({ size: 0.15, map: sprite, vertexColors: true, transparent: true, depthWrite: false });
  net.add(new THREE.Points(geo, dotMat));

  var seg = [];
  for (var a = 0; a < N; a++) for (var b = a + 1; b < N; b++) {
    if (pts[a].distanceTo(pts[b]) < 1.15) seg.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
  }
  var lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
  var lineMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false });
  net.add(new THREE.LineSegments(lg, lineMat));

  var pc = 16, pg = new THREE.BufferGeometry(), pp = new Float32Array(pc * 3);
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  var pulseMat = new THREE.PointsMaterial({ size: 0.28, map: sprite, transparent: true, depthWrite: false });
  net.add(new THREE.Points(pg, pulseMat));
  var segCount = seg.length / 6, runners = [];
  for (var k = 0; k < pc; k++) runners.push({ s: Math.floor(Math.random() * segCount), t: Math.random(), v: 0.004 + Math.random() * 0.006 });

  // ---- the portrait relief ----
  var bust = new THREE.Group();
  scene.add(bust);
  var uniforms = {
    map: { value: null },
    uLight: { value: new THREE.Vector3(0.4, 0.5, 1) },
    uRim: { value: new THREE.Color(0xffffff) },
    uBg: { value: new THREE.Color(168 / 255, 173 / 255, 167 / 255) }
  };
  // the keyed colour is compared in the same space as the texture lookup, so keep it raw
  var mat = new THREE.ShaderMaterial({ uniforms: uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide });
  var plane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0, 200, 250), mat);
  plane.position.y = -0.05;
  bust.add(plane);

  // soft shadow on the "floor" under the bust
  var sc = document.createElement("canvas"); sc.width = sc.height = 128;
  var sx = sc.getContext("2d");
  var sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
  sg.addColorStop(0, "rgba(0,0,0,0.35)"); sg.addColorStop(1, "rgba(0,0,0,0)");
  sx.fillStyle = sg; sx.fillRect(0, 0, 128, 128);
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.position.set(0, -1.6, -0.2);
  scene.add(shadow);

  new THREE.TextureLoader().load(opts.photo, function (tex) {
    tex.colorSpace = THREE.NoColorSpace; // sample raw values, convert on output
    tex.anisotropy = 4;
    uniforms.map.value = tex;
    canvas.classList.add("ready");
  });

  // ---- theme colours ----
  function applyTheme() {
    var cs = getComputedStyle(document.documentElement);
    var accent = new THREE.Color(cs.getPropertyValue("--accent").trim());
    var accent2 = new THREE.Color(cs.getPropertyValue("--accent2").trim());
    var dark = document.documentElement.dataset.theme === "night";
    for (var i = 0; i < N; i++) {
      var c = accent.clone().lerp(accent2, (pts[i].y / R + 1) / 2);
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.attributes.color.needsUpdate = true;
    var nb = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    dotMat.blending = nb; pulseMat.blending = nb;
    dotMat.opacity = dark ? 0.95 : 0.75;
    pulseMat.color.set(dark ? 0xffffff : accent.getHex());
    lineMat.color.copy(dark ? new THREE.Color(0x7fa6c9) : accent);
    lineMat.opacity = dark ? 0.22 : 0.2;
    uniforms.uRim.value.copy(accent2);
    dotMat.needsUpdate = pulseMat.needsUpdate = lineMat.needsUpdate = true;
  }
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    var s = Math.min(1, (w / h) / 0.95);
    var base = w / h < 0.9 ? 0.78 : 1;
    net.scale.setScalar(base * (s < 1 ? 0.9 : 1));
    bust.scale.setScalar(base);
    shadow.scale.setScalar(base);
  }
  resize();
  addEventListener("resize", resize);

  var mx = 0, my = 0, rx = 0, ry = 0;
  addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
  }, { passive: true });

  var visible = true;
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(canvas);

  var t0 = performance.now();
  function draw() {
    var t = (performance.now() - t0) / 1000;
    rx += (my * 0.22 - rx) * 0.06;
    ry += (mx * 0.55 - ry) * 0.06;
    var sway = opts.reduce ? 0 : Math.sin(t * 0.7) * 0.16;
    bust.rotation.y = ry + sway;
    bust.rotation.x = rx;
    bust.position.y = opts.reduce ? 0 : Math.sin(t * 1.1) * 0.05;
    uniforms.uLight.value.set(-mx * 1.4 + 0.4, -my * 1.2 + 0.7, 1.0);

    net.rotation.y += 0.0018;
    net.rotation.x = rx * 0.5;
    runners.forEach(function (r, i) {
      r.t += r.v;
      if (r.t >= 1) { r.t = 0; r.s = Math.floor(Math.random() * segCount); }
      var o = r.s * 6;
      pp[i * 3] = seg[o] + (seg[o + 3] - seg[o]) * r.t;
      pp[i * 3 + 1] = seg[o + 1] + (seg[o + 4] - seg[o + 1]) * r.t;
      pp[i * 3 + 2] = seg[o + 2] + (seg[o + 5] - seg[o + 2]) * r.t;
    });
    pg.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  if (opts.reduce) { setTimeout(draw, 300); setTimeout(draw, 900); return true; }
  (function loop() {
    requestAnimationFrame(loop);
    if (visible && !document.hidden) draw();
  })();
  return true;
}
