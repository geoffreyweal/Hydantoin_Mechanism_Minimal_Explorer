/* Hydantoin Proposed Mechanisms: the proposed mechanisms of the two mechflow projects (Ch_O, Ch_S), each family in an
   A version (-> P1a) and a B version (-> P1b), their species and steps, structures in 3D and the TS guesses. It reads this site's own files
   (data/*.js, loaded as scripts so that it also works from file://); only the Step 2 review is read from (and, signed in
   with GitHub, saved to) the site's GitHub repository, by review.js (window.Rv). */
(function () {
  "use strict";
  var S = { ch: "O", tab: "mech", mech: null, zoom: null, top: 100, mts3d: false, ts3d: false, energy: false, elevel: "sp", ezoom: null, nenergy: false, senergy: false, showall: false, tickmode: "step2" };   // TS pictures: mechanism view, step windows
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var CHN = { O: "urea", S: "thiourea" };
  var TABS = ["mech", "net", "dec", "species", "steps", "about"];
  var NODRAW = "No drawing for this step yet: rebuild the website (make_website.py) to draw it.";

  (function prefs() {                    // per-viewer conveniences only
    try {
      var p = JSON.parse(localStorage.getItem("hpm.prefs") || "{}");
      S.mts3d = p.mts3d === true; S.ts3d = p.ts3d === true; S.energy = p.energy === true; if (p.elevel === "sp" || p.elevel === "dft") S.elevel = p.elevel;
      S.nenergy = p.nenergy === true; S.senergy = p.senergy === true; S.showall = p.showall === true;
      if (p.tickmode === "ts") S.tickmode = "ts";
    } catch (e) { /* no storage */ }
  })();
  function savePrefs() {
    try { localStorage.setItem("hpm.prefs", JSON.stringify({ mts3d: S.mts3d, ts3d: S.ts3d, energy: S.energy, elevel: S.elevel, nenergy: S.nenergy, senergy: S.senergy, showall: S.showall, tickmode: S.tickmode })); } catch (e) { /* no storage */ }
  }
  /* the Step 2 review: the NEB and SCAN starts that are fine, and a note per step, per chalcogen ({neb, scan, tsp, note,
     by, t, saved}). Kept in the site's GitHub repository (review.js: review.json on the review branch) and saved as you
     tick once you are signed in with GitHub; changes not saved yet stay in this browser (localStorage 'hpm.review'). The
     Steps tab downloads it as a file, imports one, and writes the mechflow approve lines. Every change, here or from the
     repository, redraws the tables, the network's ticks and the open review bars (Rv.onChange, at the start). */
  var Rv = window.Rv;
  function rv(ch, sid) { return Rv.entry(ch, sid); }
  function setRv(ch, sid, k, v) { Rv.set(ch, sid, k, v); }
  function rvWho(r) {              // who ticked it and when, or that it is not saved yet
    if (!r || !r.t) return "";
    if (!r.saved) return Rv.shared ? "not saved to the repository yet" : "";
    var d = new Date(r.t), when = isNaN(d) ? "" : d.toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    return (r.by ? "by @" + r.by : "") + (when ? (r.by ? ", " : "") + when : "");
  }

  /* the build tag of this page (app.js?v=...), added to the data files loaded later so that a new build is never mixed
     with files the browser kept from an old one */
  var VER = (function () {
    var cs = document.currentScript, m = cs && /[?&]v=([0-9A-Za-z]+)/.exec(cs.src);
    return m ? m[1] : "";
  })();
  // ------------------------------------------------------------------ data files loaded on demand (works from file://)
  function load(kind, ch, id) {
    return new Promise(function (res, rej) {
      var key = kind + "/" + ch + "/" + id;
      if (__cache[key] !== undefined) { res(__cache[key]); return; }
      (__wait[key] = __wait[key] || []).push(res);
      if (__wait[key].length > 1) return;
      var s = document.createElement("script");
      s.src = "data/" + kind + "/" + ch + "/" + encodeURIComponent(id) + ".js" + (VER ? "?v=" + VER : "");
      s.onerror = function () { delete __wait[key]; rej(new Error("no data for " + key)); };
      document.head.appendChild(s);
    });
  }
  function M() { return META.ch[S.ch]; }
  /* IDs can come from the address (#m=...), so they are looked up only as own properties */
  function has(o, k) { return !!o && typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }
  function baseMech(id, ch) { var m = META.ch[ch || S.ch].mechanisms; return has(m, id) ? m[id] : null; }
  function baseStep(id, ch) { var m = META.ch[ch || S.ch].steps; return has(m, id) ? m[id] : null; }
  function baseSpecies(id, ch) { var m = META.ch[ch || S.ch].species; return has(m, id) ? m[id] : null; }
  function xyzOf(id, ch) { var x = XYZ[ch || S.ch]; return has(x, id) ? x[id] : null; }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function nat(a, b) { return String(a).localeCompare(String(b), "en", { numeric: true }); }
  function chText(t) {
    var O = S.ch === "O";
    return String(t).replace(/iso\(thio\)urea/g, O ? "isourea" : "isothiourea").replace(/\(thio\)urea/g, O ? "urea" : "thiourea")
      .replace(/\(thio\)hydantoin/g, O ? "hydantoin" : "thiohydantoin").replace(/O\/S/g, O ? "O" : "S")
      .replace(/imino-azolidin/g, O ? "imino-oxazolidin" : "imino-thiazolidin");
  }

  // ------------------------------------------------------------------ the TS pictures: 2D sketch or 3D guess
  /* Two separate choices, each remembered: the mechanism view (the switch above the drawing, S.mts3d) and the step
     windows (the switch in a step's window, S.ts3d: it changes that window, and new windows open the same way). */
  function pressed(buttons, which) {
    buttons.forEach(function (b) { var on = (b.dataset.tsm || b.dataset.ts) === which; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function applyMechTS() {
    $("#mechview").classList.toggle("ts-2d", !S.mts3d);
    pressed($$(".tsmode button"), S.mts3d ? "3d" : "2d");
  }
  function setMechTS(three) { S.mts3d = !!three; savePrefs(); applyMechTS(); }
  function stepTS(box, sw) {                 // one step window's diagram: its TS as the 2D sketch or the 3D guess
    box.classList.toggle("show3d", S.ts3d && !!box.querySelector(".ts3d"));
    pressed($$("button", sw), S.ts3d ? "3d" : "2d");
  }

  // ------------------------------------------------------------------ xyz helpers
  function frames(txt) {
    var L = txt.split(/\r?\n/), out = [], k = 0;
    while (k < L.length && L[k].trim()) {
      var n = parseInt(L[k], 10), at = [];
      for (var i = 0; i < n; i++) {
        var p = L[k + 2 + i].trim().split(/\s+/);
        at.push({ el: p[0], x: +p[1], y: +p[2], z: +p[3] });
      }
      out.push({ comment: L[k + 1], atoms: at });
      k += n + 2;
    }
    return out;
  }
  function keyAtoms(comment) {
    var out = {}, m = /key atoms:(.*)$/.exec(comment || "");
    if (!m) return out;
    m[1].split(",").forEach(function (part) { var q = part.trim().split(/\s+/); if (q.length === 2) out[+q[0]] = q[1]; });
    return out;
  }
  function toXYZ(f, dx) {
    return f.atoms.length + "\n" + (f.comment || "") + "\n" + f.atoms.map(function (a) {
      return a.el + " " + (a.x + (dx || 0)).toFixed(5) + " " + a.y.toFixed(5) + " " + a.z.toFixed(5);
    }).join("\n") + "\n";
  }

  // ------------------------------------------------------------------ floating windows
  function makeWin(title, sub, w) {
    var d = document.createElement("div");
    d.className = "win";
    var n = $$(".win").length;
    d.style.left = Math.max(8, Math.min(80 + 32 * n, window.innerWidth - 420)) + "px";
    d.style.top = Math.max(8, Math.min(70 + 26 * n, window.innerHeight - 300)) + "px";
    d.style.width = Math.min(w || 820, window.innerWidth - 40) + "px";
    d.style.maxHeight = (window.innerHeight - 40) + "px";
    d.style.zIndex = ++S.top;
    d.innerHTML = "<div class='bar'><b>" + esc(title) + "</b><span class='t'>" + esc(sub || "") + "</span><button title='Close'>&times;</button></div><div class='body'></div>";
    $("#windows").appendChild(d);
    $(".bar button", d).onclick = function () { d.remove(); };
    d.addEventListener("mousedown", function () { d.style.zIndex = ++S.top; });
    var bar = $(".bar", d), sx, sy, ox, oy;
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.tagName === "BUTTON") return;
      sx = e.clientX; sy = e.clientY; ox = d.offsetLeft; oy = d.offsetTop; bar.setPointerCapture(e.pointerId);
      bar.onpointermove = function (ev) { d.style.left = (ox + ev.clientX - sx) + "px"; d.style.top = Math.max(0, oy + ev.clientY - sy) + "px"; };
      bar.onpointerup = function () { bar.onpointermove = null; };
    });
    return $(".body", d);
  }
  document.addEventListener("keydown", function (e) {      // Escape closes the window on top
    if (e.key !== "Escape") return;
    var wins = $$(".win");
    if (!wins.length) return;
    wins.sort(function (a, b) { return (+b.style.zIndex || 0) - (+a.style.zIndex || 0); })[0].remove();
  });
  function viewer3d(el) {
    if (!window.$3Dmol) { el.textContent = "The 3D viewer (assets/3Dmol-min.js) is missing from this copy of the site."; throw new Error("3Dmol.js is not loaded"); }
    var v = window.$3Dmol.createViewer(el, { backgroundColor: "white" }), home = null, zoom = v.zoomTo;
    /* the view the molecule is first shown in (its first zoomTo, when the models are in), for the Reset view button */
    v.zoomTo = function () {
      var r = zoom.apply(v, arguments);
      if (!home) { try { home = v.getView(); } catch (e) { home = null; } }
      return r;
    };
    var b = document.createElement("button");
    b.className = "v3dreset"; b.type = "button"; b.textContent = "Reset view";
    b.title = "Put the molecule back where it was when first shown";
    ["pointerdown", "mousedown", "touchstart", "wheel"].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (home) v.setView(home); else v.zoomTo();
      v.render();
    });
    el.appendChild(b);
    el.v3dViewer = v;                       /* (for the browser tests) */
    return v;
  }
  function nebnXYZ(D, sid, comment) {
    var a = D.atoms, na = a.length, q = D.q, nf = q.length / (3 * na), cur = [], out = [];
    if (!na || nf !== Math.floor(nf) || nf < 2) throw new Error("not a path");
    for (var f = 0; f < nf; f++) {
      out.push(String(na), comment ? comment(f) : sid + " image " + f + "/" + (nf - 1) + " (" + D.n + " images between the ends; NEB start, ASE IDPP; coordinates to 0.001 A)");
      for (var i = 0; i < na; i++) {
        var j = 3 * (f * na + i), b = 3 * i;
        for (var x = 0; x < 3; x++) cur[b + x] = (f ? cur[b + x] : 0) + q[j + x];
        out.push(a[i] + " " + (cur[b] / 1000).toFixed(3) + " " + (cur[b + 1] / 1000).toFixed(3) + " " + (cur[b + 2] / 1000).toFixed(3));
      }
    }
    return out.join("\n") + "\n";
  }
  function niceTicks(lo, hi, want) {
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / want))), err = span / want / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var out = [];
    for (var t = Math.ceil(lo / step) * step; t <= hi + step * 1e-9; t += step) out.push(Math.round(t / step) * step);
    return { ticks: out, step: step };
  }
  function scanChart(D, nm) {
    var W = 680, H = 250, L = 64, R = 18, T = 16, B = 46, xs = D.d, ys = D.e, n = xs.length;
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min(0, Math.min.apply(null, ys)), y1 = Math.max(0, Math.max.apply(null, ys));
    var px = (x1 - x0) * 0.03 || 0.1, py = (y1 - y0) * 0.08 || 1;
    x0 -= px; x1 += px; y0 -= py; y1 += py;
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }, Y = function (v) { return H - B - (v - y0) / (y1 - y0) * (H - T - B); };
    var f1 = function (v) { return v.toFixed(1); }, s = [];
    s.push("<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='SCAN energy curve'>");
    var xt = niceTicks(x0, x1, 6), yt = niceTicks(y0, y1, 5), xd = xt.step < 0.1 ? 2 : 1, yd = yt.step < 1 ? 1 : 0;
    yt.ticks.forEach(function (t) {
      s.push("<line class='sgrid' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(Y(t)) + "' y2='" + f1(Y(t)) + "'/><text class='sax' x='" + (L - 6) + "' y='" + f1(Y(t) + 4) + "' text-anchor='end'>" + t.toFixed(yd) + "</text>");
    });
    xt.ticks.forEach(function (t) {
      s.push("<line class='sgrid' y1='" + T + "' y2='" + (H - B) + "' x1='" + f1(X(t)) + "' x2='" + f1(X(t)) + "'/><text class='sax' y='" + (H - B + 16) + "' x='" + f1(X(t)) + "' text-anchor='middle'>" + t.toFixed(xd) + "</text>");
    });
    s.push("<line class='szero' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(Y(0)) + "' y2='" + f1(Y(0)) + "'/>");
    s.push("<rect class='sframe' x='" + L + "' y='" + T + "' width='" + (W - L - R) + "' height='" + (H - T - B) + "'/>");
    (D.jumps || []).forEach(function (jp) {         // a sudden change of structure between points n and n + 1
      var xm = (X(xs[jp.n]) + X(xs[jp.n + 1])) / 2;
      s.push("<line class='sjump' x1='" + f1(xm) + "' x2='" + f1(xm) + "' y1='" + T + "' y2='" + (H - B) + "'><title>a sudden change of structure between points " +
        jp.n + " and " + (jp.n + 1) + ": ΔE " + (jp.dE >= 0 ? "+" : "") + jp.dE.toFixed(1) + " kJ/mol</title></line>");
    });
    s.push("<polyline class='sline' points='" + xs.map(function (x, k) { return f1(X(x)) + "," + f1(Y(ys[k])); }).join(" ") + "'/>");
    for (var k = 0; k < n; k++) {
      s.push("<circle class='spt" + (k === D.max ? " smax" : "") + "' data-k='" + k + "' cx='" + f1(X(xs[k])) + "' cy='" + f1(Y(ys[k])) + "' r='" + (k === D.max ? 6 : 3.4) +
        "'><title>point " + k + " (image " + D.image[k] + "): d = " + xs[k].toFixed(3) + " Å, ΔE = " + ys[k].toFixed(1) + " kJ/mol" + (k === D.max ? " (maximum)" : "") + "</title></circle>");
    }
    if (typeof D.max === "number") {
      var mx = X(xs[D.max]), my = Y(ys[D.max]), right = mx < W * 0.62;
      s.push("<text class='smaxl' x='" + f1(mx + (right ? 10 : -10)) + "' y='" + f1(Math.max(T + 12, my - 10)) + "' text-anchor='" + (right ? "start" : "end") + "'>maximum: " +
        (ys[D.max] >= 0 ? "+" : "") + ys[D.max].toFixed(1) + " kJ/mol at " + xs[D.max].toFixed(3) + " Å</text>");
    }
    s.push("<circle class='scur' cx='-99' cy='-99' r='8.5'/>");
    s.push("<text class='slab' x='" + ((L + W - R) / 2) + "' y='" + (H - 8) + "' text-anchor='middle'>" + esc(nm[0]) + " … " + esc(nm[1]) + " / Å</text>");
    s.push("<text class='slab' transform='translate(16 " + ((T + H - B) / 2) + ") rotate(-90)' text-anchor='middle'>ΔE / kJ mol⁻¹ (from the first point)</text>");
    s.push("</svg>");
    return s.join("");
  }
  /* an NEB that ran on the cluster: the energy of each image (from the left end) against the distance along the path,
     ORCA's interpolation between the images, the climbing (or highest) image marked, sudden moves of atoms dashed */
  function nebChart(D) {
    var W = 680, H = 250, L = 64, R = 18, T = 16, B = 46, xs = D.s, ys = D.e, n = xs.length;
    var curve = D.interp && D.interp.length > 2 ? D.interp : xs.map(function (x, k) { return [x, ys[k]]; });
    var all = ys.concat(curve.map(function (q) { return q[1]; }));
    var x0 = Math.min(0, xs[0]), x1 = Math.max(xs[n - 1], curve[curve.length - 1][0]);
    var y0 = Math.min(0, Math.min.apply(null, all)), y1 = Math.max(0, Math.max.apply(null, all));
    var px = (x1 - x0) * 0.03 || 0.1, py = (y1 - y0) * 0.08 || 1;
    x0 -= px; x1 += px; y0 -= py; y1 += 2.2 * py;          // room above the highest point for its label
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }, Y = function (v) { return H - B - (v - y0) / (y1 - y0) * (H - T - B); };
    var f1 = function (v) { return v.toFixed(1); }, kj = function (v) { return (v >= 0 ? "+" : "") + v.toFixed(1); }, s = [];
    var mk = typeof D.ci === "number" ? D.ci : D.hei, what = typeof D.ci === "number" ? "climbing image" : "highest image";
    var nc = typeof D.ci === "number" && D.state !== "converged" ? " (not converged)" : "";
    s.push("<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='NEB energy profile'>");
    var xt = niceTicks(x0, x1, 6), yt = niceTicks(y0, y1, 5), xd = xt.step < 0.1 ? 2 : xt.step < 1 ? 1 : 0, yd = yt.step < 1 ? 1 : 0;
    yt.ticks.forEach(function (t) {
      s.push("<line class='sgrid' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(Y(t)) + "' y2='" + f1(Y(t)) + "'/><text class='sax' x='" + (L - 6) + "' y='" + f1(Y(t) + 4) + "' text-anchor='end'>" + t.toFixed(yd) + "</text>");
    });
    xt.ticks.forEach(function (t) {
      s.push("<line class='sgrid' y1='" + T + "' y2='" + (H - B) + "' x1='" + f1(X(t)) + "' x2='" + f1(X(t)) + "'/><text class='sax' y='" + (H - B + 16) + "' x='" + f1(X(t)) + "' text-anchor='middle'>" + t.toFixed(xd) + "</text>");
    });
    s.push("<line class='szero' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(Y(0)) + "' y2='" + f1(Y(0)) + "'/>");
    s.push("<rect class='sframe' x='" + L + "' y='" + T + "' width='" + (W - L - R) + "' height='" + (H - T - B) + "'/>");
    (D.moves || []).forEach(function (mv) {          // atoms moving more than 1 A between images k and k + 1
      var xm = (X(xs[mv[0]]) + X(xs[mv[0] + 1])) / 2;
      s.push("<line class='sjump' x1='" + f1(xm) + "' x2='" + f1(xm) + "' y1='" + T + "' y2='" + (H - B) + "'><title>atoms moving more than 1 Å between images " +
        mv[0] + " and " + (mv[0] + 1) + ": " + mv[1].map(function (a) { return a[0] + " " + a[1].toFixed(2) + " Å"; }).join(", ") + "</title></line>");
    });
    s.push("<polyline class='sline' points='" + curve.map(function (q) { return f1(X(q[0])) + "," + f1(Y(q[1])); }).join(" ") + "'/>");
    for (var k = 0; k < n; k++) {
      var top = k === mk, peak = !top && (D.peaks || []).indexOf(k) >= 0;
      s.push("<circle class='spt" + (top ? " smax" : "") + (peak ? " speak" : "") + (k === 0 || k === n - 1 ? " send" : "") + "' data-k='" + k + "' cx='" + f1(X(xs[k])) + "' cy='" + f1(Y(ys[k])) +
        "' r='" + (top ? 6 : 4) + "'><title>image " + k + (k === 0 ? " (left end)" : k === n - 1 ? " (right end)" : "") + ": " + xs[k].toFixed(2) + " Å along the path, ΔE = " + kj(ys[k]) +
        " kJ/mol" + (top ? " (" + what + nc + ")" : peak ? " (another maximum)" : "") + "</title></circle>");
    }
    if (typeof mk === "number" && n > 2) {
      var mx = X(xs[mk]), my = Y(ys[mk]), right = mx < W * 0.62;
      s.push("<text class='smaxl' x='" + f1(mx + (right ? 9 : -9)) + "' y='" + f1(Math.max(T + 12, my - 9)) + "' text-anchor='" + (right ? "start" : "end") + "'>" + what + " " + mk + nc + ": " +
        kj(ys[mk]) + " kJ/mol</text>");
    }
    s.push("<circle class='scur' cx='-99' cy='-99' r='8.5'/>");
    s.push("<text class='slab' x='" + ((L + W - R) / 2) + "' y='" + (H - 8) + "' text-anchor='middle'>distance along the path / Å</text>");
    s.push("<text class='slab' transform='translate(16 " + ((T + H - B) / 2) + ") rotate(-90)' text-anchor='middle'>ΔE / kJ mol⁻¹ (from the left end)</text>");
    s.push("</svg>");
    return s.join("");
  }
  /* how an NEB got where it is (ORCA's iteration table): two charts on their own axes (never one with two scales): the
     energy of the highest / climbing image, and the largest forces on a log scale against ORCA's thresholds */
  function convCharts(D) {
    var rows = D.iters || [], thr = D.thr || {};
    if (rows.length < 2) return "";
    var W = 340, H = 200, L = 58, R = 64, T = 14, B = 40, f1 = function (v) { return v.toFixed(1); };
    var its = rows.map(function (r) { return r[0]; }), i0 = its[0], i1 = its[its.length - 1];
    var X = function (v) { return L + (v - i0) / ((i1 - i0) || 1) * (W - L - R); };
    var ciRow = null;
    rows.forEach(function (r) { if (ciRow === null && r[7]) ciRow = r[0]; });
    var xt = niceTicks(i0, i1, 4);
    var frame = function (Y, yt, fmt, yl) {
      var s = [];
      yt.forEach(function (t) {
        s.push("<line class='sgrid' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(Y(t)) + "' y2='" + f1(Y(t)) + "'/><text class='sax' x='" + (L - 6) + "' y='" + f1(Y(t) + 4) + "' text-anchor='end'>" + fmt(t) + "</text>");
      });
      xt.ticks.forEach(function (t) {
        if (t < i0 || t > i1) return;
        s.push("<text class='sax' y='" + (H - B + 15) + "' x='" + f1(X(t)) + "' text-anchor='middle'>" + t + "</text>");
      });
      s.push("<rect class='sframe' x='" + L + "' y='" + T + "' width='" + (W - L - R) + "' height='" + (H - T - B) + "'/>");
      s.push("<text class='slab' x='" + ((L + W - R) / 2) + "' y='" + (H - 6) + "' text-anchor='middle'>iteration</text>");
      s.push("<text class='slab' transform='translate(14 " + ((T + H - B) / 2) + ") rotate(-90)' text-anchor='middle'>" + yl + "</text>");
      if (ciRow !== null) s.push("<line class='sci' x1='" + f1(X(ciRow)) + "' x2='" + f1(X(ciRow)) + "' y1='" + T + "' y2='" + (H - B) + "'><title>the climbing image switched on at iteration " + ciRow + "</title></line>");
      return s;
    };
    var hover = function (Y0) {                 // a hit area per iteration: its numbers as a tooltip
      var w = (W - L - R) / Math.max(1, rows.length - 1);
      return rows.map(function (r) {
        return "<rect class='shit' x='" + f1(X(r[0]) - w / 2) + "' y='" + T + "' width='" + f1(w) + "' height='" + (H - T - B) + "'><title>iteration " + r[0] + ": " +
          (r[7] ? "climbing image " : "highest image ") + r[1] + ", ΔE = " + (r[2] >= 0 ? "+" : "") + r[2].toFixed(1) + " kJ/mol; max|Fp| = " + r[3].toFixed(4) +
          ", RMS(Fp) = " + r[4].toFixed(4) + (r[5] !== null ? "; max|F(CI)| = " + r[5].toFixed(5) + ", RMS(F(CI)) = " + r[6].toFixed(5) : "") + " Eh/Bohr</title></rect>";
      }).join("");
    };
    // the energy of the highest (climbing) image
    var es = rows.map(function (r) { return r[2]; }), e0 = Math.min.apply(null, es), e1 = Math.max.apply(null, es), pe = (e1 - e0) * 0.08 || 1;
    var YE = function (v) { return H - B - (v - (e0 - pe)) / ((e1 + pe) - (e0 - pe)) * (H - T - B); };
    var a = ["<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Energy of the highest image at each iteration'>"]
      .concat(frame(YE, niceTicks(e0 - pe, e1 + pe, 4).ticks, function (t) { return String(Math.round(t)); }, "ΔE(highest) / kJ mol⁻¹"));
    a.push("<polyline class='sline' points='" + rows.map(function (r) { return f1(X(r[0])) + "," + f1(YE(r[2])); }).join(" ") + "'/>");
    a.push("<text class='sdl' x='" + f1(X(i1) + 4) + "' y='" + f1(YE(es[es.length - 1]) + 4) + "'>" + (es[es.length - 1] >= 0 ? "+" : "") + es[es.length - 1].toFixed(0) + "</text>");
    a.push(hover() + "</svg>");
    // the forces, log scale, with ORCA's thresholds
    var lg = function (v) { return Math.log(v) / Math.LN10; };
    var vals = [];
    rows.forEach(function (r) { vals.push(r[3]); if (r[5] !== null) vals.push(r[5]); });
    ["fp", "fci", "switch"].forEach(function (k) { if (thr[k]) vals.push(thr[k]); });
    vals = vals.filter(function (v) { return v > 0; });
    var l0 = Math.floor(lg(Math.min.apply(null, vals)) - 0.05), l1 = Math.ceil(lg(Math.max.apply(null, vals)) + 0.05);
    if (l1 - l0 < 1) l1 = l0 + 1;
    var YF = function (v) { return H - B - (lg(v) - l0) / (l1 - l0) * (H - T - B); };
    var dec = [];
    for (var d = l0; d <= l1; d++) dec.push(Math.pow(10, d));
    var b = ["<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Largest forces at each iteration, against the thresholds'>"]
      .concat(frame(YF, dec, function (t) { return String(Number(t.toPrecision(1))); }, "force / Eh Bohr⁻¹ (log)"));
    [["fp", "converged below (max|Fp|)"], ["fci", "converged below (max|F(CI)|)"], ["switch", "climbing image on below"]].forEach(function (h) {
      if (!thr[h[0]]) return;
      b.push("<line class='sthr' x1='" + L + "' x2='" + (W - R) + "' y1='" + f1(YF(thr[h[0]])) + "' y2='" + f1(YF(thr[h[0]])) + "'><title>" + h[1] + " " + thr[h[0]] + " Eh/Bohr</title></line>");
    });
    b.push("<polyline class='sline' points='" + rows.map(function (r) { return f1(X(r[0])) + "," + f1(YF(r[3])); }).join(" ") + "'/>");
    var ci = rows.filter(function (r) { return r[5] !== null && r[5] > 0; });
    if (ci.length > 1) b.push("<polyline class='sline2' points='" + ci.map(function (r) { return f1(X(r[0])) + "," + f1(YF(r[5])); }).join(" ") + "'/>");
    var lastFp = rows[rows.length - 1][3], lastCi = ci.length ? ci[ci.length - 1][5] : null;
    var yA = YF(lastFp), yB = lastCi !== null ? YF(lastCi) : null;
    if (yB !== null && Math.abs(yA - yB) < 12) { if (yA < yB) { yA -= 6; yB += 6; } else { yA += 6; yB -= 6; } }
    b.push("<text class='sdl' x='" + f1(X(i1) + 4) + "' y='" + f1(yA + 4) + "'>max|Fp|</text>");
    if (yB !== null) b.push("<text class='sdl' x='" + f1(X(i1) + 4) + "' y='" + f1(yB + 4) + "'>max|F(CI)|</text>");
    b.push(hover() + "</svg>");
    return "<div class='convpair'><div>" + a.join("") + "</div><div>" + b.join("") + "</div></div>" +
      "<div class='note convnote'>Left: the energy of the highest image at each iteration (the climbing image once it is on" +
      (ciRow !== null ? ", from iteration " + ciRow + ", the dotted line" : "") + "). Right: the largest force perpendicular to the path (max|Fp|, solid)" +
      (ci.length > 1 ? " and on the climbing image (max|F(CI)|, dashed)" : "") + ", log scale; the grey lines are ORCA's thresholds: the climbing image switches on below " +
      (thr["switch"] || 0.02) + ", and the NEB has converged when max|Fp| < " + (thr.fp || 0.005) + " and max|F(CI)| < " + (thr.fci || 0.0005) + " Eh/Bohr (with their RMS values). " +
      "Hover for each iteration's numbers.</div>";
  }
  function styleAll(v, mode) {
    if (mode === "line") v.setStyle({}, { line: { colorscheme: "Jmol" } });
    else if (mode === "spacefill") v.setStyle({}, { sphere: { colorscheme: "Jmol" } });
    else v.setStyle({}, { stick: { radius: 0.13, colorscheme: "Jmol" }, sphere: { scale: 0.24, colorscheme: "Jmol" } });
  }

  // ------------------------------------------------------------------ species in 3D
  function openMol(ids) {
    ids = ids.filter(function (s) { return xyzOf(s) && baseSpecies(s); });
    if (!ids.length) return;
    var title = ids.join(" + ");
    var names = ids.map(function (s) { return chText(baseSpecies(s).name); }).join(" + ");
    var body = makeWin(title, names + "  (" + CHN[S.ch] + ")", 640);
    body.innerHTML = "<div class='v3d'></div><div class='tools'><button data-a='labels'>Key atoms</button>" +
      "<button data-a='ball'>Ball &amp; stick</button><button data-a='line'>Lines</button><button data-a='spacefill'>Space-filling</button>" +
      "<span class='note'>drag to turn, scroll to zoom; Reset view puts it back</span></div><div class='info'></div>";
    var v = viewer3d($(".v3d", body)), dx = 0, labels = [], show = false;
    ids.forEach(function (sid) {
      var f = frames(xyzOf(sid))[0], xs = f.atoms.map(function (a) { return a.x; });
      var shift = dx - Math.min.apply(null, xs);
      v.addModel(toXYZ(f, shift), "xyz");
      var ka = keyAtoms(f.comment);
      Object.keys(ka).forEach(function (i) { var a = f.atoms[+i]; labels.push([ka[i], a.x + shift, a.y, a.z]); });
      dx += (Math.max.apply(null, xs) - Math.min.apply(null, xs)) + 3.5;
    });
    styleAll(v, "ball"); v.zoomTo(); v.render();
    $(".tools", body).addEventListener("click", function (e) {
      var a = e.target.dataset.a; if (!a) return;
      if (a === "labels") {
        show = !show; v.removeAllLabels();
        if (show) labels.forEach(function (l) { v.addLabel(l[0], { position: { x: l[1], y: l[2], z: l[3] }, fontSize: 11, fontColor: "black", backgroundColor: "white", backgroundOpacity: 0.75, inFront: true }); });
      } else styleAll(v, a);
      v.render();
    });
    $(".info", body).innerHTML = ids.map(function (sid) {
      var sp = baseSpecies(sid), used = sp.used_by.length;
      return "<div><b>" + esc(sid) + "</b> " + esc(chText(sp.name)) + " &middot; " + esc(sp.formula) + " &middot; " +
        (used ? "in " + used.toString() + (used === 1 ? " mechanism" : " mechanisms") + " (" + sp.used_by.map(esc).join(", ") + ")" :
          sp.start_of.length ? "SCAN start of " + sp.start_of.map(esc).join(", ") : "in no mechanism") +
        " &middot; <a href='xyz/species/Ch_" + S.ch + "/" + encodeURIComponent(sid) + ".xyz' download>xyz</a></div>";
    }).join("") + "<div class='note'>" + (function () {
      var d = ids.filter(function (sid) { return baseSpecies(sid).dft; }), f = ids.filter(function (sid) { return !baseSpecies(sid).dft; });
      return !f.length ? "DFT-optimised structures (&omega;B97X-D3BJ/def2-TZVP, CPCM chloroform). " :
        !d.length ? "Starting structures (force field), not DFT (no DFT optimisation has finished well yet). " :
        "DFT-optimised: " + d.map(esc).join(", ") + "; starting structures (force field, not DFT): " + f.map(esc).join(", ") + ". ";
    })() + "Open an xyz file in ASE with <code>ase gui " + esc(ids[0]) + ".xyz</code>.</div>";
  }

  // ------------------------------------------------------------------ a step: diagram, 3D path (IDPP / ASE NEB), info
  function openStep(sid, dir) {
    var ch = S.ch, st = baseStep(sid, ch);
    if (!st) return;
    var rev = dir === "rev" && !!st.rev;          // the step as a mechanism uses it backwards: drawn and played that way
    dir = rev ? "rev" : "fwd";
    var body = makeWin(sid + (rev ? " (backwards)" : ""), (rev ? "reverse of: " : "") + chText(st.name) + "  (" + CHN[ch] + ")", 900);
    body.innerHTML = "<div class='tabs'><button data-p='d' class='on'>Diagram</button><button data-p='x'>Decisions</button><button data-p='p'>3D: TS guess and path</button>" +
      "<button data-p='n'>3D: NEB start</button><button data-p='s'>3D: SCAN</button>" +
      (st.scanres ? "<button data-p='r'>SCAN result</button>" : "") +
      (st.nebres ? "<button data-p='e'>NEB result</button>" : "") +
      (st.otsres ? "<button data-p='o'>TS search</button>" : "") +
      (st.dft.length ? "<button data-p='q'>3D: DFT</button>" : "") + "<button data-p='i'>Details</button></div>" +
      "<div class='pane on' data-p='d'><div class='seg evswitch' role='group' aria-label='Step or energy diagram' hidden><button data-ev='0'>Step</button>" +
      "<button data-ev='1'>Energy</button></div> <div class='seg tsswitch' role='group' aria-label='TS picture' hidden><button data-ts='2d'>2D</button>" +
      "<button data-ts='3d'>3D</button></div><div class='svgbox'>loading&hellip;</div></div>" +
      "<div class='pane' data-p='p'><div class='v3d'></div><div class='tools'><button data-a='play'>&#9654; Play</button>" +
      "<input type='range' min='0' max='1' value='0' aria-label='image'><span class='fr'></span><button data-a='ts'>TS guess</button>" +
      "<button data-a='labels'>Key atoms</button><a download>path .xyz (ase gui)</a></div>" +
      "<div class='info note'>IDPP path (ASE NEB) between the two sides of the step" + (rev ? ", played backwards" : "") +
      "; TS guess: the image whose scanned distance is nearest a typical TS value. Not a DFT result: <code>ase gui " + esc(sid) + "_path.xyz</code></div></div>" +
      "<div class='pane' data-p='n'><div class='v3d'></div><div class='tools'><button data-a='play'>&#9654; Play</button>" +
      "<input type='range' min='0' max='1' value='0' aria-label='image'><span class='fr'></span>" +
      "<button data-a='labels'>Key atoms</button><a download>NEB start .xyz (ase gui)</a></div><div class='info note nebinfo'></div></div>" +
      "<div class='pane' data-p='s'><div class='v3d'></div><div class='tools'><span class='fr'></span>" +
      "<a download>SCAN start .xyz (ase gui)</a></div><div class='info note scaninfo'></div></div>" +
      (st.scanres ? "<div class='pane' data-p='r'><div class='scanchart'></div><div class='v3d'></div><div class='tools'><button data-a='play'>&#9654; Play</button>" +
        "<input type='range' min='0' max='1' value='0' aria-label='SCAN point'><span class='fr'></span><button data-a='ts'>Maximum</button>" +
        "<button data-a='labels'>Key atoms</button><a download>SCAN points .xyz (ase gui)</a></div><div class='info note scanresinfo'></div></div>" : "") +
      (st.nebres ? "<div class='pane' data-p='e'><div class='nebstate'></div><div class='seg nebview' role='group' aria-label='What the 3D view shows'></div>" +
        "<div class='scanchart nebchart'></div><div class='v3d'></div><div class='tools'><button data-a='play'>&#9654; Play</button>" +
        "<input type='range' min='0' max='1' value='0' aria-label='NEB image'><span class='fr'></span><button data-a='ts'>Highest image</button>" +
        "<button data-a='labels'>Key atoms</button><a download>NEB path .xyz (ase gui)</a></div><div class='scanchart nebconv'></div>" +
        "<div class='info note nebresinfo'></div></div>" : "") +
      (st.otsres ? "<div class='pane' data-p='o'><div class='seg otsruns' role='group' aria-label='Which run of the TS search'></div><div class='otsstate'></div>" +
        "<div class='scanchart otschart'></div><div class='v3d'></div><div class='tools'><button data-a='play'>&#9654; Play</button>" +
        "<input type='range' min='0' max='1' value='0' aria-label='Optimisation cycle'><span class='fr'></span><button data-a='ts'>Last cycle</button>" +
        "<button data-a='labels'>Key atoms</button><a download>TS search cycles .xyz (ase gui)</a></div><div class='scanchart otsconv'></div>" +
        "<div class='info note otsinfo'></div></div>" : "") +
      "<div class='pane' data-p='x'>" + decBox(ch, sid, true) + "</div>" +
      (st.dft.length ? "<div class='pane' data-p='q'><div class='v3d'></div><div class='tools'><input type='range' min='0' value='0'><span class='fr'></span></div></div>" : "") +
      "<div class='pane' data-p='i'><div class='info'></div></div>";
    var tabs = $(".tabs", body);
    tabs.addEventListener("click", function (e) {
      var p = e.target.dataset.p; if (!p) return;
      $$(".tabs button", body).forEach(function (b) { b.classList.toggle("on", b.dataset.p === p); });
      $$(".pane", body).forEach(function (b) { b.classList.toggle("on", b.dataset.p === p); });
      if (p === "p") showPath(); if (p === "n") showNEB(); if (p === "s") showSCAN(); if (p === "q") showDFT(); if (p === "r") showScanRes();
      if (p === "e") showNebRes();
      if (p === "o") showOtsRes();
    });
    // the TS above the arrow: the 2D sketch (.ts2d) or the 3D TS guess (.ts3d), when the drawing has both
    var dBox = $(".pane[data-p=d] .svgbox", body), sw = $(".pane[data-p=d] .tsswitch", body);
    sw.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-ts]"); if (!b) return;
      S.ts3d = b.dataset.ts === "3d"; savePrefs(); stepTS(dBox, sw);     // this window (and new ones); not the mechanism view
    });
    /* Step | Energy: the step's drawing, or its two sides and TS on bars at their energies (its own choice, remembered) */
    var ev = $(".pane[data-p=d] .evswitch", body), stepSvg = null;
    function drawStep() {
      if (stepSvg === null) return;
      var se = levels(ch).length ? stepEnergy(ch, sid, dir) : null;
      ev.hidden = !se;
      $$("button", ev).forEach(function (b) { var on = (b.dataset.ev === "1") === (S.senergy && !!se); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      if (S.senergy && se) {
        var v = stepEnergyView(stepSvg, sid, dir, ch);
        if (v.msg) dBox.innerHTML = v.msg; else { dBox.innerHTML = ""; dBox.appendChild(v.svg); }
      } else dBox.innerHTML = stepSvg;
      sw.hidden = !(dBox.querySelector(".ts3d") && dBox.querySelector(".ts2d"));
      stepTS(dBox, sw);
    }
    body.closest(".win").redrawEnergy = drawStep;
    ev.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-ev]"); if (!b) return;
      S.senergy = b.dataset.ev === "1"; savePrefs(); drawStep();
    });
    if (st.drawn === false) dBox.textContent = NODRAW;
    else load("step", ch, sid + "_" + dir).then(function (svg) {
      stepSvg = svg; drawStep();
    }).catch(function () { dBox.textContent = "No drawing for this step."; });
    var mechs = st.used_by.filter(function (m) { return baseMech(m, ch); });
    var reaction = rev ? st.reaction.split(" -> ").reverse().join(" -> ") : st.reaction;
    $(".pane[data-p=i] .info", body).innerHTML = "<p><b>Reaction" + (rev ? " (backwards)" : "") + ":</b> " + esc(reaction) +
      (rev ? " <span class='note'>(reverse of " + esc(st.reaction) + ")</span>" : "") + "</p>" +
      "<p><b>SCAN in mechflow:</b> atoms " + st.scan.atoms.join(", ") + " (from <a data-mol='" + esc(st.start) + "'>" + esc(st.start) + "</a>), " +
      (st.scan.mode === "stretch" ? "stretched" : "brought together") + " from " + st.scan.d0 + " to " + st.scan.to + " &Aring;.</p><p><b>Used by:</b> " +
      (mechs.length ? mechs.map(function (m) { return "<a data-m='" + esc(m) + "'>" + esc(m) + "</a>"; }).join(", ") : "no mechanism") + "</p>" +
      (st.drawnonly ? "" : "<p><b>Step 2 in the project:</b> " + (st.step2 === "scan" ? "a SCAN (<code>step2: scan</code>)" : "an NEB-CI") + ".</p>") +
      (st.cl ? "<p class='clline'><b>On the cluster</b> (mechflow status, " + esc((META.ch[ch].cluster || {}).when || "") + "): " + esc(st.cl[0]) + " &ndash; " +
        esc(st.cl[1]) + "</p>" : "") +
      (st.drawnonly ? "<p class='clline'><b>Drawn only</b>: this step is not in the project on the cluster, so nothing is calculated " +
        "for it here; it is one event of a concerted step that the cluster SCANs one event at a time (2026-12-20).</p>" : "") +
      splitInfo(sid, ch) + extraJobs(st.extra) +
      "<p class='note'>DFT results appear here after the calculations, once the website is rebuilt.</p>";
    $(".pane[data-p=i] .info", body).addEventListener("click", function (e) {
      if (e.target.dataset.m) { setTab("mech"); showMech(e.target.dataset.m); }
      if (e.target.dataset.mol) openMol([e.target.dataset.mol]);
    });

    var pv = null;
    function showPath() {
      if (pv) return;
      if (st.path === false) { pv = true; $(".pane[data-p=p]", body).innerHTML = "<div class='info'>No TS guess or path for this step yet (make_paths.py, then rebuild the website).</div>"; return; }
      load("path", ch, sid).then(function (P) {
        var pane = $(".pane[data-p=p]", body), hrefP = "xyz/ts_guesses/Ch_" + ch + "/" + encodeURIComponent(sid) + "_path.xyz";
        var info0 = $(".info", pane).innerHTML, dl = $("a[download]", pane), T = st.tspimg && st.tspimg.counts ? st.tspimg : null;
        var view = "path", shown = null, token = 0;
        pv = true;
        function dropBlob() { if (dl.ppBlob) { URL.revokeObjectURL(dl.ppBlob); dl.ppBlob = null; } }
        function setView(v) {
          view = v;
          $$(".pview button", pane).forEach(function (b) { var on = b.dataset.v === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
          pane.dataset.view = v;
        }
        function showTSPath() {          // the TS-guess path itself (make_paths.py: IDPP between the two sides as drawn)
          token++; dropBlob(); shown = null; setView("path");
          playPath(pane, P, typeof P.ts === "number" ? P.ts : 0, hrefP);
          $(".info", pane).innerHTML = info0;
          pane.dataset.images = "";
        }
        /* the NEB that the tick asks for, with n images between its two ends (make_neb_counts.py --drawn): the start as in
           this path, the far end with the step's bonds changed (force field), ASE IDPP through this path's TS guess */
        function showNEBn(n) {
          setView("neb");
          if (!imgPreview("tsp", n)) n = st.nimages;
          if (!imgPreview("tsp", n)) n = T.counts[0];
          if (n === shown) return;
          var my = ++token;
          load("tspn", ch, sid + "_" + n).then(function (D) {
            if (my !== token) return;
            var xyz = nebnXYZ(D, sid), file = sid + "_neb_from_TS_path_" + n + "_images.xyz";
            dropBlob();
            dl.ppBlob = URL.createObjectURL(new Blob([xyz], { type: "chemical/x-xyz" }));
            shown = n;
            playPath(pane, { xyz: xyz, changed: P.changed }, typeof D.ts === "number" ? D.ts : null, dl.ppBlob, { file: file });
            var list = function (a) { return (a || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); };
            var flags = (D.flags || []).map(function (f) { return "<li class='nebflag'>" + esc(f) + "</li>"; }).join("");
            $(".info", pane).innerHTML = "<p>The NEB that the tick above asks for, as it would be built now: <span class='nebn'>" + n +
              "</span> images between its two ends by ASE's IDPP" + (typeof D.ts === "number" ? ", from the start through this path's TS guess (image " + D.ts +
              ", the TS guess button) to the far end" : "") + ". Each number is its own ASE IDPP path between the same ends. On the cluster both ends " +
              "(force field) are optimised first, and ORCA makes its own path between them" + (typeof D.ts === "number" ? " through the TS guess (NEB_TS_XYZFILE)" : "") +
              " with the project's number of images. Not a DFT result: <code>ase gui " + esc(file) + "</code>.</p>" +
              (flags ? "<p><b>Look at:</b></p><ul>" + flags + "</ul>" : "<p>No atoms of different molecules come too close along the path.</p>") +
              "<p><b>Start</b>:</p><ul>" + list(T.left) + "</ul><p><b>Other end</b>:</p><ul>" + list(T.right) + "</ul>";
            pane.dataset.images = n;
          }).catch(function () { if (my === token) showTSPath(); });
        }
        /* Geoff, 2026-11-17: "is there an option to select the TS guess and path": a tick asks for the step's NEB to start
           from this path (make_neb.py neb_from_drawing.json: the ends from the drawing, and NEB_TS_XYZFILE); 2026-11-20: and
           with how many images ("allow the user to change the number of steps in the NEB given by TS guess and path") */
        $(".v3d", pane).insertAdjacentHTML("beforebegin", st.nebdrawn ?
          "<div class='review tspdone'>This step's NEB already starts from the drawing" + (st.nebts ? " and through this TS guess" : "") +
          " (<i>3D: NEB start</i>, where its number of images is chosen).</div>" : reviewBar("tsp") +
          (T ? "<div class='seg pview' role='group' aria-label='What the 3D view shows'><button data-v='path' class='on' aria-pressed='true'>The TS-guess path (" +
            frames(P.xyz).length + " images)</button><button data-v='neb' aria-pressed='false'>The NEB from it</button></div>" : ""));
        var sel = !st.nebdrawn && T ? $("select[data-img]", pane) : null, note = $(".nebimgnote", pane);
        if (sel) {
          sel.addEventListener("change", function () { setView("neb"); });     // a number chosen: show that NEB
          sel.ppSync = function (r) {
            var w = imgWant(r);
            if (!$("option[value='" + w + "']", sel)) sel.insertAdjacentHTML("beforeend", imgOption("tsp", w));
            if (sel.value !== String(w)) sel.value = String(w);
            note.textContent = imgNote("tsp", r);
            if (view === "neb") showNEBn(w);
          };
          $(".pview", pane).addEventListener("click", function (e) {
            var b = e.target.closest("button[data-v]"); if (!b) return;
            if (b.dataset.v === "path") showTSPath(); else showNEBn(imgWant(rv(ch, sid)));
          });
          sel.ppSync(rv(ch, sid));
        }
        showTSPath();
      }).catch(function () { $(".pane[data-p=p]", body).innerHTML = "<div class='info'>No path for this step.</div>"; });
    }
    /* a path (all images of an xyz file) in a pane: play, slider, key atoms, the bonds that change dashed;
       tsFrame: the image marked as the TS guess and shown first (null: none); opts.mark: the TS guess's image, marked only;
       opts.file: the name to download it as. Called again on the same pane (another number of images), it shows the new
       path in the same viewer, from the same view and as far along the path */
    function playPath(pane, P, tsFrame, href, opts) {
        opts = opts || {};
        var fr = frames(P.xyz), n = fr.length, box = $(".v3d", pane), again = !!pane.ppStop;
        var before = again ? pane.ppAt() : null;
        if (again) pane.ppStop();
        var v = again && box.v3dViewer ? box.v3dViewer : viewer3d(box);
        if (again) { v.removeAllModels(); v.removeAllShapes(); v.removeAllLabels(); }
        v.addModelsAsFrames(P.xyz, "xyz"); styleAll(v, "ball");
        if (!again) v.zoomTo();
        /* position k on the slider shows frame at(k): backwards, from the step's right side to its left side */
        var back = rev && !opts.noRev;
        var at = function (k) { return back ? n - 1 - k : k; };
        var mark = typeof opts.mark === "number" ? opts.mark : tsFrame;
        var slider = $("input[type=range]", pane), lab = $(".fr", pane), timer = null, labels = !!pane.ppLabels;
        if (!$("button[data-a=prev]", pane)) {      // one image back / on (Geoff, 2026-12-28: "arrows so I can click a button to change images")
          slider.insertAdjacentHTML("beforebegin", "<button data-a='prev' title='previous image (left arrow key)' aria-label='previous image'>&#9664;</button>");
          slider.insertAdjacentHTML("afterend", "<button data-a='next' title='next image (right arrow key)' aria-label='next image'>&#9654;&#xFE0E;</button>");
        }
        var k = before !== null ? Math.round(before * (n - 1)) : at(tsFrame === null ? 0 : tsFrame);
        var ka = keyAtoms((xyzOf(st.start, ch) || "").split(/\r?\n/)[1]), d = Array.isArray(P.d) ? P.d : [];
        slider.max = n - 1;
        var dl = $("a[download]", pane);
        dl.href = href; dl.setAttribute("download", opts.file || "");
        function draw() {
          var j = at(k), f = fr[j];
          Promise.resolve(v.setFrame(j)).then(function () {
            v.removeAllShapes(); v.removeAllLabels();
            (P.changed || []).forEach(function (pr) {
              var a = f.atoms[pr[0]], b = f.atoms[pr[1]];
              if (a && b) v.addCylinder({ start: { x: a.x, y: a.y, z: a.z }, end: { x: b.x, y: b.y, z: b.z }, radius: 0.08, color: st.colour, dashed: true, fromCap: 1, toCap: 1 });
            });
            if (labels) Object.keys(ka).forEach(function (i) { var a = f.atoms[+i]; if (a) v.addLabel(ka[i], { position: { x: a.x, y: a.y, z: a.z }, fontSize: 11, fontColor: "black", backgroundColor: "white", backgroundOpacity: 0.75, inFront: true }); });
            if (opts.extra) opts.extra(v, j, f, n);          // e.g. the NEB start's held distances at its two ends
            v.render();
          });
          slider.value = k;
          lab.textContent = opts.label ? opts.label(j) : "image " + k + "/" + (n - 1) + (mark !== null && mark !== undefined && j === mark ? "  (TS guess)" : "") + (typeof d[j] === "number" ? "  d = " + d[j].toFixed(2) + " Å" : "");
          if (opts.onFrame) opts.onFrame(j);
        }
        draw();
        slider.oninput = function () { k = +slider.value; draw(); };
        var tools = $(".tools", pane), play = $("button[data-a=play]", pane);
        if (tools.ppClick) tools.removeEventListener("click", tools.ppClick);
        tools.ppClick = function (e) {
          var a = e.target.dataset.a;
          if (a === "ts" && tsFrame !== null) { k = at(tsFrame); draw(); }
          if (a === "labels") { labels = pane.ppLabels = !labels; draw(); }
          if (a === "prev" || a === "next") { pane.ppStop(); k = Math.max(0, Math.min(n - 1, k + (a === "next" ? 1 : -1))); draw(); }
          if (a === "play") {
            if (timer) { clearInterval(timer); timer = null; e.target.innerHTML = "&#9654; Play"; return; }
            e.target.innerHTML = "&#10073;&#10073; Pause";
            timer = setInterval(function () { if (!document.body.contains(pane)) { clearInterval(timer); return; } k = (k + 1) % n; draw(); }, Math.max(60, Math.round(4000 / n)));
          }
        };
        tools.addEventListener("click", tools.ppClick);
        pane.ppStop = function () { if (timer) { clearInterval(timer); timer = null; } if (play) play.innerHTML = "&#9654; Play"; };
        pane.ppAt = function () { return n > 1 ? k / (n - 1) : 0; };
        pane.ppGo = function (j) { k = at(j); draw(); };
        pane.ppStep = function (d) { pane.ppStop(); k = Math.max(0, Math.min(n - 1, k + d)); draw(); };        // show image j (e.g. a point clicked on a curve)
        return v;
    }
    /* the SCAN option: what a SCAN of the step would start from (built from the DFT structures as mechflow builds it),
       the pair it drives (dashed) and where to (arrow) */
    var sv = null;
    function showSCAN() {
      if (sv) return;
      var pane = $(".pane[data-p=s]", body);
      if (st.scanstart !== true) {
        sv = true;
        pane.innerHTML = "<div class='info'>No SCAN start for this step" + (typeof st.scanstart === "string" ? ": " + esc(st.scanstart) : "") + ".</div>";
        return;
      }
      load("scan", ch, sid).then(function (P) {
        var v = viewer3d($(".v3d", pane)), f = frames(P.xyz)[0];
        sv = v;
        $(".v3d", pane).insertAdjacentHTML("beforebegin", reviewBar("scan"));
        v.addModel(P.xyz, "xyz"); styleAll(v, "ball"); v.zoomTo();
        var a = f.atoms[P.i], b = f.atoms[P.j], pa = { x: a.x, y: a.y, z: a.z }, pb = { x: b.x, y: b.y, z: b.z };
        v.addCylinder({ start: pa, end: pb, radius: 0.07, color: st.colour, dashed: true, fromCap: 1, toCap: 1 });
        /* the arrow: how far, and which way, the SCAN moves the pair (drawn on the second atom, along the pair's line) */
        var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, mv = P.to - P.d0;
        var end = { x: b.x + dx / L * mv, y: b.y + dy / L * mv, z: b.z + dz / L * mv };
        if (Math.abs(mv) > 0.05) v.addArrow({ start: pb, end: end, radius: 0.09, radiusRatio: 2.2, mid: 0.8, color: "#c62828" });
        /* the two scanned atoms: a halo in the step's colour, named with the molecule each is on ("C5 (I4a)"); the other atoms
           whose bonds change in the step: a grey halo (Geoff, 2026-11-17) */
        var nm = function (n, m) { return n + (m ? " (" + m + ")" : ""); }, ni = nm(P.ni || P.li, P.mi), nj = nm(P.nj || P.lj, P.mj);
        [[P.i, ni], [P.j, nj]].forEach(function (q) {
          var t = f.atoms[q[0]]; if (!t) return;
          v.addSphere({ center: { x: t.x, y: t.y, z: t.z }, radius: 0.85, color: st.colour, opacity: 0.45 });
          v.addLabel(q[1], { position: { x: t.x, y: t.y, z: t.z }, fontSize: 12, fontColor: "black", backgroundColor: "white", backgroundOpacity: 0.85, inFront: true });
        });
        (P.others || []).forEach(function (o) {
          var t = f.atoms[o[0]]; if (!t) return;
          v.addSphere({ center: { x: t.x, y: t.y, z: t.z }, radius: 0.7, color: "#8a8a8a", opacity: 0.35 });
          v.addLabel(nm(o[1], o[2]), { position: { x: t.x, y: t.y, z: t.z }, fontSize: 10, fontColor: "#444444", backgroundColor: "white", backgroundOpacity: 0.6, inFront: true });
        });
        sv.scanAtoms = { pair: [ni, nj], others: (P.others || []).map(function (o) { return nm(o[1], o[2]); }) };
        v.render();
        $(".fr", pane).textContent = ni + " – " + nj + ": " + P.d0.toFixed(2) + " → " + Number(P.to).toFixed(2) + " Å, " + P.n + " points";
        $("a[download]", pane).href = "xyz/scan/Ch_" + ch + "/" + encodeURIComponent(sid) + "_scan_start.xyz";
        var notes = (P.notes || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
        $(".scaninfo", pane).innerHTML = "<p><b>The SCAN option</b> (Step 2Ba; what mechflow runs when <code>neb.enabled</code> is false): " +
          "it starts from " + esc(P.how) + " and " + (P.mode === "stretch" ? "stretches " : "brings together ") + esc(ni) + " – " + esc(nj) +
          " (dashed; halo in the step's colour) from " + P.d0.toFixed(2) + " to " + Number(P.to).toFixed(2) + " Å (red arrow) in " + P.n + " points, " + P.step + " Å apart. " +
          ((P.others || []).length ? "The other atoms whose bonds change in the step have a grey halo: " + esc(sv.scanAtoms.others.join(", ")) + ". " : "") +
          "At every point all the other atoms are optimised with only this distance held, and the highest point is the TS guess.</p>" +
          "<p>Compared with the NEB: only the start is fixed. The path is whatever that relaxation finds, so the way a group comes in " +
          "or leaves (along the p orbital, along a hydrogen bond) is not set by the start; the NEB fixes both ends, and its path is optimised between them.</p>" +
          scanCheck(P) +
          (notes ? "<p>How the start was built:</p><ul>" + notes + "</ul>" : "");
      }).catch(function () { pane.innerHTML = "<div class='info'>No SCAN start for this step.</div>"; });
    }
    /* the chemistry check of a SCAN start (make_neb.judge_start): what does not make sense in it, why where it cannot be
       helped, and the NEB start's end where that one is set up for the step */
    function scanCheck(P) {
      return scanOne(P) + scanCheck1(P);
    }
    /* a SCAN of a complex whose two atoms are on one molecule drives only that molecule (Geoff, 2026-11-17) */
    function scanOne(P) {
      if (!P.inside) return "";
      var u = P.undriven || [], b = P.und_bonds || [];
      return "<p class='scanbad scanone'><b>Only " + esc(P.inside) + " is driven:</b> both scanned atoms are on " + esc(P.inside) + ", so " +
        esc(u.join(" and ")) + (u.length > 1 ? " are" : " is") + " not driven" +
        (b.length ? ": what " + (u.length > 1 ? "they do" : "it does") + " in the step (" + esc(b.join(", ")) + ") has to follow by itself" : "") +
        ". The NEB fixes both ends (<i>3D: NEB start</i>).</p>";
    }
    function scanCheck1(P) {
      var c = P.check || [];
      if (!c.length) return "<p class='scanok'><b>Chemistry check:</b> nothing out of place (each proton on line with the lone pair " +
        "it goes to, each nucleophile with its lone pair at its carbon, on the face that gives the product's hands).</p>";
      return "<p class='scanbad'><b>Chemistry check:</b> this start does not make chemical sense as it is:</p><ul>" +
        c.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        (P.inherent ? "<p>It cannot be helped: " + esc(P.inherent) + ".</p>" : "") +
        (P.setup ? "<p>The NEB start's " + esc(P.setup) + " end (<i>3D: NEB start</i>, its " + (P.setup === "left" ? "first" : "last") +
          " image) is set up for the step. mechflow builds a SCAN start from the Step 1 structures, so a SCAN would have to be " +
          "started from a structure like that one by hand.</p>" : "");
    }
    /* the tick and note of your Step 2 review, at the top of the NEB and SCAN panes */
    function reviewBar(kind) {
      var r = rv(ch, sid);
      return "<div class='review' data-ch='" + esc(ch) + "' data-sid='" + esc(sid) + "'><label><input type='checkbox' data-ok='" + kind + "'" +
        (r[kind] ? " checked" : "") + "> " + (kind === "tsp" ? "Start this step's NEB from this TS-guess path (ends from the drawing, through its TS guess)" :
        "I am happy with this " + (kind === "neb" ? "NEB start" : "SCAN start")) +
        " <span class='rvone'>(one choice per step: NEB start, SCAN or TS-guess path; ticking one takes off the others)</span></label>" +
        "<input type='text' class='rnote' maxlength='300' aria-label='your note on this step' placeholder='your note on " + esc(sid) +
        (Rv.shared ? " (saved with the ticks; Steps tab: mechflow approve lines)" : " (kept in this browser; Steps tab: download, mechflow approve lines)") +
        "' value='" + esc(r.note || "") + "'><span class='rvwho'>" + esc(rvWho(r)) + "</span>" +
        (kind === "neb" && st.nebimg ? imgChoice("neb", r) : "") +
        (kind === "tsp" && st.tspimg ? (st.tspimg.counts ? imgChoice("tsp", r) :
          "<div class='nebimgbar nebimgnone'>No NEB can be built from this TS-guess path: " + esc(st.tspimg.none || "") + "</div>") : "") + "</div>";
    }
    /* the number of images of the step's NEB (Geoff, 2026-11-20: "change the number of images in a NEB in ASE in the
       website and tick that and that number of images"): each count is a path made by ASE's IDPP between the same two
       ends (make_neb_counts.py); the count chosen is kept with the review (img) and goes into project.yaml (neb_images) */
    /* kind "neb": the NEB start tab (the NEB between the DFT ends); "tsp": the TS-guess path tab (the NEB that its tick
       asks for: the ends from the drawing, through the TS guess). One number of images per step (the review's img) */
    function imgCounts(kind) {
      var c = kind === "tsp" ? st.tspimg : st.nebimg;
      return c && c.counts ? c.counts : [];
    }
    function imgPreview(kind, n) { return imgCounts(kind).indexOf(n) >= 0; }
    function imgWant(r) { return r.img || st.nimages || (st.nebimg && st.nebimg.own); }
    function imgOption(kind, n) {
      return "<option value='" + n + "'>" + n + (n === st.nimages ? " (now in the project)" : "") + (imgPreview(kind, n) ? "" : " (no preview)") + "</option>";
    }
    function imgChoice(kind, r) {
      var opts = imgCounts(kind).slice(), w = imgWant(r);
      if (st.nimages && opts.indexOf(st.nimages) < 0) opts.push(st.nimages);
      if (w && opts.indexOf(w) < 0) opts.push(w);
      opts.sort(function (a, b) { return a - b; });
      return "<div class='nebimgbar'><label>Images between the two ends: <select data-img='1' aria-label='number of images of the NEB'>" +
        opts.map(function (n) { return imgOption(kind, n); }).join("") + "</select></label> <span class='nebimgnote'></span></div>";
    }
    function imgNote(kind, r) {
      var w = imgWant(r);
      if (r.scan) return "This step's SCAN is ticked, so its NEB (and this number) is not used.";
      var s = !imgPreview(kind, w) ? "No ASE path with " + w + " images here: " +
        (kind === "tsp" ? "the NEB is shown with " + st.nimages + ". " : "the path shown has " + st.nebimg.own + ". ") : "";
      if (r.img && r.img !== st.nimages) s += "Your choice; the project still has " + st.nimages + " until it is rebuilt with it (Steps tab: the mechflow lines).";
      else if (r.img) s += "Your choice, as the project has it.";
      return s;
    }
    /* the NEB starting path: the step's two ends from the DFT structures (make_neb.py), ASE IDPP images between them */
    var nv = null;
    function showNEB() {
      if (nv) return;
      var pane = $(".pane[data-p=n]", body);
      if (st.neb !== true) {
        nv = true;
        pane.innerHTML = "<div class='info'>No NEB starting path for this step" + (typeof st.neb === "string" ? ": " + esc(st.neb) : "") + ".</div>";
        return;
      }
      load("neb", ch, sid).then(function (P) {
        nv = true;
        var own = P.images - 2, href0 = "xyz/neb/Ch_" + ch + "/" + encodeURIComponent(sid) + "_neb.xyz";
        var shown = null, token = 0, dl = $("a[download]", pane);
        var list = function (a) { return (a || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""); };
        /* the distances held while an end of more than one molecule is optimised on the cluster (%GEOM Constraints; Geoff,
           2026-11-21), atoms numbered from 0 as in the xyz file */
        var held = function (side) {
          var h = (P.held || {})[side];
          return h && h.length ? "<p class='nebheld'>Held while this end is optimised on the cluster (green in 3D at " +
            (side === "left" ? "the first image" : "the last image") + "): " + h.map(function (x) { return esc(x[1]); }).join("; ") + ".</p>" : "";
        };
        /* the held distances drawn at the two ends of the path: green sleeves (left end = image 0, right end = the last
           image; the frames run from the step's left side to its right side) */
        var heldDraw = function (v, j, f, n) {
          var h = (P.held || {})[j === 0 ? "left" : j === n - 1 ? "right" : ""], drawn = 0;
          (h || []).forEach(function (x) {
            if (x[0].length !== 2) return;
            var a = f.atoms[x[0][0]], b = f.atoms[x[0][1]];
            /* a green sleeve: wider than the dashed line of a bond that changes (often the same pair), so both show */
            if (a && b) { v.addCylinder({ start: { x: a.x, y: a.y, z: a.z }, end: { x: b.x, y: b.y, z: b.z }, radius: 0.16,
                                          color: "#2e9d3a", opacity: 0.5, fromCap: 1, toCap: 1 }); drawn++; }
          });
          pane.dataset.held = drawn;         // (for the tests: how many are drawn on this image)
        };
        function info(n, flagList, file) {
          var flags = (flagList || []).map(function (f) { return "<li class='nebflag'>" + esc(f) + "</li>"; }).join("");
          /* a path of its own (Geoff, 2026-12-06: from the SCAN's points; 2026-12-14: between the ends the cluster
             optimised, urea S31b): ORCA starts from it (mechflow neb.path, Restart_ALLXYZFile) instead of making its own */
          var given = st.nebfrom === "cluster" || st.nebfrom === "scan";
          $(".nebinfo", pane).innerHTML = "<p>The starting path of an NEB-CI" + (rev ? " (played backwards)" : "") + ": " +
            (st.nebfrom === "cluster" && st.nebends === "dft" ? "built between the DFT minima of the two sides (Step 1 structures, as make_neb places them), " +
             "with the right end renumbered (the same structure, other atom numbers) so that both ends number every centre's atoms the same way " +
             "round, and turned onto the left one (see <i>Right end</i>); then " + (st.nebinterp === "idpp" ? "ASE IDPP between them" :
             "a path in internal coordinates") + "; <span class='nebn'>" + n + "</span> images between the ends" :
             st.nebfrom === "cluster" ? "built between the two ends the cluster optimised (as they came out; the right end renumbered and turned " +
             "onto the left one where needed, see <i>Right end</i>), in internal coordinates: each molecule's bond lengths, angles and dihedrals " +
             "go from one end to the other, the molecules move as wholes round the reaction, and a proton that changes molecule crosses in the " +
             "middle of the path; <span class='nebn'>" + n + "</span> images between the ends" :
             st.nebfrom === "scan" ? "the SCAN's points, interpolated along them; <span class='nebn'>" + n + "</span> images between its first and last points" :
             (st.nebdrawn ? "built from the drawing like the TS-guess path (the start as drawn, the far end with the step's bonds changed, " +
             "force field; both ends optimised first on the cluster)" + (st.nebts ? ", and the NEB starts through the TS guess of the TS-guess path " +
             "(NEB_TS_XYZFILE)" : "") + ", " : "the two ends from the DFT-optimised structures, ") +
            "<span class='nebn'>" + n + "</span> images between them by ASE's IDPP interpolation" +
            (st.nebimg && st.nebimg.counts.length > 1 ? " (another number: <i>Images between the two ends</i> above; each is its own ASE IDPP path between the same ends)" : "")) +
            ". Not a DFT result: <code>ase gui " + esc(file) + "</code>. On the cluster an end of more than one molecule is optimised before the NEB runs " +
            "(the distances listed under it held, so that its molecules stay as set up for the step), " +
            (given ? "and ORCA starts from this path itself (<code>Restart_ALLXYZFile</code>), with these images and the ends as optimised.</p>" :
             "and ORCA makes its own IDPP path between them with the project's number of images.</p>") +
            (flags ? "<p><b>Look at:</b></p><ul>" + flags + "</ul>" : "<p>No atoms of different molecules come too close along the path.</p>") +
            "<p><b>Left end</b> (" + esc(P.reaction_left) + "):</p><ul>" + list(P.left) + "</ul>" + held("left") +
            "<p><b>Right end</b> (" + esc(P.reaction_right) + "):</p><ul>" + list(P.right) + "</ul>" + held("right");
        }
        function dropBlob() { if (dl.ppBlob) { URL.revokeObjectURL(dl.ppBlob); dl.ppBlob = null; } }
        function showOwn() {
          dropBlob(); shown = own;
          playPath(pane, P, null, href0, { mark: st.nebimg ? st.nebimg.ts : null, extra: heldDraw });
          info(own, P.flags, sid + "_neb.xyz");
          pane.dataset.images = own;
        }
        function show(n) {                 // the path with n images between the ends (the step's own if there is none)
          if (!imgPreview("neb", n) || n === own) { token++; if (shown !== own) showOwn(); return; }
          if (n === shown) return;
          var my = ++token;
          load("nebn", ch, sid + "_" + n).then(function (D) {
            if (my !== token) return;      // another count was chosen in the meantime
            var xyz = nebnXYZ(D, sid), file = sid + "_neb_" + n + "_images.xyz";
            dropBlob();
            dl.ppBlob = URL.createObjectURL(new Blob([xyz], { type: "chemical/x-xyz" }));
            shown = n;
            playPath(pane, { xyz: xyz, changed: P.changed }, null, dl.ppBlob, { mark: D.ts, file: file, extra: heldDraw });
            info(n, D.flags, file);
            pane.dataset.images = n;
          }).catch(function () { if (my === token) showOwn(); });
        }
        $(".v3d", pane).insertAdjacentHTML("beforebegin", reviewBar("neb"));
        var sel = $("select[data-img]", pane), note = $(".nebimgnote", pane);
        if (sel) {
          /* the review says which count (yours, else the project's): the list and the path follow it, also when it changes
             in another tab or comes from the repository (refreshBars) */
          sel.ppSync = function (r) {
            var w = imgWant(r);
            if (!$("option[value='" + w + "']", sel)) sel.insertAdjacentHTML("beforeend", imgOption("neb", w));
            if (sel.value !== String(w)) sel.value = String(w);
            note.textContent = imgNote("neb", r);
            show(w);
          };
          sel.ppSync(rv(ch, sid));
        } else showOwn();
      }).catch(function () { pane.innerHTML = "<div class='info'>No NEB starting path for this step.</div>"; });
    }
    /* a SCAN that ran on the cluster (make_website.scan_result, mechflow's own reader): its energy curve, every point in
       3D, the maximum (mechflow's TS guess) marked (Geoff, 2026-11-20: "put the SCAN curves of S1, S2a, S4b on the site") */
    var rv_ = null;
    function showScanRes() {
      if (rv_) return;
      rv_ = true;
      var pane = $(".pane[data-p=r]", body);
      load("scanres", ch, sid).then(function (D) {
        var nm = D.names || ["atom " + D.i, "atom " + D.j], n = D.d.length, last = n - 1;
        var kj = function (x) { return (x >= 0 ? "+" : "") + x.toFixed(1); };
        var xyz = nebnXYZ(D, sid, function (f) {
          return sid + " SCAN point " + f + " (image " + D.image[f] + "): d(" + nm[0] + "-" + nm[1] + ") = " + D.d[f].toFixed(3) + " A, dE = " + D.e[f].toFixed(2) + " kJ/mol";
        });
        var chart = scanChart(D, nm), box = $(".scanchart", pane);
        box.innerHTML = chart;
        var cur = $(".scur", box);
        var blob = URL.createObjectURL(new Blob([xyz], { type: "chemical/x-xyz" }));
        playPath(pane, { xyz: xyz, changed: [[D.i, D.j]], d: D.d }, typeof D.max === "number" ? D.max : null, blob, {
          noRev: true, file: sid + "_scan_points.xyz",
          label: function (j) {
            return "point " + j + "/" + last + " (image " + D.image[j] + ")  d = " + D.d[j].toFixed(3) + " Å  ΔE = " + kj(D.e[j]) + " kJ/mol" +
              (j === D.max ? "  (maximum)" : "");
          },
          onFrame: function (j) {
            var c = $(".spt[data-k='" + j + "']", box);
            if (c && cur) { cur.setAttribute("cx", c.getAttribute("cx")); cur.setAttribute("cy", c.getAttribute("cy")); }
            pane.dataset.point = j;
            pane.dispatchEvent(new CustomEvent("ppframe", { detail: j }));
          }
        });
        box.addEventListener("click", function (e) {
          var c = e.target.closest(".spt"); if (c) pane.ppGo(+c.dataset.k);
        });
        var mx = typeof D.max === "number" ? D.max : null, stopped = D.planned && n < D.planned;
        /* the TS tick (Geoff, 2026-12-06: "set it to obtain TS from scan/neb, the ticks means I am happy to perform TS
           calculations on those points"): the TS search (OptTS) from the point shown, the maximum unless another one is
           chosen; kept with the review (ts, tsat = the point's image, tspart = its part of a resumed SCAN) */
        var tsbar = document.createElement("div");
        tsbar.className = "review tsreview"; tsbar.dataset.ch = ch; tsbar.dataset.sid = sid;
        pane.insertBefore(tsbar, box);
        var curPt = mx !== null ? mx : 0;
        var ptText = function (j) {
          return "point " + j + " (image " + D.image[j] + (D.parts > 1 ? " of part " + D.part[j] : "") + ", d = " + D.d[j].toFixed(3) + " Å, ΔE = " + kj(D.e[j]) + " kJ/mol)";
        };
        var scanTs = function (r) { return !!(r.ts && r.tsfrom !== "neb"); };   // a TS tick from this SCAN (not from an NEB)
        var storedPt = function (r) {            // the point of a tick: its image (and part), else the maximum
          if (!scanTs(r)) return null;
          if (!r.tsat) return mx;
          for (var j = n - 1; j >= 0; j--) if (D.image[j] === r.tsat && (D.part[j] || 1) === (r.tspart || 1)) return j;
          return -1;
        };
        var otsPt = (function () {               // the point its OptTS on the cluster starts from (st.ots), else -1
          var o = st.ots;
          if (!o || o.src !== "scan") return -1;
          for (var j = n - 1; j >= 0; j--) if (D.image[j] === o.image && (D.part[j] || 1) === o.part) return j;
          return -1;
        })();
        var otsLine = function (r, sp) {
          var o = st.ots;
          if (!o) return "";
          var at = o.src === "scan" ? (otsPt >= 0 ? ptText(otsPt) : "image " + o.image + " of part " + o.part + " (not among these points)") :
            o.src === "neb" ? "its NEB (" + (o.ci ? "the climbing image" : "image " + o.image) + ")" : "a structure that is none of these points";
          var off = scanTs(r) && sp !== null && sp >= 0 && o.src === "scan" && sp !== otsPt;
          return "<div class='rvone otsline'>On the cluster (" + esc((META.ch[ch].cluster || {}).when || "") + ") its OptTS starts from " + at + "." +
            (off ? " <span class='scanbad'>That is not the point ticked: the Steps tab's TS lines replace it.</span>" : "") +
            (otsPt >= 0 && otsPt !== curPt ? " <button data-a='otsgo'>Show it</button>" : "") + "</div>";
        };
        var tsSync = function () {
          var r = rv(ch, sid), sp = storedPt(r), mineS = scanTs(r);
          tsbar.innerHTML = "<label><input type='checkbox' data-ts='1'" + (mineS ? " checked" : "") + "> Start the TS search (OptTS) from " +
            (mineS ? (sp === -1 ? "image " + r.tsat + (r.tspart ? " of part " + r.tspart : "") + " (not in this SCAN result)" :
              sp === null ? "the maximum (none in this SCAN result)" : (!r.tsat ? "the maximum, " : "") + ptText(sp)) :
              (curPt === mx ? "the maximum, " : "this point, ") + ptText(curPt)) + "</label>" +
            (mineS && sp !== curPt ? " <button data-a='tsuse'>Use point " + curPt + " instead</button>" : "") +
            (mineS && sp !== null && sp >= 0 && sp !== curPt ? "<button data-a='tsgo'>Show the ticked point</button>" : "") +
            (r.ts && !mineS ? "<div class='rvone'>Ticked now: the TS search from " + esc(tsWhere(r)) + " (its <i>NEB result</i> tab); a tick here moves it to this SCAN.</div>" : "") +
            "<div class='tsnebrow'><label><input type='checkbox' data-tsneb='1'" + (r.tsneb ? " checked" : "") + (nebok === true ? "" : " disabled") +
            "> Or retry with an NEB starting from this SCAN's points:</label> <select data-tsnebn aria-label='images of the NEB from the SCAN'" +
            (nebok === true ? "" : " disabled") + ">" + [11, 15, 23, 31, 47, 50, 63, 100].map(function (k) {
              return "<option value='" + k + "'" + (k === (r.tsneb ? (r.tsnebn || 50) : nebN) ? " selected" : "") + ">" + k + "</option>";
            }).join("") + "</select> images between its first and last point, spaced evenly along the SCAN" +
            (nebok === true ? (st.nebscan ? " <span class='rvone'>(built: " + st.nebscan + " images; <i>3D: NEB start</i> shows it)</span>" : "") :
              " <span class='scanbad'>Not possible: " + esc(String(nebok || "")) + ".</span>") + "</div>" +
            otsLine(r, sp) +
            "<div class='rvone'>One choice after the SCAN: the TS search from a point, or the NEB retry." +
            (S.tickmode !== "ts" ? " The Steps table and the network show these ticks when <i>Ticks</i> (top) is set to the TS search." : "") + "</div>" +
            "<span class='rvwho'>" + esc(rvWho(r)) + "</span>";
        };
        var nebok = (st.scanres || {}).nebok, nebN = 50;
        var tsSet = function (on, j) {
          var atMax = mx !== null && j === mx;
          Rv.setTS(ch, sid, on, atMax ? 0 : D.image[j], !atMax && D.parts > 1 ? D.part[j] : 0);
        };
        tsbar.tsSync = tsSync;
        tsbar.addEventListener("change", function (e) {
          var t = e.target, sel = $("select[data-tsnebn]", tsbar);
          if (t.dataset.ts) tsSet(t.checked, curPt);
          else if (t.dataset.tsneb) Rv.setTSNEB(ch, sid, t.checked, sel ? +sel.value : 50);
          else if (t.hasAttribute("data-tsnebn")) {
            nebN = +t.value;
            if (rv(ch, sid).tsneb) Rv.setTSNEB(ch, sid, true, nebN);
          }
        });
        tsbar.addEventListener("click", function (e) {
          var a = e.target.dataset.a;
          if (a === "tsuse") tsSet(true, curPt);
          else if (a === "tsgo") { var sp = storedPt(rv(ch, sid)); if (sp !== null && sp >= 0) pane.ppGo(sp); }
          else if (a === "otsgo" && otsPt >= 0) pane.ppGo(otsPt);
        });
        pane.addEventListener("ppframe", function (e) { curPt = e.detail; tsSync(); });
        tsSync();
        $("button[data-a=ts]", pane).hidden = mx === null;           // no maximum: nothing for the button to go to
        var jumps = D.jumps || [], atMax = mx === null ? null : jumps.filter(function (jp) { return jp.n === mx || jp.n + 1 === mx; })[0];
        var jumpText = function (jp) {
          return "between points " + jp.n + " and " + (jp.n + 1) + " (d " + D.d[jp.n].toFixed(3) + " → " + D.d[jp.n + 1].toFixed(3) + " Å): ΔE " + kj(jp.dE) + " kJ/mol; " +
            (jp.made.length || jp.broken.length ? (jp.made.length ? "bond made: " + jp.made.join(", ") + "; " : "") + (jp.broken.length ? "bond broken: " + jp.broken.join(", ") + "; " : "") :
              "no bond made or broken; ") + "moved: " + jp.moved.map(function (m_) { return m_[0] + " " + m_[1].toFixed(2) + " Å"; }).join(", ");
        };
        var st_ = D.status || {}, rm = D.start_rmsd;
        $(".scanresinfo", pane).innerHTML =
          "<p><b>The SCAN that ran on the cluster</b> (ωB97X-D3BJ/def2-TZVP, CPCM chloroform" + (D.source ? "; copied from <code>" + esc(D.source) + "</code>" : "") + "): " +
          esc(nm[0]) + " – " + esc(nm[1]) + (D.d0 !== null && D.d0 !== undefined ? " from " + D.d0.toFixed(3) + " to " + D.d1.toFixed(3) + " Å in " + D.planned + " points" : "") +
          ". <b>" + n + " converged point" + (n === 1 ? "" : "s") + "</b>" + (stopped ? " of " + D.planned + ": it stopped early (the job ended before the last point)" : "") +
          (D.parts > 1 ? ", in " + D.parts + " parts (resumed)" : "") + ". The energies are those of the constrained optimisations (electronic, not free energies), " +
          "relative to the first point.</p>" +
          (mx !== null ? "<p><b>Maximum</b> (the TS guess mechflow takes: the highest point with lower points on both sides): point " + mx + " (image " + D.image[mx] +
            "), d = " + D.d[mx].toFixed(3) + " Å, ΔE = " + kj(D.e[mx]) + " kJ/mol." +
            (D.e[last] > D.e[mx] ? " <span class='scanbad'>The SCAN ends higher than this maximum (ΔE = " + kj(D.e[last]) + " kJ/mol at d = " + D.d[last].toFixed(3) +
              " Å): the energy goes on rising after it.</span>" : " After it the energy falls to ΔE = " + kj(D.e[last]) + " kJ/mol at d = " + D.d[last].toFixed(3) + " Å.") +
            (atMax ? " <span class='scanbad scanjump'>The maximum is at a sudden change of structure (" + jumpText(atMax) + ")" +
              (!atMax.made.length && !atMax.broken.length ? ": the structure changed its conformation there, so the maximum is where it switched, not a barrier along the scanned distance." : ".") +
              "</span>" : "") + "</p>" :
            "<p class='scanbad'><b>No maximum</b> with lower points on both sides, so mechflow has no TS guess from this SCAN.</p>") +
          (jumps.length ? "<p><b>Sudden changes of structure</b> (an atom moving more than 0.5 Å between neighbouring points after fitting them onto each other, " +
            "or a bond made or broken; usually the atoms move 0.02–0.1 Å; dashed lines on the curve):</p><ul>" +
            jumps.map(function (jp) { return "<li>" + esc(jumpText(jp)) + "</li>"; }).join("") + "</ul>" : "") +
          (st_.detail ? "<p><b>mechflow</b> (in that download): " + esc(st_.stage || "") + " – " + esc(st_.detail) + "</p>" : "") +
          (typeof rm === "number" ? "<p>It started from <code>start_opt.xyz</code>: RMSD " + rm.toFixed(2) + " Å from the SCAN start shown in <i>3D: SCAN</i> (today's structures)" +
            (rm < 0.05 ? ", the same structure." : rm < 0.3 ? ", nearly the same." : ": a different structure (the SCAN start has changed since this SCAN ran).") + "</p>" : "") +
          "<p>Click a point on the curve to see that structure; <i>Maximum</i> goes to the maximum. <code>ase gui " + esc(sid) + "_scan_points.xyz</code> opens every point.</p>";
      }).catch(function () { pane.innerHTML = "<div class='info'>No SCAN result for this step.</div>"; });
    }
    /* the NEB that ran (or runs) on the cluster, and its two ends (import_nebs.py; Geoff, 2026-12-14: "update the github
       page based on the data in mahuika"): the path as it was copied, the energy along it, how it converged; each end
       before and after its optimisation; the TS tick (Ticks: the TS search) from the climbing image or another image */
    var er_ = false;
    /* the TS searches of the step on the cluster (Geoff, 2026-12-28: "see ... where TS calculations got to"): each run,
       cycle by cycle (energy, the bond followed, the convergence against ORCA's tolerances, the eigenvalue of the mode
       followed), the imaginary frequencies of each Hessian, and the geometry of each cycle */
    var otsDone = false;
    function showOtsRes() {
      if (otsDone) return;
      otsDone = true;
      var pane = $(".pane[data-p=o]", body);
      load("otsres", ch, sid).then(function (D) {
        var runs = D.runs || [], cur = typeof D.main === "number" ? D.main : runs.length - 1, k = 0;
        var seg = $(".otsruns", pane);
        var kj = function (x) { return typeof x !== "number" ? "?" : (x >= 0 ? "+" : "") + x.toFixed(1); };
        var e3 = function (x) { return typeof x !== "number" ? "?" : x < 0.001 ? x.toExponential(1) : x.toFixed(4); };
        var freqs = function (L) { return !L || !L.length ? "none" : L.map(function (f) { return f.toFixed(0) + " cm⁻¹"; }).join(", "); };
        function chart(xs, series, o) {
          /* one panel: cycles along x; series [{y: [...], cls, name}], o: {log, thr, ylab, marks (cycles with a Hessian)} */
          var W = 680, H = o.h || 170, L = 64, Rm = 18, T = 14, B = 40, s = [];
          var all = [];
          series.forEach(function (S) { S.y.forEach(function (v) { if (typeof v === "number" && (!o.log || v > 0)) all.push(o.log ? Math.log10(v) : v); }); });
          if (typeof o.thr === "number") all.push(o.log ? Math.log10(o.thr) : o.thr);
          if (o.zero) all.push(0);
          if (!all.length) return "";
          var x0 = xs[0], x1 = xs[xs.length - 1] === x0 ? x0 + 1 : xs[xs.length - 1], y0 = Math.min.apply(null, all), y1 = Math.max.apply(null, all);
          var py = (y1 - y0) * 0.08 || 0.5; y0 -= py; y1 += py;
          var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - Rm); };
          var Y = function (v) { var u = o.log ? Math.log10(v) : v; return H - B - (u - y0) / (y1 - y0) * (H - T - B); };
          var f1 = function (v) { return v.toFixed(1); };
          s.push("<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='" + esc(o.ylab) + "'>");
          var xt = niceTicks(x0, x1, 8);
          xt.ticks.forEach(function (tk) { s.push("<line class='sgrid' y1='" + T + "' y2='" + (H - B) + "' x1='" + f1(X(tk)) + "' x2='" + f1(X(tk)) + "'/><text class='sax' y='" + (H - B + 15) + "' x='" + f1(X(tk)) + "' text-anchor='middle'>" + tk + "</text>"); });
          if (o.log) {
            for (var e = Math.ceil(y0); e <= Math.floor(y1); e++) s.push("<line class='sgrid' x1='" + L + "' x2='" + (W - Rm) + "' y1='" + f1(Y(Math.pow(10, e))) + "' y2='" + f1(Y(Math.pow(10, e))) + "'/><text class='sax' x='" + (L - 6) + "' y='" + f1(Y(Math.pow(10, e)) + 4) + "' text-anchor='end'>1e" + e + "</text>");
          } else {
            var yt = niceTicks(y0, y1, 4), yd = yt.step < 0.01 ? 3 : yt.step < 0.1 ? 2 : yt.step < 1 ? 1 : 0;
            yt.ticks.forEach(function (tk) { s.push("<line class='sgrid' x1='" + L + "' x2='" + (W - Rm) + "' y1='" + f1(Y(tk)) + "' y2='" + f1(Y(tk)) + "'/><text class='sax' x='" + (L - 6) + "' y='" + f1(Y(tk) + 4) + "' text-anchor='end'>" + tk.toFixed(yd) + "</text>"); });
          }
          if (o.zero) s.push("<line class='szero' x1='" + L + "' x2='" + (W - Rm) + "' y1='" + f1(Y(0)) + "' y2='" + f1(Y(0)) + "'/>");
          s.push("<rect class='sframe' x='" + L + "' y='" + T + "' width='" + (W - L - Rm) + "' height='" + (H - T - B) + "'/>");
          (o.marks || []).forEach(function (m) { s.push("<line class='sjump otshess' x1='" + f1(X(m[0])) + "' x2='" + f1(X(m[0])) + "' y1='" + T + "' y2='" + (H - B) + "'><title>Hessian at cycle " + m[0] + ": imaginary " + esc(freqs(m[1])) + "</title></line>"); });
          if (typeof o.thr === "number") s.push("<line class='sthr' x1='" + L + "' x2='" + (W - Rm) + "' y1='" + f1(Y(o.thr)) + "' y2='" + f1(Y(o.thr)) + "'><title>ORCA's tolerance: " + o.thr + "</title></line>");
          series.forEach(function (S) {
            var pts = [];
            xs.forEach(function (x, i) { var v = S.y[i]; if (typeof v === "number" && (!o.log || v > 0)) pts.push(f1(X(x)) + "," + f1(Y(v))); });
            s.push("<polyline class='sline " + (S.cls || "") + "' points='" + pts.join(" ") + "'><title>" + esc(S.name) + "</title></polyline>");
          });
          xs.forEach(function (x, i) { var v = series[0].y[i]; if (typeof v === "number" && (!o.log || v > 0)) s.push("<circle class='spt' data-k='" + i + "' cx='" + f1(X(x)) + "' cy='" + f1(Y(v)) + "' r='2.6'><title>cycle " + x + ": " + esc(o.fmt ? o.fmt(v) : String(v)) + "</title></circle>"); });
          s.push("<circle class='scur' cx='-99' cy='-99' r='6'/>");
          s.push("<text class='slab' x='" + ((L + W - Rm) / 2) + "' y='" + (H - 6) + "' text-anchor='middle'>optimisation cycle</text>");
          s.push("<text class='slab' transform='translate(14 " + ((T + H - B) / 2) + ") rotate(-90)' text-anchor='middle'>" + esc(o.ylab) + "</text></svg>");
          return "<div class='otspanel' data-x='" + x0 + "," + x1 + "," + L + "," + (W - Rm) + "'>" + s.join("") + "</div>";
        }
        function signs(R) {
          var rows = R.rows, n = rows.length, last = rows[n - 1], out = [];
          var lastH = R.hess.length ? R.hess[R.hess.length - 1] : null;
          if (R.converged) out.push("Converged. Its frequencies afterwards: imaginary " + freqs(R.final) + (R.final && R.final.length === 1 ? " (one: as a TS should)" : R.final ? "" : " (not yet calculated when this was copied)") + ".");
          if (lastH) out.push("Imaginary frequencies at its last Hessian (cycle " + lastH[0] + "): " + (lastH[1].length === 1 ? freqs(lastH[1]) + " - one, as a TS search wants." : lastH[1].length ? freqs(lastH[1]) + " - more than one." : "none: it has lost the TS mode."));
          var ev = rows.slice(-10).map(function (r) { return r[7]; }).filter(function (x) { return typeof x === "number"; });
          if (ev.length) out.push("The mode it follows had a negative eigenvalue (a maximum along it) in " + ev.filter(function (x) { return x < 0; }).length + " of its last " + ev.length + " cycles (last: " + ev[ev.length - 1].toFixed(4) + ").");
          if (typeof last[1] === "number") out.push("Energy since its first cycle: " + kj(last[1]) + " kJ/mol (lowest " + kj(Math.min.apply(null, rows.map(function (r) { return typeof r[1] === "number" ? r[1] : 1e9; }))) + ", highest " + kj(Math.max.apply(null, rows.map(function (r) { return typeof r[1] === "number" ? r[1] : -1e9; }))) + ").");
          if (R.bond) out.push("The bond it follows, " + esc(R.bond.names[0]) + "…" + esc(R.bond.names[1]) + ": " + R.bond.d[0].toFixed(3) + " Å at the start, " + R.bond.d[R.bond.d.length - 1].toFixed(3) + " Å now.");
          if (typeof last[2] === "number") out.push("Largest gradient now " + e3(last[2]) + " (ORCA wants " + e3(R.tol["MAX gradient"]) + "), largest step " + e3(last[4]) + " (wants " + e3(R.tol["MAX step"]) + "); " + last[8] + " of ORCA's " + (typeof last[6] === "number" ? 5 : 4) + " criteria met.");
          return out;
        }
        function show(ri) {
          cur = ri;
          var R = runs[ri], rows = R.rows, xs = rows.map(function (r) { return r[0]; });
          seg.innerHTML = runs.length > 1 ? runs.map(function (r, i) { return "<button data-r='" + i + "' class='" + (i === ri ? "on" : "") + "'>" + esc(r.label) + " (" + r.rows.length + ")</button>"; }).join("") : "";
          var stTxt = {
            converged: "<b>Converged</b> after " + xs[xs.length - 1] + " cycles.",
            running: "<b>Still running</b> on the cluster when this was copied: cycle " + xs[xs.length - 1] + ".",
            queued: "<b>In the queue</b> again; shown is what it had done: " + xs[xs.length - 1] + " cycles.",
            maxcycles: "<b>Stopped at ORCA's limit of optimisation cycles</b> (" + xs[xs.length - 1] + ") without converging.",
            error: "<b>Stopped by an error</b> after " + xs[xs.length - 1] + " cycles: " + esc((R.errors || []).slice(-1)[0] || ""),
            stopped: "<b>Stopped</b> after " + xs[xs.length - 1] + " cycles, not converged (the job ended: time limit, cancelled, or the disk was full)."
          }[R.state] || esc(R.state);
          $(".otsstate", pane).innerHTML = "<p>" + esc(R.label) + (R.job ? " (job " + esc(R.job) + ")" : "") + ", last written " + esc(R.mtime || "?") + ": " + stTxt + "</p>" +
            "<ul class='otssigns'>" + signs(R).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
          var marks = R.hess;
          var html = chart(xs, [{ y: rows.map(function (r) { return r[1]; }), name: "ΔE" }], { ylab: "ΔE / kJ mol⁻¹", zero: true, marks: marks, fmt: function (v) { return kj(v) + " kJ/mol"; }, h: 200 });
          if (R.bond) html += chart(xs, [{ y: R.bond.d.slice(0, xs.length), name: "bond" }], { ylab: R.bond.names[0] + "…" + R.bond.names[1] + " / Å", marks: marks, fmt: function (v) { return v.toFixed(3) + " Å"; } });
          $(".otschart", pane).innerHTML = html;
          var conv = chart(xs, [{ y: rows.map(function (r) { return r[2]; }), name: "max gradient" }, { y: rows.map(function (r) { return r[3]; }), cls: "sline2", name: "RMS gradient" }],
                           { ylab: "gradient / Eh bohr⁻¹", log: true, thr: R.tol["MAX gradient"], marks: marks, fmt: e3 });
          conv += chart(xs, [{ y: rows.map(function (r) { return r[7]; }), name: "eigenvalue" }], { ylab: "eigenvalue of the mode followed", zero: true, marks: marks, fmt: function (v) { return v.toFixed(4); } });
          $(".otsconv", pane).innerHTML = conv;
          $(".otsinfo", pane).innerHTML = "<p>Charts: dashed lines mark the cycles where ORCA calculated a Hessian (hover for its imaginary frequencies); the grey dashed line is ORCA's tolerance for the largest gradient (the dashed black curve: the RMS gradient). " +
            "A TS search on track keeps one imaginary frequency on the bond that changes, a negative eigenvalue for the mode it follows, an energy that changes little, and a gradient that comes down.</p>" +
            "<p><b>Hessians</b> (cycle: imaginary frequencies): " + (R.hess.length ? R.hess.map(function (h) { return h[0] + ": " + freqs(h[1]); }).join("; ") : "none printed") + ".</p>" +
            "<p>Started from <code>" + esc(R.start || "?") + "</code>" + (R.inhess ? ", with a Hessian read in" : "") + (R.recalc ? "; Hessian recalculated every " + esc(R.recalc) + " cycles" : "") +
            (R.hybrid && R.hybrid.length ? "; exact Hessian only for " + esc(R.hybrid.join(" ")) : "") + ". Folder: <code>" + esc(R.folder) + "</code> (copied in " + esc(D.from || "") + ").</p>";
          if (R.atoms && R.q) {
            var fx = R.atoms.length, nf = R.q.length / (3 * fx);
            var xyz = nebnXYZ({ atoms: R.atoms, q: R.q, n: nf }, sid, function (f) { return sid + " TS search " + R.label + ", cycle " + (f + 1) + (rows[f] && typeof rows[f][1] === "number" ? ", dE " + kj(rows[f][1]) + " kJ/mol" : ""); });
            var href = URL.createObjectURL(new Blob([xyz], { type: "chemical/x-xyz" }));
            playPath(pane, { xyz: xyz, changed: R.bond ? [R.bond.atoms] : [] }, nf - 1, href, {
              noRev: true, file: sid + "_TS_search_cycles.xyz",
              label: function (j) { return "cycle " + (j + 1) + "/" + nf + (rows[j] && typeof rows[j][1] === "number" ? "  ΔE " + kj(rows[j][1]) + " kJ/mol" : "") + (R.bond && R.bond.d[j] ? "  d = " + R.bond.d[j].toFixed(3) + " Å" : ""); },
              onFrame: function (j) {
                [].forEach.call(pane.querySelectorAll(".otspanel"), function (pn) {
                  var c = pn.querySelector(".scur"), pt = pn.querySelector(".spt[data-k='" + j + "']");
                  if (c && pt) { c.setAttribute("cx", pt.getAttribute("cx")); c.setAttribute("cy", pt.getAttribute("cy")); } else if (c) c.setAttribute("cx", -99);
                });
              }
            });
          } else {
            $(".v3d", pane).innerHTML = "<div class='info'>No geometries of this run were copied.</div>";
          }
        }
        seg.addEventListener("click", function (e) { var b = e.target.closest("button[data-r]"); if (b) show(+b.dataset.r); });
        pane.addEventListener("click", function (e) {
          var c = e.target.closest(".otspanel .spt");
          if (c && pane.ppGo) pane.ppGo(+c.dataset.k);
        });
        show(cur);
      }).catch(function (err) { pane.textContent = "No TS search data for this step (" + err.message + ")."; });
    }
    function showNebRes() {
      if (er_) return;
      er_ = true;
      var pane = $(".pane[data-p=e]", body);
      load("nebres", ch, sid).then(function (D) {
        var kj = function (x) { return typeof x !== "number" ? "?" : (x >= 0 ? "+" : "") + x.toFixed(1); };
        var hasPath = Array.isArray(D.e) && D.e.length > 2, n = hasPath ? D.e.length : 0, last = n - 1;
        var mk = typeof D.ci === "number" ? D.ci : hasPath ? D.hei : null, conv = D.state === "converged";
        var ends = D.ends || {}, rows = D.iters || [], thr = D.thr || {}, lastRow = rows.length ? rows[rows.length - 1] : null;
        var seg = $(".nebview", pane), box = $(".nebchart", pane), dl = $("a[download]", pane), tsBtn = $("button[data-a=ts]", pane);
        var view = null, urls = {};
        /* frames from coordinates in mA, each frame the change from the one before (as the nebn files) */
        var decode = function (atoms, q) {
          var na = atoms.length, nf = Math.floor(q.length / (3 * na)), cur = [], out = [];
          for (var f = 0; f < nf; f++) {
            var fr = [];
            for (var i = 0; i < 3 * na; i++) { cur[i] = (f ? cur[i] : 0) + q[3 * na * f + i]; fr.push(cur[i] / 1000); }
            out.push(fr);
          }
          return out;
        };
        var toXYZ = function (atoms, frs, comment) {
          return frs.map(function (fr, f) {
            return [String(atoms.length), comment(f)].concat(atoms.map(function (a, i) {
              return a + " " + fr[3 * i].toFixed(3) + " " + fr[3 * i + 1].toFixed(3) + " " + fr[3 * i + 2].toFixed(3);
            })).join("\n");
          }).join("\n") + "\n";
        };
        var xyzs = {};
        if (hasPath) xyzs.path = toXYZ(D.atoms, decode(D.atoms, D.q), function (f) {
          return sid + " NEB image " + f + "/" + last + ": dE = " + D.e[f].toFixed(2) + " kJ/mol from the left end, " + D.s[f].toFixed(3) +
            " A along the path (ORCA's path as copied from the cluster " + (D.copied || "") + ")";
        });
        ["left", "right"].forEach(function (sd) {
          var e = ends[sd]; if (!e) return;
          xyzs[sd] = toXYZ(e.atoms, decode(e.atoms, e.q), function (f) {
            return sid + " " + sd + " end " + (f ? "after its optimisation (DFT)" : "as its optimisation started (the NEB end file)");
          });
        });
        Object.keys(xyzs).forEach(function (k) { urls[k] = URL.createObjectURL(new Blob([xyzs[k]], { type: "chemical/x-xyz" })); });
        var views = [];
        if (hasPath) views.push(["path", "The path (" + n + " images)"]);
        ["left", "right"].forEach(function (sd) {
          if (ends[sd]) views.push([sd, (sd === "left" ? "Left" : "Right") + " end" + (ends[sd].optimised ? ": before → after its optimisation" : " (not optimised yet)")]);
        });
        seg.innerHTML = views.map(function (v) { return "<button data-v='" + v[0] + "' aria-pressed='false'>" + esc(v[1]) + "</button>"; }).join("");
        seg.hidden = views.length < 2;
        if (!views.length) { pane.innerHTML = "<div class='info'>Nothing of this step's NEB has come back from the cluster yet.</div>"; return; }
        if (hasPath) box.innerHTML = nebChart(D);
        $(".nebconv", pane).innerHTML = convCharts(D);
        var cur = $(".scur", box);
        tsBtn.textContent = typeof D.ci === "number" ? "Climbing image" : "Highest image";
        var curImg = mk !== null ? mk : 0, tsbar = null;     // the image shown in the path view (kept while an end is shown)
        function setView(v) {
          if (v === view) return;
          view = v;
          $$("button", seg).forEach(function (b) { var on = b.dataset.v === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
          box.hidden = v !== "path";
          tsBtn.hidden = v !== "path" || mk === null;
          pane.dataset.view = v;
          if (v === "path") {
            var want = curImg;                                  // playPath first shows where the last view was
            dl.textContent = "NEB path .xyz (ase gui)";
            playPath(pane, { xyz: xyzs.path, changed: D.changed || [] }, mk, urls.path, {
              noRev: true, file: sid + "_neb_path.xyz",
              label: function (j) {
                return "image " + j + "/" + last + "  " + D.s[j].toFixed(2) + " Å along the path  ΔE = " + kj(D.e[j]) + " kJ/mol" +
                  (j === 0 ? "  (left end)" : j === last ? "  (right end)" : j === D.ci ? "  (climbing image)" : j === D.hei ? "  (highest image)" : "");
              },
              onFrame: function (j) {
                var c = $(".spt[data-k='" + j + "']", box);
                if (c && cur) { cur.setAttribute("cx", c.getAttribute("cx")); cur.setAttribute("cy", c.getAttribute("cy")); }
                pane.dataset.image = j;
                pane.dispatchEvent(new CustomEvent("ppframe", { detail: j }));
              }
            });
            pane.ppGo(want);
          } else {
            var e = ends[v];
            dl.textContent = v + " end, before and after .xyz";
            playPath(pane, { xyz: xyzs[v], changed: (e.held || []).map(function (h) { return [h[0], h[1]]; }) }, null, urls[v], {
              noRev: true, file: sid + "_" + v + "_end_before_after.xyz",
              label: function (j) { return "the " + v + " end " + (j ? "after its optimisation (DFT)" : "as its optimisation started") + (e.held && e.held.length ? "  (held distances dashed)" : ""); }
            });
            pane.ppGo(e.optimised ? 1 : 0);
          }
        }
        seg.addEventListener("click", function (e) { var b = e.target.closest("button[data-v]"); if (b) setView(b.dataset.v); });
        box.addEventListener("click", function (e) { var c = e.target.closest(".spt"); if (c) pane.ppGo(+c.dataset.k); });
        /* the TS tick from this NEB (Ticks: the TS search; review fields ts, tsat = the image, tsfrom = "neb"): the climbing
           image of a converged NEB (no tsat: 'mechflow approve <step> --guess'), else the image shown ('mechflow next <step>
           --image k'); a step whose Step 2 is now a SCAN cannot take one */
        if (hasPath) {
          tsbar = document.createElement("div");
          tsbar.className = "review tsreview nebts"; tsbar.dataset.ch = ch; tsbar.dataset.sid = sid;
          pane.insertBefore(tsbar, box);
          var imgText = function (j) {
            return "image " + j + " (ΔE = " + kj(D.e[j]) + " kJ/mol" + (j === D.ci ? ", the climbing image" : j === D.hei ? ", the highest image" : "") + ")";
          };
          var mine = function (r) { return !!(r.ts && r.tsfrom === "neb"); };
          var storedImg = function (r) {
            if (!mine(r)) return null;
            if (!r.tsat) return conv ? D.ci : -1;
            return r.tsat > 0 && r.tsat < last ? r.tsat : -1;
          };
          var tsSync = function () {
            var r = rv(ch, sid), sp = storedImg(r), endImg = curImg === 0 || curImg === last;
            if (D.abandoned) {
              tsbar.innerHTML = "<span class='rvone'>No TS tick here: " + esc(D.abandoned) + ".</span>";
              return;
            }
            tsbar.innerHTML = "<label><input type='checkbox' data-tsn='1'" + (mine(r) ? " checked" : "") + (endImg && !mine(r) ? " disabled" : "") +
              "> Start the TS search (OptTS) from " + (mine(r) ? (sp === -1 ? (r.tsat ? "image " + r.tsat + " (not in this path)" : "the climbing image (none yet: not converged)") :
                (!r.tsat ? "the climbing image, " : "") + imgText(sp)) : (conv && curImg === D.ci ? "the climbing image, " : "this image, ") + imgText(curImg)) + "</label>" +
              (mine(r) && sp !== curImg && !endImg ? " <button data-a='tsuse'>Use image " + curImg + " instead</button>" : "") +
              (mine(r) && sp !== null && sp >= 0 && sp !== curImg ? "<button data-a='tsgo'>Show the ticked image</button>" : "") +
              (r.ts && !mine(r) ? "<div class='rvone'>Ticked now: the TS search from its SCAN result (" + esc(tsWhere(r)) + "); a tick here moves it to this NEB.</div>" : "") +
              (endImg ? "<div class='rvone'>An end of the path cannot be the TS guess: show an image between them.</div>" : "") +
              (!conv ? "<div class='rvone'>Not converged" + (typeof D.ci === "number" ? " (the climbing image, image " + D.ci + ", is on)" : "") +
                ": a tick takes the image shown" + (D.state === "running" ? ", and <code>mechflow next " + esc(sid) + " --image k</code> takes image k of the path as it is " +
                "when you run it (the NEB has moved on since this copy)" : "") + ".</div>" : "") +
              (st.ots ? "<div class='rvone otsline'>On the cluster (" + esc((META.ch[ch].cluster || {}).when || "") + ") its OptTS starts from " +
                (st.ots.src === "neb" ? (st.ots.ci ? "the climbing image" + (otsImg >= 0 ? ", image " + otsImg : "") : otsImg >= 0 ? "image " + otsImg : "an image of an older path") :
                  st.ots.src === "scan" ? "a SCAN point (image " + st.ots.image + " of part " + st.ots.part + ")" : "a structure that is none of these images") + "." +
                (mine(r) && sp !== null && sp >= 0 && otsImg >= 0 && sp !== otsImg ? " <span class='scanbad'>That is not the image ticked: the Steps tab's TS lines replace it.</span>" : "") +
                (otsImg >= 0 && otsImg !== curImg ? " <button data-a='otsgo'>Show it</button>" : "") + "</div>" : "") +
              (S.tickmode !== "ts" ? "<div class='rvone'>The Steps table and the network show these ticks when <i>Ticks</i> (top) is set to the TS search.</div>" : "") +
              "<span class='rvwho'>" + esc(rvWho(r)) + "</span>";
          };
          var tsSet = function (on, j) { Rv.setTS(ch, sid, on, conv && j === D.ci ? 0 : j, 0, "neb"); };
          var otsImg = st.ots && st.ots.src === "neb" ? (st.ots.ci && typeof D.ci === "number" ? D.ci : typeof st.ots.image === "number" ? st.ots.image : -1) : -1;
          tsbar.tsSync = tsSync;
          tsbar.addEventListener("change", function (e) { if (e.target.dataset.tsn) tsSet(e.target.checked, curImg); });
          tsbar.addEventListener("click", function (e) {
            var a = e.target.dataset.a;
            if (a === "tsuse") tsSet(true, curImg);
            else if (a === "tsgo") { var sp = storedImg(rv(ch, sid)); if (sp !== null && sp >= 0) { setView("path"); pane.ppGo(sp); } }
            else if (a === "otsgo" && otsImg >= 0) { setView("path"); pane.ppGo(otsImg); }
          });
          pane.addEventListener("ppframe", function (e) { if (view === "path") { curImg = e.detail; tsSync(); } });
        }
        // ---- what happened
        var iters = lastRow ? lastRow[0] : 0, ciOn = null;
        rows.forEach(function (r) { if (ciOn === null && r[7]) ciOn = r[0]; });
        var st_ = D.status || {}, how = D.from_path ? "from its starting path (the SCAN's points)" : D.through_ts ? "through the TS guess" : "between its two ends";
        var stateFn = {
          converged: function () { return "<b>Converged</b> (NEB-CI, " + iters + " iterations; " + (D.nimages || n - 2) + " images " + how + "): the climbing image is image " + D.ci + ", " +
            (hasPath ? kj(D.e[D.ci]) : "?") + " kJ/mol above the left end" + (hasPath ? "; the right end is at " + kj(D.e[last]) + " kJ/mol" : "") + "."; },
          uphill: function () { return "<b>Converged without a barrier</b> (NEB-CI, " + iters + " iterations; " + (D.nimages || n - 2) + " images " + how + "): " +
            "no image between the ends is a maximum, so there is no climbing image" + (hasPath ? "; the right end is at " + kj(D.e[last]) + " kJ/mol above the left end, " +
            "and the highest image between the ends is image " + D.hei + ", " + kj(D.e[D.hei]) + " kJ/mol" : "") + ". The path only goes " + (hasPath && D.e[last] < 0 ? "down" : "up") + "."; },
          running: function () { return "<b>Still running</b> on the cluster when this was copied: iteration " + iters + " (" + (D.nimages || n - 2) + " images " + how + "); " +
            (ciOn !== null ? "the climbing image (image " + D.ci + ") has been on since iteration " + ciOn : "the climbing image is not on yet (it switches on once max|Fp| < " + (thr["switch"] || 0.02) + ")") +
            (hasPath ? "; highest image now: " + D.hei + ", " + kj(D.e[D.hei]) + " kJ/mol" : "") + "."; },
          restarted: function () { return "<b>Restarted</b> on " + esc(D.restarted) + " from its last path (<code>mechflow reset " + esc(sid) + " --stage NEB</code>), " + (D.inqueue ? "and in the queue again. " : "but not in the queue when this was copied (cancelled). ") +
            "Shown here is the earlier run's last path, after " + iters + " iterations (" + (D.nimages || n - 2) + " images " + how + ")" +
            (hasPath ? ": highest image " + D.hei + ", " + kj(D.e[D.hei]) + " kJ/mol" : "") + "."; },
          queued: function () { return "<b>In the queue</b>: the NEB has been written and submitted" + (hasPath ? "" : ", and has no path yet") + "."; },
          stopped: function () { return "<b>Stopped</b> after " + iters + " iterations, not converged (" + esc(D.slurm || (D.normal ? "ORCA ended" : "ORCA stopped")) + ")" +
            (hasPath ? "; its last path is shown: highest image " + D.hei + ", " + kj(D.e[D.hei]) + " kJ/mol" : "") + "."; },
          failed: function () { return "<b>Failed before its first iteration</b>" + ((D.errors || []).length ? ": " + esc(D.errors[D.errors.length - 1]) : "") + "."; },
          ends: function () {
            return "<b>No NEB yet</b>: " + ["left", "right"].filter(function (sd) { return ends[sd]; }).map(function (sd) {
              var e = ends[sd], bad = (e.made || []).length || (e.broken || []).length;
              return "the " + sd + " end " + (!e.optimised ? "is being optimised" : (e.cycles_out ? "<span class='scanbad'>ran out of optimisation cycles</span>" :
                "has been optimised") + (bad ? ", <span class='scanbad'>and its bonds changed</span>" : ""));
            }).join("; ") + ".";
          }
        };
        var stateTxt = has(stateFn, D.state) ? stateFn[D.state]() : esc(D.state || "");
        $(".nebstate", pane).innerHTML = "<p>" + (D.abandoned ? "<span class='scanbad'><b>Step 2 by SCAN now:</b> " + esc(D.abandoned) + ".</span> " : "") + stateTxt +
          (st_.stage === "OptTS" ? " Its TS search (OptTS) " + (conv ? "from the climbing image " : "") + "is " + esc(st_.detail) + " (mechflow)." : "") + "</p>";
        var ok = function (v, lim) { return v === null || v === undefined || !lim ? "" : v < lim ? " <span class='nebok'>✓</span>" : " <span class='scanbad'>✗</span>"; };
        var convTxt = lastRow ? "<p><b>At iteration " + lastRow[0] + "</b> (ORCA's thresholds in brackets): max|Fp| = " + lastRow[3].toFixed(4) + " (" + (thr.fp || 0.005) + ")" + ok(lastRow[3], thr.fp || 0.005) +
          ", RMS(Fp) = " + lastRow[4].toFixed(4) + " (" + (thr.rfp || 0.0025) + ")" + ok(lastRow[4], thr.rfp || 0.0025) +
          (lastRow[5] !== null ? ", max|F(CI)| = " + lastRow[5].toFixed(5) + " (" + (thr.fci || 0.0005) + ")" + ok(lastRow[5], thr.fci || 0.0005) +
            ", RMS(F(CI)) = " + lastRow[6].toFixed(5) + " (" + (thr.rfci || 0.00025) + ")" + ok(lastRow[6], thr.rfci || 0.00025) : "") + " Eh/Bohr.</p>" : "";
        var segTxt = function (segs) { return segs.map(function (g) { return g[0] === g[1] ? "image " + g[0] : "images " + g[0] + "–" + g[1]; }).join(" and "); };
        var bl = { own: [], odd: [], mid: [] };
        (D.bonds || []).forEach(function (b) {
          var nm = b[0].replace("-", "–"), g = b[2];
          if (b[1] === "forms") bl.own.push(nm + " forms between images " + (g[0][0] - 1) + " and " + g[0][0]);
          else if (b[1] === "breaks") bl.own.push(nm + " breaks between images " + g[0][1] + " and " + (g[0][1] + 1));
          else if (b[1] === "transient") bl.mid.push(nm + " only at " + segTxt(g));
          else if (b[1] === "gap") bl.odd.push(nm + " is gone at images " + (g[0][1] + 1) + "–" + (g[1][0] - 1) + " (it is in both ends)");
          else bl.odd.push(nm + " changes more than once: there at " + segTxt(g));
        });
        var li = function (a, cls) { return a.map(function (x) { return "<li" + (cls ? " class='" + cls + "'" : "") + ">" + esc(x) + "</li>"; }).join(""); };
        var endTxt = function (sd) {
          var e = ends[sd]; if (!e) return "";
          var t = "<li><b>" + (sd === "left" ? "Left" : "Right") + " end</b>: ";
          if (!e.optimised) return t + "its optimisation has not finished.</li>";
          t += (e.cycles_out ? "<span class='scanbad'>its optimisation ran out of cycles (not converged)</span>; " : "optimised, ") + "RMSD " + e.rmsd.toFixed(2) + " Å from where it started" + ((e.moved || []).length ? " (moved most: " + e.moved.map(function (m) { return m[0] + " " + m[1].toFixed(1) + " Å"; }).join(", ") + ")" : "");
          t += (e.made || []).length || (e.broken || []).length ? "; <span class='scanbad'>its bonds changed: " + [(e.made || []).length ? "made " + e.made.join(", ") : "", (e.broken || []).length ? "broken " + e.broken.join(", ") : ""]
            .filter(Boolean).join("; ") + "</span>" : "; it kept its bonds";
          t += (e.held_now || []).length ? "; held while it was optimised: " + e.held_now.map(function (h) { return h[2] + " " + h[4].toFixed(2) + " → " + h[3].toFixed(2) + " Å"; }).join(", ") :
            "; nothing held while it was optimised";
          return t + ".</li>";
        };
        $(".nebresinfo", pane).innerHTML =
          (hasPath ? "<p><b>The path</b> (ωB97X-D3BJ/def2-TZVP, CPCM chloroform; ORCA's <code>orca_MEP_trj.xyz</code> as copied" + (D.copied ? " " + esc(D.copied) : "") +
            (D.source ? " from <code>" + esc(D.source) + "</code>" : "") + "): electronic energies relative to the left end, against the distance along the path; the line is ORCA's own " +
            "interpolation between the images. Click a point to see that image.</p>" : "") +
          ((D.peaks || []).length > 1 ? "<p><b>" + D.peaks.length + " maxima along the path</b> (images " + D.peaks.join(", ") + "): there may be an intermediate between them.</p>" : "") +
          convTxt +
          ((D.notes || []).length ? "<p><b>ORCA's notes:</b></p><ul>" + li(D.notes) + "</ul>" : "") +
          ((D.errors || []).length ? "<p class='scanbad'><b>ORCA's errors:</b></p><ul>" + li(D.errors, "scanbad") + "</ul>" : "") +
          (hasPath ? "<p><b>Bonds along the path</b> (mechflow's rule):</p><ul>" + (bl.own.length ? li(bl.own) : "<li>no bond changes between the two ends</li>") + li(bl.mid) + li(bl.odd, "scanbad") + "</ul>" +
            (bl.mid.length ? "<p class='note'>A bond <i>only at</i> some images is in neither end: there only on the way (e.g. a proton between two atoms).</p>" : "") : "") +
          ((D.moves || []).length ? "<p><b>Atoms moving more than 1 Å between neighbouring images</b> (after fitting; dashed on the curve):</p><ul>" +
            li(D.moves.map(function (mv) { return "between images " + mv[0] + " and " + (mv[0] + 1) + ": " + mv[1].map(function (a) { return a[0] + " " + a[1].toFixed(2) + " Å"; }).join(", "); })) + "</ul>" : "") +
          (Object.keys(ends).length ? "<p><b>The ends</b> (optimised before the NEB):</p><ul>" + endTxt("left") + endTxt("right") + "</ul>" : "") +
          (st_.detail ? "<p><b>mechflow</b> (in that download): " + esc(st_.stage || "") + " – " + esc(st_.detail) + "</p>" : "") +
          (hasPath ? "<p><code>ase gui " + esc(sid) + "_neb_path.xyz</code> opens every image.</p>" : "");
        setView(views[0][0]);
        if (tsbar) tsbar.tsSync();
      }).catch(function (err) {
        pane.innerHTML = "<div class='info'>No NEB result for this step.</div>";
        if (window.console) console.error(err);
      });
    }
    function showDFT() {
      load("dft", ch, sid).then(function (D) {
        var pane = $(".pane[data-p=q]", body), v = viewer3d($(".v3d", pane)), txt = D.irc || D.ts;
        v.addModelsAsFrames(txt, "xyz"); styleAll(v, "ball"); v.zoomTo(); v.render();
        var fr = frames(txt), slider = $("input[type=range]", pane);
        slider.max = fr.length - 1;
        slider.oninput = function () { Promise.resolve(v.setFrame(+slider.value)).then(function () { v.render(); }); $(".fr", pane).textContent = (D.irc ? "IRC image " : "TS ") + slider.value; };
      }).catch(function () { $(".pane[data-p=q]", body).textContent = "No DFT structure for this step."; });
    }
  }

  document.addEventListener("change", function (e) {
    var t = e.target, w = t.closest ? t.closest(".review") : null;
    if (w && t.dataset.ok) setRv(w.dataset.ch, w.dataset.sid, t.dataset.ok, t.checked);
    if (w && t.dataset.img) setRv(w.dataset.ch, w.dataset.sid, "img", +t.value);
  });
  document.addEventListener("input", function (e) {
    var t = e.target, w = t.closest ? t.closest(".review") : null;
    if (!w || !t.classList.contains("rnote")) return;
    setRv(w.dataset.ch, w.dataset.sid, "note", t.value.trim() ? t.value : "");
    $$(".review").forEach(function (o) {               // the same note in the step's other pane
      if (o !== w && o.dataset.ch === w.dataset.ch && o.dataset.sid === w.dataset.sid) $(".rnote", o).value = t.value;
    });
  });
  /* the review bars of the open step windows, after a change here, in another tab of the site or from the repository
     (a note being typed is left alone) */
  function refreshBars() {
    $$(".review[data-sid]").forEach(function (w) {
      var r = rv(w.dataset.ch, w.dataset.sid);
      $$("input[data-ok]", w).forEach(function (b) { b.checked = !!r[b.dataset.ok]; });
      var n = $(".rnote", w);
      if (n && n !== document.activeElement && n.value.trim() !== (r.note || "")) n.value = r.note || "";
      var who = $(".rvwho", w);
      if (who) who.textContent = rvWho(r);
      var sel = $("select[data-img]", w);
      if (sel && sel.ppSync) sel.ppSync(r);
      if (w.tsSync) w.tsSync();
    });
  }

  // ------------------------------------------------------------------ mechanisms tab
  function query() { return ($("#q").value || "").trim().toLowerCase(); }
  function famList() {                // one entry per family, with a button for its A (-> P1a) and its B (-> P1b) version
    var q = query(), mm = M().mechanisms, F = META.families, major = META.major[S.ch], out = "", byFam = {};
    var hidden = 0;
    Object.keys(mm).sort(nat).forEach(function (mid) {
      if (!mechOK(mid)) { hidden++; return; }
      var f = mm[mid].family || mid; (byFam[f] = byFam[f] || []).push(mid);
    });
    var fams = Object.keys(byFam).sort(nat).filter(function (f) {
      var info = F[f] || {}, words = f + " " + (info.title || "") + " " + (info.text || "") + " " +
        byFam[f].map(function (mid) { return mid + " " + mm[mid].name + " " + mm[mid].product + " " + mm[mid].steps.join(" "); }).join(" ");
      return !q || chText(words).toLowerCase().indexOf(q) >= 0;
    });
    out += splitIndex();
    out += "<div class='group'><h3>Proposed mechanisms (" + esc(CHN[S.ch]) + ")</h3>";
    fams.forEach(function (f) {
      var info = F[f] || {}, ms = byFam[f], on = ms.indexOf(S.mech) >= 0;
      out += "<div class='fam" + (on ? " on" : "") + "' data-first='" + esc(ms[0]) + "'><span class='id'>" + esc(f) + "</span><span class='txt'>" +
        esc(chText(info.title || mm[ms[0]].name)) + "</span><div class='txt more'>" + esc(chText(info.text || "")) + "</div><div class='ab'>" +
        ms.map(function (mid) {
          var m = mm[mid], v = mid.slice(f.length) || mid, ver = (info.versions || {})[v] || "";
          return "<button data-m='" + esc(mid) + "' class='" + (S.mech === mid ? "on" : "") + "' title='" + esc(mid + ": " + chText(m.name)) + "'>" +
            "<b>" + esc(v) + "</b> &rarr; " + esc(m.product) + " <span class='iso'>(" + esc(META.iso[m.product] || "") + ")</span>" +
            (m.product === major ? "<span class='bdg obs' title='the isomer observed as the major product with the " + esc(CHN[S.ch]) + "'>observed major</span>" : "") +
            (ver ? "<span class='ver'>" + esc(chText(ver)) + "</span>" : "") + "</button>";
        }).join("") + "</div></div>";
    });
    if (!fams.length) out += "<div class='hint'>No mechanism matches.</div>";
    out += "</div><div class='famnote'>" + (hidden ? "<span class='xfail'>" + hidden + " mechanism" + (hidden === 1 ? " is" : "s are") +
      " hidden: they go through an intermediate that DFT showed does not hold (Show all, at the top, shows them).</span> " : "") +
      esc(META.note[S.ch]) + " A = Cy on the same side as Ph (P1a, 1-Cy-3-Me); B = Cy on the other side (P1b, 1-Me-3-Cy).</div>";
    $("#famlist").innerHTML = out;
  }
  // by default what DFT showed will not work is hidden (crossed-out intermediates, the steps that make or use them, and
  // the mechanisms and routes through them); the Show all switch shows everything (Geoff, 2026-11-15)
  function hideBad() { return !S.showall; }
  // the mechanisms that show a concerted step split into one event at a time (splits.json, META.splits) are listed and shown
  // even when they go through an intermediate that DFT showed does not hold: the cluster's split SCANs test exactly those
  // (Geoff, 2026-12-20: "I dont see those individual steps")
  var SPLITM_ = null;
  function isSplit(mid) {
    if (!SPLITM_) {
      SPLITM_ = {};
      ((META.splits || {}).splits || []).forEach(function (e) {
        e.orders.forEach(function (o) { o.mechs.forEach(function (m) { SPLITM_[m] = 1; }); });
      });
    }
    return !!(mid && SPLITM_[mid]);
  }
  function mechOK(mid) { var m = M().mechanisms[mid]; return !hideBad() || !(m && m.fails && m.fails.length) || isSplit(mid); }
  function splitIndex() {            // the concerted steps split up: each order with the mechanisms that go that way
    var SP = META.splits || {}, mm = M().mechanisms, mine = (SP.geoff || {})[S.ch] || [], q = query(), out = "";
    (SP.splits || []).forEach(function (e) {
      var words = e.step + " " + e.what + " " + e.orders.map(function (o) { return o.order + " " + o.mechs.join(" "); }).join(" ");
      if (q && chText(words).toLowerCase().indexOf(q) < 0) return;
      var rows = e.orders.map(function (o) {
        var ms = o.mechs.filter(function (m) { return mm[m]; });
        if (!ms.length) return "";
        return "<div class='sorder'><span class='txt'>" + esc(chText(o.order)) + "</span><span class='sab'>" + ms.map(function (mid) {
          var m = mm[mid], bad = m.fails && m.fails.length;
          return "<button data-m='" + esc(mid) + "' class='" + (S.mech === mid ? "on" : "") + "' title='" + esc(mid + ": " + chText(m.name) +
            (bad ? " (through " + m.fails.join(", ") + ": DFT showed it does not hold on its own)" : "")) + "'><b>" + esc(mid) + "</b> &rarr; " +
            esc(m.product) + (bad ? " <span class='rfail'>&#10007; " + esc(m.fails.join(", ")) + "</span>" : "") + "</button>";
        }).join("") + "</span></div>";
      }).join("");
      if (!rows) return;
      var asked = mine.filter(function (sid) { return sid.replace(/[ab]$/, "") === e.step; });
      out += "<div class='split'><div class='shead'><b>" + esc(e.step) + "</b> " + esc(chText(e.what)) +
        (asked.length ? " <span class='bdg asked' title='on the list of steps Geoff asked to split (Steps_to_split_into_individual_steps.md)'>to split: " +
          esc(asked.join(", ")) + "</span>" : "") + "</div>" + rows + "</div>";
    });
    return out ? "<div class='group splits'><h3>One event at a time: the concerted steps split up (" + esc(CHN[S.ch]) + ")</h3>" + out +
      "<div class='famnote'>Each row is one order of the events; its buttons open the mechanisms that go that way. &#10007;: through an " +
      "intermediate that DFT showed does not hold on its own; these are listed anyway, because the cluster's split SCANs test them.</div></div>" : "";
  }
  function splitInfo(sid, ch) {     // the step window: the orders a concerted step is split into, with their mechanisms
    var root = sid.replace(/[ab]$/, ""), x = sid.slice(root.length), out = "";
    ((META.splits || {}).splits || []).forEach(function (e) {
      if (e.step !== root) return;
      var rows = e.orders.map(function (o) {
        var ms = o.mechs.filter(function (m) { return baseMech(m, ch) && (!x || m.slice(-1).toLowerCase() === x); });
        return ms.length ? "<li>" + esc(chText(o.order)) + ": " + ms.map(function (m) { return "<a data-m='" + esc(m) + "'>" + esc(m) + "</a>"; }).join(", ") + "</li>" : "";
      }).join("");
      if (rows) out += "<p><b>One event at a time:</b></p><ul class='splitl'>" + rows + "</ul>";
    });
    return out;
  }
  function firstMech() { var ks = Object.keys(M().mechanisms).sort(nat); return ks.filter(mechOK)[0] || ks[0] || null; }
  function showMech(mid) {
    var mm = baseMech(mid), ch = S.ch;
    S.mech = mm ? mid : null; famList();
    $("#mechtitle").textContent = mm ? mid + ": " + chText(mm.name) + "  (" + CHN[ch] + ")" : "";
    if (!mm) { $("#mechview").innerHTML = "<div class='hint'>Pick a mechanism on the left.</div>"; return; }
    if (mm.drawn === false) { $("#mechview").innerHTML = "<div class='hint'>No drawing of this mechanism yet: rebuild the website (make_website.py) to draw it.</div>"; return; }
    $("#mechview").innerHTML = "<div class='hint'>loading&hellip;</div>";
    applyView();
    load("mech", ch, mid).then(function (svg) {
      if (S.mech !== mid || S.ch !== ch) return;
      if (S.energy) {
        var ev = energyView(svg, mid, ch);
        if (ev.msg) { $("#mechview").innerHTML = ev.msg; return; }
        $("#mechview").innerHTML = ""; $("#mechview").appendChild(ev.svg);
      } else $("#mechview").innerHTML = svg;
      zoom(zoomNow() || "fit"); applyMechTS();
    }, function () {
      if (S.mech !== mid || S.ch !== ch) return;
      $("#mechview").innerHTML = "<div class='hint'>No drawing of this mechanism yet: rebuild the website (make_website.py) to draw it.</div>";
    });
  }
  /* The drawing and the energy diagram keep their own zoom (S.zoom, S.ezoom). Fit fits a drawing to the width, and an
     energy diagram - one long row of states and TSs - to the height, so its structures stay readable: scroll along it. */
  function zoomNow() { return S.energy ? S.ezoom : S.zoom; }
  function zoom(z) {
    var svg = $("#mechview svg"); if (!svg) return;
    var w0 = +svg.getAttribute("width") || svg.viewBox.baseVal.width, h0 = +svg.getAttribute("height") || svg.viewBox.baseVal.height;
    if (!svg.dataset.w) { svg.dataset.w = w0; svg.dataset.h = h0; }
    var W = +svg.dataset.w, H = +svg.dataset.h, cur = svg.getBoundingClientRect().width / W, f, energy = svg.classList.contains("energy");
    var cw = $("#mechview").clientWidth, chh = $("#mechview").clientHeight;
    if (z === "fit" && (cw < 50 || (energy && chh < 50))) { setTimeout(function () { zoom("fit"); }, 60); return; }
    if (z === "fit") f = energy ? Math.min((chh - 22) / H, (cw - 4) / W * 40) : (cw - 4) / W;
    else if (z === "+") f = cur * 1.25; else if (z === "-") f = cur / 1.25; else f = +z;
    svg.setAttribute("width", W * f); svg.setAttribute("height", H * f);
    var keep = z === "+" || z === "-" ? f : z;
    if (energy) S.ezoom = keep; else S.zoom = keep;
  }

  // ------------------------------------------------------------------ energies (the View: Energy switches)
  /* ENERGY[ch] (data/energy.js, written by make_website.py from mechflow collect's results* folders): per level (sp: the
     single points such as DLPNO-CCSD(T) on the DFT structures, dft: the DFT free energies) the Gibbs free energies of
     every mechanism's states and TSs in path order (rows: [kind, state, G]). Three views use them: a mechanism as an
     energy diagram, a step (in its window) as one, and the Network tab's energy landscape. The diagrams take the
     drawings' own pieces - structures with their curly arrows, TS pictures - and put them on bars at their energies. */
  var SVGNS = "http://www.w3.org/2000/svg", FONT = "Helvetica, Arial, sans-serif";
  function levels(ch) { var E = window.ENERGY && window.ENERGY[ch]; return E ? Object.keys(E).filter(function (k) { return E[k] && E[k].mech; }) : []; }
  function curLevel(ch) { var L = levels(ch); return L.indexOf(S.elevel) >= 0 ? S.elevel : (L[0] || null); }
  function energySet(ch) { var k = curLevel(ch); return k ? window.ENERGY[ch][k] : null; }
  function energyOf(ch, mid) { var E = energySet(ch); return E && E.mech && has(E.mech, mid) ? E.mech[mid] : null; }
  function splitRows(P) {
    return { mins: P.rows.filter(function (r) { return r[0] !== "ts"; }), tss: P.rows.filter(function (r) { return r[0] === "ts"; }) };
  }
  function fitsSteps(P, steps) {      // the profile has the mechanism's steps (and one more state than steps), in order
    var R = splitRows(P);
    return R.tss.length === steps.length && R.mins.length === steps.length + 1 &&
           steps.every(function (s, k) { return R.tss[k][1] === "TS" + s.slice(1); });
  }
  function levelBoxes() {
    var L = levels(S.ch), cur = curLevel(S.ch);
    $$(".levelmode").forEach(function (box) {
      box.innerHTML = L.map(function (k) {
        var E = window.ENERGY[S.ch][k];
        return "<button data-level='" + esc(k) + "' class='" + (k === cur ? "on" : "") + "' aria-pressed='" + (k === cur) + "' title='" + esc(E.level || k) + "'>" + esc(E.label || k) + "</button>";
      }).join("");
    });
    $(".mlevelmode").hidden = $(".mlevellabel").hidden = !(S.energy && L.length);
    $(".nlevelmode").hidden = $(".nlevellabel").hidden = !(S.nenergy && L.length);
  }
  function applyView() {
    $$(".viewmode button").forEach(function (b) { var on = (b.dataset.view === "energy") === S.energy; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    $$(".nviewmode button").forEach(function (b) { var on = (b.dataset.nview === "energy") === S.nenergy; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    levelBoxes();
    $(".zoombar button[data-z=fit]").title = S.energy ? "Fit to the height (scroll along the diagram)" : "Fit to width";
  }
  function setView(energy) { S.energy = !!energy; savePrefs(); applyView(); if (S.mech) showMech(S.mech); }
  function setNetView(energy) { S.nenergy = !!energy; savePrefs(); applyView(); net.ch = null; showNet(); if (S.tab === "net") netFit(); }
  function setLevel(k) {
    S.elevel = k; savePrefs(); applyView();
    if (S.mech && S.energy) showMech(S.mech);
    if (S.nenergy) { net.ch = null; showNet(); if (S.tab === "net") netFit(); }
    $$(".win").forEach(function (w) { if (w.redrawEnergy) w.redrawEnergy(); });
  }
  function el(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function txt(x, y, s, size, weight, fill, anchor) {
    return el("text", { x: x.toFixed(1), y: y.toFixed(1), "font-family": FONT, "font-size": size, "font-weight": weight || "normal",
                        fill: fill || "#111", "text-anchor": anchor || "middle" }, s);
  }
  function fmtG(g) { return g == null ? "?" : (Math.round(g * 10) / 10).toFixed(1); }
  function sgnG(g) { return g == null ? "?" : (g >= 0 ? "+" : "−") + Math.abs(Math.round(g * 10) / 10).toFixed(1); }
  function niceStep(range) {
    var raw = range / 6, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function withDrawing(svgText, fn) {  // the drawing laid out off screen, so that its pieces can be measured (and taken)
    var holder = document.createElement("div");
    holder.style.cssText = "position:absolute;left:-100000px;top:0;visibility:hidden";
    document.body.appendChild(holder);
    try {
      var live = document.importNode(new DOMParser().parseFromString(svgText, "image/svg+xml").documentElement, true);
      holder.appendChild(live);
      return fn(live);
    } finally { holder.remove(); }
  }
  function box(g) { var b = g.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }
  function tsPictures(parent) {        // the 2D and 3D TS pictures, measured (the hidden one shown for a moment)
    return Array.prototype.slice.call(parent.querySelectorAll(".tsimg, .ts-pic")).map(function (im) {
      var hid = im.getAttribute("display"); im.removeAttribute("display");
      var b = box(im);
      if (hid) im.setAttribute("display", hid);
      im.removeAttribute("transform");
      return { el: im, x: b.x, y: b.y, w: b.w, h: b.h };
    });
  }
  function fillMissing(cols) {         // a state or TS with no energy yet sits between its neighbours, dashed
    cols.forEach(function (c, n) {
      if (c.g != null) { c.gy = c.g; return; }
      var a = null, b = null, q;
      for (q = n - 1; q >= 0 && a === null; q--) if (cols[q].g != null) a = cols[q].g;
      for (q = n + 1; q < cols.length && b === null; q++) if (cols[q].g != null) b = cols[q].g;
      c.gy = a !== null && b !== null ? (a + b) / 2 : (a !== null ? a : b); c.missing = true;
    });
  }
  function axis(out, AX, yOf, gmin, gmax, unit, xEnd) {
    var step = niceStep(gmax - gmin), ax = el("g", { "class": "axis" });
    ax.appendChild(el("line", { x1: AX, x2: AX, y1: (yOf(gmax) - 14).toFixed(1), y2: (yOf(gmin) + 14).toFixed(1), stroke: "#444", "stroke-width": 1.5 }));
    for (var v = Math.ceil(gmin / step) * step; v <= gmax + 1e-9; v += step) {
      var yy = yOf(v);
      ax.appendChild(el("line", { x1: AX - 6, x2: AX, y1: yy.toFixed(1), y2: yy.toFixed(1), stroke: "#444", "stroke-width": 1.5 }));
      ax.appendChild(txt(AX - 10, yy + 5, String(Math.round(v * 10) / 10), 14, "normal", "#333", "end"));
      if (Math.abs(v) < 1e-9) ax.appendChild(el("line", { x1: AX, x2: xEnd, y1: yy.toFixed(1), y2: yy.toFixed(1), stroke: "#d0d0d0", "stroke-width": 1, "stroke-dasharray": "3 5" }));
    }
    var ymid = (yOf(gmax) + yOf(gmin)) / 2, lab = txt(AX - 66, ymid, "ΔG / " + unit, 16, "bold", "#333", "middle");
    lab.setAttribute("transform", "rotate(-90 " + (AX - 66) + " " + ymid.toFixed(1) + ")");
    ax.appendChild(lab);
    out.appendChild(ax);
  }
  /* A row of states and TSs: cols = [{kind: "min", g, el, box, label, note} | {kind: "ts", g, imgs, label, colour, step,
     dir, lim, cls}, ...]; each picture sits on its bar, bars at their energies, dashed lines between them. */
  function energyRow(head, cols, unit, span) {
    var KS = 0.8, KT = 0.8, PAD = 10, GAP = 44, AX = 104, TOP = 40 + 22 * head.length;
    cols.forEach(function (c) {
      if (c.kind === "min") { c.w = Math.max(c.box.w * KS, 96) + 2 * PAD; c.up = c.box.h * KS + 12; c.down = c.note ? 62 : 46; }
      else {
        var iw = 60, ih = 20;
        c.imgs.forEach(function (m) { iw = Math.max(iw, m.w); ih = Math.max(ih, m.h); });
        c.w = Math.max(iw * KT, 92) + 2 * PAD; c.up = ih * KT + 12; c.down = c.lim ? 78 : 62;
      }
    });
    fillMissing(cols);
    var gs = cols.map(function (c) { return c.gy; }), gmax = Math.max.apply(null, gs), gmin = Math.min.apply(null, gs);
    if (gmax - gmin < 20) { var m0 = (gmax + gmin) / 2; gmax = m0 + 10; gmin = m0 - 10; }
    var ppu = Math.min((span || 560) / (gmax - gmin), 12), shift = TOP;
    cols.forEach(function (c) { c.y0 = (gmax - c.gy) * ppu; shift = Math.max(shift, TOP + c.up - c.y0); });
    var yOf = function (g) { return (gmax - g) * ppu + shift; };
    var x = AX + 30;
    cols.forEach(function (c) { c.y = yOf(c.gy); c.x = x; x += c.w + GAP; });
    var W = Math.round(x - GAP + 40), H = 0;
    cols.forEach(function (c) { H = Math.max(H, c.y + c.down); });
    H = Math.round(Math.max(H, yOf(gmin) + 30) + 24);
    var out = el("svg", { xmlns: SVGNS, width: W, height: H, viewBox: "0 0 " + W + " " + H, "class": "energy" });
    out.appendChild(el("rect", { width: "100%", height: "100%", fill: "white" }));
    head.forEach(function (h, k) { out.appendChild(txt(40, 40 + (k ? 4 + 21 * k : 0), h[0], h[1], h[2] || "normal", h[3] || "#222", "start")); });
    axis(out, AX, yOf, gmin, gmax, unit, W - 20);
    for (var j = 0; j + 1 < cols.length; j++) {
      var a = cols[j], b = cols[j + 1];
      out.appendChild(el("line", { x1: (a.x + a.w - PAD).toFixed(1), y1: a.y.toFixed(1), x2: (b.x + PAD).toFixed(1), y2: b.y.toFixed(1),
                                   stroke: "#9a9a9a", "stroke-width": 1.6, "stroke-dasharray": "6 4", "class": "conn" }));
    }
    var lastMin = null;
    cols.forEach(function (c) {
      var cx = c.x + c.w / 2, colr = c.kind === "ts" ? c.colour : "#111";
      var bar = el("line", { x1: (c.x + PAD).toFixed(1), x2: (c.x + c.w - PAD).toFixed(1), y1: c.y.toFixed(1), y2: c.y.toFixed(1),
                             stroke: c.missing ? "#aaaaaa" : colr, "stroke-width": 3.5, "stroke-linecap": "round",
                             "class": "lvl " + c.kind, "data-g": c.g == null ? "" : String(c.g) });
      if (c.missing) bar.setAttribute("stroke-dasharray", "7 5");
      if (c.kind === "min") {
        c.el.setAttribute("transform", "translate(" + (cx - (c.box.x + c.box.w / 2) * KS).toFixed(1) + "," + (c.y - 8 - (c.box.y + c.box.h) * KS).toFixed(1) + ") scale(" + KS + ")");
        out.appendChild(c.el); out.appendChild(bar);
        out.appendChild(txt(cx, c.y + 22, c.label, 16, "bold"));
        out.appendChild(txt(cx, c.y + 40, c.missing ? "not yet" : fmtG(c.g), 14, "normal", c.missing ? "#999" : "#333"));
        if (c.note) out.appendChild(txt(cx, c.y + 56, c.note, 12.5, "normal", "#666"));
        if (!c.missing) lastMin = c.g;
        return;
      }
      var wrap = el("g", c.step ? { "class": c.cls || "lk", "data-step": c.step, "data-dir": c.dir } : { "class": "tsbar" });
      wrap.appendChild(el("rect", { "class": "hit", x: c.x.toFixed(1), y: (c.y - c.up).toFixed(1), width: c.w.toFixed(1), height: (c.up + c.down - 8).toFixed(1), fill: "transparent" }));
      c.imgs.forEach(function (m) {
        var pos = el("g", { transform: "translate(" + (cx - (m.x + m.w / 2) * KT).toFixed(1) + "," + (c.y - 8 - (m.y + m.h) * KT).toFixed(1) + ") scale(" + KT + ")" });
        pos.appendChild(m.el); wrap.appendChild(pos);
      });
      wrap.appendChild(bar);
      wrap.appendChild(txt(cx, c.y + 22, c.label, 16, "bold", c.colour));
      wrap.appendChild(txt(cx, c.y + 40, c.missing ? "not yet" : fmtG(c.g), 14, "normal", c.missing ? "#999" : "#333"));
      if (!c.missing && lastMin !== null) wrap.appendChild(txt(cx, c.y + 56, "ΔG‡ " + fmtG(c.g - lastMin), 12.5, "normal", "#666"));
      if (c.lim) wrap.appendChild(txt(cx, c.y + 72, "rate-limiting", 12.5, "bold", "#b42318"));
      out.appendChild(wrap);
    });
    return out;
  }
  var HOW = " The energies come from <code>mechflow collect</code>: copy each project's <code>results*</code> folders back from " +
            "the cluster and run <code>make_website.py --energies-only</code> (see About).";
  function energyView(svgText, mid, ch) {     // a mechanism as an energy diagram (View: Energy above the drawings)
    var E = energySet(ch), P = energyOf(ch, mid), back = " <b>View: Mechanism</b> shows the drawing.";
    if (!E) return { msg: "<div class='hint'>No energies for the " + esc(CHN[ch]) + " yet." + HOW + back + "</div>" };
    if (!P) return { msg: "<div class='hint'>No " + esc(E.label) + " energies for " + esc(mid) + " (" + esc(CHN[ch]) + ") yet." + HOW + back + "</div>" };
    var R = splitRows(P);
    if (R.mins.every(function (r) { return r[2] == null; }) && R.tss.every(function (r) { return r[2] == null; }))
      return { msg: "<div class='hint'>None of the states of " + esc(mid) + " (" + esc(CHN[ch]) + ") has an energy yet." + HOW + back + "</div>" };
    return withDrawing(svgText, function (live) {
      var kids = Array.prototype.slice.call(live.children);
      var sps = kids.filter(function (g) { return g.matches("g.sp"); }), lks = kids.filter(function (g) { return g.matches("g.lk"); });
      var steps = lks.map(function (g) { return g.getAttribute("data-step"); });
      if (sps.length !== R.mins.length || !fitsSteps(P, steps))
        return { msg: "<div class='hint'>The energies of " + esc(mid) + " (" + esc(CHN[ch]) + ") do not match its drawing: they " +
                      "are from another version of the project. Run <code>mechflow collect</code> again and rebuild the energies.</div>" };
      var cols = [];
      sps.forEach(function (g, k) {
        cols.push({ kind: "min", g: R.mins[k][2], el: g, box: box(g), label: (g.getAttribute("data-ids") || "").split(" ").join(" + ") });
        if (k < lks.length) {
          var lk = lks[k], stroke = lk.querySelector("g[stroke]");
          cols.push({ kind: "ts", g: R.tss[k][2], imgs: tsPictures(lk), label: R.tss[k][1], colour: stroke ? stroke.getAttribute("stroke") : "#707070",
                      step: lk.getAttribute("data-step"), dir: lk.getAttribute("data-dir"), lim: !!P.limiting && P.limiting === R.tss[k][1] });
        }
      });
      var head = [["Gibbs free energy diagram of " + mid + " (" + CHN[ch] + "), " + E.label, 26, "bold", "#111"],
                  [E.reference || ("Gibbs free energies in " + E.units + " relative to the reactants."), 15],
                  [(E.level ? "Energies: " + E.level + ". " : "") + "From mechflow collect (" + E.source + ", " + E.date + ")." +
                   (P.validated === false ? " Not every step is validated yet (mechflow status)." : ""), 13, "normal", "#666"]];
      return { svg: energyRow(head, cols, E.units || "kJ/mol") };
    });
  }
  /* A step's energies, from a mechanism that has it: the mechanism shown if it does, else one with all three energies,
     else one that uses it the same way round (one that uses it backwards gives them swapped). The energies of the
     whole states are the same in every mechanism, as they are balanced against the same reference. */
  function stepEnergy(ch, sid, dir) {
    var E = energySet(ch), mm = META.ch[ch].mechanisms, best = null;
    if (!E) return null;
    Object.keys(mm).sort(nat).forEach(function (mid) {
      var m = mm[mid], P = E.mech[mid], k = m.steps.indexOf(sid);
      if (!P || k < 0 || !fitsSteps(P, m.steps)) return;
      var R = splitRows(P), same = (m.dirs ? m.dirs[k] : "fwd") === dir, a = R.mins[k][2], b = R.mins[k + 1][2];
      var cand = { same: same, mech: mid, ts: R.tss[k][2], label: R.tss[k][1], left: same ? a : b, right: same ? b : a };
      cand.score = (mid === S.mech ? 8 : 0) + (a != null && b != null && cand.ts != null ? 4 : 0) + (same ? 2 : 0);
      if (!best || cand.score > best.score) best = cand;
    });
    return best;
  }
  function stepEnergyView(svgText, sid, dir, ch) {
    var E = energySet(ch), se = stepEnergy(ch, sid, dir), st = baseStep(sid, ch);
    if (!E) return { msg: "<div class='hint'>No energies for the " + esc(CHN[ch]) + " yet." + HOW + "</div>" };
    if (!se) return { msg: "<div class='hint'>No " + esc(E.label) + " energies for " + esc(sid) + " yet." + HOW + "</div>" };
    return withDrawing(svgText, function (live) {
      var sides = Array.prototype.slice.call(live.querySelectorAll("g.sd"));
      if (sides.length !== 2) return { msg: "<div class='hint'>This step's drawing is from an older build of the site: rebuild it (make_website.py).</div>" };
      var colour = (st && st.colour) || "#707070", lab = function (g) { return (g.getAttribute("data-ids") || "").split(" ").join(" + "); };
      var dr = se.left != null && se.right != null ? se.right - se.left : null;
      var cols = [{ kind: "min", g: se.left, el: sides[0], box: box(sides[0]), label: lab(sides[0]) },
                  { kind: "ts", g: se.ts, imgs: tsPictures(live), label: se.label, colour: colour },
                  { kind: "min", g: se.right, el: sides[1], box: box(sides[1]), label: lab(sides[1]),
                    note: dr == null ? "" : "ΔG " + sgnG(dr) + (se.ts != null ? ", back ΔG‡ " + fmtG(se.ts - se.right) : "") }];
      var head = [[sid + (dir === "rev" ? " (backwards)" : "") + ", " + E.label, 22, "bold", colour],
                  ["ΔG‡ " + (se.ts != null && se.left != null ? fmtG(se.ts - se.left) : "?") + ", ΔG " + sgnG(dr) + " " + (E.units || "kJ/mol") +
                   " (energies of the whole states in " + se.mech + (se.same ? "" : ", where it runs the other way") + ")", 14]];
      var svg = energyRow(head, cols, E.units || "kJ/mol", 300);
      svg.classList.add("step");
      return { svg: svg };
    });
  }
  /* The Network tab's energies: every state (box) and step (TS) from the routes - each route is a mechanism, so its
     profile gives its boxes and TSs in order - and each route's highest TS. */
  function netEnergies(ch) {
    var N = (window.NETWORK || {})[ch], E = energySet(ch);
    if (!N || !E) return null;
    var nodeG = {}, edgeG = {}, top = {}, clash = [];
    N.routes.forEach(function (r) {
      var P = r.mech ? E.mech[r.mech] : null;
      if (!P || !fitsSteps(P, r.steps)) return;
      var R = splitRows(P);
      r.nodes.forEach(function (n, k) { var g = R.mins[k][2]; if (g == null) return; if (has(nodeG, n)) { if (Math.abs(nodeG[n] - g) > 0.05) clash.push(n); } else nodeG[n] = g; });
      r.edges.forEach(function (e, k) { var g = R.tss[k][2], key = "e" + e; if (g == null) return; if (has(edgeG, key)) { if (Math.abs(edgeG[key] - g) > 0.05) clash.push(key); } else edgeG[key] = g; });
    });
    N.routes.forEach(function (r) {
      var gs = r.edges.map(function (e) { return has(edgeG, "e" + e) ? edgeG["e" + e] : null; });
      if (!gs.length) return;
      var k = 0; gs.forEach(function (g, j) { if (g != null && (gs[k] == null || g > gs[k])) k = j; });
      top[r.id] = { g: gs[k], ts: "TS" + r.steps[k].slice(1), complete: gs.every(function (g) { return g != null; }) };
    });
    var best = {};
    N.routes.forEach(function (r) { var t = top[r.id]; if (t && t.complete && (!best[r.product] || t.g < top[best[r.product]].g)) best[r.product] = r.id; });
    return { E: E, nodeG: nodeG, edgeG: edgeG, top: top, best: best, clash: clash };
  }
  /* The energy landscape: two panels on one energy scale, the routes to P1a above and those to P1b below. In each, every
     state on its routes is a bar at its energy (with its structures), every step's TS a bar in the step's colour between
     the two states it joins, the routes running left to right (a state sits as far right as the longest route to it).
     A state on routes to both products is in both panels. The bars keep the network's ids and classes (sp|..., st|...|...,
     k-n..., k-e...), so a click, a route picked on the left, a search and pan / zoom work as in the network. */
  function landscape(ch) {
    var N = (window.NETWORK || {})[ch], NE = netEnergies(ch);
    if (!N || !N.nodes) return { msg: "<div class='hint'>This build of the site has no energy landscape: rebuild it (make_website.py).</div>" };
    if (!NE) return { msg: "<div class='hint'>No energies for the " + esc(CHN[ch]) + " yet." + HOW + " <b>View: Network</b> shows the network.</div>" };
    if (!Object.keys(NE.nodeG).length) return { msg: "<div class='hint'>None of the states of the " + esc(CHN[ch]) + " network has an energy yet." + HOW + "</div>" };
    var E = NE.E, nodes = {}, nb = {}, gy = {};
    N.nodes.forEach(function (nd) { nodes[nd.n] = nd; });
    N.edges.forEach(function (e) { (nb[e.from] = nb[e.from] || []).push(e.to); (nb[e.to] = nb[e.to] || []).push(e.from); });
    N.nodes.forEach(function (nd) {              // a state with no energy yet: the mean of its neighbours (dashed)
      if (has(NE.nodeG, nd.n)) { gy[nd.n] = NE.nodeG[nd.n]; return; }
      var ks = (nb[nd.n] || []).filter(function (m) { return has(NE.nodeG, m); }).map(function (m) { return NE.nodeG[m]; });
      gy[nd.n] = ks.length ? ks.reduce(function (s, v) { return s + v; }, 0) / ks.length : 0;
    });
    var all = Object.keys(gy).map(function (n) { return gy[n]; }).concat(Object.keys(NE.edgeG).map(function (e) { return NE.edgeG[e]; }));
    var gmax = Math.max.apply(null, all), gmin = Math.min.apply(null, all);
    if (gmax - gmin < 20) { var m0 = (gmax + gmin) / 2; gmax = m0 + 10; gmin = m0 - 10; }
    var SW = 140, SG = 14, CG = 110, AX = 110, PIC = 88, TW = 34;
    // ---- each panel's columns: how far along its routes each state is
    var panels = ["P1a", "P1b"].map(function (prod) {
      var rs = N.routes.filter(function (r) { return r.product === prod; }), depth = {}, it, k, inP = {}, eP = {};
      rs.forEach(function (r) { r.nodes.forEach(function (n, j) { depth[n] = Math.max(depth[n] || 0, j); inP[n] = 1; }); r.edges.forEach(function (e) { eP[e] = 1; }); });
      for (it = 0; it < 60; it++) {
        var moved = false;
        // (each arrow's own direction: a route may take an arrow that mechanisms use both ways round against it, 2026-12-20)
        rs.forEach(function (r) { r.edges.forEach(function (i) { var e = N.edges[i]; if (depth[e.to] <= depth[e.from]) { depth[e.to] = depth[e.from] + 1; moved = true; } }); });
        if (!moved) break;
      }
      var cols = {}, pos = {}, x = AX + 50;
      Object.keys(inP).forEach(function (n) { (cols[depth[n]] = cols[depth[n]] || []).push(n); });
      Object.keys(cols).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
        cols[d].sort(function (a, b) { return nat(nodes[a].label, nodes[b].label); }).forEach(function (n) { pos[n] = x; x += SW + SG; });
        x += CG - SG;
      });
      return { prod: prod, depth: depth, pos: pos, edges: Object.keys(eP).map(Number), w: x - CG + 60 };
    });
    var W = Math.round(Math.max(panels[0].w, panels[1].w)), ppu = Math.min(Math.max(0.3 * W / (gmax - gmin), 3), 30);
    var HEAD = 130, PH = PIC + 40 + (gmax - gmin) * ppu + 64, y0 = HEAD;
    panels.forEach(function (P) { P.top = y0; y0 += PH + 40; });
    var H = Math.round(y0 + 10);
    var out = el("svg", { xmlns: SVGNS, viewBox: "0 0 " + W + " " + H, "class": "energy land" });
    out.appendChild(el("rect", { x: 0, y: 0, width: W, height: H, fill: "white" }));
    out.appendChild(txt(40, 52, "Energy landscape of the " + CHN[ch] + " network, " + E.label, 40, "bold", "#111", "start"));
    out.appendChild(txt(40, 88, E.reference || ("Gibbs free energies in " + E.units + " relative to the reactants."), 22, "normal", "#222", "start"));
    out.appendChild(txt(40, 116, (E.level ? "Energies: " + E.level + ". " : "") + "From mechflow collect (" + E.source + ", " + E.date + ").", 18, "normal", "#666", "start"));
    panels.forEach(function (P) {
      var yOf = function (g) { return P.top + PIC + 40 + (gmax - g) * ppu; };
      var major = META.major[ch] === P.prod;
      out.appendChild(txt(AX + 50, P.top + 30, "Routes to " + P.prod + " (" + (META.iso[P.prod] || "") + ")" + (major ? ", the observed major product" : ""),
                          30, "bold", major ? "#2e7d32" : "#333", "start"));
      axis(out, AX, yOf, gmin, gmax, E.units || "kJ/mol", W - 20);
      // the steps: state -> TS -> state, spread out where several share a gap
      var gaps = {}, front = el("g", { "class": "steps", "data-p": P.prod });
      P.edges.forEach(function (i) {
        var e = N.edges[i], a = P.depth[e.from] <= P.depth[e.to] ? e.from : e.to, b = a === e.from ? e.to : e.from;
        var key = P.depth[a] + "-" + P.depth[b]; (gaps[key] = gaps[key] || []).push({ e: e, i: i, a: a, b: b });
      });
      Object.keys(gaps).forEach(function (key) {
        var list = gaps[key], eg = function (q) { return has(NE.edgeG, "e" + q.i) ? NE.edgeG["e" + q.i] : 0; };
        list.sort(function (p, q) { return eg(p) - eg(q); });
        list.forEach(function (it2, j) {
          var e = it2.e, i = it2.i, xa = P.pos[it2.a] + SW - 10, xb = P.pos[it2.b] + 10, ya = yOf(gy[it2.a]), yb = yOf(gy[it2.b]);
          var g = has(NE.edgeG, "e" + i) ? NE.edgeG["e" + i] : null, yt = g != null ? yOf(g) : Math.min(ya, yb) - 30;
          var tx = (xa + xb) / 2 + (j - (list.length - 1) / 2) * Math.min(44, Math.max(0, (xb - xa - TW) / Math.max(list.length, 1)));
          var col = g == null ? "#aaaaaa" : e.colour, wdt = e.kind === "once" ? 3.4 : 2;
          var grp = el("g", { "class": "edge k-e" + i + (e.fail && e.fail.length ? " dft-fail" : ""), id: "st|" + e.step + "|" + e.dir });
          var pts = xa.toFixed(1) + "," + ya.toFixed(1) + " " + (tx - TW / 2).toFixed(1) + "," + yt.toFixed(1) + " " + (tx + TW / 2).toFixed(1) + "," + yt.toFixed(1) + " " + xb.toFixed(1) + "," + yb.toFixed(1);
          grp.appendChild(el("polyline", { points: pts, fill: "none", stroke: col, "stroke-width": wdt, "stroke-linejoin": "round", opacity: 0.85, "stroke-dasharray": g == null ? "6 5" : "none" }));
          grp.appendChild(el("polyline", { points: pts, fill: "none", stroke: "transparent", "stroke-width": 16, "class": "hit", "pointer-events": "stroke" }));
          grp.appendChild(el("line", { x1: (tx - TW / 2).toFixed(1), x2: (tx + TW / 2).toFixed(1), y1: yt.toFixed(1), y2: yt.toFixed(1), stroke: col, "stroke-width": 6,
                                       "stroke-linecap": "round", "class": "lvl ts", "data-g": g == null ? "" : String(g), "data-step": e.step, "data-p": P.prod }));
          grp.appendChild(txt(tx, yt - 10, "TS" + e.step.slice(1), 14, "bold", col));
          grp.appendChild(txt(tx, yt + 20, g == null ? "?" : fmtG(g), 13, "normal", "#333"));
          grp.appendChild(el("title", {}, "TS" + e.step.slice(1) + " (" + e.step + "): " + (g == null ? "no energy yet" : fmtG(g) + " " + (E.units || "kJ/mol"))));
          front.appendChild(grp);
        });
      });
      out.appendChild(front);
      // the states: a bar at the energy, the structures above it, the name and energy below
      Object.keys(P.pos).forEach(function (n) {
        var nd = nodes[n], x0 = P.pos[n], y = yOf(gy[n]), miss = !has(NE.nodeG, n), grp = el("g", { "class": "node k-" + n + (nd.fail && nd.fail.length ? " dft-fail" : ""), id: "sp|" + nd.sp.join(" ") });
        var cx = x0 + SW / 2, s = nd.w && nd.h ? Math.min((SW - 16) / nd.w, PIC / nd.h, 1) : 0;
        grp.appendChild(el("rect", { "class": "hit", x: x0.toFixed(1), y: (y - PIC - 10).toFixed(1), width: SW, height: PIC + 52, fill: "transparent" }));
        if (nd.img && s) grp.appendChild(el("image", { href: nd.img + (VER ? "?v=" + VER : ""), x: (cx - nd.w * s / 2).toFixed(1), y: (y - 8 - nd.h * s).toFixed(1),
                                                      width: (nd.w * s).toFixed(1), height: (nd.h * s).toFixed(1), opacity: 0.95 }));
        var colr = nd.kind === "product" ? "#2e7d32" : nd.kind === "start" ? "#e67e22" : "#111";
        grp.appendChild(el("line", { x1: (x0 + 10).toFixed(1), x2: (x0 + SW - 10).toFixed(1), y1: y.toFixed(1), y2: y.toFixed(1), stroke: miss ? "#aaaaaa" : colr,
                                     "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": miss ? "8 6" : "none", "class": "lvl min",
                                     "data-g": miss ? "" : String(NE.nodeG[n]), "data-n": n, "data-p": P.prod }));
        grp.appendChild(txt(cx, y + 22, nd.label, 14, "bold", nd.stepwise ? "#1f5fbf" : "#111"));
        grp.appendChild(txt(cx, y + 40, miss ? "not yet" : fmtG(NE.nodeG[n]), 13, "normal", miss ? "#999" : "#333"));
        out.appendChild(grp);
      });
    });
    return { svg: out, nstates: N.nodes.length, nsteps: N.edges.length };
  }
  $("#famlist").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-m]"); if (b) { showMech(b.getAttribute("data-m")); return; }
    var f = e.target.closest(".fam[data-first]"); if (f) showMech(f.getAttribute("data-first"));
  });
  $("#mechview").addEventListener("click", function (e) {
    var lk = e.target.closest(".lk"); if (lk) { openStep(lk.dataset.step, lk.dataset.dir); return; }
    var sp = e.target.closest(".sp"); if (sp) openMol(sp.dataset.ids.split(" "));
  });
  $$(".zoombar button[data-z]").forEach(function (b) { b.onclick = function () { zoom(b.dataset.z); }; });
  $$(".tsmode button").forEach(function (b) { b.onclick = function () { setMechTS(b.dataset.tsm === "3d"); }; });
  $$(".viewmode button").forEach(function (b) { b.onclick = function () { setView(b.dataset.view === "energy"); }; });
  $$(".levelmode").forEach(function (box) { box.addEventListener("click", function (e) { var b = e.target.closest("button[data-level]"); if (b) setLevel(b.dataset.level); }); });
  $$(".nviewmode button").forEach(function (b) { b.onclick = function () { setNetView(b.dataset.nview === "energy"); }; });

  // ------------------------------------------------------------------ network tab (as on the main study's site: pan / zoom, drag boxes)
  /* NETWORK[ch] (data/network_<ch>.js, written by make_website.py): the network of every mechanism as Graphviz drew it
     (svg: a box "sp|I5a" per state, an arrow "st|S7b|fwd" per step; classes k-n<i> and k-e<i>) and every route from the
     reactants to P1a or P1b through it (routes: the named mechanisms and the other combinations of the steps done at
     once or one step at a time). */
  var net = { vb: null, el: null, full: null, wired: false, geo: null, layout: null, moved: {}, ch: null, route: null, needFit: false };
  function wireNet() {
    if (net.wired) return;
    net.wired = true;
    var box = $("#netview"), drag = null;
    /* A press on a box drags the box (once the mouse has moved a few pixels); anywhere else it pans. Without a move it
       is a click: a box opens its species, an arrow its step. */
    box.addEventListener("pointerdown", function (e) {
      if (!net.el || e.button !== 0) return;
      var g = e.target.closest ? e.target.closest("g.node, g.edge") : null, nm = g && g.classList.contains("node") ? nodeName(g) : null;
      drag = { x: e.clientX, y: e.clientY, vb: net.vb.slice(), moved: false, target: g, node: nm && net.geo && net.geo.nodes[nm] ? nm : null };
      if (drag.node) drag.from = (moves() || {})[nm] || [0, 0];
      try { box.setPointerCapture(e.pointerId); } catch (x) { /* the drag still works inside the network */ }
    });
    box.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var r = box.getBoundingClientRect(), s = net.vb[2] / r.width;
      var dx = (e.clientX - drag.x) * s, dy = (e.clientY - drag.y) * s;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) drag.moved = true;
      if (!drag.node) { net.vb[0] = drag.vb[0] - dx; net.vb[1] = drag.vb[1] - dy; setVB(); return; }
      if (!drag.moved) return;                         // a box only moves once it is clearly a drag, not a click
      if (!drag.raised) { drag.raised = true; box.classList.add("dragbox"); toFront(drag.node); }
      placeNode(drag.node, [drag.from[0] + dx, drag.from[1] + dy]);
    });
    function release(e) {
      var d = drag; drag = null;
      box.classList.remove("dragbox");
      if (d && d.node && d.moved) { rerouteAll(); showNetButtons(); return; }
      if (!e || e.button !== 0 || !d || d.moved) return;
      var g = d.target; if (!g) return;
      var id = g.id || "";
      if (id.indexOf("sp|") === 0) openMol(id.slice(3).split(" "));
      if (id.indexOf("st|") === 0) { var q = id.split("|"); openStep(q[1], q[2]); }
    }
    box.addEventListener("pointerup", release);
    box.addEventListener("pointercancel", function () { release(null); });
    box.addEventListener("wheel", function (e) {
      if (!net.el) return;
      e.preventDefault();
      var r = box.getBoundingClientRect(), f = e.deltaY > 0 ? 1.15 : 1 / 1.15;
      var mx = net.vb[0] + (e.clientX - r.left) / r.width * net.vb[2], my = net.vb[1] + (e.clientY - r.top) / r.height * net.vb[3];
      net.vb[2] *= f; net.vb[3] *= f; net.vb[0] = mx - (e.clientX - r.left) / r.width * net.vb[2]; net.vb[1] = my - (e.clientY - r.top) / r.height * net.vb[3];
      setVB();
    }, { passive: false });
  }
  function NW() { return (window.NETWORK || {})[S.ch] || null; }
  function crossArrows() {           // a red cross on each arrow of a step that cannot happen as drawn (on its middle)
    if (!net.el) return;
    var ns = "http://www.w3.org/2000/svg";
    $$("g.edge.dft-fail", net.el).forEach(function (g) {
      var old = g.querySelector("g.xarrow"); if (old) old.parentNode.removeChild(old);
      var path = g.querySelector("path"), L = path && path.getTotalLength ? path.getTotalLength() : 0;
      if (!L) return;
      var m = path.getPointAtLength(L / 2), r = 13, G = document.createElementNS(ns, "g");
      G.setAttribute("class", "xarrow"); G.setAttribute("pointer-events", "none");
      [[m.x - r, m.y - r, m.x + r, m.y + r], [m.x + r, m.y - r, m.x - r, m.y + r]].forEach(function (c) {
        var l = document.createElementNS(ns, "line");
        l.setAttribute("x1", c[0]); l.setAttribute("y1", c[1]); l.setAttribute("x2", c[2]); l.setAttribute("y2", c[3]);
        G.appendChild(l);
      });
      g.appendChild(G);
    });
    tickArrows();
  }
  /* your review ticks on the network (Geoff, 2026-11-17: "for those steps that I am happy with, put a tick next to them in
     steps and network"): a green tick after the step's label on its arrow */
  function tickArrows() {
    if (!net.el) return;
    var ns = "http://www.w3.org/2000/svg";
    $$("tspan.rvtick", net.el).forEach(function (t) { t.parentNode.removeChild(t); });
    $$("g.edge", net.el).forEach(function (g) {
      var m = /^st\|([^|]+)\|/.exec(g.getAttribute("id") || "");
      var r_ = m ? rv(S.ch, m[1]) : null;
      if (!m || !ticked(r_)) return;
      var lab = Array.prototype.filter.call(g.children, function (c) {
        return c.tagName.toLowerCase() === "text" && c.textContent.indexOf(m[1]) >= 0;
      })[0];
      if (!lab) return;
      var tick = document.createElementNS(ns, "tspan");
      tick.setAttribute("class", "rvtick" + (orange(r_) ? " rvorange" : "")); tick.setAttribute("fill", orange(r_) ? "#e07b00" : "#1b7f3b");
      tick.textContent = " \u2713";
      lab.appendChild(tick);
    });
  }
  function showNet() {               // the network of the chalcogen shown (drawn once per chalcogen change)
    wireNet();
    $("#netview").classList.toggle("hidebad", hideBad());
    var N = NW();
    if (!N) { $("#netview").innerHTML = "<div class='hint'>No network yet: rebuild the website (make_website.py).</div>"; return; }
    var want = S.nenergy ? "land|" + S.ch + "|" + curLevel(S.ch) : S.ch;
    if (net.ch !== want && S.nenergy) {
      net.ch = want;
      var L = landscape(S.ch);
      $("#netview").textContent = "";
      net.geo = null; net.layout = "land|" + S.ch;
      if (L.msg) { $("#netview").innerHTML = L.msg; net.el = null; }
      else {
        var lsvg = L.svg;
        $("#netview").appendChild(lsvg);
        lsvg.style.width = "100%"; lsvg.style.height = "100%";
        net.el = lsvg;
        var lb = lsvg.viewBox.baseVal;
        net.full = { x: lb.x, y: lb.y, width: lb.width, height: lb.height };
        net.needFit = true;
      }
      if (net.route && !routeOf(net.route)) net.route = null;
    } else if (net.ch !== want) {
      net.ch = S.ch;
      var tmp = document.createElement("div");
      tmp.innerHTML = N.svg;
      var svg = tmp.querySelector("svg");
      $("#netview").textContent = "";
      $("#netview").appendChild(svg);
      svg.removeAttribute("width"); svg.removeAttribute("height"); svg.style.width = "100%"; svg.style.height = "100%";
      net.el = svg;
      net.layout = S.ch;
      net.geo = buildGeo(svg);
      applyMoves();                  // boxes moved by hand earlier in this network (this page only, until reload)
      crossArrows();
      var b = svg.viewBox.baseVal;
      net.full = { x: b.x, y: b.y, width: b.width, height: b.height };
      net.needFit = true;
      if (net.route && !routeOf(net.route)) net.route = null;
    }
    routeList(); netLegend(); highlight();
    if (net.needFit && S.tab === "net") netFit();
    $(".netsub").textContent = S.nenergy && net.el ? "Drag to pan, scroll to zoom. Bars: states at their energies (with their structures) and the TSs of the steps between them, " +
      "in the step's colour; the routes run left to right. Click a state for its structures in 3D, a TS for its step. Pick a route on the left to see it." : NETSUB;
  }
  var NETSUB = ($(".netsub") || {}).textContent || "";
  function routeOf(id) { var N = NW(); return N ? N.routes.filter(function (r) { return r.id === id; })[0] || null : null; }
  function routeList() {             // every route to P1a and to P1b: the named mechanisms first, then the other combinations
    var N = NW(), q = query(), major = META.major[S.ch], out = "", NE = S.nenergy ? netEnergies(S.ch) : null;
    ["P1a", "P1b"].forEach(function (prod) {
      var rs = N.routes.filter(function (r) { return r.product === prod && !(hideBad() && r.fails && r.fails.length && !isSplit(r.mech)); });
      out += "<div class='group'><h3>Routes to " + esc(prod) + " (" + esc(META.iso[prod] || "") + ")" +
        (prod === major ? " <span class='bdg obs'>observed major</span>" : "") + "</h3>";
      var others = 0, shut = false;
      rs.forEach(function (r) {
        var words = r.id + " " + (r.mech || "") + " " + r.text + " " + r.steps.join(" ");
        if (q && chText(words).toLowerCase().indexOf(q) < 0) return;
        if (!r.mech && !others++) {        // the combinations that no mechanism names: folded away (there are many)
          var nOther = rs.filter(function (x) { return !x.mech; }).length;
          shut = !q && net.route !== r.id && !rs.some(function (x) { return !x.mech && x.id === net.route; });
          out += "<details class='others'" + (shut ? "" : " open") + "><summary>" + nOther + " other combination" + (nOther === 1 ? "" : "s") +
            " (no mechanism names them)</summary>";
        }
        out += "<button class='route" + (r.mech ? " named" : "") + (net.route === r.id ? " on" : "") + "' data-r='" + esc(r.id) + "'>" +
          "<b>" + esc(r.id) + "</b>" + (r.mech ? "" : " <span class='iso'>(no mechanism)</span>") +
          (r.fails && r.fails.length ? " <span class='rfail' title='DFT showed these intermediates do not hold as drawn'>&#10007; " +
            esc(r.fails.join(", ")) + "</span>" : "") +
          (NE && NE.top[r.id] ? " <span class='etop" + (NE.best[r.product] === r.id ? " best" : "") + "' title='the highest TS on this route" +
            (NE.top[r.id].complete ? "" : " (not every TS has an energy yet)") + "'>" + esc(NE.top[r.id].ts) + " " + fmtG(NE.top[r.id].g) +
            (NE.top[r.id].complete ? "" : "?") + (NE.best[r.product] === r.id ? " &#9733; lowest" : "") + "</span>" : "") +
          "<span class='ver'>" + esc(chText(r.text)) + "</span></button>";
      });
      if (others) out += "</details>";
      out += "</div>";
    });
    out += "<div class='famnote'>Three changes can each happen at once or one step at a time: the " + esc(CHN[S.ch]) + " &rarr; iso" +
      esc(CHN[S.ch]) + " (S17, or S23 + S24), the 1,3-shift (S7, or S8 + S9) and the enol &rarr; product (S16, or S21 + S22). " +
      "M1 and M3 go through the N-adduct, M2 and M4&ndash;M10 through the iso" + esc(CHN[S.ch]) + ". M11&ndash;M20 go round the " +
      "intermediates that DFT showed do not hold as drawn (crossed out in red; &#10007; marks a route through one)" +
      (NW().routes.some(function (r) { return !r.mech; }) ? "; R&hellip;: a combination that no mechanism names" : "") +
      ". Click a route to pick it out in the network; click it again to show everything.</div>";
    $("#routelist").innerHTML = out;
  }
  function highlight() {             // the route picked: its boxes and arrows as they are, everything else faded
    if (!net.el) return;
    var r = net.route ? routeOf(net.route) : null, on = {};
    if (r) { r.nodes.forEach(function (n) { on["k-" + n] = 1; }); r.edges.forEach(function (i) { on["k-e" + i] = 1; }); }
    $$("g.node, g.edge", net.el).forEach(function (g) {
      var k = ((g.getAttribute("class") || "").match(/(?:^|\s)(k-[a-z]?\d+)(?:\s|$)/) || [])[1];
      g.classList.toggle("dim", !!r && !on[k]);
    });
    $("#netinfo").textContent = r ? r.id + (r.mech ? "" : " (a combination that no mechanism names)") + ": " + chText(r.text) + " → " + r.product : "";
    $("#netclear").hidden = !r;
  }
  function pickRoute(id) {
    if (id && net.route !== id && routeOf(id) && hideBad() && (routeOf(id).fails || []).length) setShowAll(true);   // (a split route)
    net.route = id && net.route !== id && routeOf(id) ? id : null;
    routeList(); highlight();
  }
  function netLegend() {
    var N = NW();
    if (S.nenergy) {
      var NE = netEnergies(S.ch);
      $("#netlegend").innerHTML = "<b>Energy landscape (" + esc(CHN[S.ch]) + ")</b>" +
        (NE ? "<div>" + esc(NE.E.label) + ": " + Object.keys(NE.nodeG).length + " of " + N.nstates + " states and " + Object.keys(NE.edgeG).length + " of " +
              (N.edges ? N.edges.length : N.nsteps) + " TSs have energies</div>" : "<div>no energies yet</div>") +
        "<div><i style='height:5px;background:#111'></i>a state (orange: the reactants, green: a product)</div>" +
        "<div><i style='height:6px;background:#1f5fbf'></i>a TS, in its step's colour; grey: proton transfers and relays</div>" +
        "<div><i style='height:4px;background:#444'></i>thick: a step done at once (S7, S16, S17)</div>" +
        "<div><i style='height:3px;background:repeating-linear-gradient(90deg,#aaa 0 6px,transparent 6px 10px)'></i>no energy yet</div>" +
        "<div>On the left: each route's highest TS; &#9733; the lowest to each product</div>";
      return;
    }
    $("#netlegend").innerHTML = "<b>The network (" + esc(CHN[S.ch]) + ")</b>" +
      "<div>" + N.nstates + " states, " + N.nsteps + " steps; " + N.routes.filter(function (r) { return r.product === "P1a"; }).length + " routes to P1a and " +
      N.routes.filter(function (r) { return r.product === "P1b"; }).length + " to P1b</div>" +
      "<div><i style='height:6px;background:#444'></i>thick: done at once (S7, S16, S17)</div>" +
      "<div><i class='box' style='background:" + esc(N.stepwise_fill) + "'></i>box only on a one-step-at-a-time route (S8 + S9, S21 + S22, S23 + S24)</div>" +
      "<div><i style='background:" + esc(N.pt_colour) + "'></i>proton transfer or relay through the catalyst (HA / A⁻)</div>" +
      "<div><i style='background:#1f5fbf'></i>other steps: the colour of the step on the mechanism pages</div>" +
      "<div>two heads: an equilibrium (proton transfer, water in or out)</div>";
  }
  function setVB() { net.el.setAttribute("viewBox", net.vb.join(" ")); }
  function netFit() {
    if (!net.el) return;
    var box = $("#netview").getBoundingClientRect(), f = net.full, ar = box.width / Math.max(box.height, 1);
    if (box.width < 2 || box.height < 2) { net.needFit = true; return; }   // the tab is hidden: fit when it is shown
    net.needFit = false;
    var w = f.width, hh = f.height;
    if (w / hh > ar) hh = w / ar; else w = hh * ar;
    net.vb = [f.x - (w - f.width) / 2, f.y - (hh - f.height) / 2, w, hh]; setVB();
  }
  function netZoom(z) {
    if (!net.el) return;
    if (z === "fit") { netFit(); return; }
    var f = z === "+" ? 1 / 1.25 : 1.25, cx = net.vb[0] + net.vb[2] / 2, cy = net.vb[1] + net.vb[3] / 2;
    net.vb[2] *= f; net.vb[3] *= f; net.vb[0] = cx - net.vb[2] / 2; net.vb[1] = cy - net.vb[3] / 2; setVB();
  }
  function netFind(q) {              // the boxes whose species match a search (I7b, P1a ...), outlined, the first one in view
    if (!net.el) return;
    $$("g.hl", net.el).forEach(function (g) { g.classList.remove("hl"); });
    if (!q) return;
    var hit = $$("g.node", net.el).filter(function (g) { return (" " + g.id.slice(3) + " ").toLowerCase().indexOf(" " + q + " ") >= 0; });
    hit.forEach(function (g) { g.classList.add("hl"); });
    if (hit.length && S.tab === "net") {
      var b = rootBox(hit[0]), w = Math.max(b.width * 8, 1400), box = $("#netview").getBoundingClientRect();
      net.vb = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - w * box.height / box.width / 2, w, w * box.height / box.width]; setVB();
    }
  }
  function rootBox(el) {          // the box of an element in the coordinates of the viewBox (Graphviz shifts its graph with a transform)
    var b = el.getBBox(), m = net.el.createSVGMatrix();
    for (var p = el; p && p !== net.el; p = p.parentNode) {
      var t = p.transform && p.transform.baseVal.consolidate();
      if (t) m = t.matrix.multiply(m);
    }
    var a = net.el.createSVGPoint(), c = net.el.createSVGPoint();
    a.x = b.x; a.y = b.y; c.x = b.x + b.width; c.y = b.y + b.height;
    a = a.matrixTransform(m); c = c.matrixTransform(m);
    return { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), width: Math.abs(c.x - a.x), height: Math.abs(c.y - a.y) };
  }
  $("#routelist").addEventListener("click", function (e) { var b = e.target.closest("button[data-r]"); if (b) pickRoute(b.getAttribute("data-r")); });
  $$(".zoombar button[data-nz]").forEach(function (b) { b.onclick = function () { netZoom(b.dataset.nz); }; });
  $("#netclear").addEventListener("click", function () { pickRoute(null); });
  $("#resetpos").addEventListener("click", function () { resetMoves(); });

  // ------------------------------------------------------------------ boxes moved by hand (this page only)
  /* net.geo: the network as Graphviz drew it: each box (its rectangle) and each arrow (its curve, heads and label),
     with the arrows of each box. net.moved[ch] = {layout, at: {box name: [dx, dy]}}: the boxes moved by hand in that
     layout of that network. A moved box gets a translate(); its arrows are drawn again as curves between the sides of
     the two boxes that face each other, with their heads and labels; an arrow whose boxes are back in place is drawn
     as Graphviz drew it. Nothing is laid out again, so hiding, greying, filtering and the menus are not affected. */
  var SVGNS = "http://www.w3.org/2000/svg";
  function nums(t) { return (String(t || "").match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number); }
  function pts(t) { var a = nums(t), out = []; for (var i = 0; i + 1 < a.length; i += 2) out.push([a[i], a[i + 1]]); return out; }
  function d2(p, q) { return (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); }
  function unit(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function fmt(p) { return p[0].toFixed(2) + "," + p[1].toFixed(2); }
  function nodeName(g) { var m = /(?:^|\s)k-([nu]\d+)(?:\s|$)/.exec(g.getAttribute("class") || ""); return m ? m[1] : null; }
  function buildGeo(svg) {
    var geo = { nodes: {}, edges: [], byNode: {} };
    $$("g.node", svg).forEach(function (g) {
      var nm = nodeName(g), poly = g.querySelector("polygon"), q = poly ? pts(poly.getAttribute("points")) : [];   // the box's outline
      if (!nm || !q.length) return;
      var xs = q.map(function (p) { return p[0]; }), ys = q.map(function (p) { return p[1]; });
      geo.nodes[nm] = { g: g, x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) };
    });
    $$("g.edge", svg).forEach(function (g) {
      var t = g.querySelector("title"), m = t && /^(\w+)->(\w+)$/.exec(t.textContent.trim()), path = g.querySelector("path");
      if (!m || !path || !geo.nodes[m[1]] || !geo.nodes[m[2]]) return;
      var c = pts(path.getAttribute("d"));
      if (c.length < 4 || (c.length - 1) % 3) return;               // Graphviz's splines: M p C p p p …
      var hit = document.createElementNS(SVGNS, "path");             // a wider invisible line, easier to click
      hit.setAttribute("class", "hit");
      hit.setAttribute("d", path.getAttribute("d"));
      path.parentNode.insertBefore(hit, path);
      var E = { tail: m[1], head: m[2], path: path, hit: hit, d0: path.getAttribute("d"), d: path.getAttribute("d"), heads: [], label: null };
      var p0 = c[0], p1 = c[c.length - 1];
      $$("polygon", g).forEach(function (pg) {                      // arrow heads: at the end they are nearest to
        var q = pts(pg.getAttribute("points"));
        if (!q.length) return;
        var mid = q.reduce(function (a, p) { return [a[0] + p[0] / q.length, a[1] + p[1] / q.length]; }, [0, 0]);
        var end = d2(mid, p1) <= d2(mid, p0), base = end ? p1 : p0, tip = q[0];
        q.forEach(function (p) { if (d2(p, base) > d2(tip, base)) tip = p; });
        E.heads.push({ el: pg, pts0: pg.getAttribute("points"), q: q, end: end ? "head" : "tail", base: base, tip: tip, len: Math.sqrt(d2(tip, base)) });
      });
      var tx = g.querySelector("text");
      if (tx) E.label = { el: tx, x: tx.getAttribute("x"), y: tx.getAttribute("y"), anchor: tx.getAttribute("text-anchor") };
      var k = geo.edges.push(E) - 1;
      (geo.byNode[E.tail] = geo.byNode[E.tail] || []).push(k);
      if (E.head !== E.tail) (geo.byNode[E.head] = geo.byNode[E.head] || []).push(k);
    });
    return geo;
  }
  function moves() {                 // the boxes moved by hand in the network shown, or null
    var m = net.moved[S.ch];
    return m && m.layout === net.layout ? m.at : null;
  }
  function nodeRect(nm) {
    var n = net.geo.nodes[nm], d = (moves() || {})[nm] || [0, 0];
    return { x0: n.x0 + d[0], y0: n.y0 + d[1], x1: n.x1 + d[0], y1: n.y1 + d[1] };
  }
  function exitPoint(R, from, to) {  // where the line from `from` (inside the box) towards `to` leaves the box
    var dx = to[0] - from[0], dy = to[1] - from[1], hw = (R.x1 - R.x0) / 2, hh = (R.y1 - R.y0) / 2;
    var f = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity, 1);
    return [from[0] + dx * f, from[1] + dy * f];
  }
  function drawEdge(E) {
    var M = moves() || {};
    if (!M[E.tail] && !M[E.head]) { restoreEdge(E); return; }      // both boxes in place: as Graphviz drew it
    var A = nodeRect(E.tail), B = nodeRect(E.head), ca = [(A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2], cb = [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2];
    var pa = exitPoint(A, ca, cb), pb = exitPoint(B, cb, ca), u = unit([pb[0] - pa[0], pb[1] - pa[1]]), n = [-u[1], u[0]];
    var ts = unit([u[0] + 0.25 * n[0], u[1] + 0.25 * n[1]]), te = unit([u[0] - 0.25 * n[0], u[1] - 0.25 * n[1]]);   // a gentle bow
    var lt = 0, lh = 0;
    E.heads.forEach(function (a) { if (a.end === "head") lh = a.len; else lt = a.len; });
    var s = [pa[0] + ts[0] * lt, pa[1] + ts[1] * lt], e = [pb[0] - te[0] * lh, pb[1] - te[1] * lh], l = Math.sqrt(d2(s, e)) / 3;
    var c1 = [s[0] + ts[0] * l, s[1] + ts[1] * l], c2 = [e[0] - te[0] * l, e[1] - te[1] * l];
    var d = "M" + fmt(s) + "C" + fmt(c1) + " " + fmt(c2) + " " + fmt(e);
    E.path.setAttribute("d", d); E.hit.setAttribute("d", d); E.d = d;
    placeHeads(E, pa, [-ts[0], -ts[1]], pb, te);
    if (E.label) {                    // the label beside the middle of the curve, on its outer side and clear of it
      var mid = [(s[0] + 3 * c1[0] + 3 * c2[0] + e[0]) / 8, (s[1] + 3 * c1[1] + 3 * c2[1] + e[1]) / 8];
      var fs = parseFloat(E.label.el.getAttribute("font-size")) || 20, w = 0.62 * fs * E.label.el.textContent.length;
      var off = Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * fs / 2 + 6;
      E.label.el.setAttribute("x", (mid[0] + off * n[0]).toFixed(2));
      E.label.el.setAttribute("y", (mid[1] + off * n[1] + 0.35 * fs).toFixed(2));
      E.label.el.setAttribute("text-anchor", "middle");
    }
  }
  function placeHeads(E, pa, da, pb, db) {   // each head turned to its direction (da at the tail, db at the head), tip on the box
    E.heads.forEach(function (a) {
      var tip = a.end === "head" ? pb : pa, dir = a.end === "head" ? db : da, ax = unit([a.tip[0] - a.base[0], a.tip[1] - a.base[1]]);
      var th = Math.atan2(dir[1], dir[0]) - Math.atan2(ax[1], ax[0]), cs = Math.cos(th), sn = Math.sin(th);
      a.el.setAttribute("points", a.q.map(function (p) {
        var x = p[0] - a.tip[0], y = p[1] - a.tip[1];
        return fmt([tip[0] + cs * x - sn * y, tip[1] + sn * x + cs * y]);
      }).join(" "));
    });
  }
  function restoreEdge(E) {          // as Graphviz drew it
    E.path.setAttribute("d", E.d0); E.hit.setAttribute("d", E.d0); E.d = E.d0;
    E.heads.forEach(function (a) { a.el.setAttribute("points", a.pts0); });
    if (E.label) {
      E.label.el.setAttribute("x", E.label.x); E.label.el.setAttribute("y", E.label.y);
      if (E.label.anchor) E.label.el.setAttribute("text-anchor", E.label.anchor); else E.label.el.removeAttribute("text-anchor");
    }
  }

  // ------------------------------------------------------------------ arrows routed round the boxes (after a move)
  /* Once a box has been moved (at the end of the drag), its arrows and every arrow that now runs through a moved box
     are routed again on a grid (A*): boxes are all but walls, running along another arrow costs more than crossing
     it, and the route is then straightened and given rounded corners, its heads and label put back on it. While a
     box is being dragged its arrows are simple curves, so the drag stays smooth. */
  var RT = { margin: 10, box: 400, onEdge: 8, nearEdge: 3, maxCells: 160000, pad: 280, corner: 40 };
  function bez(c, t) {               // a point of a quadratic or cubic Bezier curve
    var u = 1 - t;
    if (c.length === 3) return [u * u * c[0][0] + 2 * u * t * c[1][0] + t * t * c[2][0], u * u * c[0][1] + 2 * u * t * c[1][1] + t * t * c[2][1]];
    return [u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0],
            u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]];
  }
  function samplePath(d) {           // points about every 4 units along a path of M, L, Q and C commands
    var out = [], cur = null, re = /([MLQC])([^MLQC]*)/g, m;
    function lineTo(q) {
      var n = Math.max(1, Math.ceil(Math.sqrt(d2(cur, q)) / 4));
      for (var k = 1; k <= n; k++) out.push([cur[0] + (q[0] - cur[0]) * k / n, cur[1] + (q[1] - cur[1]) * k / n]);
      cur = q;
    }
    while ((m = re.exec(d || ""))) {
      var p = pts(m[2]);
      if (m[1] === "M") { if (p.length) { cur = p[0]; out.push(cur); } continue; }
      if (!cur) continue;
      if (m[1] === "L") { p.forEach(lineTo); continue; }
      var step = m[1] === "Q" ? 2 : 3;
      for (var i = 0; i + step - 1 < p.length; i += step) {
        var c = [cur].concat(p.slice(i, i + step)), len = 0;
        for (var j = 1; j < c.length; j++) len += Math.sqrt(d2(c[j - 1], c[j]));
        var n = Math.max(4, Math.ceil(len / 4));
        for (var k = 1; k <= n; k++) out.push(bez(c, k / n));
        cur = c[c.length - 1];
      }
    }
    return out;
  }
  function Heap() { this.a = []; }    // binary min-heap of [key, value]
  Heap.prototype.push = function (k, v) {
    var a = this.a, i = a.length;
    a.push([k, v]);
    while (i > 0) { var j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; var t = a[i]; a[i] = a[j]; a[j] = t; i = j; }
  };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (var i = 0; ;) {
        var l = 2 * i + 1, r = l + 1, s = i;
        if (l < a.length && a[l][0] < a[s][0]) s = l;
        if (r < a.length && a[r][0] < a[s][0]) s = r;
        if (s === i) break;
        var t = a[i]; a[i] = a[s]; a[s] = t; i = s;
      }
    }
    return top;
  };
  function inflate(R, m) { return { x0: R.x0 - m, y0: R.y0 - m, x1: R.x1 + m, y1: R.y1 + m }; }
  function onBoundary(R, p) {        // the point of the outline of R nearest to p (p outside R)
    var x = Math.min(Math.max(p[0], R.x0), R.x1), y = Math.min(Math.max(p[1], R.y0), R.y1);
    if (x > R.x0 && x < R.x1 && y > R.y0 && y < R.y1) {
      var dl = x - R.x0, dr = R.x1 - x, dt = y - R.y0, db = R.y1 - y, mn = Math.min(dl, dr, dt, db);
      if (mn === dl) x = R.x0; else if (mn === dr) x = R.x1; else if (mn === dt) y = R.y0; else y = R.y1;
    }
    return [x, y];
  }
  function routeOne(E, boxes, others, self) {
    var A = nodeRect(E.tail), B = nodeRect(E.head), mg = RT.margin;
    var x0 = Math.min(A.x0, B.x0) - RT.pad, y0 = Math.min(A.y0, B.y0) - RT.pad;
    var x1 = Math.max(A.x1, B.x1) + RT.pad, y1 = Math.max(A.y1, B.y1) + RT.pad;
    var cell = Math.max(6, Math.sqrt((x1 - x0) * (y1 - y0) / RT.maxCells));
    var W = Math.ceil((x1 - x0) / cell) + 1, H = Math.ceil((y1 - y0) / cell) + 1, N = W * H;
    var cost = new Float32Array(N).fill(1), isT = new Uint8Array(N);
    function cxy(k) { var i = k % W; return [x0 + (i + 0.5) * cell, y0 + ((k - i) / W + 0.5) * cell]; }
    function each(R, fn) {
      var a = Math.max(0, Math.floor((R.x0 - x0) / cell)), b = Math.min(W - 1, Math.floor((R.x1 - x0) / cell));
      var c = Math.max(0, Math.floor((R.y0 - y0) / cell)), d = Math.min(H - 1, Math.floor((R.y1 - y0) / cell));
      for (var j = c; j <= d; j++) for (var i = a; i <= b; i++) fn(j * W + i);
    }
    boxes.forEach(function (bx) {      // the other boxes (with a margin), and the inside of the arrow's own two boxes
      var own = bx.nm === E.tail || bx.nm === E.head, R = own ? bx.r : inflate(bx.r, mg);
      if (R.x1 < x0 || R.x0 > x1 || R.y1 < y0 || R.y0 > y1) return;
      each(R, function (k) { cost[k] += RT.box; });
    });
    var stampOn = new Int32Array(N), stampNear = new Int32Array(N);
    others.forEach(function (S, e) {   // the other arrows: once per arrow and cell
      if (!S || e === self) return;
      S.forEach(function (p) {
        if (p[0] < x0 || p[0] >= x1 || p[1] < y0 || p[1] >= y1) return;
        var i = Math.floor((p[0] - x0) / cell), j = Math.floor((p[1] - y0) / cell);
        for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
          var ii = i + di, jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
          var k = jj * W + ii;
          if (!di && !dj) { if (stampOn[k] !== e + 1) { stampOn[k] = e + 1; cost[k] += RT.onEdge; } }
          else if (stampNear[k] !== e + 1) { stampNear[k] = e + 1; cost[k] += RT.nearEdge; }
        }
      });
    });
    var At = inflate(A, mg), Bt = inflate(B, mg), src = [];
    each(inflate(A, mg + 1.5 * cell), function (k) {
      var p = cxy(k);
      if (!(p[0] > At.x0 && p[0] < At.x1 && p[1] > At.y0 && p[1] < At.y1)) src.push(k);
    });
    each(inflate(B, mg + 1.5 * cell), function (k) {
      var p = cxy(k);
      if (!(p[0] > Bt.x0 && p[0] < Bt.x1 && p[1] > Bt.y0 && p[1] < Bt.y1)) isT[k] = 1;
    });
    function h(k) {
      var p = cxy(k), dx = Math.max(Bt.x0 - p[0], 0, p[0] - Bt.x1), dy = Math.max(Bt.y0 - p[1], 0, p[1] - Bt.y1);
      return Math.sqrt(dx * dx + dy * dy) / cell;
    }
    var g = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = new Heap(), end = -1, pops = 0;
    src.forEach(function (k) { if (cost[k] < 1 + RT.box) { g[k] = 0; heap.push(h(k), k); } });
    var D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    while (heap.a.length) {
      var top = heap.pop(), k = top[1];
      if (top[0] > g[k] + h(k) + 1e-6) continue;
      if (isT[k]) { end = k; break; }
      if (++pops > 4 * N) break;
      var i = k % W, j = (k - i) / W;
      for (var q = 0; q < 8; q++) {
        var ii = i + D[q][0], jj = j + D[q][1];
        if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
        var kk = jj * W + ii, ng = g[k] + D[q][2] * cost[kk];
        if (ng < g[kk]) { g[kk] = ng; prev[kk] = k; heap.push(ng + h(kk), kk); }
      }
    }
    if (end < 0) return null;
    var cells = [];
    for (var c2 = end; c2 >= 0; c2 = prev[c2]) cells.push(c2);
    cells.reverse();
    var P = cells.map(cxy);
    function lineCost(p, q) {          // grid cost of the straight line p-q, in the units of g
      var L = Math.sqrt(d2(p, q)), n = Math.max(1, Math.ceil(L / (cell / 2))), s = 0;
      for (var t = 0; t <= n; t++) {
        var x = p[0] + (q[0] - p[0]) * t / n, y = p[1] + (q[1] - p[1]) * t / n;
        var ii = Math.min(W - 1, Math.max(0, Math.floor((x - x0) / cell))), jj = Math.min(H - 1, Math.max(0, Math.floor((y - y0) / cell)));
        s += cost[jj * W + ii];
      }
      return s / (n + 1) * L / cell;
    }
    function ok(a, b) { return lineCost(P[a], P[b]) <= (g[cells[b]] - g[cells[a]]) * 1.05 + 0.5; }
    var keep = [0], a = 0, last = P.length - 1;
    while (a < last) {                 // straighten: the furthest point that a straight line reaches at no extra cost
      var stepB = Math.max(1, Math.floor((last - a) / 12)), b = a + 1;
      for (var cand = last; cand > a + 1; cand -= stepB) if (ok(a, cand)) { b = cand; break; }
      while (b + 1 <= last && ok(a, b + 1)) b++;
      keep.push(b);
      a = b;
    }
    var Q = keep.map(function (k) { return P[k]; });
    var pa = onBoundary(A, Q[0]), pb = onBoundary(B, Q[Q.length - 1]);
    Q = [pa].concat(Q.length > 2 ? Q.slice(1, -1) : []).concat([pb]);
    var lt = 0, lh = 0;
    E.heads.forEach(function (hd) { if (hd.end === "head") lh = hd.len; else lt = hd.len; });
    var da = unit([Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]]), n2 = Q.length;
    var db = unit([Q[n2 - 1][0] - Q[n2 - 2][0], Q[n2 - 1][1] - Q[n2 - 2][1]]);
    var S2 = Q.map(function (p) { return p.slice(); });
    S2[0] = [pa[0] + da[0] * lt, pa[1] + da[1] * lt];
    S2[n2 - 1] = [pb[0] - db[0] * lh, pb[1] - db[1] * lh];
    var d = "M" + fmt(S2[0]);
    for (var v = 1; v < n2 - 1; v++) {    // rounded corners
      var p0 = S2[v - 1], p1 = S2[v], p2 = S2[v + 1], la = Math.sqrt(d2(p0, p1)) || 1, lc = Math.sqrt(d2(p1, p2)) || 1;
      var r = Math.min(RT.corner, la * 0.45, lc * 0.45);
      var u0 = [p1[0] + (p0[0] - p1[0]) * r / la, p1[1] + (p0[1] - p1[1]) * r / la];
      var u1 = [p1[0] + (p2[0] - p1[0]) * r / lc, p1[1] + (p2[1] - p1[1]) * r / lc];
      d += "L" + fmt(u0) + "Q" + fmt(p1) + " " + fmt(u1);
    }
    d += "L" + fmt(S2[n2 - 1]);
    return { d: d, pa: pa, da: [-da[0], -da[1]], pb: pb, db: db, Q: S2 };
  }
  function labelAt(E, Q, boxes) {   // the label beside the middle of the route, on the side with fewer boxes
    if (!E.label) return;
    var segs = [], tot = 0;
    for (var i = 1; i < Q.length; i++) { var l = Math.sqrt(d2(Q[i - 1], Q[i])); segs.push(l); tot += l; }
    var half = tot / 2, k = 0;
    while (k < segs.length - 1 && half > segs[k]) { half -= segs[k]; k++; }
    var f = segs[k] ? half / segs[k] : 0, mid = [Q[k][0] + (Q[k + 1][0] - Q[k][0]) * f, Q[k][1] + (Q[k + 1][1] - Q[k][1]) * f];
    var u = unit([Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]]), n = [-u[1], u[0]];
    var fs = parseFloat(E.label.el.getAttribute("font-size")) || 20, w = 0.62 * fs * E.label.el.textContent.length;
    var off = Math.abs(n[0]) * w / 2 + Math.abs(n[1]) * fs / 2 + 6, best = null;
    [1, -1].forEach(function (sgn) {
      var c = [mid[0] + sgn * off * n[0], mid[1] + sgn * off * n[1]], R = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - fs / 2, y1: c[1] + fs / 2 }, hits = 0;
      boxes.forEach(function (bx) { if (!(bx.r.x1 < R.x0 || bx.r.x0 > R.x1 || bx.r.y1 < R.y0 || bx.r.y0 > R.y1)) hits++; });
      if (!best || hits < best.hits) best = { hits: hits, c: c };
    });
    E.label.el.setAttribute("x", best.c[0].toFixed(2));
    E.label.el.setAttribute("y", (best.c[1] + 0.35 * fs).toFixed(2));
    E.label.el.setAttribute("text-anchor", "middle");
  }
  function crosses(S, R) { for (var i = 0; i < S.length; i++) if (S[i][0] > R.x0 && S[i][0] < R.x1 && S[i][1] > R.y0 && S[i][1] < R.y1) return true; return false; }
  function rerouteAll() {            // after a move: every arrow of a moved box, and every arrow through a moved box
    if (!net.geo) return;
    var M = moves() || {}, names = Object.keys(M), geo = net.geo;
    if (!names.length) { geo.edges.forEach(restoreEdge); crossArrows(); return; }
    var aff = {}, order = [];
    names.forEach(function (nm) { (geo.byNode[nm] || []).forEach(function (k) { if (!aff[k]) { aff[k] = 1; order.push(k); } }); });
    var rects = names.map(function (nm) { return inflate(nodeRect(nm), RT.margin); });
    geo.edges.forEach(function (E, k) {
      if (aff[k]) return;
      E.s0 = E.s0 || samplePath(E.d0);
      if (rects.some(function (R) { return crosses(E.s0, R); })) { aff[k] = 1; order.push(k); }
    });
    var boxes = Object.keys(geo.nodes).map(function (nm) { return { nm: nm, r: nodeRect(nm) }; });
    var others = geo.edges.map(function (E, k) { if (aff[k]) return null; restoreEdge(E); return E.s0 || (E.s0 = samplePath(E.d0)); });
    order.forEach(function (k) {
      var E = geo.edges[k], res = null;
      try { res = routeOne(E, boxes, others, k); } catch (err) { res = null; }
      if (!res) { drawEdge(E); others[k] = samplePath(E.d); return; }
      E.path.setAttribute("d", res.d); E.hit.setAttribute("d", res.d); E.d = res.d;
      placeHeads(E, res.pa, res.da, res.pb, res.db);
      labelAt(E, res.Q, boxes);
      others[k] = samplePath(res.d);
    });
    crossArrows();
  }
  function placeNode(nm, d) {        // move a box to d = [dx, dy] from where Graphviz put it, and draw its arrows again
    var n = net.geo && net.geo.nodes[nm];
    if (!n) return;
    var m = net.moved[S.ch];
    if (!m || m.layout !== net.layout) m = net.moved[S.ch] = { layout: net.layout, at: {} };
    if (d && (d[0] || d[1])) { m.at[nm] = d; n.g.setAttribute("transform", "translate(" + d[0].toFixed(2) + " " + d[1].toFixed(2) + ")"); }
    else { delete m.at[nm]; n.g.removeAttribute("transform"); }
    (net.geo.byNode[nm] || []).forEach(function (k) { drawEdge(net.geo.edges[k]); });
  }
  function toFront(nm) {             // a moved box is drawn over the others (SVG draws in document order)
    var g = net.geo && net.geo.nodes[nm] && net.geo.nodes[nm].g;
    if (g && g.parentNode && g.parentNode.lastChild !== g) g.parentNode.appendChild(g);
  }
  function applyMoves() {            // after a new picture of the network: the moves of that layout, if any
    var m = net.moved[S.ch];
    if (m && m.layout !== net.layout) { net.moved[S.ch] = null; m = null; }      // laid out anew: the old moves do not fit
    if (m) { Object.keys(m.at).forEach(function (nm) { placeNode(nm, m.at[nm]); toFront(nm); }); rerouteAll(); }
    showNetButtons();
  }
  function resetMoves() {            // every moved box back where Graphviz put it
    var M = moves(), names = M ? Object.keys(M) : [];
    names.forEach(function (nm) { placeNode(nm, null); });
    net.moved[S.ch] = null;
    if (net.geo) net.geo.edges.forEach(restoreEdge);
    crossArrows();
    showNetButtons();
  }
  function showNetButtons() {        // "reset positions", only when a box has been moved
    var M = moves();
    $("#resetpos").hidden = !(M && Object.keys(M).length);
  }

  // ------------------------------------------------------------------ tables
  /* sortable tables (Geoff, 2026-11-17: "in steps and species, allow ordering in the table"): click a heading to sort by
     that column, again for the other way, a third time for the study's own order. SORT.sp / SORT.st = [column, +1 | -1]. */
  var SORT = { sp: null, st: null };
  function sortRows(which, rows) {          // rows: [{key: [one value per column], html: "<tr>..."}]
    var o = SORT[which];
    if (!o) return rows;
    return rows.slice().sort(function (a, b) {
      var x = a.key[o[0]], y = b.key[o[0]], ex = x === "" || x === null || x === undefined, ey = y === "" || y === null || y === undefined;
      if (ex !== ey) return ex ? 1 : -1;                 // empty cells last, either way round
      var r = ex ? 0 : (typeof x === "number" && typeof y === "number" ? x - y : nat(x, y));
      return o[1] * r || nat(a.key[0], b.key[0]);
    });
  }
  function sortHead(which, cols) {         // cols: [[heading html, title]]
    var o = SORT[which];
    return "<thead><tr>" + cols.map(function (c, k) {
      var on = !!o && o[0] === k;
      return "<th class='sortable" + (on ? " sorted" : "") + "' data-sort='" + k + "' tabindex='0' aria-sort='" + (on ? (o[1] > 0 ? "ascending" : "descending") : "none") +
        "' title='" + esc((c[1] ? c[1] + ". " : "") + "Click to sort") + "'>" + c[0] + "<span class='sarr'>" + (on ? (o[1] > 0 ? "&#9650;" : "&#9660;") : "") + "</span></th>";
    }).join("") + "</tr></thead>";
  }
  /* a step you ticked in its window: its NEB start, its SCAN start, or its TS-guess path for the NEB (Geoff, 2026-11-17:
     "if I tick 3D: TS guess and path, then tick the mechanistic step in network and steps") */
  function happy(r) { return !!(r && (r.neb || r.scan || r.tsp)); }
  /* a step whose NEB result can take a TS tick: it has a path, and the project still does its Step 2 by NEB */
  function nebPath(stp) { return !!(stp && stp.nebres && stp.nebres.path && stp.nebres.route !== "scan"); }
  /* mechflow's status of a step or species on the cluster (the newest download), short for a table cell: [text, all of it] */
  function clShort(c) {
    if (!c) return ["", ""];
    var d = String(c[1] || "").replace(/\s+-\s+see .*$/, "").replace(/;\s*'mechflow.*$/, "").replace(/: look at .*$/, "").replace(/: check it, then .*$/, "")
      .replace(/\s+->\s*mechflow.*$/, "").replace(/\s*\((?:Step2Bb|neb\.ends|calculate\.skip)[^)]*\)/g, "").replace(/^calculate\.skip_steps in project\.yaml$/, "")
      .replace(/\s+/g, " ").trim();
    var t = c[0] + (d ? ": " + d : "");
    return [t.length > 58 ? t.slice(0, 57) + "\u2026" : t, c[0] + ": " + c[1]];
  }
  /* jobs the cluster's Claude made by hand (made_by_claude.txt in the job folder; mechflow status does not show them) */
  function extraJobs(ex) {
    if (!ex || !ex.length) return "";
    return "<div class='clline extrajobs'><b>Also on the cluster, made by hand by Claude</b> (not in mechflow status; split SCANs wait for the part before them):<ul>" +
      ex.map(function (x) { return "<li><code>" + esc(x[0]) + "</code>" + (x[2] ? " (job " + esc(x[2]) + ", " + esc(x[3]) + ")" : "") + ": " + esc(x[1]) + "</li>"; }).join("") +
      "</ul></div>";
  }
  function extraTitle(ex) {
    return ex && ex.length ? "\nAlso made by hand on the cluster: " + ex.map(function (x) { return x[0] + (x[3] ? " (" + x[3] + ")" : ""); }).join(", ") : "";
  }
  function clCell(c, stp, ex, drawnonly) {
    if (drawnonly) return "<td class='cl cldrawn' title='Drawn only: not in the project on the cluster (no calculation). " +
      "A concerted step split into one event at a time (2026-12-20).'>drawn only</td>";
    var t = clShort(c), cls = !c ? "" : /CHECK|did not converge|failed/i.test(c[0] + " " + c[1]) ? " clbad" : /running/.test(c[1]) ? " clrun" :
      c[0] === "ok" || /converged/.test(c[1]) ? " clok" : "";
    var it = stp && stp.nebres && stp.nebres.iters && /NEB/.test(c ? c[0] : "") && /running|did not converge/.test(c ? c[1] : "") ? " (it. " + stp.nebres.iters + ")" : "";
    var more = ex && ex.length ? " + " + ex.length + " by hand" : "";
    return "<td class='cl" + cls + "' title='" + esc(t[1] + extraTitle(ex)) + "'>" + esc(t[0]) + esc(it) + (more ? "<span class='clmore'>" + esc(more) + "</span>" : "") + "</td>";
  }
  /* what the Steps table and the network tick, as the Ticks select says: the Step 2 start (happy), or the TS search from
     the step's SCAN or NEB result */
  function ticked(r) { return S.tickmode === "ts" ? !!(r && (r.ts || r.tsneb)) : happy(r); }
  /* an orange tick: a step whose SCAN is repeated as an NEB (tsneb); green once a TS search is ticked as well (from that
     NEB's result) when the ticks are the TS search */
  function orange(r) { return !!(r && r.tsneb && !(S.tickmode === "ts" && r.ts)); }
  function tsWhere(r) {               // where a TS tick starts the TS search: its SCAN result's maximum or point, or its NEB
    if (r.tsfrom === "neb") return r.tsat ? "image " + r.tsat + " of its NEB" : "the climbing image of its NEB";
    return r.tsat ? "image " + r.tsat + (r.tspart ? " of part " + r.tspart : "") : "the maximum";
  }
  function tickedWhat(r) {
    return S.tickmode !== "ts" ? happyWhat(r) : r.ts && r.tsneb ? "the TS search from " + tsWhere(r) + " (its SCAN repeated as an NEB, " + (r.tsnebn || 50) + " images)" :
      r.tsneb ? "a retry with an NEB from its SCAN's points (" + (r.tsnebn || 50) + " images)" :
      "the TS search from " + tsWhere(r);
  }
  function happyWhat(r) {
    return [r.neb ? "its NEB start" : "", r.scan ? "its SCAN start" : "", r.tsp ? "its TS-guess path for the NEB" : ""]
      .filter(Boolean).join(", ") + (r.img && !r.scan ? " (" + r.img + " images)" : "");
  }
  /* Decisions (Geoff, 2026-12-28: "a decisions tab for me to write my thoughts"): free text per step and chalcogen,
     kept with the Step 2 review (field dec in review.json: saved to the repository when signed in, else in this browser);
     in each step window (after Diagram) and, for every step, in the Decisions tab */
  function decBox(ch, sid, big) {
    var r = rv(ch, sid);
    return "<div class='decbox' data-ch='" + ch + "' data-sid='" + esc(sid) + "'><textarea class='rdec' rows='" + (big ? 8 : 2) +
      "' maxlength='4000' aria-label='your decision on " + esc(sid) + "' placeholder='your thoughts and decision on " + esc(sid) +
      " (" + (ch === "O" ? "urea" : "thiourea") + ")'>" + esc(r.dec || "") + "</textarea><span class='rvwho'>" + esc(r.dec ? rvWho(r) : "") + "</span></div>";
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains("rdec")) return;
    var b = t.closest(".decbox");
    setRv(b.dataset.ch, b.dataset.sid, "dec", t.value);
    $$(".decbox").forEach(function (o) {      // the same step's other boxes follow
      if (o !== b && o.dataset.ch === b.dataset.ch && o.dataset.sid === b.dataset.sid) $(".rdec", o).value = t.value;
    });
  });
  function decSync() {                         // after a change here, in another tab or from the repository
    $$(".decbox").forEach(function (b) {
      var r = rv(b.dataset.ch, b.dataset.sid), t = $(".rdec", b);
      if (t !== document.activeElement && t.value.trim() !== (r.dec || "")) t.value = r.dec || "";
      $(".rvwho", b).textContent = r.dec ? rvWho(r) : "";
    });
  }
  function decTab() {
    var el = $("#decisions");
    if (!el) return;
    if (el.contains(document.activeElement) && el.dataset.ch === S.ch) { decSync(); return; }   // never redraw under the typing
    el.dataset.ch = S.ch;
    var st = M().steps, only = !!S.deconly;
    var ids = Object.keys(st).filter(function (s) { return !st[s].drawnonly; }).sort(nat);
    var withDec = ids.filter(function (s) { return rv(S.ch, s).dec; });
    var shown = only ? withDec : ids;
    el.innerHTML = "<p class='note'>Your thoughts and decisions on each step of the " + (S.ch === "O" ? "urea" : "thiourea") +
      " (the same text as the Decisions tab of the step's window). " + (Rv.shared ? "Saved to the repository as you type when you are signed in; otherwise kept in this browser until you sign in." : "Kept in this browser.") +
      " " + withDec.length + " of " + ids.length + " steps have one. <label><input type='checkbox' class='deconly'" + (only ? " checked" : "") + "> only steps with a decision</label></p>" +
      "<table class='dectable'><thead><tr><th>step</th><th>what it is</th><th>cluster</th><th>decision</th></tr></thead><tbody>" +
      shown.map(function (s) {
        var c = st[s].cl ? st[s].cl.filter(Boolean).join(": ") : "";
        return "<tr><td><a href='#' data-open='" + esc(s) + "'>" + esc(s) + "</a></td><td class='decname'>" + esc(st[s].name) + "</td><td class='decname'>" + esc(c) +
          "</td><td>" + decBox(S.ch, s, false) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  document.addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("deconly")) { S.deconly = e.target.checked; $("#decisions").dataset.ch = ""; decTab(); }
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("#decisions a[data-open]");
    if (a) {
      e.preventDefault(); openStep(a.dataset.open);
      var bs = document.querySelectorAll(".win .tabs button[data-p='x']");
      if (bs.length) bs[bs.length - 1].click();
    }
  });
  /* the left / right arrow keys step the path shown in the front window's open tab (not while typing) */
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey) return;
    var a = document.activeElement;
    if (a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === "INPUT" && a.type !== "range" && a.type !== "checkbox"))) return;
    var w = $$(".win").sort(function (x, y) { return (+x.style.zIndex || 0) - (+y.style.zIndex || 0); }).pop(), pane = w && $(".pane.on", w);
    if (!pane) return;
    if (pane.ppStep) { e.preventDefault(); pane.ppStep(e.key === "ArrowRight" ? 1 : -1); return; }
    var s = $("input[type=range]", pane);         // the 3D: DFT tab has its own slider
    if (s) { e.preventDefault(); s.value = Math.max(+s.min || 0, Math.min(+s.max, +s.value + (e.key === "ArrowRight" ? 1 : -1))); s.dispatchEvent(new Event("input")); }
  });
  function tables() {
    decTab();
    var q = query(), sp = M().species, rows = [];
    Object.keys(sp).forEach(function (s) {
      var t = (s + " " + sp[s].name + " " + sp[s].formula).toLowerCase();
      if ((q && t.indexOf(q) < 0) || (hideBad() && sp[s].fail)) return;
      var used = sp[s].used_by.join(", ") || (sp[s].start_of.length ? "SCAN start of " + sp[s].start_of.join(", ") : "");
      rows.push({ key: [s, chText(sp[s].name).toLowerCase(), sp[s].formula, used, (sp[s].cl || [""])[0]],
        html: "<tr data-s='" + esc(s) + "'><td class='id'>" + esc(s) + "</td><td>" + esc(chText(sp[s].name)) +
        (sp[s].fail ? " <span class='xfail'>&#10007; " + esc(sp[s].fail) + "</span>" : "") + "</td><td>" + esc(sp[s].formula) + "</td><td>" +
        esc(used) + "</td>" + clCell(sp[s].cl, null, sp[s].extra, sp[s].drawnonly) + "</tr>" });
    });
    $("#sptable").innerHTML = sortHead("sp", [["ID"], ["name"], ["formula"], ["mechanisms"],
      ["cluster", "its Step 1 on the cluster: mechflow status in the newest download from Mahuika" + (M().cluster ? " (" + M().cluster.when + ")" : "")]]) + "<tbody>" +
      sortRows("sp", rows).map(function (r) { return r.html; }).join("") + "</tbody>";
    var st = M().steps;
    rows = [];
    Object.keys(st).forEach(function (s) {
      var t = (s + " " + st[s].name + " " + st[s].reaction).toLowerCase();
      if ((q && t.indexOf(q) < 0) || (hideBad() && st[s].fails && st[s].fails.length)) return;
      var r0 = rv(S.ch, s), used = st[s].used_by.filter(function (m) { return baseMech(m); }).join(", ");
      rows.push({ key: [s, chText(st[s].name).toLowerCase(), st[s].reaction, used,
                        st[s].neb === true ? (st[s].neb_flags ? 1 : 0) : 2, ticked(r0) ? 0 : (S.tickmode === "ts" ? (st[s].scanres || nebPath(st[s]) ? 1 : "") : (r0.tsp ? 1 : (r0.note ? 2 : ""))),
                        clShort(st[s].cl)[0]], html:
      "<tr data-t='" + esc(s) + "'><td class='id' style='color:" + esc(st[s].colour) + "'>" + esc(s) +
        (ticked(r0) ? " <span class='rvtick" + (orange(r0) ? " rvorange" : "") + "' title='ticked: " + esc(tickedWhat(r0) + (r0.tsneb && S.tickmode !== "ts" ?
          "; its SCAN is to be repeated as an NEB" : "") + (rvWho(r0) ? " (" + rvWho(r0) + ")" : "")) + "'>&#10003;</span>" : "") +
        "</td><td>" + esc(chText(st[s].name)) +
        (st[s].fails && st[s].fails.length ? " <span class='xfail'>&#10007; cannot happen as drawn: " + esc(st[s].fails.join(", ")) + " does not hold (DFT)</span>" : "") +
        "</td><td>" + esc(st[s].reaction) +
        "</td><td>" + esc(used) + "</td><td class='neb'>" +
        (st[s].neb === true ? (st[s].neb_flags ? "<span class='nebflag' title='" + esc(st[s].neb_flags) + "'>&#9888; look</span>" :
          "<span class='nebok'" + (st[s].nebdrawn ? " title='from the drawing" + (st[s].nebts ? ", through the TS guess" : "") + "'>&#10003;&nbsp;drawn" : ">&#10003;") + "</span>")
         : "<span class='nebno' title='" + esc(typeof st[s].neb === "string" ? st[s].neb : "") + "'>&ndash;</span>") + "</td><td class='rv" +
        (r0.t && !r0.saved && Rv.shared ? " rvlocal' title='not saved to the repository yet (sign in with GitHub to save it)'>" : "'>") +
        (function (r) {
          if (S.tickmode === "ts")
            return (r.ts ? "<span class='rvok'>TS&nbsp;&#10003;</span> <span class='rvts'>from " + esc(tsWhere(r)) + "</span> " : "") +
              (r.tsneb ? "<span class='rvok rvorange'>NEB&nbsp;&#10003;</span> <span class='rvts'>from the SCAN, " + (r.tsnebn || 50) + " images</span> " : "") +
              (!r.ts && !r.tsneb ? (nebPath(st[s]) ? "<span class='rvtsno' title='an NEB result is on the site: tick its TS search in the step window (NEB result)'>NEB result</span> " : "") +
                (st[s].scanres ? "<span class='rvtsno' title='a SCAN result is on the site: tick its TS search in the step window (SCAN result)'>SCAN result</span> " : "") : "") +
              (r.note ? "<span class='rvnote' title='" + esc(r.note) + "'>&#9998;&nbsp;" + esc(r.note.length > 40 ? r.note.slice(0, 39) + "\u2026" : r.note) + "</span>" : "");
          return (r.neb ? "<span class='rvok'>NEB&nbsp;&#10003;</span> " : "") + (r.scan ? "<span class='rvok'>SCAN&nbsp;&#10003;</span> " : "") +
            (r.tsp ? "<span class='rvtsp' title='start its NEB from the TS-guess path (send the list to Claude)'>TS&nbsp;path</span> " : "") +
            (r.img ? "<span class='rvimg' title='the number of images of its NEB (chosen in 3D: NEB start)'>" + r.img + "&nbsp;images</span> " : "") +
            (r.note ? "<span class='rvnote' title='" + esc(r.note) + "'>&#9998;&nbsp;" + esc(r.note.length > 40 ? r.note.slice(0, 39) + "\u2026" : r.note) + "</span>" : "");
        })(r0) + "</td>" + clCell(st[s].cl, st[s], st[s].extra, st[s].drawnonly) + "</tr>" });
    });
    $("#sttable").innerHTML = sortHead("st", [["ID"], ["what happens"], ["reaction"], ["mechanisms"],
      ["NEB start", "the NEB starting path (3D: NEB start in the step window)"],
      ["review", "the Step 2 review: tick a start in the step window (3D: NEB start, 3D: SCAN, the TS-guess path)"],
      ["cluster", "where the step is on the cluster: mechflow status in the newest download from Mahuika" + (M().cluster ? " (" + M().cluster.when + ")" : "")]]) + "<tbody>" +
      sortRows("st", rows).map(function (r) { return r.html; }).join("") + "</tbody>";
    reviewPanel();
    tickArrows();                    // the review may have changed (tick, Clear, Import): the network's ticks follow
  }
  [["#sptable", "sp"], ["#sttable", "st"]].forEach(function (t) {
    var el = $(t[0]);
    if (!el) return;
    var go = function (th) {
      var k = +th.dataset.sort, o = SORT[t[1]];
      SORT[t[1]] = !o || o[0] !== k ? [k, 1] : (o[1] > 0 ? [k, -1] : null);
      tables();
      var again = $("th[data-sort='" + k + "']", el); if (again) again.focus();
    };
    el.addEventListener("click", function (e) { var th = e.target.closest("th[data-sort]"); if (th) go(th); });
    el.addEventListener("keydown", function (e) {
      var th = e.target.closest("th[data-sort]");
      if (th && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(th); }
    });
  });
  function reviewKeys(ch) { return Rv.keys(ch); }
  /* where the review is kept, and whether this browser's changes are saved */
  function reviewWhere() {
    var n = Rv.unsaved, st = Rv.saveState, pl = n > 1;
    if (!Rv.shared) return "Kept in this browser only" + (Rv.fileMode ? " (the page was opened from the disk)" : "") +
      (Rv.storedLocally ? "." : " (this browser does not keep it: download it before you close the page).");
    var s = Rv.loaded ? "The ticks and notes are kept in <code>" + esc(Rv.cfg.file) + "</code> on the <code>" + esc(Rv.cfg.branch) +
      "</code> branch of the site's GitHub repository." : Rv.error ? "<span class='rverr'>The review could not be read from GitHub (" + esc(Rv.error) + ").</span>" :
      "Reading the review from GitHub…";
    if (Rv.hasPush) s += st.state === "error" ? " <span class='rverr'>Not saved: " + esc(st.msg) + "</span>" :
      " Signed in as @" + esc(Rv.user.login) + ": each change is saved there a moment after you make it" +
      (n ? " (" + n + " waiting)" : st.state === "saved" ? " (all saved)" : "") + ".";
    else if (Rv.user) s += " <span class='rverr'>@" + esc(Rv.user.login) + " has no push access to the repository" +
      (n ? ": " + n + " change" + (pl ? "s stay" : " stays") + " in this browser" : "") + ".</span>";
    else s += n ? " <span class='rverr'>" + n + " change" + (pl ? "s are" : " is") + " only in this browser: sign in with GitHub (top right) to save " +
      (pl ? "them" : "it") + ".</span>" : " Sign in with GitHub (top right) to tick and have it saved there.";
    if (!Rv.storedLocally) s += " This browser does not keep changes that are not saved yet.";
    return s;
  }
  /* the lines to run in the project on the cluster: the NEB starts you ticked, approved with your notes */
  /* (a ticked SCAN start runs as a SCAN once the project gives the step 'step2: scan' (mechflow; the generator writes it
     from the ticks); a ticked TS-guess path once make_neb.py has built the step's NEB ends from the drawing) */
  function reviewCommands(ch) {
    var ids = reviewKeys(ch), steps = M().steps, plain = [], byNote = {}, scan = [], scanTodo = [], tsp = [], tspTodo = [];
    var q = function (t) { return "'" + String(t).replace(/'/g, "'\\''") + "'"; };
    ids.forEach(function (sid) {
      var r = rv(ch, sid), s = steps[sid] || {};
      if (r.neb) { if (r.note) (byNote[r.note] = byNote[r.note] || []).push(sid); else plain.push(sid); }
      else if (r.tsp) (s.nebdrawn ? tsp : tspTodo).push(sid);
      else if (r.scan) (s.step2 === "scan" ? scan : scanTodo).push(sid);
    });
    var out = ["# the " + CHN[ch] + " project (Ch_" + ch + "): run these in its folder on the cluster (the NEB start, if ticked, wins over the others)"];
    if (plain.length) out.push("mechflow approve " + plain.join(" ") + " --start");
    Object.keys(byNote).forEach(function (n) { out.push("mechflow approve " + byNote[n].join(" ") + " --start --note " + q(n)); });
    if (tsp.length) out.push("mechflow approve " + tsp.join(" ") + " --start --note 'NEB from the TS-guess path'");
    if (scan.length) out.push("mechflow approve " + scan.join(" ") + " --start --note 'SCAN start'    # SCAN: step2: scan in project.yaml");
    out.push(plain.length || Object.keys(byNote).length || tsp.length || scan.length ? "mechflow next && mechflow submit" : "# (nothing ticked yet)");
    if (tspTodo.length) out.push("# NEB from the TS-guess path, to be built on the Mac (ask Claude: neb_from_drawing.json): " + tspTodo.join(" "));
    if (scanTodo.length) out.push("# SCAN start ticked, but the project still runs these steps' NEB (ask Claude: step2: scan in project.yaml): " + scanTodo.join(" "));
    var imgs = ids.filter(function (sid) { var r = rv(ch, sid), s = steps[sid] || {}; return r.img && !r.scan && r.img !== s.nimages; });
    if (imgs.length) out.push("# NEB images chosen, not in project.yaml yet (ask Claude: neb_images; then copy project.yaml before the NEB is written): " +
      imgs.map(function (sid) { return sid + " " + rv(ch, sid).img + " (now " + steps[sid].nimages + ")"; }).join(", "));
    return out.join("\n");
  }
  /* the lines for the TS searches you ticked: mechflow's maximum with 'approve --guess'; another point with 'next <step>
     --image k' (--force where an OptTS was written already: the old one is kept as Step3_Opt_TS_old1) */
  function tsCommands(ch) {
    var steps = META.ch[ch].steps, approve = [], lines = [], warn = [], nebs = [], nebTodo = [], nebNo = [], approveCI = [], done = [], cancel = [];
    var nebPast = [], nebCheck = [];
    /* an OptTS that the newest download has: written (and in the queue) when mechflow's stage of the step is OptTS; where
       it starts (st.ots: matched against the SCAN points and the NEB path); replacing it needs --force, and its job
       cancelled first if it is in the queue */
    var optOf = function (sid) {
      var stp = steps[sid] || {}, cl = stp.cl || [];
      return { on: cl[0] === "OptTS" || (!cl.length && ((stp.scanres || {}).stage === "OptTS" || (stp.nebres || {}).stage === "OptTS")),
               queued: cl[0] === "OptTS" && /submitted|running/.test(cl[1] || ""), ots: stp.ots || null };
    };
    var replace = function (sid, o) { if (o.on && o.queued && o.ots && o.ots.job) cancel.push("scancel -u $USER -n " + o.ots.job); };
    /* lines added by hand to the OptTS input on the cluster (st.ots.hand: Hybrid_Hess, TS_Mode ...), which 'mechflow next
       --force' does not write: the input kept before, and put back after (the new start's file named in it; a distance of
       the old start taken out of their comments) */
    var keepOf = function (sid, o) { return o.on && o.ots && o.ots.hand && o.ots.hand.length ? "calcs/Steps/" + sid + "/OptTS_orca.inp.with_hand_lines" : ""; };
    var handWhat = function (h) {
      var k = [];
      h.forEach(function (x) { var m = /^\s*([A-Za-z_]+)/.exec(x); if (m && k.indexOf(m[1]) < 0) k.push(m[1]); });
      return k.join(", ");
    };
    var keepLine = function (sid, keep, ots) {
      return "cp calcs/Steps/" + sid + "/Step3_Opt_TS/orca.inp " + keep + "    # its input on the cluster has line(s) added by hand (" +
        handWhat(ots.hand) + "), which 'mechflow next' does not write: kept, and put back below";
    };
    var restoreLine = function (sid, keep, ots, xyz) {
      var e = [];
      if (ots.xyz && ots.xyz !== xyz) e.push("-e 's/" + ots.xyz.replace(/[.]/g, "\\.") + "/" + xyz + "/'");
      if (ots.hand.some(function (x) { return / A in the guess\)/.test(x); })) e.push("-e 's/ ([0-9.]* A in the guess)//' -e 's/, [0-9.]* A in the guess)/)/'");
      var to = "calcs/Steps/" + sid + "/Step3_Opt_TS/orca.inp";
      return (e.length ? "sed " + e.join(" ") + " " + keep + " > " + to : "cp " + keep + " " + to) + "    # the input again with its hand-added lines" +
        (e.length ? " (" + [ots.xyz && ots.xyz !== xyz ? "the new start's file named" : "", / A in the guess\)/.test(ots.hand.join("\n")) ? "the old start's distance taken out of their comment" : ""]
          .filter(Boolean).join("; ") + ")" : "");
    };
    reviewKeys(ch).forEach(function (sid) {
      var r = rv(ch, sid), R = (steps[sid] || {}).scanres, N = (steps[sid] || {}).nebres;
      if (r.tsneb) {                       // an NEB from the SCAN's points: built on the Mac with that many images?
        var nn = r.tsnebn || 50;
        var cl0 = ((steps[sid] || {}).cl || [])[0];
        if (!R || R.nebok !== true) nebNo.push(sid + " (" + (R ? R.nebok : "no SCAN result on the site") + ")");
        else if ((steps[sid] || {}).nebscan !== nn) nebTodo.push(sid + " (" + nn + " images)");
        else if (cl0 === "CHECK") nebCheck.push(sid);       // approved; an end changed while it was optimised
        else if (cl0 && cl0 !== "approve" && cl0 !== "waiting") nebPast.push(sid);   // approved already: on its way
        else nebs.push(sid);
      }
      if (!r.ts) return;
      var o = optOf(sid), ots = o.ots;
      if (r.tsfrom === "neb") {            // the TS search from the step's NEB result: its climbing image, or image tsat
        var optN = o.on, asTicked = !!ots && ots.src === "neb" && (!r.tsat ? !!ots.ci : ots.image === r.tsat || (!!ots.ci && N && N.ci === r.tsat));
        if (!N || !N.path) warn.push(sid + " (no NEB path on the site)");
        else if (N.route === "scan") warn.push(sid + " (its Step 2 is a SCAN in project.yaml now, not this NEB)");
        else if (!r.tsat && !N.conv) warn.push(sid + " (its NEB has not converged, so it has no climbing image yet: choose an image)");
        else if (optN && asTicked) done.push(sid);
        else if (!r.tsat && !optN) approveCI.push(sid);
        else {
          if (optN) replace(sid, o);
          var keepN = keepOf(sid, o);
          if (keepN) lines.push(keepLine(sid, keepN, ots));
          lines.push("mechflow next " + sid + " --image " + (r.tsat || N.ci) + (optN ? " --force" : "") + "    # " + (r.tsat ? "image " + r.tsat : "the climbing image (image " + N.ci + ")") + " of its NEB" +
            (N.state === "running" ? " (still running: the image as it is when you run this; scancel the NEB first if it should stop)" : "") +
            (optN ? "; replaces the OptTS that was written (moved to Step3_Opt_TS_old<n>)" : ""));
          if (keepN) lines.push(restoreLine(sid, keepN, ots, "NEB_TS_guess.xyz"));
        }
        return;
      }
      if (r.tsneb) return;                 // the NEB retry instead of a TS search from the SCAN
      if (!R) { warn.push(sid + " (no SCAN result on the site)"); return; }
      if (!r.tsat && (R.max === null || R.max === undefined)) { warn.push(sid + " (its SCAN has no maximum: choose a point)"); return; }
      var im = r.tsat || R.imax, part = r.tsat ? (r.tspart || 1) : (R.pmax || 1), optts = o.on;
      if (optts && ots && ots.src === "scan" && ots.image === im && ots.part === part) { done.push(sid); return; }
      var shadow = (R.pimg || []).slice(part).some(function (hi) { return hi >= im; });     // a later part has that image too
      if (!r.tsat && !optts) { approve.push(sid); return; }     // mechflow's own maximum (approve --guess takes the right part)
      if (optts) replace(sid, o);
      var pad = function (k) { return ("00" + k).slice(-3); }, keepS = keepOf(sid, o), f = "orca." + pad(im) + ".xyz";
      if (keepS) lines.push(keepLine(sid, keepS, ots));
      lines.push("mechflow next " + sid + " --image " + im + (optts ? " --force" : "") + "    # " +
        (r.tsat ? "image " + im + (part > 1 || shadow ? " of part " + part : "") : "the maximum (image " + im + (shadow ? " of part " + part : "") + ")") +
        (optts ? "; replaces the OptTS that was written (moved to Step3_Opt_TS_old<n>)" + (ots && ots.src === "scan" ? ", which starts from image " + ots.image +
          (ots.part > 1 || shadow ? " of part " + ots.part : "") : "") : "") +
        (shadow ? "; 'next --image " + im + "' takes the last part's image " + im + ", so part " + part + "'s is copied over it:" : ""));
      if (shadow) {
        lines.push("cp calcs/Steps/" + sid + "/Step2Ba_SCAN/SCAN_" + part + "/" + f + " calcs/Steps/" + sid + "/Step3_Opt_TS/" + f);
        lines.push("echo \"TS guess: Step2Ba_SCAN/SCAN_" + part + "/" + f + " (SCAN part " + part + ", image " + im + ") - chosen on the website; copied by hand over " +
          "the point of the last part that 'mechflow next --image " + im + "' took\" > calcs/Steps/" + sid + "/Step3_Opt_TS/TS_guess_from_SCAN.txt");
      }
      if (keepS) lines.push(restoreLine(sid, keepS, ots, f));
    });
    var out = ["# the " + CHN[ch] + " project (Ch_" + ch + "): the TS searches (OptTS) and NEB retries you ticked; run these in its folder on the cluster"];
    if (cancel.length) out.push("# first cancel the OptTS jobs (in the queue) that the lines below replace:");
    out = out.concat(cancel);
    if (approve.length) out.push("mechflow approve " + approve.join(" ") + " --guess    # from mechflow's maximum");
    if (approveCI.length) out.push("mechflow approve " + approveCI.join(" ") + " --guess    # from the climbing image of the NEB");
    out = out.concat(lines);
    if (nebs.length) out.push("mechflow approve " + nebs.join(" ") + " --start --note 'NEB from the SCAN points'    # after copying neb/ and project.yaml (RUN_ON_MAHUIKA.md)");
    var endsReady = nebPast.filter(function (sid) { return /ends ready/.test(((steps[sid] || {}).cl || [])[1] || ""); });
    if (endsReady.length) out.push("# NEB retries whose two ends are optimised: 'mechflow next' writes their NEBs: " + endsReady.join(", "));
    out.push(approve.length || approveCI.length || nebs.length || endsReady.length ? "mechflow next && mechflow submit" : lines.length ? "mechflow submit" :
      done.length || nebPast.length || nebCheck.length ? "# (nothing to run for these ticks)" : "# (nothing ticked yet)");
    if (nebPast.length) out.push("# NEB retries from the SCAN approved already (on the cluster: past their approval): " + nebPast.join(", "));
    if (nebCheck.length) out.push("# NEB retries from the SCAN with an end that changed while it was optimised (mechflow: CHECK; see its NEB result tab): " + nebCheck.join(", "));
    if (done.length) out.push("# already written as ticked (its OptTS starts from that point or image" + ((META.ch[ch].cluster || {}).when ? ", in the download of " + META.ch[ch].cluster.when : "") + "): " + done.join(", "));
    if (warn.length) out.push("# not written: " + warn.join("; "));
    if (nebTodo.length) out.push("# NEB from the SCAN's points, to be built on the Mac (ask Claude): " + nebTodo.join(", "));
    if (nebNo.length) out.push("# NEB from the SCAN not possible: " + nebNo.join("; "));
    return out.join("\n");
  }
  function tsPanel(el) {
    var st = M().steps, ids = reviewKeys(S.ch).filter(function (sid) { var r = rv(S.ch, sid); return r.ts && r.tsfrom !== "neb"; });
    var idsN = reviewKeys(S.ch).filter(function (sid) { var r = rv(S.ch, sid); return r.ts && r.tsfrom === "neb"; });
    var nb = reviewKeys(S.ch).filter(function (sid) { return rv(S.ch, sid).tsneb; });
    var res = Object.keys(st).filter(function (s) { return st[s].scanres; }).sort(nat);
    var todo = res.filter(function (s) { return !rv(S.ch, s).ts && !rv(S.ch, s).tsneb; });
    var nres = Object.keys(st).filter(function (s) { return nebPath(st[s]); }).sort(nat);
    var todoN = nres.filter(function (s) { return !rv(S.ch, s).ts; });
    var linkN = function (s) {
      var N = st[s].nebres;
      return "<a href='#' data-step='" + esc(s) + "' data-pane='e'>" + esc(s) + "</a>" + (N.conv ? "<span class='rvconv' title='converged: its climbing image is ready'> (converged)</span>" :
        N.state !== "running" ? "<span class='rvtsno' title='" + esc(N.detail || N.state) + "'> (" + esc(N.state) + ")</span>" : "");
    };
    var open = el.dataset.open === "1";
    var link = function (s) { return "<a href='#' data-step='" + esc(s) + "' data-pane='r'>" + esc(s) + "</a>"; };
    el.innerHTML = "<b>TS review</b> (" + esc(CHN[S.ch]) + "): " + ids.length + " step" + (ids.length === 1 ? "" : "s") +
      " ticked to start the TS search (OptTS) from " + (ids.length === 1 ? "its" : "their") + " SCAN result" +
      " (from the maximum unless another point was chosen), " + idsN.length + " from " + (idsN.length === 1 ? "its" : "their") +
      " NEB result (the climbing image unless another image was chosen), " + nb.length + " to retry with an NEB from " + (nb.length === 1 ? "its" : "their") +
      " SCAN's points. Tick it in the step window (<i>SCAN result</i> or <i>NEB result</i>). " +
      "<button data-r='cmd'>" + (open ? "Hide" : "Show") + " the mechflow lines</button><button data-r='dl'>Download</button>" +
      "<button data-r='imp'>Import</button><button data-r='clear'>Clear the TS ticks (" + esc(CHN[S.ch]) + ")</button>" +
      "<input type='file' accept='.json,application/json' hidden>" +
      "<div class='note'>" + reviewWhere() + " The Step 2 ticks stay as they are: set <i>Ticks</i> (top) back to the Step 2 start to see them.</div>" +
      (open ? "<pre class='rvcmd'>" + esc(tsCommands(S.ch)) + "</pre><button data-r='copy'>Copy</button>" : "") +
      "<div class='rvtodo rvscans'><b>SCAN results not ticked for the TS search yet</b> (" + todo.length + " of " + res.length + "): " +
      (todo.length ? todo.map(function (s) {
        var R = st[s].scanres;
        return link(s) + (R.max === null || R.max === undefined ? "<span class='rvnomax' title='no maximum: choose a point'>*</span>" : "");
      }).join(" ") : "none") + (todo.some(function (s) { return st[s].scanres.max === null || st[s].scanres.max === undefined; }) ?
        " <span class='note'>(* no maximum: choose a point)</span>" : "") + "</div>" +
      (nres.length ? "<div class='rvtodo rvnebs'><b>NEB results not ticked for the TS search yet</b> (" + todoN.length + " of " + nres.length +
        "; still running unless it says otherwise): " + (todoN.length ? todoN.map(linkN).join(" ") : "none") + "</div>" : "");
  }
  function reviewPanel() {
    var el = $("#review");
    if (!el) return;
    if (S.tickmode === "ts") { tsPanel(el); return; }
    var ids = reviewKeys(S.ch), nN = 0, nS = 0, nT = 0, nP = 0, nI = 0;
    ids.forEach(function (sid) { var r = rv(S.ch, sid); if (r.neb) nN++; if (r.scan) nS++; if (r.note) nT++; if (r.tsp) nP++; if (r.img) nI++; });
    var open = el.dataset.open === "1";
    el.innerHTML = "<b>Step 2 review</b> (" + esc(CHN[S.ch]) + "): " + nN + " NEB start" + (nN === 1 ? "" : "s") + " and " + nS + " SCAN start" +
      (nS === 1 ? "" : "s") + " ticked, " + nT + " note" + (nT === 1 ? "" : "s") + "; " + nP + " step" + (nP === 1 ? "" : "s") +
      " to start from the TS-guess path, " + nI + " NEB image count" + (nI === 1 ? "" : "s") + " chosen. Tick a start in the step window (<i>3D: NEB start</i>, <i>3D: SCAN</i>, the TS-guess path). " +
      "<button data-r='cmd'>" + (open ? "Hide" : "Show") + " the mechflow lines</button><button data-r='dl'>Download</button>" +
      "<button data-r='imp'>Import</button><button data-r='clear'>Clear (" + esc(CHN[S.ch]) + ")</button>" +
      "<input type='file' accept='.json,application/json' hidden>" +
      "<div class='note'>" + reviewWhere() + " Download saves both chalcogens as a file, Import adds one (the newer entry wins).</div>" +
      (open ? "<pre class='rvcmd'>" + esc(reviewCommands(S.ch)) + "</pre><button data-r='copy'>Copy</button>" : "") +
      reviewTodo();
  }
  /* the steps you could tick now (Geoff, 2026-11-17: "which jobs ... do not have ticks for which I could tick because I
     have all the intermediates needed"): an NEB start from DFT structures and not crossed out, but no tick yet; and the
     steps still waiting for the DFT structures of their intermediates */
  function reviewTodo() {
    var st = M().steps, ready = [], waiting = [];
    Object.keys(st).sort(nat).forEach(function (s) {
      if (st[s].fails && st[s].fails.length) return;
      if (st[s].neb === true) { if (!happy(rv(S.ch, s))) ready.push(s); }
      else waiting.push(s);
    });
    var link = function (s) { return "<a href='#' data-step='" + esc(s) + "'>" + esc(s) + "</a>"; };
    var scans = Object.keys(st).filter(function (s) { return st[s].scanres; }).sort(nat);
    var nebs = Object.keys(st).filter(function (s) { return st[s].nebres && st[s].nebres.path; }).sort(nat);
    var cl = M().cluster;
    return (cl ? "<div class='rvtodo rvcl'><b>From the cluster</b>: mechflow status and results copied " + esc(cl.when) +
        " (the <i>cluster</i> column of the table; each step window's <i>SCAN result</i> and <i>NEB result</i>).</div>" : "") +
      (scans.length ? "<div class='rvtodo rvscans'><b>SCAN results from the cluster</b> (" + scans.length + "; the energy curve and every point): " +
        scans.map(function (s) { return "<a href='#' data-step='" + esc(s) + "' data-pane='r'>" + esc(s) + "</a>"; }).join(" ") + "</div>" : "") +
      (nebs.length ? "<div class='rvtodo rvnebres'><b>NEB results from the cluster</b> (" + nebs.length + "; the path, its energy and how it converged; " +
        "most still running): " + nebs.map(function (s) {
          var N = st[s].nebres;
          return "<a href='#' data-step='" + esc(s) + "' data-pane='e' title='" + esc(N.detail || "") + "'>" + esc(s) + "</a>" +
            (N.conv ? "<span class='rvconv'> (converged)</span>" : N.state !== "running" ? "<span class='rvtsno'> (" + esc(N.state) + ")</span>" : "");
        }).join(" ") + "</div>" : "") +
      "<div class='rvtodo'><b>Ready to tick, not ticked yet</b> (" + ready.length + "; both ends from DFT structures): " +
      (ready.length ? ready.map(link).join(" ") : "none") + "</div>" +
      (waiting.length ? "<div class='rvtodo rvwait'><b>Waiting for the DFT structures of their intermediates</b> (" + waiting.length + "): " +
        waiting.map(function (s) { return "<span title='" + esc(typeof st[s].neb === "string" ? st[s].neb : "") + "'>" + esc(s) + "</span>"; }).join(" ") +
        "</div>" : "");
  }
  (function () {
    var el = $("#review");
    if (!el) return;
    el.addEventListener("click", function (e) {
      var a = e.target.dataset.r;
      if (e.target.dataset.step) {                       // a step ready to tick: its window, on its NEB start (or SCAN result)
        e.preventDefault();
        var pn = /^[re]$/.test(e.target.dataset.pane || "") ? e.target.dataset.pane : "n";
        openStep(e.target.dataset.step, "fwd");
        setTimeout(function () { var b = document.querySelector(".win .tabs button[data-p='" + pn + "']"); if (b) b.click(); }, 300);
        return;
      }
      if (a === "cmd") { el.dataset.open = el.dataset.open === "1" ? "0" : "1"; reviewPanel(); }
      else if (a === "copy") {
        var pre = $(".rvcmd", el), txt = pre ? pre.textContent : "";
        var sel = function () { var r = document.createRange(); r.selectNodeContents(pre); var s_ = getSelection(); s_.removeAllRanges(); s_.addRange(r); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { e.target.textContent = "Copied"; }, sel);
        else sel();
      } else if (a === "dl") {
        var blob = new Blob([JSON.stringify({ what: "Step 2 review, Hydantoin proposed mechanisms (site)", saved: new Date().toISOString(), review: Rv.all() }, null, 1)],
          { type: "application/json" });
        var link = document.createElement("a");
        link.href = URL.createObjectURL(blob); link.download = "step2_review.json";
        document.body.appendChild(link); link.click();
        setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
      } else if (a === "imp") $("input[type=file]", el).click();
      else if (a === "clear") {
        if (S.tickmode === "ts") {                     // only the TS ticks: the Step 2 ticks and the notes stay
          if (!confirm("Take off every TS tick for the " + CHN[S.ch] + "?" + (Rv.hasPush ? " They come off in the site's repository too." : "") +
                       " (The Step 2 ticks and the notes stay.)")) return;
          Rv.clearTS(S.ch);
          return;
        }
        if (!confirm("Take off every tick and note for the " + CHN[S.ch] + "?" + (Rv.hasPush ? " They come off in the site's repository too." : "") +
                     " (Download them first to keep a copy.)")) return;
        Rv.clear(S.ch);
      }
    });
    el.addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var d = JSON.parse(rd.result), n = Rv.importReview((d && d.review) || d);
          alert(n + " step" + (n === 1 ? "" : "s") + " taken from " + f.name + ".");
        } catch (err) { alert("Not a Step 2 review file (" + err.message + ")."); }
      };
      rd.readAsText(f);
      e.target.value = "";
    });
  })();
  $("#sptable").addEventListener("click", function (e) { var r = e.target.closest("tr[data-s]"); if (r) openMol([r.getAttribute("data-s")]); });
  $("#sttable").addEventListener("click", function (e) { var r = e.target.closest("tr[data-t]"); if (r) openStep(r.getAttribute("data-t"), "fwd"); });

  // ------------------------------------------------------------------ about (META.about: paragraphs written by make_website.py)
  function about() {
    var nm = Object.keys(M().mechanisms).length, ns = Object.keys(M().species).length, nt = Object.keys(M().steps).length;
    $("#about").innerHTML = "<h2>What this is</h2><p>" + esc(META.about.what) + " For the " + esc(CHN[S.ch]) + ": " + nm + " mechanisms, " + ns +
      " species (including the start structures of the proton-transfer scans) and " + nt + " steps. Species and step IDs are the same as in the " +
      "mechflow projects <code>Ch_O</code> and <code>Ch_S</code>, which are used for the DFT calculations.</p>" +
      META.about.sections.map(function (s) { return "<h2>" + esc(s[0]) + "</h2>" + s.slice(1).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join(""); }).join("") +
      "<h2>Links</h2><p>The address can open a view directly, for example <code>#ch=S&amp;m=M2B&amp;step=S7b</code>, <code>#ch=O&amp;mol=I7a</code> " +
      "or <code>#m=M1A&amp;ts=3d</code>; <code>#m=M1A&amp;view=energy&amp;level=dft</code> opens its energy diagram with the DFT energies (<code>level=sp</code>: the single points); " +
      "<code>#tab=net&amp;nview=energy</code> opens the energy landscape.</p>";
  }

  // ------------------------------------------------------------------ top bar
  function setTab(t) {
    if (TABS.indexOf(t) < 0) return;
    S.tab = t;
    $$("#tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === t); });
    $$(".tab").forEach(function (s) { s.classList.toggle("on", s.id === "tab-" + t); });
    if (t === "mech" && zoomNow() === "fit") zoom("fit");
    if (t === "net") { showNet(); if (net.needFit) netFit(); }
  }
  function setCh(c) {
    if ((c !== "O" && c !== "S") || c === S.ch) return;
    S.ch = c;
    $$("#chsel button").forEach(function (b) { b.classList.toggle("on", b.dataset.ch === c); });
    famList(); tables(); about();
    showMech(S.mech && baseMech(S.mech) ? S.mech : firstMech());
    showNet();
  }
  $("#tabs").addEventListener("click", function (e) { if (e.target.dataset.tab) setTab(e.target.dataset.tab); });
  $("#chsel").addEventListener("click", function (e) { if (e.target.dataset.ch) setCh(e.target.dataset.ch); });
  function setShowAll(on) {           // the Show all switch
    S.showall = !!on; $("#showall").checked = S.showall; savePrefs();
    if (S.mech && !mechOK(S.mech)) showMech(firstMech()); else famList();
    tables();
    $("#netview").classList.toggle("hidebad", hideBad());
    if (net.route && routeOf(net.route) && hideBad() && (routeOf(net.route).fails || []).length) net.route = null;
    if (NW() && (net.el || net.ch)) { routeList(); highlight(); }
  }
  $("#showall").addEventListener("change", function () { setShowAll(this.checked); });
  function setTickMode(m) {          // the Ticks select: the Step 2 start, or the TS search from the SCAN / NEB result
    S.tickmode = m === "ts" ? "ts" : "step2";
    $("#tickmode").value = S.tickmode; savePrefs();
    tables(); tickArrows(); refreshBars();
  }
  $("#tickmode").addEventListener("change", function () { setTickMode(this.value); });
  $("#q").addEventListener("input", function () {
    famList(); tables(); if (net.ch) routeList();
    var up = query().toUpperCase();
    if (S.tab === "net") { netFind(query()); if (up && routeOf(up)) pickRoute(up); return; }
    if (up && baseMech(up)) { setTab("mech"); showMech(up); }
  });
  window.addEventListener("resize", function () { if (zoomNow() === "fit") zoom("fit"); if (S.tab === "net" && net.el && !moves()) netFit(); });

  // ------------------------------------------------------------------ signing in with GitHub (review.js), to save the review
  function node(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === null || attrs[k] === undefined) return;
      if (k === "onclick") e.addEventListener("click", attrs[k]); else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var signInMsg = "", rememberMe = false;
  function renderAuth() {
    var box = $("#auth");
    if (!box) return;
    var u = Rv.user, st = Rv.saveState, n = Rv.unsaved;
    box.textContent = "";
    if (!Rv.shared) return;                          // from the disk: the review stays in this browser (the Steps tab says so)
    if (Rv.loading && !Rv.loaded) box.appendChild(node("span", { class: "annstate" }, ["reading the review…"]));
    else if (!Rv.loaded && Rv.error) box.appendChild(node("span", { class: "annstate off", title: Rv.error }, ["review unavailable"]));
    if (u) {
      var until = Rv.expires ? "signed in until " + new Date(Rv.expires).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
      box.appendChild(node("span", { class: "who", title: (u.name || u.login) + (until ? " (" + until + ")" : "") },
        [node("i", { class: "ini" }, [u.login.charAt(0).toUpperCase()]), "@" + u.login]));
      if (!Rv.hasPush) {
        box.appendChild(node("span", { class: "role ro", title: "no push access to " + Rv.cfg.owner + "/" + Rv.cfg.repo +
          " (or the site's GitHub App is not installed on it): the ticks stay in this browser" }, ["read only"]));
      } else {
        var txt = st.state === "error" ? "not saved: " + st.msg : st.state === "saving" ? "saving…" :
          n ? n + " unsaved change" + (n > 1 ? "s" : "") : st.state === "saved" ? "review saved" : "";
        if (txt) box.appendChild(node("span", { class: "save s-" + (st.state === "error" ? "error" : st.state === "saving" || n ? "saving" : "saved"),
          title: st.msg || txt }, [txt.length > 70 ? txt.slice(0, 68) + "…" : txt]));
        if (st.state === "error") box.appendChild(node("button", { class: "btn", onclick: function () { Rv.saveNow(); } }, ["retry"]));
      }
      box.appendChild(node("button", { class: "btn", id: "signout", title: "the ticks not saved yet stay in this browser", onclick: function () { Rv.signOut(); } }, ["Sign out"]));
      return;
    }
    var err = Rv.authError || signInMsg;
    if (err) box.appendChild(node("span", { class: "autherr", role: "alert", title: err }, [err]));
    if (!Rv.signInReady) { box.appendChild(node("span", { class: "signnote", title: Rv.signInNote }, [Rv.signInNote])); return; }
    if (n) box.appendChild(node("span", { class: "save s-error", title: "kept in this browser until you sign in" },
      [n + " unsaved change" + (n > 1 ? "s" : "") + ": sign in to save"]));
    var rem = node("input", { type: "checkbox", id: "remember" });
    rem.checked = rememberMe;
    rem.addEventListener("change", function () { rememberMe = rem.checked; });
    box.appendChild(node("label", { class: "remember", title: "keep the sign-in in this browser after the tab is closed (about 8 hours)" }, [rem, " remember"]));
    box.appendChild(node("button", { class: "btn primary", id: "signin", title: "sign in to save the Step 2 ticks and notes to the site's GitHub repository",
      onclick: function (e) {
        e.target.disabled = true; signInMsg = "";
        Rv.signIn(rem.checked).then(null, function (x) { e.target.disabled = false; signInMsg = "could not sign in: " + x.message; renderAuth(); });
      } }, ["Sign in with GitHub"]));
  }

  // ------------------------------------------------------------------ start
  var H = Object.create(null);
  // deep links: #ch=S&m=M2B&step=S7b&dir=fwd&mol=I7b,R2&tab=steps&pane=p&ts=3d&tab=net&route=M6A&view=energy&level=dft
  (location.hash || "").replace(/^#/, "").split("&").forEach(function (kv) {
    var q = kv.split("=");
    if (q[0]) { try { H[q[0]] = decodeURIComponent(q[1] || ""); } catch (e) { H[q[0]] = ""; } }
  });
  if (H.ch === "S" || H.ch === "O") { S.ch = H.ch; $$("#chsel button").forEach(function (b) { b.classList.toggle("on", b.dataset.ch === S.ch); }); }
  if (H.ts === "2d" || H.ts === "3d") S.mts3d = H.ts === "3d";       // #ts=: the mechanism view
  if (H.view === "energy" || H.view === "mech") S.energy = H.view === "energy";   // #view=: drawing or energy diagram
  if (H.level === "sp" || H.level === "dft") S.elevel = H.level;                  // #level=: the energies' level
  if (H.nview === "energy" || H.nview === "net") S.nenergy = H.nview === "energy"; // #nview=: network or energy landscape
  if (H.ticks === "ts" || H.ticks === "step2") S.tickmode = H.ticks;               // #ticks=ts: what a tick means
  $("#tickmode").value = S.tickmode;
  if (H.all === "1" || H.all === "0") S.showall = H.all === "1";                  // #all=1: show what will not work too
  if ((H.m && baseMech(H.m) && !mechOK(H.m)) || (H.route && NW() && routeOf(H.route) && (routeOf(H.route).fails || []).length))
    S.showall = true;                                                             // a link to something hidden shows it
  $("#showall").checked = S.showall;
  Rv.onChange(function () { tables(); refreshBars(); renderAuth(); });     // the review changed: here, in another tab, or on GitHub
  renderAuth();
  famList(); tables(); about(); applyMechTS(); applyView();
  showMech(baseMech(H.m) ? H.m : firstMech());
  showNet();
  if (H.route && routeOf(H.route)) pickRoute(H.route);
  if (H.tab) setTab(H.tab);
  if (H.step) openStep(H.step, H.dir || "fwd");
  if (H.mol) openMol(H.mol.split(","));
  if (/^[a-z]$/.test(H.pane || "")) setTimeout(function () { var b = document.querySelector(".win .tabs button[data-p='" + H.pane + "']"); if (b) b.click(); }, 300);
  Rv.init();                       // read the review from the repository (and finish a sign-in coming back from GitHub)
})();
