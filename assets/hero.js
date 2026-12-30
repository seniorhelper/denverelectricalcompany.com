/* Breaker panel demo. Simplified numbers for teaching, not a load calculation. */
(function () {
  "use strict";
  var demo = document.getElementById("demo");
  if (!demo) { return; }
  var say = document.getElementById("say"), out = document.getElementById("amps"), cap = document.getElementById("cap"),
    fill = document.getElementById("fill"), reset = document.getElementById("reset"), swap = document.getElementById("swap");
  var brk = [].slice.call(demo.querySelectorAll("[data-b]"));
  var size = 100, tripped = false, touched = false, timers = [];
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function on(b) { return b.getAttribute("aria-pressed") === "true"; }
  function load() { return brk.reduce(function (n, b) { return n + (on(b) ? +b.dataset.a : 0); }, 0); }
  function layer(id, lit) {
    [].forEach.call(demo.querySelectorAll('.ld[data-l="' + id + '"]'), function (e) { e.classList.toggle("on", lit); });
  }
  function draw(text) {
    var n = load();
    brk.forEach(function (b) { layer(b.dataset.b, on(b) && !tripped); });
    out.textContent = tripped ? "0" : String(n);
    cap.textContent = String(size);
    fill.style.transform = "scaleX(" + (tripped ? 0 : Math.min(1, n / size)) + ")";
    demo.classList.toggle("hot", !tripped && n > size * 0.8);
    demo.classList.toggle("tripped", tripped);
    reset.hidden = !tripped;
    if (text) { say.textContent = text; }
  }
  function flip(b, auto) {
    if (tripped) { say.textContent = "The main is off. Reset it first."; return; }
    b.setAttribute("aria-pressed", on(b) ? "false" : "true");
    var n = load(), name = b.querySelector("span").textContent;
    if (n > size) {
      tripped = true;
      draw("Main tripped. The house asked for " + n + " amps from a " + size + " amp panel. This is when people start asking about an upgrade.");
      return;
    }
    if (auto) { draw(); return; }
    if (!on(b)) { draw(name + " off. " + (size - n) + " amps to spare."); return; }
    draw(n > size * 0.8 ? name + " on. Only " + (size - n) + " amps left before the main trips." : name + " on. " + (size - n) + " amps to spare.");
  }
  brk.forEach(function (b) { b.addEventListener("click", function () { stop(); flip(b); }); });
  reset.addEventListener("click", function () {
    tripped = false;
    brk.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.b === "lights" || b.dataset.b === "outlets" ? "true" : "false"); });
    draw("Main reset. Try a different mix, or swap the panel.");
    brk[2].focus();
  });
  swap.addEventListener("click", function () {
    stop();
    size = size === 100 ? 200 : 100;
    demo.dataset.amps = size;
    swap.textContent = size === 100 ? "Swap to a 200 amp panel" : "Back to a 100 amp panel";
    if (size === 200) { tripped = false; draw("200 amp panel in. " + (200 - load()) + " amps to spare. Now turn on everything."); }
    else if (load() > 100) { tripped = true; draw("Too much for 100 amps. The main tripped."); }
    else { draw("Back to 100 amps. " + (100 - load()) + " to spare."); }
  });
  function stop() { touched = true; timers.forEach(clearTimeout); }
  draw();
  // A short self-running demo, once, and only if nobody has touched it.
  if (!calm) {
    [["range", 1600], ["dryer", 2900]].forEach(function (s) {
      timers.push(setTimeout(function () {
        if (touched) { return; }
        flip(demo.querySelector('[data-b="' + s[0] + '"]'), true);
        if (s[0] === "dryer") { say.textContent = "Dinner is on and the dryer is running. Now plug in the EV charger."; demo.querySelector('[data-b="ev"]').classList.add("nudge"); }
      }, s[1]));
    });
  }
  demo.addEventListener("click", function () { var n = demo.querySelector(".nudge"); if (n) { n.classList.remove("nudge"); } });
})();
