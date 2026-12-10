import { initDemos } from "./demos.js";

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
var GH = "https://github.com/Nusrat-cell/";

/* ---------- theme ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $$(".themes button").forEach(function (b) { b.classList.toggle("on", b.dataset.theme === t); });
  try { localStorage.setItem("mood", t); } catch (e) {}
}
var saved = "classic";
try { saved = localStorage.getItem("mood") || "classic"; } catch (e) {}
setTheme(saved);
$$(".themes button").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.dataset.theme); say("Mood: " + b.title + "."); }); });

/* ---------- headline words ---------- */
var h1 = $("h1.split");
if (h1) {
  var idx = 0;
  (function wrap(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); return; }
          var s = document.createElement("span");
          s.textContent = w; s.style.animationDelay = (0.05 * idx++) + "s";
          frag.appendChild(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) wrap(n);
    });
  })(h1);
}

/* ---------- counters ---------- */
function count(el) {
  var to = +el.dataset.count, t0 = performance.now();
  if (reduce) { el.textContent = to; return; }
  (function tick(now) {
    var p = Math.min(1, ((now || performance.now()) - t0) / 1200);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  })();
}
$$("[data-count]").forEach(count);

/* ---------- reveal, progress, active nav ---------- */
$$(".card, .block-head, .lab, .week-card, .panel.on, .weeks, .tabs, .filters").forEach(function (el, i) {
  el.classList.add("reveal"); el.style.setProperty("--d", (i % 4) * 0.07 + "s");
});
var io = new IntersectionObserver(function (es) {
  es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.08 });
$$(".reveal").forEach(function (el) { io.observe(el); });
// safety: never leave content hidden
setTimeout(function () { $$(".reveal").forEach(function (el) { el.classList.add("in"); }); }, 4000);

var bar = $("#progress");
var links = $$("#mainnav a");
var secs = links.map(function (a) { return $(a.getAttribute("href")); });
function onScroll() {
  var h = document.documentElement;
  bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100 + "%";
  var cur = -1;
  secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
  links.forEach(function (a, i) { a.classList.toggle("active", i === cur); });
}
addEventListener("scroll", onScroll, { passive: true }); onScroll();

$(".menu-btn").addEventListener("click", function () {
  var o = $("#mainnav").classList.toggle("open");
  this.setAttribute("aria-expanded", o);
});
links.forEach(function (a) { a.addEventListener("click", function () { $("#mainnav").classList.remove("open"); }); });

/* ---------- card glow + tilt ---------- */
$$(".card").forEach(function (c) {
  c.addEventListener("pointermove", function (e) {
    var r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left) + "px");
    c.style.setProperty("--my", (e.clientY - r.top) + "px");
  });
});

/* ---------- marquee: duplicate for a seamless loop ---------- */
var tr = $(".track");
if (tr) tr.innerHTML += tr.innerHTML;

/* ---------- six weeks ---------- */
var WEEKS = [
  { t: "Handover", p: "The sales team passes on what was promised. I read it before anyone calls the customer, so nothing said in the sale gets lost.", l: ["Read the contract and the notes", "List what was promised and by when", "Name the customer's one real goal"], tool: "Project control pack", repo: "project-control-pack", rag: "Green" },
  { t: "Kick-off", p: "One call with the customer. The goal, who does what, and the date everything is judged against.", l: ["Plan, critical path and risks on one page", "Agree who owns each step on their side", "Book the weekly check-in now"], tool: "Project control pack", repo: "project-control-pack", rag: "Green" },
  { t: "Data in", p: "Their files arrive in their own format. The tool checks them before they touch the system, and tells the customer in plain words what to fix.", l: ["Map columns, units and dates", "Block, fix or note, three clear outcomes", "Send one list of fixes, not twenty emails"], tool: "Air cargo onboarding", repo: "air-cargo-onboarding", rag: "Amber" },
  { t: "Integrations", p: "Their system talks to ours. When it does not, the message says whose side the problem is on and what to check.", l: ["Retry only what can succeed", "Stop on a rejected key and say so", "Give their IT a short checklist"], tool: "Integration hub", repo: "integration-hub", rag: "Amber" },
  { t: "Training", p: "People learn what they will touch on day one, in small groups, by department. Not a two hour tour of every screen.", l: ["Who still needs training, by department", "Groups of 8 with a fixed agenda", "A one page cheat sheet per role"], tool: "Hotel rollout kit", repo: "hotel-rollout-kit", rag: "Green" },
  { t: "Go-live", p: "A calm day. A checklist, a named person on call, and the first answers ready for the questions everyone asks.", l: ["Rota checked against the rest rule", "Support route written down", "First day report sent in the evening"], tool: "Hotel rollout kit", repo: "hotel-rollout-kit", rag: "Green" },
  { t: "Follow-up", p: "Two weeks later I look at what was actually used, not what was promised. The numbers decide what happens next.", l: ["Who is using which feature", "Open requests with an owner and a date", "A short note to the customer and to my own team"], tool: "Governed metrics agent", repo: "batch-kpis", rag: "Green" }
];
function showWeek(i) {
  var w = WEEKS[i];
  $("#week-card").innerHTML =
    '<div><span class="rag"><i></i>Status: ' + w.rag + '</span><h3>Week ' + i + ". " + w.t + "</h3><p>" + w.p + "</p><ul>" +
    w.l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul></div><div class="tool"><small>Backed by</small><a href="' + GH + w.repo + '">' + w.tool + "</a><p style=\"margin:8px 0 0;font-size:14px\">Built and tested. Open the repository to see the code and the README.</p></div>";
  $$(".wk").forEach(function (b) { b.classList.toggle("on", +b.dataset.i === i); });
}
$$(".wk").forEach(function (b) { b.addEventListener("click", function () { showWeek(+b.dataset.i); }); });
showWeek(0);

