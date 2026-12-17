(function () {
  var T = Turtle, L = Lessons, $ = function (id) { return document.getElementById(id); };
  var ttl = $("ttl"), hl = $("hl"), statusEl = $("status");
  var cur = 0, slots = { s: null, p: null, o: null }, chips = [], lastGood = null, prevKeys = {}, done = {};
  var KIND_OK = { s: ["res"], p: ["prop"], o: ["res", "lit"] };

  /* ---------- lesson nav ---------- */
  var nav = $("lessonNav");
  L.list.forEach(function (ls, i) {
    var b = document.createElement("button");
    b.textContent = (i + 1) + " · " + ls.short; b.setAttribute("role", "tab");
    b.onclick = function () { loadLesson(i); };
    nav.appendChild(b);
  });
  var ex = $("exampleSel");
  Object.keys(L.examples).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = k; ex.appendChild(o); });
  ex.onchange = function () { if (ex.value) { ttl.value = L.examples[ex.value]; ex.value = ""; onEdit(true); } };

  function setText(s) { ttl.value = s; onEdit(true); }
  function startText(ls) { return L.header(ls.prefixes) + ls.start; }

  function loadLesson(i) {
    cur = i; var ls = L.list[i];
    [].forEach.call(nav.children, function (b, j) { b.classList.toggle("on", j === i); b.classList.toggle("done", !!done[j] && j !== i); });
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = ls.title; $("lsBody").innerHTML = ls.body + Refs.html(ls.ref);
    $("hdrPage").textContent = ls.title;
    $("hintText").hidden = true;
    var hasGoal = !!(ls.goal || ls.goalTurtle);
    $("goalBox").hidden = !hasGoal;
    $("builderCard").hidden = !ls.chips.length;
    $("hintBtn").style.display = ls.hint ? "" : "none";
    chips = ls.chips.slice(); clearSlots(); renderPalette();
    prevKeys = {}; lastGood = null;
    setText(startText(ls));
    buildGoal();
    checkGoal();
  }

  /* ---------- palette & slots ---------- */
  function renderPalette() {
    var pal = $("palette"); pal.innerHTML = "";
    chips.forEach(function (c) {
      var el = chipEl(c); el.addEventListener("click", function () { place(c); });
      pal.appendChild(el);
    });
  }
  function chipEl(c) {
    var el = document.createElement("span");
    el.className = "chip " + c.k; el.textContent = c.t === "a" ? "a" : c.t; el.title = c.t === "a" ? "a  =  rdf:type" : c.k;
    el.draggable = true;
    el.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", JSON.stringify(c)); e.dataTransfer.effectAllowed = "copy"; el.classList.add("dragging"); });
    el.addEventListener("dragend", function () { el.classList.remove("dragging"); });
    return el;
  }
  function slotEl(k) { return document.querySelector('.slot[data-slot="' + k + '"]'); }
  function fits(k, c) { return KIND_OK[k].indexOf(c.k) >= 0; }
  function setSlot(k, c) {
    var el = slotEl(k); slots[k] = c; el.innerHTML = "";
    if (c) { var ce = chipEl(c); ce.draggable = false; el.appendChild(ce); } else el.innerHTML = '<span class="ph">drop here</span>';
    updatePreview();
  }
  function clearSlots() { ["s", "p", "o"].forEach(function (k) { setSlot(k, null); }); }
  function shake(k) { var el = slotEl(k); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
  function place(c) {
    var order = c.k === "prop" ? ["p"] : c.k === "lit" ? ["o"] : ["s", "o"];
    var k = order.filter(function (x) { return !slots[x]; })[0] || order[order.length - 1];
    setSlot(k, c);
  }
  ["s", "p", "o"].forEach(function (k) {
    var el = slotEl(k);
    el.addEventListener("dragover", function (e) { e.preventDefault(); el.classList.add("over"); });
    el.addEventListener("dragleave", function () { el.classList.remove("over"); });
    el.addEventListener("drop", function (e) {
      e.preventDefault(); el.classList.remove("over");
      var c; try { c = JSON.parse(e.dataTransfer.getData("text/plain")); } catch (x) { return; }
      if (fits(k, c)) setSlot(k, c); else shake(k);
    });
    el.addEventListener("click", function () { if (slots[k]) setSlot(k, null); });
    el.addEventListener("keydown", function (e) { if ((e.key === "Backspace" || e.key === "Delete") && slots[k]) setSlot(k, null); });
  });
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function updatePreview() {
    var pv = $("preview"), ok = slots.s && slots.p && slots.o;
    $("addBtn").disabled = !ok;
    if (!slots.s && !slots.p && !slots.o) { pv.innerHTML = "Your triple will appear here as Turtle…"; return; }
    pv.innerHTML = '<span class="s">' + esc(slots.s ? slots.s.t : "?subject") + '</span> <span class="p">' + esc(slots.p ? slots.p.t : "?predicate") + '</span> <span class="o">' + esc(slots.o ? slots.o.t : "?object") + "</span> .";
  }
  var PFX_DECL = /^\s*(?:@prefix|PREFIX)\s+([A-Za-z][\w-]*)?:/gim;
  function ensurePrefixes(text, terms) {
    var have = {}, m; PFX_DECL.lastIndex = 0;
    while ((m = PFX_DECL.exec(text))) have[m[1] || ""] = 1;
    var add = "";
    terms.forEach(function (t) {
      var mm = /^([A-Za-z][\w-]*):/.exec(t);
      if (mm && !have[mm[1]] && L.prefixes[mm[1]]) { have[mm[1]] = 1; add += "@prefix " + mm[1] + ": <" + L.prefixes[mm[1]] + "> .\n"; }
    });
    return add ? add + (/^\s*@prefix/.test(text) ? "" : "\n") + text : text;
  }
  $("addBtn").onclick = function () {
    if (!(slots.s && slots.p && slots.o)) return;
    var line = slots.s.t + " " + slots.p.t + " " + slots.o.t + " .";
    var t = ttl.value.replace(/\s+$/, "");
    t = ensurePrefixes(t, [slots.s.t, slots.p.t, slots.o.t]);
    ttl.value = t + (t ? "\n" : "") + line + "\n";
    clearSlots(); onEdit(true);
    ttl.scrollTop = ttl.scrollHeight; sync();
  };
  $("cAdd").onclick = function () {
    var v = $("cText").value.trim(), k = $("cKind").value; if (!v) return;
    if (k === "lit" && !/^(".*"(@[\w-]+|\^\^\S+)?|[+-]?\d+(\.\d+)?|true|false)$/.test(v)) v = '"' + v.replace(/"/g, '\\"') + '"';
    if (k !== "lit" && !/^[A-Za-z][\w-]*:[\w\-.%]*$|^<.+>$/.test(v)) v = "ex:" + v.replace(/\s+/g, "_");
    if (!chips.some(function (c) { return c.t === v; })) chips.push({ t: v, k: k });
    $("cText").value = ""; renderPalette();
  };
  $("cText").addEventListener("keydown", function (e) { if (e.key === "Enter") $("cAdd").click(); });
  $("resetBtn").onclick = function () { loadLesson(cur); };

  /* ---------- editor: highlight, parse, render ---------- */
  function highlight(src, errTok) {
    var out = "", last = 0, toks;
    try { toks = T.tokenize(src); } catch (e) { toks = []; }
    toks.forEach(function (t) {
      out += esc(src.slice(last, t.i));
      var cls = { cm: "t-cm", kw: "t-kw", iri: "t-iri", str: "t-str", lang: "t-str", num: "t-num", dt: "t-kw" }[t.t] || "";
      if (t.t === "word") cls = t.v === "a" ? "t-a" : /^(true|false)$/.test(t.v) ? "t-num" : /^(prefix|base)$/i.test(t.v) ? "t-kw" : "";
      if (t.t === "pname" && /^[\w-]*:$/.test(t.v)) cls = "t-iri";
      var txt = esc(t.v);
      out += cls ? '<span class="' + cls + '">' + txt + "</span>" : txt;
      last = t.i + t.v.length;
    });
    out += esc(src.slice(last));
    return out + "\n";
  }
  function markError(src, e) { // wrap the offending range
    var lines = src.split("\n"), pos = 0;
    for (var i = 0; i < e.line - 1; i++) pos += lines[i].length + 1;
    pos += e.col;
    var len = Math.max(1, Math.min(e.len || 1, (lines[e.line - 1] || "").length - e.col || 1));
    return highlightWithBad(src, pos, len);
  }
  function highlightWithBad(src, pos, len) {
    return highlight(src.slice(0, pos), 0).replace(/\n$/, "") + '<span class="t-bad">' + esc(src.slice(pos, pos + len) || " ") + "</span>" + highlight(src.slice(pos + len), 0);
  }
  function sync() { hl.scrollTop = ttl.scrollTop; hl.scrollLeft = ttl.scrollLeft; }
  ttl.addEventListener("scroll", sync);
  ttl.addEventListener("input", function () { onEdit(false); });
  ttl.addEventListener("keydown", function (e) {
    if (e.key === "Tab") { e.preventDefault(); var s = ttl.selectionStart; ttl.setRangeText("  ", s, ttl.selectionEnd, "end"); onEdit(false); }
  });

  var timer;
  function onEdit(now) { hl.innerHTML = highlight(ttl.value); clearTimeout(timer); if (now) run(); else timer = setTimeout(run, 250); sync(); }
  function run() {
    var src = ttl.value, res;
    try { res = T.parse(src); }
    catch (e) {
      statusEl.className = "status err";
      statusEl.textContent = "Line " + e.line + ": " + e.message + (lastGood ? "  (showing the last valid graph)" : "");
      hl.innerHTML = markError(src, e); sync(); return;
    }
    hl.innerHTML = highlight(src); sync();
    lastGood = res; statusEl.className = "status ok";
    statusEl.textContent = res.triples.length ? "✓ Valid Turtle · " + res.triples.length + " triple" + (res.triples.length === 1 ? "" : "s") : "Valid Turtle (no triples yet)";
    draw(); checkGoal();
  }
  function draw() {
    if (!lastGood) return;
    var full = $("fullIri").checked, pf = lastGood.prefixes;
    var node = function (t) { return { id: T.termKey(t), label: T.termLabel(t, pf, full), kind: t.k === "iri" ? "res" : t.k }; };
    var gt = lastGood.triples.map(function (tr) { return { s: node(tr.s), p: { label: T.termLabel(tr.p, pf, full) }, o: node(tr.o) }; });
    Graph.render(gt);
    // table
    var tb = document.querySelector("#tripleTbl tbody"), keys = {}; tb.innerHTML = "";
    lastGood.triples.forEach(function (tr) {
      var k = T.tripleKey(tr); keys[k] = 1;
      var row = tb.insertRow(); if (!prevKeys[k] && Object.keys(prevKeys).length) row.className = "new";
      [tr.s, tr.p, tr.o].forEach(function (t) { row.insertCell().textContent = T.termLabel(t, pf, full); });
    });
    prevKeys = keys; $("tripleCount").textContent = lastGood.triples.length;
  }
  $("fullIri").onchange = draw;
  $("relayout").onclick = function () { Graph.relayout(); };

  /* ---------- goals ---------- */
  var goalItems = [];
  function buildGoal() {
    var ls = L.list[cur], ul = $("goalList"); ul.innerHTML = goalItems = [];
    if (!(ls.goal || ls.goalTurtle)) return;
    var parsed = T.parse(L.header(ls.prefixes) + (ls.goal || ls.goalTurtle));
    var lines = (ls.goal ? ls.goal.split("\n") : [ls.goalLabel]);
    goalItems = parsed.triples.map(function (tr, i) { return { key: T.tripleKey(tr), label: (lines[i] || "").replace(/\s*\.$/, "") }; });
    (ls.needs || []).forEach(function (n) { goalItems.push({ re: n.re, label: "Turtle " + n.label }); });
    goalItems.forEach(function (g) {
      var li = document.createElement("li"); li.innerHTML = '<span class="ck">✓</span><code></code>';
      li.lastChild.textContent = g.label; ul.appendChild(li); g.el = li;
    });
  }
  function checkGoal() {
    if (!goalItems.length || !lastGood) return;
    var have = {}; lastGood.triples.forEach(function (t) { have[T.tripleKey(t)] = 1; });
    var all = true;
    goalItems.forEach(function (g) {
      var ok = g.key ? !!have[g.key] : g.re.test(ttl.value);
      g.el.classList.toggle("ok", ok); if (!ok) all = false;
    });
    var b = $("goalStatus");
    b.textContent = all ? "Complete ✓" : goalItems.filter(function (g) { return g.el.classList.contains("ok"); }).length + " / " + goalItems.length;
    b.classList.toggle("ok", all);
    if (all && !done[cur]) { done[cur] = 1; }
  }
  $("hintBtn").onclick = function () { var h = $("hintText"); h.innerHTML = L.list[cur].hint; h.hidden = !h.hidden; };
  $("solBtn").onclick = function () {
    var ls = L.list[cur];
    if (ls.solutionFull) setText(ls.solutionFull);
    else if (ls.solutionBody) setText(L.header(ls.prefixes) + ls.solutionBody);
    else setText(L.header(ls.prefixes) + ls.solution + "\n");
  };

  Graph.init($("svg-body"));
  loadLesson(0);
})();
