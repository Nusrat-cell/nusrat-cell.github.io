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

// fade sections in as they scroll into view
var items = document.querySelectorAll(".card, .timeline li, .skills > div, .about-grid > *");
items.forEach(function (el) { el.classList.add("reveal"); });
if ("IntersectionObserver" in window) {
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
} else {
  items.forEach(function (el) { el.classList.add("in"); });
}

// highlight the current section in the menu
var links = document.querySelectorAll(".top nav a");
var sections = Array.prototype.map.call(links, function (a) { return document.querySelector(a.getAttribute("href")); });
window.addEventListener("scroll", function () {
  var y = window.scrollY + 120;
  sections.forEach(function (s, i) {
    if (s && s.offsetTop <= y && s.offsetTop + s.offsetHeight > y) {
      links.forEach(function (l) { l.classList.remove("active"); });
      links[i].classList.add("active");
    }
  });
}, { passive: true });