/* ---------- lab ---------- */
var LAB = [
  ["air-cargo-onboarding", "Air cargo onboarding", "Takes a client's shipment file and maps columns, units and dates. Four messy test files.", "onboard"],
  ["training-compliance-tracker", "Training tracker", "Who is out of date on training, and what to send them.", "onboard"],
  ["helpdesk-toolkit", "Helpdesk toolkit", "First line IT support with priorities and response targets.", "ops"],
  ["web-qa-suite", "Web QA suite", "Test plan, 12 cases, automated tests and 3 bug reports for a flashcard app.", "ops"],
  ["project-control-pack", "Project control pack", "Plan, critical path, budget, risks and a weekly one page.", "ops"],
  ["trade-settlement-recon", "Trade settlement recon", "Trade matching, client money and an AML review in an Excel workbook.", "data"],
  ["integration-hub", "Integration hub", "REST to ERP with OAuth2, retries and a dead letter queue.", "integr"],
  ["hl7-fhir-bridge", "HL7 to FHIR bridge", "HL7 v2 over MLLP turned into FHIR R4, with ACK replies.", "integr"],
  ["event-store-postgres", "Event store", "Ad events: impressions, clicks, conversions in Postgres.", "integr"],
  ["lead-flow-pipeline", "Lead flow pipeline", "Event driven leads from 7 markets, dbt models and a quality gate.", "data"],
  ["fabric-retail-lakehouse", "Retail lakehouse", "Medallion layers for a made up audio brand with 15 stores.", "data"],
  ["batch-kpis", "Batch KPIs", "KPI definitions for a biologics plant, on fake data.", "data"],
  ["promo-uplift-monitor", "Promo uplift monitor", "Weekly view of what a retail promotion really added.", "data"],
  ["partner-funnel-lab", "Partner funnel lab", "A restaurant partner funnel from lead to first order.", "data"],
  ["restaurant-partner-analytics", "Partner analytics", "Which restaurant partners grow and which stall.", "data"],
  ["facility-data-quality", "Facility data quality", "A first week data job for a wastewater technician.", "data"],
  ["booking-data-platform", "Booking data platform", "Event travel packages: hotel plus ticket.", "data"],
  ["nusrat-cell-ems-response-harmonisation", "Ambulance data", "Response data from two countries made comparable.", "data"],
  ["packet-core-log-triage", "Packet core triage", "A triage agent for 5G packet core logs.", "ops"],
  ["privacy-onboarding-kit", "Privacy onboarding kit", "The one month clock for a data subject request.", "onboard"],
  ["merchant-onboarding-kit", "Merchant onboarding kit", "ABN checks, watchlist screening and a clear next step.", "onboard"]
];
var FIX_SKIP = ["merchant-onboarding-kit"];
var grid = $("#lab-grid");
grid.innerHTML = LAB.filter(function (x) { return FIX_SKIP.indexOf(x[0]) < 0; }).map(function (x) {
  var tag = { onboard: "Onboarding", integr: "Integration", data: "Data", ops: "Operations" }[x[3]];
  return '<a href="' + GH + x[0] + '" data-c="' + x[3] + '"><small>' + tag + "</small><b>" + x[1] + "</b><span>" + x[2] + "</span></a>";
}).join("");
$$(".f").forEach(function (b) {
  b.addEventListener("click", function () {
    $$(".f").forEach(function (o) { o.classList.toggle("on", o === b); });
    $$("#lab-grid a").forEach(function (a) { a.classList.toggle("hide", b.dataset.f !== "all" && a.dataset.c !== b.dataset.f); });
  });
});

