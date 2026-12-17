(function () {
  var T = Turtle, $ = function (id) { return document.getElementById(id); };
  var NS = {
    ex: "http://example.org/", rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#", rdfs: "http://www.w3.org/2000/01/rdf-schema#",
    owl: "http://www.w3.org/2002/07/owl#",
    dbr: "http://dbpedia.org/resource/", dbo: "http://dbpedia.org/ontology/", wd: "http://www.wikidata.org/entity/"
  };
  var TYPE = NS.rdf + "type", SAME = NS.owl + "sameAs", INV = NS.owl + "inverseOf",
      SYM = NS.owl + "SymmetricProperty", TRN = NS.owl + "TransitiveProperty";
  function hdr(extra) { return ["ex", "rdf", "rdfs", "owl"].concat(extra || []).map(function (p) { return "@prefix " + p + ": <" + NS[p] + "> ."; }).join("\n") + "\n\n"; }

  var RULES = [
    { id: "same", pfx: ["dbr", "dbo", "wd"], demo: "dbr:Bangkok owl:sameAs wd:Q1861 .\ndbr:Bangkok dbo:country dbr:Thailand .\n", name: "owl:sameAs", rule: "eq-sym · eq-trans · eq-rep", eq: [
      "(<i>x</i> owl:sameAs <i>y</i>) <b>⇒</b> (<i>y</i> owl:sameAs <i>x</i>)",
      "(<i>x</i> owl:sameAs <i>y</i>) <b>AND</b> (<i>y</i> owl:sameAs <i>z</i>) <b>⇒</b> (<i>x</i> owl:sameAs <i>z</i>)",
      "(<i>x</i> owl:sameAs <i>y</i>) <b>AND</b> (<i>x</i> <i>p</i> <i>o</i>) <b>⇒</b> (<i>y</i> <i>p</i> <i>o</i>)",
      "(<i>x</i> owl:sameAs <i>y</i>) <b>AND</b> (<i>s</i> <i>p</i> <i>x</i>) <b>⇒</b> (<i>s</i> <i>p</i> <i>y</i>)"] },
    { id: "inv", pfx: [], demo: "ex:parentOf owl:inverseOf ex:childOf .\nex:Alice ex:parentOf ex:Bob .\n", name: "owl:inverseOf", rule: "prp-inv", eq: [
      "(<i>p</i> owl:inverseOf <i>q</i>) <b>AND</b> (<i>x</i> <i>p</i> <i>y</i>) <b>⇒</b> (<i>y</i> <i>q</i> <i>x</i>)",
      "(<i>p</i> owl:inverseOf <i>q</i>) <b>AND</b> (<i>x</i> <i>q</i> <i>y</i>) <b>⇒</b> (<i>y</i> <i>p</i> <i>x</i>)"] },
    { id: "sym", pfx: [], demo: "ex:friendOf a owl:SymmetricProperty .\nex:Alice ex:friendOf ex:Bob .\n", name: "owl:SymmetricProperty", rule: "prp-symp", eq: [
      "(<i>p</i> a owl:SymmetricProperty) <b>AND</b> (<i>x</i> <i>p</i> <i>y</i>) <b>⇒</b> (<i>y</i> <i>p</i> <i>x</i>)"] },
    { id: "trn", pfx: [], demo: "ex:locatedIn a owl:TransitiveProperty .\nex:Silom ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\n", name: "owl:TransitiveProperty", rule: "prp-trp", eq: [
      "(<i>p</i> a owl:TransitiveProperty) <b>AND</b> (<i>x</i> <i>p</i> <i>y</i>) <b>AND</b> (<i>y</i> <i>p</i> <i>z</i>) <b>⇒</b> (<i>x</i> <i>p</i> <i>z</i>)"] }
  ];
  var enabled = {};

  var LESSONS = [
    { title: "owl:sameAs", short: "sameAs", ref: ["owlPrimer", "owlRL"], pfx: ["dbr", "dbo", "wd"],
      body: "<p>Different datasets give the same real-world thing <b>different IRIs</b>. <code>x owl:sameAs y</code> says both IRIs name <i>one and the same</i> thing, so every fact about one is a fact about the other.</p><p>Below, DBpedia knows Bangkok's country and Wikidata knows its English label. Link the two identifiers and see the facts <b>merge</b>. sameAs is also symmetric and transitive.</p>",
      start: 'dbr:Bangkok dbo:country dbr:Thailand .\nwd:Q1861 rdfs:label "Bangkok"@en .\n',
      goals: [["wd:Q1861 owl:sameAs dbr:Bangkok", "inferred"], ["wd:Q1861 dbo:country dbr:Thailand", "inferred"], ['dbr:Bangkok rdfs:label "Bangkok"@en', "inferred"]],
      solution: 'dbr:Bangkok dbo:country dbr:Thailand .\nwd:Q1861 rdfs:label "Bangkok"@en .\ndbr:Bangkok owl:sameAs wd:Q1861 .\n',
      hint: "Add one triple: <code>dbr:Bangkok owl:sameAs wd:Q1861 .</code> Then try a third name, e.g. <code>ex:Krungthep owl:sameAs wd:Q1861 .</code>, and watch transitivity link all three." },
    { title: "owl:inverseOf", short: "inverseOf", ref: ["owlPrimer", "owlRL"], pfx: [],
      body: "<p><code>p owl:inverseOf q</code> says the two properties are the same relation read in <b>opposite directions</b>: if <i>x p y</i> then <i>y q x</i>, and vice versa.</p><p>You only need to store the relation once. Assert <i>Alice parentOf Bob</i> and <i>Carol childOf Alice</i>, and get the other direction for free.</p>",
      start: "ex:parentOf owl:inverseOf ex:childOf .\n",
      goals: [["ex:Bob ex:childOf ex:Alice", "inferred"], ["ex:Alice ex:parentOf ex:Carol", "inferred"]],
      solution: "ex:parentOf owl:inverseOf ex:childOf .\nex:Alice ex:parentOf ex:Bob .\nex:Carol ex:childOf ex:Alice .\n",
      hint: "Write <code>ex:Alice ex:parentOf ex:Bob .</code> and <code>ex:Carol ex:childOf ex:Alice .</code> Note that inverseOf works in both directions." },
    { title: "Symmetric property", short: "Symmetric", ref: ["owlPrimer","owlRL"], pfx: [],
      body: "<p>A property is <b>symmetric</b> when <i>x p y</i> always means <i>y p x</i>. Declare it with <code>p a owl:SymmetricProperty</code>.</p><p>Friendship is a good example. Assert each friendship once and get the reverse direction for free.</p><p><i>Careful:</i> symmetric does not mean transitive. Alice friendOf Bob and Bob friendOf Carol does <b>not</b> make Alice a friend of Carol.</p>",
      start: "ex:friendOf a owl:SymmetricProperty .\n",
      goals: [["ex:Bob ex:friendOf ex:Alice", "inferred"], ["ex:Carol ex:friendOf ex:Bob", "inferred"]],
      solution: "ex:friendOf a owl:SymmetricProperty .\nex:Alice ex:friendOf ex:Bob .\nex:Bob ex:friendOf ex:Carol .\n",
      hint: "Write <code>ex:Alice ex:friendOf ex:Bob .</code> and <code>ex:Bob ex:friendOf ex:Carol .</code> Then check that Alice and Carol are <i>not</i> linked." },
    { title: "Transitive property", short: "Transitive", ref: ["owlPrimer","owlRL"], pfx: [],
      body: "<p>A property is <b>transitive</b> when <i>x p y</i> and <i>y p z</i> always give <i>x p z</i>. Declare it with <code>p a owl:TransitiveProperty</code>.</p><p><i>Located in</i> is transitive: if Silom is in Bangkok and Bangkok is in Thailand, then Silom is in Thailand. One link of the chain is already there. Add <b>Bangkok → Thailand</b> and <b>Thailand → Asia</b> and see the shortcuts appear.</p>",
      start: "ex:locatedIn a owl:TransitiveProperty .\n\nex:Silom ex:locatedIn ex:Bangkok .\n",
      goals: [["ex:Silom ex:locatedIn ex:Thailand", "inferred"], ["ex:Bangkok ex:locatedIn ex:Asia", "inferred"], ["ex:Silom ex:locatedIn ex:Asia", "inferred"]],
      solution: "ex:locatedIn a owl:TransitiveProperty .\n\nex:Silom ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Thailand ex:locatedIn ex:Asia .\n",
      hint: "Add <code>ex:Bangkok ex:locatedIn ex:Thailand .</code> and <code>ex:Thailand ex:locatedIn ex:Asia .</code> Each new link at the end of the chain triggers more inferences." },
    { title: "Putting it together", short: "Together", ref: ["owlPrimer","owlRL"], pfx: [],
      body: "<p>Rules <b>chain</b>: one inference can feed another. Here a family vocabulary says:</p><ul><li><code>ex:hasAncestor</code> is transitive</li><li><code>ex:hasDescendant</code> is the inverse of <code>ex:hasAncestor</code></li></ul><p>Assert just <b>Carol hasAncestor Bob</b> and <b>Bob hasAncestor Alice</b>. The reasoner first infers Carol's ancestor Alice (transitive), then flips <i>every</i> ancestor link, including the inferred one, into a descendant link (inverse).</p>",
      start: "ex:hasAncestor a owl:TransitiveProperty .\nex:hasDescendant owl:inverseOf ex:hasAncestor .\n",
      goals: [["ex:Carol ex:hasAncestor ex:Alice", "inferred"], ["ex:Bob ex:hasDescendant ex:Carol", "inferred"], ["ex:Alice ex:hasDescendant ex:Carol", "inferred"]],
      solution: "ex:hasAncestor a owl:TransitiveProperty .\nex:hasDescendant owl:inverseOf ex:hasAncestor .\n\nex:Carol ex:hasAncestor ex:Bob .\nex:Bob ex:hasAncestor ex:Alice .\n",
      hint: "Write <code>ex:Carol ex:hasAncestor ex:Bob .</code> and <code>ex:Bob ex:hasAncestor ex:Alice .</code> Untick the transitive rule and notice that <code>Alice hasDescendant Carol</code> disappears." },
    { title: "Sandbox", short: "Sandbox", ref: ["owlPrimer","owlRL"], pfx: [], sandbox: true,
      body: "<p>Experiment. Add more people, declare other properties symmetric or transitive, or link two names with <code>owl:sameAs</code>. Switch rules off to see what each one contributes.</p>",
      start: "ex:friendOf a owl:SymmetricProperty .\nex:hasAncestor a owl:TransitiveProperty .\n\nex:Alice ex:friendOf ex:Bob .\nex:Alice ex:hasAncestor ex:Dave .\nex:Dave ex:hasAncestor ex:Erin .\nex:Alice owl:sameAs ex:Alicia .\n", goals: [] }
  ];

  /* ---------- reasoner ---------- */
  function lbl(t, pf) { return T.termLabel(t, pf, false); }
  function infer(asserted, pf) {
    var all = [], keys = {};
    asserted.forEach(function (t) { var k = T.tripleKey(t); if (keys[k]) return; keys[k] = 1; all.push({ s: t.s, p: t.p, o: t.o, inf: false, key: k }); });
    function name(t) { return lbl(t.s, pf) + " " + lbl(t.p, pf) + " " + lbl(t.o, pf); }
    function add(s, p, o, rule, because) {
      if (s.k === "lit") return false;
      if (p === SAME && T.termKey(s) === T.termKey(o)) return false;
      var tr = { s: s, p: { k: "iri", v: p }, o: o }, k = T.tripleKey(tr);
      if (keys[k]) return false;
      keys[k] = 1; tr.inf = true; tr.key = k; tr.rule = rule; tr.because = because; all.push(tr); return true;
    }
    var tk = T.termKey, changed = true, guard = 0;
    while (changed && guard++ < 40 && all.length < 400) {
      changed = false;
      var snap = all.slice();
      var by = function (p) { return snap.filter(function (t) { return t.p.v === p; }); };
      var C = function (v) { changed = v || changed; };
      if (enabled.same) {
        var sa = by(SAME).filter(function (a) { return a.o.k !== "lit"; });
        sa.forEach(function (a) { C(add(a.o, SAME, a.s, "eq-sym", [name(a)])); });
        sa.forEach(function (a) { sa.forEach(function (b) { if (tk(a.o) === tk(b.s)) C(add(a.s, SAME, b.o, "eq-trans", [name(a), name(b)])); }); });
        sa.forEach(function (a) { snap.forEach(function (t) {
          if (t.p.v === SAME) return;
          if (tk(t.s) === tk(a.s)) C(add(a.o, t.p.v, t.o, "eq-rep-s", [name(a), name(t)]));
          if (tk(t.o) === tk(a.s)) C(add(t.s, t.p.v, a.o, "eq-rep-o", [name(a), name(t)]));
        }); });
      }
      if (enabled.inv) by(INV).forEach(function (a) { if (a.o.k !== "iri") return; snap.forEach(function (t) {
        if (t.p.v === a.s.v) C(add(t.o, a.o.v, t.s, "prp-inv1", [name(a), name(t)]));
        if (t.p.v === a.o.v) C(add(t.o, a.s.v, t.s, "prp-inv2", [name(a), name(t)]));
      }); });
      var decl = function (cls) { return by(TYPE).filter(function (t) { return t.o.v === cls && t.s.k === "iri"; }); };
      if (enabled.sym) decl(SYM).forEach(function (d) { snap.forEach(function (t) { if (t.p.v === d.s.v) C(add(t.o, d.s.v, t.s, "prp-symp", [name(d), name(t)])); }); });
      if (enabled.trn) decl(TRN).forEach(function (d) {
        var ts = snap.filter(function (t) { return t.p.v === d.s.v; });
        ts.forEach(function (a) { ts.forEach(function (b) { if (tk(a.o) === tk(b.s)) C(add(a.s, d.s.v, b.o, "prp-trp", [name(d), name(a), name(b)])); }); });
      });
    }
    return all;
  }

  var OWLPROPS = {}; OWLPROPS[SYM] = OWLPROPS[TRN] = OWLPROPS[NS.owl + "ObjectProperty"] = OWLPROPS[NS.rdf + "Property"] = 1;
  function isT(t) { return t.p.v === INV || (t.p.v === TYPE && t.o.k === "iri" && !!OWLPROPS[t.o.v]); }
  var view = "all", cur = 0, lastParse = null, lastPrev = null, goalItems = [];

  /* ---------- UI ---------- */
  var ttl = $("ttl"), statusEl = $("status"), ed, nav = $("lessonNav");
  LESSONS.forEach(function (ls, i) {
    var b = document.createElement("button"); b.textContent = (i + 1) + " · " + ls.short; b.setAttribute("role", "tab");
    b.onclick = function () { load(i); }; nav.appendChild(b);
  });
  var rulesEl = $("rules");
  RULES.forEach(function (r) {
    enabled[r.id] = true;
    var l = document.createElement("div"); l.className = "rule"; l.tabIndex = 0;
    l.innerHTML = '<span class="go">EXAMPLE ▸</span><label class="on-off"><input type="checkbox" checked data-r="' + r.id + '"> rule on</label><b>' + r.name + '</b> <span class="dim">(' + r.rule + ")</span>" + r.eq.map(function (e) { return '<span class="eq">' + e + "</span>"; }).join("");
    l.querySelector("input").onchange = function (e) { enabled[r.id] = e.target.checked; run(); };
    l.querySelector("label").onclick = function (e) { e.stopPropagation(); };
    var openDemo = function () { demo(r); };
    l.onclick = openDemo; l.onkeydown = function (e) { if (e.key === "Enter") openDemo(); };
    rulesEl.appendChild(l);
  });
  $("infOn").onchange = run;
  function setView(v) { view = v; [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x.getAttribute("data-v") === v); }); }
  [].forEach.call($("viewSeg").children, function (b) { b.onclick = function () { setView(b.getAttribute("data-v")); run(); }; });

  function load(i) {
    cur = i; var ls = LESSONS[i], H = hdr(ls.pfx);
    [].forEach.call(nav.children, function (b, j) { b.classList.toggle("on", j === i); });
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = ls.title; $("lsBody").innerHTML = ls.body + Refs.html(ls.ref); $("hdrPage").textContent = ls.title;
    $("hintText").hidden = true; $("goalBox").hidden = !ls.goals.length; $("hintBtn").style.display = ls.hint ? "" : "none"; $("solBtn").style.display = ls.solution ? "" : "none";
    RULES.forEach(function (r) { enabled[r.id] = true; }); [].forEach.call(rulesEl.querySelectorAll("input"), function (x) { x.checked = true; });
    $("infOn").checked = true; setView("all");
    ttl.value = H + ls.start;
    var ul = $("goalList"); ul.innerHTML = ""; goalItems = [];
    ls.goals.forEach(function (g) {
      var parsed = T.parse(H + g[0] + " .").triples[0];
      var li = document.createElement("li"); li.innerHTML = '<span class="ck">✓</span><code></code>';
      li.lastChild.textContent = g[0] + "   (" + g[1] + ")"; ul.appendChild(li);
      goalItems.push({ key: T.tripleKey(parsed), mode: g[1], el: li });
    });
    lastPrev = null; run();
  }
  $("resetBtn").onclick = function () { load(cur); };
  $("hintBtn").onclick = function () { var h = $("hintText"); h.innerHTML = LESSONS[cur].hint; h.hidden = !h.hidden; };
  $("solBtn").onclick = function () { ttl.value = hdr(LESSONS[cur].pfx) + LESSONS[cur].solution; run(); };
  $("relayout").onclick = function () { Graph.relayout(); };

  function kinds(all) {
    var cls = {}, prop = {};
    all.forEach(function (t) {
      if (t.p.v === TYPE && t.o.k === "iri") { if (OWLPROPS[t.o.v]) prop[T.termKey(t.s)] = 1; else cls[T.termKey(t.o)] = 1; }
      if (t.p.v === INV) { prop[T.termKey(t.s)] = 1; prop[T.termKey(t.o)] = 1; }
    });
    return function (t) { if (t.k === "lit") return "lit"; if (t.k === "bn") return "bn"; var k = T.termKey(t); return cls[k] ? "cls" : prop[k] ? "prop" : "res"; };
  }

  function run() {
    var src = ttl.value, res;
    try { res = T.parse(src); } catch (e) {
      statusEl.className = "status err"; statusEl.textContent = "Line " + e.line + ": " + e.message + (lastParse ? "  (showing the last valid graph)" : ""); ed.err(e); return;
    }
    ed.ok(); lastParse = res;
    var pf = res.prefixes, showInf = $("infOn").checked;
    var all = infer(res.triples, pf); if (!showInf) all = all.filter(function (t) { return !t.inf; });
    all.forEach(function (t) { t.box = isT(t) ? "t" : "a"; });
    var nInf = all.filter(function (t) { return t.inf; }).length, nT = all.filter(function (t) { return t.box === "t"; }).length;
    $("nAll").textContent = " " + all.length; $("nT").textContent = " " + nT; $("nA").textContent = " " + (all.length - nT);
    statusEl.className = "status ok";
    statusEl.textContent = "✓ Valid Turtle · " + (all.length - nInf) + " asserted" + (showInf ? " + " + nInf + " inferred" : "");
    Graph.render(graphOf(all, pf).filter(function (t) { return view === "all" || t.box === view; }));
    var tb = document.querySelector("#infTbl tbody"); tb.innerHTML = "";
    var seen = lastPrev || {}, cur2 = {};
    all.filter(function (t) { return t.inf; }).forEach(function (t) {
      cur2[t.key] = 1; var row = tb.insertRow(); if (lastPrev && !seen[t.key]) row.className = "new";
      row.insertCell().textContent = lbl(t.s, pf) + " " + lbl(t.p, pf) + " " + lbl(t.o, pf);
      var rc = row.insertCell(); rc.className = "rl"; rc.textContent = t.rule;
      var wc = row.insertCell(); wc.className = "why"; wc.innerHTML = t.because.map(function (b) { return "<div>" + b.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</div>"; }).join("");
    });
    if (!nInf) { var r = tb.insertRow(), c = r.insertCell(); c.colSpan = 3; c.className = "why"; c.textContent = showInf ? "Nothing inferred yet." : "Inference is switched off."; }
    lastPrev = cur2; $("infCount").textContent = nInf;
    if (goalItems.length) {
      var byKey = {}; all.forEach(function (t) { byKey[t.key] = t; }); var done = 0;
      goalItems.forEach(function (g) {
        var t = byKey[g.key], ok = !!t && (g.mode === "inferred" ? t.inf : g.mode === "asserted" ? !t.inf : true);
        g.el.classList.toggle("ok", ok); if (ok) done++;
      });
      var b = $("goalStatus"); b.textContent = done === goalItems.length ? "Complete ✓" : done + " / " + goalItems.length; b.classList.toggle("ok", done === goalItems.length);
    }
  }
  function graphOf(all, pf) {
    var kind = kinds(all), node = function (t) { return { id: T.termKey(t), label: lbl(t, pf), kind: kind(t) }; };
    return all.map(function (t) { return { s: node(t.s), p: { label: lbl(t.p, pf) }, o: node(t.o), inf: t.inf, box: t.box }; });
  }
  function demo(r) {
    var H = hdr(r.pfx);
    RuleDemo.open({
      title: r.name + " example", eq: r.eq, ttl: r.demo, header: H,
      compute: function (src) {
        var save = enabled, en = {}; en[r.id] = true; enabled = en;
        try {
          var res = T.parse(src), all = infer(res.triples, res.prefixes); all.forEach(function (t) { t.box = isT(t) ? "t" : "a"; });
          var txt = function (t) { return lbl(t.s, res.prefixes) + " " + lbl(t.p, res.prefixes) + " " + lbl(t.o, res.prefixes); };
          var asserted = function (box) { return all.filter(function (t) { return !t.inf && t.box === box; }).map(function (t) { return { text: txt(t) }; }); };
          return { graph: graphOf(all, res.prefixes), tbox: asserted("t"), abox: asserted("a"), inferred: all.filter(function (t) { return t.inf; }).map(function (t) { return { text: txt(t), rule: t.rule }; }) };
        } finally { enabled = save; }
      },
      load: function (t) { RULES.forEach(function (x) { enabled[x.id] = true; }); [].forEach.call(rulesEl.querySelectorAll("input"), function (x) { x.checked = true; }); $("infOn").checked = true; setView("all"); ttl.value = H + t; run(); }
    });
  }
  var timer;
  ed = Editor.attach(ttl, $("hl"), function (now) { clearTimeout(timer); timer = setTimeout(run, now ? 0 : 250); });
  Graph.init($("svg-body"));
  load(0);
})();
