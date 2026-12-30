/* Load estimate for an existing home. 2026 NEC 120.83 and 2023 NEC 220.83 methods. */
(function (root) {
  "use strict";
  // o: {ed, sqft, circ, have:[va], add:[{k:"ev"|"heat"|"ac"|"o", va}]}
  function figure(o) {
    var sum = function (a) { return a.reduce(function (n, x) { return n + x; }, 0); };
    var base = o.sqft * (o.ed === "2023" ? 3 : 2), circ = o.circ * 1500, have = sum(o.have), exist = base + circ + have, rows, total;
    rows = [["Lights and outlets", base], ["Kitchen and laundry circuits", circ], ["Appliances you have", have]];
    if (o.ed === "2023") {
      var clim = sum(o.add.filter(function (a) { return a.k === "ac" || a.k === "heat"; }).map(function (a) { return a.va; }));
      var rest = exist + sum(o.add.filter(function (a) { return a.k !== "ac" && a.k !== "heat"; }).map(function (a) { return a.va; }));
      var r1 = Math.min(8000, rest), r2 = (rest - r1) * 0.4;
      total = r1 + r2 + clim;
      rows.push(["First 8,000 at 100%", r1], ["The rest at 40%", r2]);
      if (clim) { rows.push(["New heating or cooling at 100%", clim]); }
    } else {
      var first = Math.min(8000, exist), left = 8000 - first, more = (exist - first) * 0.4, f = { ev: 0.8, heat: 0.8, ac: 0.5, o: 0.5 };
      total = first + more;
      rows.push(["First 8,000 at 100%", first], ["Rest of what you have at 40%", more]);
      // Any unused part of the first 8,000 is filled from the lowest-factor new loads, the cautious choice.
      o.add.slice().sort(function (a, b) { return f[a.k] - f[b.k]; }).forEach(function (a) {
        var full = Math.min(left, a.va); left -= full;
        var v = full + (a.va - full) * f[a.k]; total += v;
        rows.push([a.n + (full ? "" : " at " + f[a.k] * 100 + "%"), v]);
      });
    }
    return { va: Math.round(total), amps: Math.round(total / 24) / 10, rows: rows, exist: exist };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = figure; return; }
  var d = document, f = d.getElementById("calc"), $ = function (i) { return d.getElementById(i); };
  if (!f) { return; }
  function num(i, lo, hi) { var v = parseFloat($(i).value); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; }
  function run() {
    var pick = function (id) { return [].slice.call(d.querySelectorAll("#" + id + " input:checked")); };
    var have = pick("have"), add = pick("add"), cap = +$("mainamps").value;
    var o = { ed: $("ed").value, sqft: num("sqft", 300, 12000), circ: num("circ", 2, 8), have: have.map(function (i) { return +i.value; }).concat(num("other", 0, 60000)), add: add.map(function (i) { return { k: i.dataset.k, va: +i.value, n: i.dataset.n }; }) };
    // An electric range you're switching to replaces nothing here; the old one is left out if it's gas.
    var r = figure(o), left = Math.round((cap - r.amps) * 10) / 10, state = r.amps > cap ? 2 : r.amps > cap * 0.9 ? 1 : 0;
    $("amps").textContent = Math.round(r.amps); $("cap").textContent = cap;
    $("fill").style.transform = "scaleX(" + Math.min(1, r.amps / cap) + ")"; f.parentNode.querySelector(".res").classList.toggle("hot", state > 0);
    $("verdict").textContent = ["Looks like it fits", "Very tight", "More than this panel is rated for"][state];
    $("why").textContent = state === 2 ? "The estimate is about " + Math.abs(Math.round(left)) + " amps over. Ask about load management first, then a service upgrade." : state === 1 ? "Only about " + Math.max(0, Math.round(left)) + " amps to spare. Get this one worked out properly before you buy anything." : "About " + Math.round(left) + " amps to spare on paper. An electrician still needs to check breaker space and the panel's condition.";
    var t = $("work"); t.textContent = "";
    r.rows.concat([["Total volt-amperes", r.va], ["Divided by 240 volts", null]]).forEach(function (w) {
      var tr = d.createElement("tr"), a = d.createElement("th"), b = d.createElement("td"); a.scope = "row"; a.textContent = w[0];
      b.textContent = w[1] === null ? r.amps + " A" : Math.round(w[1]).toLocaleString("en-US"); tr.appendChild(a); tr.appendChild(b); t.appendChild(tr);
    });
    return "Panel checker (" + o.ed + " method): " + o.sqft + " sq ft, " + cap + " A main. Has: " + (have.map(function (i) { return i.dataset.n; }).join(", ") || "none listed") + ". Wants: " + (add.map(function (i) { return i.dataset.n; }).join(", ") || "nothing new") + ". Estimate " + r.amps + " A of " + cap + " A.";
  }
  f.addEventListener("input", run); f.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  $("send").addEventListener("click", function () { root.saveTool(run()); });
  run();
})(this);
