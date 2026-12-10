import * as THREE from "./assets/vendor/three.module.min.js";

var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var fine = window.matchMedia("(pointer: fine)").matches;

// mobile menu
var btn = document.querySelector(".menu-btn");
var nav = document.querySelector(".top nav");
btn.addEventListener("click", function () {
  var open = nav.classList.toggle("open");
  btn.setAttribute("aria-expanded", open);
});
nav.addEventListener("click", function () {
  nav.classList.remove("open");
  btn.setAttribute("aria-expanded", false);
});

// headline words come in one after another
document.querySelectorAll(".split span").forEach(function (w, i) {
  w.style.animationDelay = 0.15 + i * 0.07 + "s";
});

// things fade up as they scroll into view
var items = document.querySelectorAll(".card, .timeline li, .skills > div, .about-grid > *, .block-head");
items.forEach(function (el, i) {
  el.classList.add("reveal");
  el.style.setProperty("--d", (i % 3) * 0.08 + "s");
});
var io = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  });
}, { threshold: 0.1 });
items.forEach(function (el) { io.observe(el); });

// counters in the hero
document.querySelectorAll("[data-count]").forEach(function (el) {
  var end = +el.dataset.count, suffix = el.dataset.suffix || "";
  if (reduce) { el.textContent = end + suffix; return; }
  var start = null;
  function step(t) {
    if (!start) start = t;
    var p = Math.min((t - start) / 1400, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  setTimeout(function () { requestAnimationFrame(step); }, 700);
});

// scroll progress bar and active menu link
var bar = document.getElementById("progress");
var links = document.querySelectorAll(".top nav a");
var sections = Array.prototype.map.call(links, function (a) { return document.querySelector(a.getAttribute("href")); });
function onScroll() {
  var h = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
  var y = scrollY + 140;
  sections.forEach(function (s, i) {
    if (s && s.offsetTop <= y && s.offsetTop + s.offsetHeight > y) {
      links.forEach(function (l) { l.classList.remove("active"); });
      links[i].classList.add("active");
    }
  });
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// soft light that follows the pointer
var glow = document.getElementById("glow");
if (fine && !reduce) {
  addEventListener("pointermove", function (e) {
    glow.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
  }, { passive: true });
}

// portrait tilts toward the pointer
var tilt = document.getElementById("tilt");
var stage = tilt.parentElement;
if (fine && !reduce) {
  stage.addEventListener("pointermove", function (e) {
    var r = stage.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    tilt.classList.add("active");
    tilt.style.transform = "rotateY(" + x * 22 + "deg) rotateX(" + -y * 18 + "deg)";
    tilt.style.setProperty("--gx", (x + 0.5) * 100 + "%");
    tilt.style.setProperty("--gy", (y + 0.5) * 100 + "%");
  });
  stage.addEventListener("pointerleave", function () {
    tilt.classList.remove("active");
    tilt.style.transform = "";
  });
}

// project cards: light spot follows the pointer, slight tilt
if (fine && !reduce) {
  document.querySelectorAll(".card").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--mx", x * 100 + "%");
      c.style.setProperty("--my", y * 100 + "%");
      c.style.transform = "rotateY(" + (x - 0.5) * 5 + "deg) rotateX(" + (0.5 - y) * 5 + "deg) translateY(-4px)";
    });
    c.addEventListener("pointerleave", function () { c.style.transform = ""; });
  });
}

// 3D network behind the hero: a sphere of connected nodes, like integrations
var canvas = document.getElementById("net");
function startNetwork() {
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (err) {
    return; // no WebGL, the page still works without it
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 7;

  var group = new THREE.Group();
  scene.add(group);

  var N = 170;
  var pts = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var rad = Math.sqrt(1 - y * y);
    var th = golden * i;
    var jitter = 1 + (Math.sin(i * 12.9898) * 0.5) * 0.18;
    pts.push(new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad).multiplyScalar(2.5 * jitter));
  }

  // round soft dot instead of the default square
  var dc = document.createElement("canvas");
  dc.width = dc.height = 64;
  var dx = dc.getContext("2d");
  var gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.9)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  dx.fillStyle = gr;
  dx.fillRect(0, 0, 64, 64);
  var sprite = new THREE.CanvasTexture(dc);

  var pos = new Float32Array(N * 3);
  var col = new Float32Array(N * 3);
  var a = new THREE.Color("#ff8a5b"), b = new THREE.Color("#5eead4");
  pts.forEach(function (p, i) {
    pos.set([p.x, p.y, p.z], i * 3);
    var c = a.clone().lerp(b, (p.y / 2.9 + 1) / 2);
    col.set([c.r, c.g, c.b], i * 3);
  });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  var dots = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, map: sprite, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(dots);

  var seg = [];
  for (var i = 0; i < N; i++) {
    for (var j = i + 1; j < N; j++) {
      if (pts[i].distanceTo(pts[j]) < 1.05) seg.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
    }
  }
  var lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seg), 3));
  var lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x7fa6c9, transparent: true, opacity: 0.22, depthWrite: false }));
  group.add(lines);

  // a few bright pulses travelling along the network
  var pulseCount = 14;
  var pulseGeo = new THREE.BufferGeometry();
  var pulsePos = new Float32Array(pulseCount * 3);
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
  var pulses = new THREE.Points(pulseGeo, new THREE.PointsMaterial({ size: 0.3, map: sprite, color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(pulses);
  var segCount = seg.length / 6;
  var runners = [];
  for (var k = 0; k < pulseCount; k++) runners.push({ s: Math.floor(Math.random() * segCount), t: Math.random(), v: 0.004 + Math.random() * 0.006 });

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  var mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener("pointermove", function (e) {
    mx = (e.clientX / innerWidth - 0.5) * 2;
    my = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  var visible = true;
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(canvas);

  function draw() {
    tx += (mx - tx) * 0.04;
    ty += (my - ty) * 0.04;
    group.rotation.y += 0.0022;
    group.rotation.x = ty * 0.25;
    group.position.x = tx * 0.35;

    runners.forEach(function (r, i) {
      r.t += r.v;
      if (r.t >= 1) { r.t = 0; r.s = Math.floor(Math.random() * segCount); }
      var o = r.s * 6;
      pulsePos[i * 3] = seg[o] + (seg[o + 3] - seg[o]) * r.t;
      pulsePos[i * 3 + 1] = seg[o + 1] + (seg[o + 4] - seg[o + 1]) * r.t;
      pulsePos[i * 3 + 2] = seg[o + 2] + (seg[o + 5] - seg[o + 2]) * r.t;
    });
    pulseGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  if (reduce) { draw(); return; }
  (function loop() {
    requestAnimationFrame(loop);
    if (visible && !document.hidden) draw();
  })();
}
startNetwork();