/* ---------- tabs ---------- */
function openTab(name) {
  $$(".tab").forEach(function (t) { t.classList.toggle("on", t.dataset.p === name); });
  $$(".panel").forEach(function (p) { p.classList.toggle("on", p.id === "p-" + name); });
  var p = $("#p-" + name); if (p) p.classList.add("in");
}
$$(".tab").forEach(function (t) { t.addEventListener("click", function () { openTab(t.dataset.p); }); });

/* ---------- Pip ---------- */
var pip = $("#pip"), bub = $("#pip-say"), pupils = $$(".pupil");
var quiet = false;
try { quiet = localStorage.getItem("pip") === "off"; } catch (e) {}
if (quiet) pip.classList.add("off");
function say(t) {
  if (quiet) return;
  bub.classList.add("swap");
  setTimeout(function () { bub.textContent = t; bub.classList.remove("swap"); }, 220);
}
$("#pip-off").addEventListener("click", function () {
  quiet = true; pip.classList.add("off");
  try { localStorage.setItem("pip", "off"); } catch (e) {}
});
addEventListener("pointermove", function (e) {
  var r = $("#eyes").getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  var a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(2.4, Math.hypot(e.clientX - cx, e.clientY - cy) / 60);
  pupils.forEach(function (p) { p.style.transform = "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px)"; });
}, { passive: true });
var bio = new IntersectionObserver(function (es) {
  es.forEach(function (e) { if (e.isIntersecting && e.target.dataset.buddy) say(e.target.dataset.buddy); });
}, { threshold: 0.35 });
$$("[data-buddy]").forEach(function (s) { bio.observe(s); });

/* ---------- palette ---------- */
var ITEMS = [
  ["Live demo: merchant check", "#kyc"], ["Live demo: webhook retries", "#hook"], ["Live demo: governed agent", "#agent"],
  ["Live demo: hotel rota", "#hotel"], ["Live demo: GDPR clock", "#gdpr"], ["StudyMate", "#sm"],
  ["Six weeks timeline", "#journey"], ["The lab", "#lab"], ["About me", "#dossier"], ["Contact", "#contact"],
  ["Mood: Classic", "t:classic"], ["Mood: Night", "t:night"], ["Mood: Calm", "t:calm"], ["Mood: Energetic", "t:energy"],
  ["GitHub", "https://github.com/Nusrat-cell"], ["LinkedIn", "https://www.linkedin.com/in/nusratjaman"]
];
var pal = $("#palette"), pin = $("#pal-in"), pl = $("#pal-list"), sel = 0, shown = [];
function render() {
  var q = pin.value.toLowerCase();
  shown = ITEMS.filter(function (i) { return i[0].toLowerCase().indexOf(q) > -1; });
  sel = Math.min(sel, Math.max(0, shown.length - 1));
  pl.innerHTML = shown.map(function (i, n) { return '<li class="' + (n === sel ? "sel" : "") + '" data-n="' + n + '">' + i[0] + "<small>" + (i[1][0] === "#" ? "jump" : i[1][0] === "t" ? "mood" : "open") + "</small></li>"; }).join("");
}
function openPal() { pal.hidden = false; pin.value = ""; sel = 0; render(); pin.focus(); }
function closePal() { pal.hidden = true; }
function run(i) {
  if (!i) return; closePal();
  var v = i[1];
  if (v[0] === "#") { var el = $(v); if (el) { el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); var d = el.querySelector("details"); if (d) d.open = true; } }
  else if (v.indexOf("t:") === 0) setTheme(v.slice(2));
  else window.open(v, "_blank", "noopener");
}
$("#palette-btn").addEventListener("click", openPal);
pin.addEventListener("input", function () { sel = 0; render(); });
pl.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) run(shown[+li.dataset.n]); });
pal.addEventListener("click", function (e) { if (e.target === pal) closePal(); });
addEventListener("keydown", function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? openPal() : closePal(); return; }
  if (pal.hidden) return;
  if (e.key === "Escape") closePal();
  else if (e.key === "ArrowDown") { sel = Math.min(shown.length - 1, sel + 1); render(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); render(); e.preventDefault(); }
  else if (e.key === "Enter") run(shown[sel]);
});

/* ---------- demos and 3D ---------- */
initDemos();
import("./bust.js").then(function (m) {
  var ok = m.startHero($("#stage3d"), { photo: "assets/nusrat.jpg", reduce: reduce });
  if (!ok) document.body.classList.add("no3d");
}).catch(function () { document.body.classList.add("no3d"); });
