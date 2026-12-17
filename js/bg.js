/* Beginner track engine: drag triple cards onto a graph, switch inference on, read results.
   BG.start({ prefixes, lessons:[{title, short, body, ref, task, cards:[turtle line], goals:[[html, fn(ctx)]], switches:bool, extra:fn(ctx, el)}] }) */
(function (root) {
  "use strict";
  var T = root.Turtle, R = root.Reasoner, E = root.Editor, esc = E.esc;
  function $(id) { return document.getElementById(id); }

  var TPL =
    '<div class="nav" id="lessonNav" role="tablist" aria-label="Lessons"></div>' +
    '<div class="lab" id="lab">' +
    '<div class="col-left">' +
    '<section class="card lesson"><div class="st-head"><span class="st-n" id="lsNum">1</span><h2 class="st-t" id="lsTitle"></h2><button class="btn ghost st-fold" id="lsFold" aria-expanded="true" title="Show or hide the explanation">Hide explanation</button></div><div class="st-why" id="lsBody"></div>' +
    '<div class="ex-bar" id="exBar" hidden><div class="mq-dots" id="exDots"></div><div class="ex-cur" id="exCur"></div></div><div class="goal-box" id="goalBox" hidden><div class="goal-title">Your task <span class="badge" id="goalBadge"></span></div><p id="taskText" style="margin:0 0 6px"></p><ul id="goalList"></ul>' +
    '<div class="goal-actions"><button class="btn ghost" id="hintBtn">Hint</button><button class="btn ghost" id="solBtn">Show me</button></div><div class="hint" id="hintText" hidden></div></div></section>' +
    '<section class="card"><div class="card-row"><h3 class="card-t">Cards</h3><div class="tools"><button class="btn ghost" id="clearBtn">Clear graph</button></div></div>' +
    '<p class="small" style="margin:0 0 8px"><b>Drag</b> a card onto the graph, or <b>click</b> it. Click again to take it back.</p><div class="tray" id="tray"></div></section>' +
    '</div><div class="col-right">' +
    '<section class="card graph-card"><div class="gbar"><h3 class="card-t">The graph</h3>' +
    '<div class="gb-grp" id="swBox"><span class="inf-sw" title="Let the reasoner add the facts that follow"><label><input type="checkbox" id="swRdfs"> RDFS</label><label><input type="checkbox" id="swOwl"> OWL</label></span></div>' +
    '<div class="gb-grp"><button class="btn ghost" id="relayout" title="Re-layout the graph">&#8635;</button></div></div>' +
    '<div class="dropzone" id="drop"><div id="svg-body" class="panel-body"></div><div class="drop-hint" id="dropHint">Drop a card here</div></div>' +
    '<div class="legend"><span><i class="lg res"></i>Individual</span><span><i class="lg cls"></i>Class</span><span><i class="lg lit"></i>Literal</span><span><i class="lg pr" style="border-top-color:#999"></i>You added</span><span><i class="lg inf"></i>Inferred</span></div></section>' +
    '<section class="card"><div class="card-row"><h3 class="card-t">Turtle <span class="badge" id="ttlCount">0</span></h3><div class="tools"><div class="seg" id="ttlSeg" role="group" aria-label="Turtle style"><button data-m="full" class="on" title="One triple per line">Full lines</button><button data-m="short" title="Group with ; and ,">Shorthand</button></div></div></div><pre class="snip data-pre" id="ttlOut" style="max-height:260px"></pre></section>' +
    '<section class="card" id="infCard"><h3 class="card-t">What the reasoner added <span class="badge" id="infCount">0</span></h3><div id="infList" class="inf-list"></div></section>' +
    '<section class="card" id="extraCard" hidden><div id="extra"></div></section>' +
    '</div></div>';

  var RULES = { rdfs2: "domain", rdfs3: "range", rdfs5: "subPropertyOf chain", rdfs7: "subPropertyOf", rdfs9: "subClassOf", rdfs11: "subClassOf chain",
    "eq-sym": "sameAs (symmetric)", "eq-rep-s": "sameAs (copy facts)", "eq-rep-o": "sameAs (copy facts)", "eq-trans": "sameAs (chain)", "prp-inv1": "inverseOf", "prp-inv2": "inverseOf", "prp-symp": "symmetric property", "prp-trp": "transitive property" };
  var RS = "http://www.w3.org/2000/01/rdf-schema#", TBP = {};
  TBP[RS + "subClassOf"] = TBP[RS + "subPropertyOf"] = TBP[RS + "domain"] = TBP[RS + "range"] = 1;
  var OW = "http://www.w3.org/2002/07/owl#", RDFT = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type", TBO = {};
  TBP[OW + "inverseOf"] = 1; TBO[OW + "SymmetricProperty"] = TBO[OW + "TransitiveProperty"] = TBO[OW + "FunctionalProperty"] = TBO[OW + "InverseFunctionalProperty"] = 1;
  function isTbox(t) { return !!TBP[t.p.v] || (t.p.v === RDFT && t.o.k === "iri" && !!TBO[t.o.v]); }
  function start(cfg) {
    $("app").innerHTML = TPL;
    var G, ttlMode = "full", exI = 0, solved = {}, L = cfg.lessons, cur = 0, placed = [], parsed = [], PF = null, last = null;

    function parseCards(ls) {
      return ls.cards.map(function (c) {
        var r = T.parse(cfg.prefixes + "\n" + c); PF = PF || r.prefixes;
        return { ttl: c, triples: r.triples, pf: r.prefixes };
      });
    }
    function termText(t, pf) { return T.termLabel(t, pf, false); }
    function cardEl(c, i) {
      var t = c.triples[0], d = document.createElement("div"); d.className = "tcard"; d.draggable = true; d.setAttribute("data-i", i); d.tabIndex = 0;
      var kind = function (x) { return x.k === "lit" ? "lit" : "res"; };
      d.innerHTML = '<span class="chip ' + kind(t.s) + '">' + esc(termText(t.s, c.pf)) + '</span><span class="chip prop">' + esc(termText(t.p, c.pf)) + '</span><span class="chip ' + kind(t.o) + '">' + esc(termText(t.o, c.pf)) + '</span><span class="tc-dot">.</span>' + (c.triples.length > 1 ? '<span class="tcard-n">+' + (c.triples.length - 1) + '</span>' : "");
      d.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.effectAllowed = "copy"; d.classList.add("dragging"); });
      d.addEventListener("dragend", function () { d.classList.remove("dragging"); });
      d.addEventListener("click", function () { toggle(i); });
      d.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } });
      return d;
    }
    function toggle(i) { var k = placed.indexOf(i); if (k < 0) placed.push(i); else placed.splice(k, 1); update(); }
    function place(i) { if (placed.indexOf(i) < 0) { placed.push(i); update(); } }

    var drop = $("drop");
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); var i = parseInt(e.dataTransfer.getData("text/plain"), 10); if (!isNaN(i)) place(i); });
    $("clearBtn").onclick = function () { placed = []; update(); };
    $("relayout").onclick = function () { G.relayout(); if (GT) GT.relayout(); };
    var GT = null;
    if (cfg.splitBox) {
      $("drop").innerHTML = '<div class="gpane tb"><div class="gpane-h"><b>TBox</b><span>the rules (schema)</span></div><div id="svg-t" class="panel-body"></div><div class="gpane-grip" data-w="t" title="Drag to change the height"></div></div>' +
        '<div class="gpane ab"><div class="gpane-h"><b>ABox</b><span>the facts (data)</span></div><div class="gpane-w"><div id="svg-body" class="panel-body"></div><div class="drop-hint" id="dropHint">Drop a card here</div></div><div class="gpane-grip" data-w="a" title="Drag to change the height"></div></div>';
      [].forEach.call($("drop").querySelectorAll(".gpane-grip"), function (grip) {
        var body = grip.parentNode.querySelector(".panel-body"), pending = 0;
        grip.addEventListener("pointerdown", function (e) {
          e.preventDefault(); grip.setPointerCapture(e.pointerId);
          var y0 = e.clientY, h0 = body.getBoundingClientRect().height;
          grip.classList.add("on");
          var move = function (ev) {
            body.style.height = Math.max(90, Math.min(700, h0 + ev.clientY - y0)) + "px";
            if (!pending) pending = requestAnimationFrame(function () { pending = 0; var gr = grip.getAttribute("data-w") === "t" ? GT : G; if (gr && gr.refit) gr.refit(); });
          };
          var up = function () { grip.classList.remove("on"); grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); };
          grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
        });
      });
      var lg = document.querySelector(".graph-card .legend"); lg.innerHTML = lg.innerHTML.replace("You added", "You added (ABox)");
    }
    $("swRdfs").onchange = $("swOwl").onchange = update;
    if (cfg.noOwl) $("swOwl").parentNode.style.display = "none";
    if (cfg.noRdfs) $("swRdfs").parentNode.style.display = "none";
    [].forEach.call($("ttlSeg").children, function (b) { b.onclick = function () { ttlMode = b.getAttribute("data-m"); [].forEach.call($("ttlSeg").children, function (x) { x.classList.toggle("on", x === b); }); update(); }; });

    function kindFn(all) {
      var cls = {}, k = T.termKey;
      all.forEach(function (t) {
        if (t.p.v === T.RDF_TYPE && t.o.k === "iri") cls[k(t.o)] = 1;
        if (t.p.v === R.NS.RDFS + "subClassOf") { cls[k(t.s)] = 1; cls[k(t.o)] = 1; }
      });
      return function (t) { if (t.k === "lit") return "lit"; if (t.k === "bn") return "bn"; return cls[k(t)] ? "cls" : "res"; };
    }
    function context() {
      var asserted = []; placed.forEach(function (i) { parsed[i].triples.forEach(function (t) { asserted.push(t); }); });
      var m = { rdfs: $("swRdfs").checked, owl: $("swOwl").checked };
      var all = R.infer(asserted, PF, m);
      var ctx = { placed: placed.slice(), asserted: asserted, all: all, pf: PF, mode: m };
      ctx.lab = function (t) { return termText(t, PF); };
      ctx.has = function (s, p, o, inferredOnly) {
        return all.some(function (t) { return (!inferredOnly || t.inf) && ctx.lab(t.s) === s && ctx.lab(t.p) === p && ctx.lab(t.o) === o; });
      };
      ctx.hasAsserted = function (s, p, o) { return all.some(function (t) { return !t.inf && ctx.lab(t.s) === s && ctx.lab(t.p) === p && ctx.lab(t.o) === o; }); };
      ctx.nodes = function () { var n = {}; all.forEach(function (t) { n[T.termKey(t.s)] = 1; n[T.termKey(t.o)] = 1; }); return Object.keys(n).length; };
      ctx.has_card = function (i) { return placed.indexOf(i) >= 0; };
      return ctx;
    }
    function eff() { var ls = L[cur]; return ls.exercises ? Object.assign({}, ls, ls.exercises[exI], { body: ls.exercises[exI].body || ls.body }) : ls; }
    function update() {
      var ls = eff(), ctx = context(); last = ctx;
      [].forEach.call($("tray").querySelectorAll(".tcard"), function (el) { el.classList.toggle("placed", placed.indexOf(+el.getAttribute("data-i")) >= 0); });
      var kind = kindFn(ctx.all), node = function (t) { return { id: T.termKey(t), label: termText(t, PF), kind: kind(t) }; };
      var sp = cfg.splitBox && !ls.noTbox; if (cfg.splitBox) document.querySelector(".gpane.tb").style.display = sp ? "" : "none";
      var isT = sp ? isTbox : function () { return false; };
      if (sp) {
        var mkT = function (t) { return { s: node(t.s), p: { label: termText(t.p, PF) }, o: node(t.o), inf: t.inf, box: isT(t) ? "t" : "a" }; };
        GT.render(ctx.all.filter(isT).map(mkT), false, ctx.all.length ? "No rules yet" : "\u00a0");
        G.render(ctx.all.filter(function (t) { return !isT(t); }).map(mkT), false, ctx.all.length ? "No facts yet" : "\u00a0");
      } else
      G.render(ctx.all.map(function (t) { return { s: node(t.s), p: { label: termText(t.p, PF) }, o: node(t.o), inf: t.inf, box: cfg.splitBox ? "a" : undefined }; }), false, "\u00a0");
      $("dropHint").style.display = ctx.all.length ? "none" : "";
      var lab = function (t) { return [termText(t.s, PF), termText(t.p, PF), termText(t.o, PF)]; }, used = {};
      ctx.all.forEach(function (t) { lab(t).join(" ").replace(/(^|[\s"])([A-Za-z][\w-]*):/g, function (m, a, p) { used[p] = 1; return m; }); });
      var pre = Object.keys(PF).filter(function (p) { return used[p]; }).map(function (p) { return "@prefix " + p + ": <" + PF[p] + "> ."; }), body = [];
      var mkBody = function (list) {
      if (ttlMode === "full") {
        list.forEach(function (t) { var h = E.highlight(lab(t).join(" ") + " .").replace(/\n$/, ""); body.push(t.inf ? '<span class="ttl-inf">' + h + '  <span class="t-cm"># inferred</span></span>' : h); });
      } else {
        var order = [], bySub = {};
        list.forEach(function (t) { var k = T.termKey(t.s); if (!bySub[k]) { bySub[k] = { s: termText(t.s, PF), a: [], i: [] }; order.push(k); } bySub[k][t.inf ? "i" : "a"].push(t); });
        var grp = function (ts) {
          var po = [], m = {}; ts.forEach(function (t) { var p = termText(t.p, PF); if (!m[p]) { m[p] = []; po.push(p); } m[p].push(termText(t.o, PF)); });
          return po.map(function (p) { return p + " " + m[p].join(" , "); });
        };
        order.forEach(function (k) {
          var g = bySub[k], blocks = [], A = grp(g.a), I = grp(g.i), lines = [];
          A.forEach(function (l, i) { lines.push({ t: l, inf: false }); }); I.forEach(function (l) { lines.push({ t: l, inf: true }); });
          lines.forEach(function (l, i) {
            var end = i === lines.length - 1 ? " ." : " ;", first = i === 0 ? g.s + " " : "    ";
            var h = E.highlight(first + l.t + end).replace(/\n$/, "");
            body.push(l.inf ? '<span class="ttl-inf">' + h + '  <span class="t-cm"># inferred</span></span>' : h);
          });
        });
      }
      };
      var cm = function (t) { return '<span class="t-cm"># ' + t + '</span>'; };
      if (sp) {
        var tl = ctx.all.filter(isT), al = ctx.all.filter(function (t) { return !isT(t); });
        if (tl.length) { body.push(cm("TBox: the rules (schema)")); mkBody(tl); }
        if (tl.length && al.length) body.push("");
        if (al.length) { body.push(cm("ABox: the facts (data)")); mkBody(al); }
      } else mkBody(ctx.all);
      $("ttlCount").textContent = ctx.all.length;
      $("ttlOut").innerHTML = ctx.all.length ? (pre.length ? E.highlight(pre.join("\n")).replace(/\n$/, "") + "\n\n" : "") + body.join("\n") : '<span class="t-cm"># The Turtle for the graph appears here.</span>';
      var inf = ctx.all.filter(function (t) { return t.inf; });
      $("infCount").textContent = inf.length;
      $("infList").innerHTML = !(ctx.mode.rdfs || ctx.mode.owl) ? '<p class="small" style="margin:0">Switch on <b>' + (cfg.noOwl ? 'RDFS' : cfg.noRdfs ? 'OWL' : 'RDFS</b> and/or <b>OWL') + '</b> above the graph to let the reasoner add facts.</p>' :
        inf.length ? inf.map(function (t) { return '<div class="inf-row"><div><code>' + esc(termText(t.s, PF) + " " + termText(t.p, PF) + " " + termText(t.o, PF)) + '</code>' + (t.because ? '<div class="because">because <code>' + t.because.map(esc).join('</code> and <code>') + '</code></div>' : "") + '</div><span class="rule">' + esc(RULES[t.rule] || t.rule || "") + '</span></div>'; }).join("") :
          '<p class="small" style="margin:0">Nothing new follows from the cards on the graph yet.</p>';
      if (ls.goals) {
        var done = 0;
        $("goalList").innerHTML = ls.goals.map(function (g) { var ok = !!g[1](ctx); if (ok) done++; return '<li class="' + (ok ? "ok" : "todo") + '">' + g[0] + "</li>"; }).join("");
        $("goalBadge").textContent = done + " / " + ls.goals.length; $("goalBadge").className = "badge" + (done === ls.goals.length ? " ok" : "");
        if (L[cur].exercises && done === ls.goals.length) { solved[cur + ":" + exI] = 1; exBar(); }
      }
      if (ls.extra) ls.extra(ctx, $("extra"), PF);
    }
    var foldFor = -1;
    function fold(hide) {
      $("lsBody").hidden = hide; $("lsFold").setAttribute("aria-expanded", String(!hide)); $("lsFold").textContent = hide ? "Show explanation" : "Hide explanation";
    }
    $("lsFold").onclick = function () { fold(!$("lsBody").hidden); };
    function exBar() {
      var ls = L[cur], on = !!ls.exercises; $("exBar").hidden = !on; if (!on) return;
      $("exDots").innerHTML = "";
      ls.exercises.forEach(function (x, k) {
        var d = document.createElement("button"); d.className = "mq-dot" + (k === exI ? " cur" : "") + (solved[cur + ":" + k] ? " ok first" : ""); d.textContent = k + 1; d.title = x.name; d.onclick = function () { load(cur, k); }; $("exDots").appendChild(d);
      });
      var n = Object.keys(solved).filter(function (k) { return k.indexOf(cur + ":") === 0; }).length;
      $("exCur").innerHTML = "<b>Exercise " + (exI + 1) + " of " + ls.exercises.length + ":</b> " + esc(ls.exercises[exI].name) + ' <span class="dim">· solved ' + n + " / " + ls.exercises.length + "</span>" +
        (exI < ls.exercises.length - 1 ? ' <button class="btn ghost" id="exNext">Next exercise →</button>' : "");
      if ($("exNext")) $("exNext").onclick = function () { load(cur, exI + 1); };
    }
    function load(i, k) {
      if (i !== cur || k === undefined) { if (i !== cur) exI = 0; }
      cur = i; if (k !== undefined) exI = k; var ls = eff(); placed = [];
      [].forEach.call($("lessonNav").children, function (b, j) { b.classList.toggle("on", j === i); });
      if (foldFor !== i) { fold(false); foldFor = i; } $("lsNum").textContent = i + 1; $("lsTitle").textContent = L[i].title; $("lsBody").innerHTML = ls.body + (root.Refs && ls.ref ? Refs.html(ls.ref) : "");
      $("lab").classList.toggle("solo", !!ls.solo);
    if (ls.solo) { $("goalBox").hidden = true; $("hintText").hidden = true; exBar(); return; }
    $("goalBox").hidden = !ls.task; $("taskText").innerHTML = ls.task || ""; $("hintText").hidden = true; $("hintBtn").style.display = ls.hint ? "" : "none"; $("solBtn").style.display = ls.show ? "" : "none";
      parsed = parseCards(ls);
      $("tray").innerHTML = "";
      if (cfg.splitBox && !ls.noTbox) {
        var TB = TBP;
        var mk = function (cls, title, note) { var d = document.createElement("div"); d.className = "boxgrp " + cls; d.innerHTML = '<div class="boxgrp-h"><b>' + title + '</b><span>' + note + '</span></div><div class="boxgrp-b"></div>'; return d; };
        var tb = mk("tb", "TBox", "the rules (schema)"), ab = mk("ab", "ABox", "the facts (data)"), nt = 0, na = 0;
        parsed.forEach(function (c, kk) { var isT = isTbox(c.triples[0]); (isT ? tb : ab).lastChild.appendChild(cardEl(c, kk)); if (isT) nt++; else na++; });
        if (nt) $("tray").appendChild(tb); if (na) $("tray").appendChild(ab);
      } else parsed.forEach(function (c, kk) { $("tray").appendChild(cardEl(c, kk)); });
      $("swRdfs").checked = !!ls.rdfsOn; $("swOwl").checked = !!ls.owlOn;
      $("swBox").style.display = ls.switches ? "" : "none"; $("infCard").style.display = ls.switches ? "" : "none";
      $("extraCard").hidden = !ls.extra; if (!ls.extra) $("extra").innerHTML = "";
      if (ls.initial) placed = ls.initial.slice();
      $("svg-body").innerHTML = ""; G = Graph.create($("svg-body")); if (cfg.splitBox) { $("svg-t").innerHTML = ""; GT = Graph.create($("svg-t")); }
      exBar(); update();
    }
    $("hintBtn").onclick = function () { var h = $("hintText"); h.innerHTML = eff().hint; h.hidden = !h.hidden; };
    $("solBtn").onclick = function () { var e = eff(); placed = e.show.slice(); if (e.showSwitches) { $("swRdfs").checked = !!e.showSwitches.rdfs; $("swOwl").checked = !!e.showSwitches.owl; } update(); };
    var nav = $("lessonNav");
    L.forEach(function (l, i) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = (i + 1) + " · " + l.short; b.onclick = function () { load(i); }; nav.appendChild(b); });
    load(0);
  }
  root.BG = { start: start };
})(window);
