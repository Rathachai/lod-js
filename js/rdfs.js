(function () {
  var T = Turtle, $ = function (id) { return document.getElementById(id); };
  var NS = { ex: "http://example.org/", foaf: "http://xmlns.com/foaf/0.1/", rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#", rdfs: "http://www.w3.org/2000/01/rdf-schema#", xsd: "http://www.w3.org/2001/XMLSchema#" };
  var TYPE = NS.rdf + "type", SUBC = NS.rdfs + "subClassOf", SUBP = NS.rdfs + "subPropertyOf", DOM = NS.rdfs + "domain", RNG = NS.rdfs + "range";
  var HDR = "@prefix ex: <" + NS.ex + "> .\n@prefix foaf: <" + NS.foaf + "> .\n@prefix rdf: <" + NS.rdf + "> .\n@prefix rdfs: <" + NS.rdfs + "> .\n\n";

  var RULES = [
    { id: "domain", demo: "ex:teaches rdfs:domain ex:Teacher .\nex:Bob ex:teaches ex:CS101 .\n", name: "rdfs:domain", rule: "rdfs2", eq: "(<i>p</i> rdfs:domain <i>C</i>) <b>AND</b> (<i>x</i> <i>p</i> <i>y</i>) <b>⇒</b> (<i>x</i> a <i>C</i>)" },
    { id: "range", demo: "ex:teaches rdfs:range ex:Course .\nex:Bob ex:teaches ex:CS101 .\n", name: "rdfs:range", rule: "rdfs3", eq: "(<i>p</i> rdfs:range <i>C</i>) <b>AND</b> (<i>x</i> <i>p</i> <i>y</i>) <b>⇒</b> (<i>y</i> a <i>C</i>)" },
    { id: "subclass", demo: "ex:Student rdfs:subClassOf ex:Person .\nex:Alice a ex:Student .\n", name: "rdfs:subClassOf", rule: "rdfs9 / rdfs11", eq: "(<i>C1</i> rdfs:subClassOf <i>C2</i>) <b>AND</b> (<i>x</i> a <i>C1</i>) <b>⇒</b> (<i>x</i> a <i>C2</i>)" },
    { id: "subprop", demo: "ex:supervises rdfs:subPropertyOf foaf:knows .\nex:Alice ex:supervises ex:Bob .\n", name: "rdfs:subPropertyOf", rule: "rdfs7 / rdfs5", eq: "(<i>p1</i> rdfs:subPropertyOf <i>p2</i>) <b>AND</b> (<i>x</i> <i>p1</i> <i>y</i>) <b>⇒</b> (<i>x</i> <i>p2</i> <i>y</i>)" }
  ];
  var enabled = { domain: true, range: true, subclass: true, subprop: true };

  /* ---------- lessons ---------- */
  var LESSONS = [
    { title: "TBox and ABox", short: "TBox / ABox", ref: ["rdfs", "semantics"],
      body: "<p>An RDFS knowledge base has two layers:</p><div class=\"boxes\"><div class=\"t\"><b>TBox · terminology</b>The schema: classes and properties and how they relate. Uses <code>rdfs:subClassOf</code>, <code>rdfs:subPropertyOf</code>, <code>rdfs:domain</code>, <code>rdfs:range</code>. Blue arrows.</div><div class=\"a\"><b>ABox · assertions</b>The data: facts about individuals, such as <code>ex:Alice a ex:Student</code> or <code>ex:Alice foaf:knows ex:Bob</code>. Grey arrows.</div></div><p>The reasoner uses the TBox as rules for the ABox. Write one of each: a TBox triple saying students are people, an ABox triple saying Alice is a Student, and see <code>Alice a Person</code> appear. Use the <b>TBox / ABox</b> buttons above the graph to look at one layer at a time.</p>",
      start: "", goals: [["ex:Student rdfs:subClassOf ex:Person", "asserted"], ["ex:Alice a ex:Student", "asserted"], ["ex:Alice a ex:Person", "inferred"]],
      solution: "ex:Student rdfs:subClassOf ex:Person .\nex:Alice a ex:Student .\n", hint: "TBox: <code>ex:Student rdfs:subClassOf ex:Person .</code> ABox: <code>ex:Alice a ex:Student .</code>" },
    { title: "Types (rdf:type)", short: "type", ref: ["rdfsType"],
      body: "<p><code>rdf:type</code>, written <code>a</code> in Turtle, says <i>which class</i> a thing belongs to. It is the only way RDFS talks about membership.</p><p>You always <b>assert</b> types yourself here: nothing can be inferred yet. Declare that Alice is a Student and Bob is a Student.</p>",
      start: "", goals: [["ex:Alice a ex:Student", "asserted"], ["ex:Bob a ex:Student", "asserted"]],
      solution: "ex:Alice a ex:Student .\nex:Bob a ex:Student .\n", hint: "Write <code>ex:Alice a ex:Student .</code> then the same for Bob. Notice <code>ex:Student</code> becomes a class node (black)." },
    { title: "subClassOf", short: "subClassOf", ref: ["rdfsSub"],
      body: "<p><code>C rdfs:subClassOf D</code> means every <b>C</b> is also a <b>D</b>. So if x is a C, the reasoner concludes x is a D too (and the chain is transitive).</p><p>Below, students are people. Add <code>ex:GradStudent</code> as a subclass of <code>ex:Student</code>, and say Bob is a GradStudent. Bob must then be <i>inferred</i> to be a Student and a Person.</p>",
      start: "ex:Student rdfs:subClassOf ex:Person .\nex:Alice a ex:Student .\n",
      goals: [["ex:Alice a ex:Person", "inferred"], ["ex:Bob a ex:GradStudent", "asserted"], ["ex:Bob a ex:Student", "inferred"], ["ex:Bob a ex:Person", "inferred"]],
      solution: "ex:Student rdfs:subClassOf ex:Person .\nex:GradStudent rdfs:subClassOf ex:Student .\nex:Alice a ex:Student .\nex:Bob a ex:GradStudent .\n",
      hint: "Add <code>ex:GradStudent rdfs:subClassOf ex:Student .</code> and <code>ex:Bob a ex:GradStudent .</code>. Try unticking the subClassOf rule to see what disappears." },
    { title: "domain", short: "domain", ref: ["rdfsDom"],
      body: "<p><code>p rdfs:domain C</code> says: <b>anything that uses p as a predicate is a C</b>. The <i>subject</i> of the triple gets the type.</p><p>It does not check anything, it <i>concludes</i>. Write a single fact that makes Bob a <code>ex:Teacher</code> without ever typing that he is one.</p>",
      start: "ex:teaches rdfs:domain ex:Teacher .\n", goals: [["ex:Bob a ex:Teacher", "inferred"]],
      solution: "ex:teaches rdfs:domain ex:Teacher .\nex:Bob ex:teaches ex:CS101 .\n", hint: "Use <code>ex:teaches</code> with Bob as the <i>subject</i>: <code>ex:Bob ex:teaches ex:CS101 .</code>" },
    { title: "range", short: "range", ref: ["rdfsRng"],
      body: "<p><code>p rdfs:range C</code> says: <b>whatever is the value of p is a C</b>. The <i>object</i> of the triple gets the type.</p><p>Make <code>ex:CS101</code> a <code>ex:Course</code> through one fact. (Ranges apply to things, not to literal text values.)</p>",
      start: "ex:teaches rdfs:range ex:Course .\n", goals: [["ex:CS101 a ex:Course", "inferred"]],
      solution: "ex:teaches rdfs:range ex:Course .\nex:Bob ex:teaches ex:CS101 .\n", hint: "Put CS101 in the <i>object</i> position: <code>ex:Bob ex:teaches ex:CS101 .</code>" },
    { title: "subPropertyOf", short: "subPropertyOf", ref: ["rdfsSubP"],
      body: "<p><code>p rdfs:subPropertyOf q</code> means whenever <b>p</b> holds, <b>q</b> holds too. The reasoner copies the triple under the broader predicate.</p><p><i>Supervising</i> someone implies <i>knowing</i> them. Assert only that Alice supervises Bob, and get <code>Alice knows Bob</code> inferred.</p>",
      start: "ex:supervises rdfs:subPropertyOf foaf:knows .\n", goals: [["ex:Alice foaf:knows ex:Bob", "inferred"]],
      solution: "ex:supervises rdfs:subPropertyOf foaf:knows .\nex:Alice ex:supervises ex:Bob .\n", hint: "Write <code>ex:Alice ex:supervises ex:Bob .</code>. Never write <code>foaf:knows</code> yourself." },
    { title: "All together", short: "Together", ref: ["rdfs", "semantics"],
      body: "<p>Rules <b>chain</b>: one inference can trigger another. Here supervising has a domain and range, supervising is a kind of knowing, and Professor is a kind of Person.</p><p>With a single asserted fact about Carol and Dave, aim for <b>four</b> inferred facts: Carol is a Professor, a Person, Dave is a Student, and Carol knows Dave.</p>",
      start: "ex:supervises rdfs:subPropertyOf foaf:knows .\nex:supervises rdfs:domain ex:Professor .\nex:supervises rdfs:range ex:Student .\nex:Professor rdfs:subClassOf ex:Person .\n",
      goals: [["ex:Carol a ex:Professor", "inferred"], ["ex:Carol a ex:Person", "inferred"], ["ex:Dave a ex:Student", "inferred"], ["ex:Carol foaf:knows ex:Dave", "inferred"]],
      solution: "ex:supervises rdfs:subPropertyOf foaf:knows .\nex:supervises rdfs:domain ex:Professor .\nex:supervises rdfs:range ex:Student .\nex:Professor rdfs:subClassOf ex:Person .\nex:Carol ex:supervises ex:Dave .\n",
      hint: "One triple is enough: <code>ex:Carol ex:supervises ex:Dave .</code>. Domain gives Professor, which chains with subClassOf to Person." },
    { title: "Sandbox", short: "Sandbox", ref: ["rdfs", "semantics"], sandbox: true,
      body: "<p>Design your own mini ontology. Toggle rules on and off and compare the graph. Remember: RDFS only <i>adds</i> facts; it never reports contradictions.</p>",
      start: "ex:Cat rdfs:subClassOf ex:Animal .\nex:hasPet rdfs:domain ex:Person ;\n  rdfs:range ex:Animal .\nex:Alice ex:hasPet ex:Tom .\nex:Tom a ex:Cat .\n", goals: [] }
  ];
  var TBOX_P = {}; TBOX_P[SUBC] = TBOX_P[SUBP] = TBOX_P[DOM] = TBOX_P[RNG] = 1;
  function isT(t) { return !!TBOX_P[t.p.v] || (t.p.v === TYPE && t.o.k === "iri" && (t.o.v === NS.rdfs + "Class" || t.o.v === NS.rdf + "Property")); }
  var view = "all";
  function setView(v) { view = v; [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x.getAttribute("data-v") === v); }); }
  var cur = 0, lastParse = null, closure = [];

  /* ---------- reasoner ---------- */
  function lbl(t, pf) { return T.termLabel(t, pf, false); }
  function infer(asserted, pf) {
    var all = [], keys = {};
    asserted.forEach(function (t) {
      var k = T.tripleKey(t); if (keys[k]) return; keys[k] = 1;
      all.push({ s: t.s, p: t.p, o: t.o, inf: false, key: k });
    });
    function name(t) { return lbl(t.s, pf) + " " + lbl(t.p, pf) + " " + lbl(t.o, pf); }
    function add(s, p, o, rule, because) {
      var tr = { s: s, p: { k: "iri", v: p }, o: o }, k = T.tripleKey(tr);
      if (keys[k]) return false;
      keys[k] = 1; tr.inf = true; tr.key = k; tr.rule = rule; tr.because = because; all.push(tr); return true;
    }
    var changed = true, guard = 0;
    while (changed && guard++ < 30) {
      changed = false;
      var snap = all.slice();
      var by = function (p) { return snap.filter(function (t) { return t.p.v === p; }); };
      var sc = by(SUBC), sp = by(SUBP), ty = by(TYPE), dm = by(DOM), rg = by(RNG);
      if (enabled.subclass) {
        sc.forEach(function (a) { sc.forEach(function (b) {
          if (a.o.k !== "lit" && a.o.v === b.s.v && a.o.k === b.s.k) changed = add(a.s, SUBC, b.o, "rdfs11", [name(a), name(b)]) || changed; }); });
        sc.forEach(function (a) { ty.forEach(function (t) {
          if (t.o.k === "iri" && a.s.k === "iri" && t.o.v === a.s.v) changed = add(t.s, TYPE, a.o, "rdfs9", [name(a), name(t)]) || changed; }); });
      }
      if (enabled.subprop) {
        sp.forEach(function (a) { sp.forEach(function (b) {
          if (a.o.v === b.s.v) changed = add(a.s, SUBP, b.o, "rdfs5", [name(a), name(b)]) || changed; }); });
        sp.forEach(function (a) { snap.forEach(function (t) {
          if (t.p.v === a.s.v && a.o.k === "iri") changed = add(t.s, a.o.v, t.o, "rdfs7", [name(a), name(t)]) || changed; }); });
      }
      if (enabled.domain) dm.forEach(function (d) { snap.forEach(function (t) {
        if (t.p.v === d.s.v && d.o.k === "iri") changed = add(t.s, TYPE, d.o, "rdfs2", [name(d), name(t)]) || changed; }); });
      if (enabled.range) rg.forEach(function (r) { snap.forEach(function (t) {
        if (t.p.v === r.s.v && t.o.k !== "lit" && r.o.k === "iri") changed = add(t.o, TYPE, r.o, "rdfs3", [name(r), name(t)]) || changed; }); });
    }
    return all;
  }

  /* ---------- UI ---------- */
  var ttl = $("ttl"), statusEl = $("status"), ed;
  var nav = $("lessonNav");
  LESSONS.forEach(function (ls, i) {
    var b = document.createElement("button"); b.textContent = (i + 1) + " · " + ls.short; b.setAttribute("role", "tab");
    b.onclick = function () { load(i); }; nav.appendChild(b);
  });
  var rulesEl = $("rules");
  RULES.forEach(function (r) {
    var l = document.createElement("div"); l.className = "rule"; l.tabIndex = 0;
    l.innerHTML = '<span class="go">EXAMPLE ▸</span><label class="on-off"><input type="checkbox" checked data-r="' + r.id + '"> rule on</label><b>' + r.name + '</b> <span class="dim">(' + r.rule + ')</span><span class="eq">' + r.eq + "</span>";
    var cb = l.querySelector("input");
    cb.onchange = function (e) { enabled[r.id] = e.target.checked; run(); };
    l.querySelector("label").onclick = function (e) { e.stopPropagation(); };
    var openDemo = function () { demo(r); };
    l.onclick = openDemo; l.onkeydown = function (e) { if (e.key === "Enter") openDemo(); };
    rulesEl.appendChild(l);
  });
  $("infOn").onchange = run;

  var goalItems = [];
  function load(i) {
    cur = i; var ls = LESSONS[i];
    [].forEach.call(nav.children, function (b, j) { b.classList.toggle("on", j === i); });
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = ls.title; $("lsBody").innerHTML = ls.body + Refs.html(ls.ref); $("hdrPage").textContent = ls.title;
    $("hintText").hidden = true; $("goalBox").hidden = !ls.goals.length; $("hintBtn").style.display = ls.hint ? "" : "none"; $("solBtn").style.display = ls.solution ? "" : "none";
    RULES.forEach(function (r) { enabled[r.id] = true; }); [].forEach.call(rulesEl.querySelectorAll("input"), function (x) { x.checked = true; });
    $("infOn").checked = true;
    ttl.value = HDR + ls.start;
    var ul = $("goalList"); ul.innerHTML = ""; goalItems = [];
    ls.goals.forEach(function (g) {
      var parsed = T.parse(HDR + g[0] + " .").triples[0];
      var li = document.createElement("li"); li.innerHTML = '<span class="ck">✓</span><code></code>';
      li.lastChild.textContent = g[0] + "   (" + g[1] + ")"; ul.appendChild(li);
      goalItems.push({ key: T.tripleKey(parsed), mode: g[1], el: li });
    });
    view = "all"; [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x.getAttribute("data-v") === "all"); });
    lastPrev = null; run(true);
  }
  $("resetBtn").onclick = function () { load(cur); };
  $("hintBtn").onclick = function () { var h = $("hintText"); h.innerHTML = LESSONS[cur].hint; h.hidden = !h.hidden; };
  $("solBtn").onclick = function () { ttl.value = HDR + LESSONS[cur].solution; run(true); };
  $("relayout").onclick = function () { Graph.relayout(); };

  function kinds(all) {
    var cls = {}, prop = {};
    all.forEach(function (t) {
      var p = t.p.v;
      if (p === TYPE && t.o.k === "iri") { if (t.o.v === NS.rdf + "Property") prop[T.termKey(t.s)] = 1; else if (t.o.v !== NS.rdfs + "Class") cls[T.termKey(t.o)] = 1; else cls[T.termKey(t.s)] = 1; }
      if (p === SUBC) { cls[T.termKey(t.s)] = 1; cls[T.termKey(t.o)] = 1; }
      if (p === SUBP) { prop[T.termKey(t.s)] = 1; prop[T.termKey(t.o)] = 1; }
      if (p === DOM || p === RNG) { prop[T.termKey(t.s)] = 1; cls[T.termKey(t.o)] = 1; }
    });
    return function (t) { if (t.k === "lit") return "lit"; if (t.k === "bn") return "bn"; var k = T.termKey(t); return cls[k] ? "cls" : prop[k] ? "prop" : "res"; };
  }
  var lastPrev = null;
  function run(force) {
    var src = ttl.value, res;
    try { res = T.parse(src); } catch (e) {
      statusEl.className = "status err"; statusEl.textContent = "Line " + e.line + ": " + e.message + (lastParse ? "  (showing the last valid graph)" : "");
      ed.err(e); return;
    }
    ed.ok(); lastParse = res;
    var pf = res.prefixes, showInf = $("infOn").checked;
    var all = infer(res.triples, pf); if (!showInf) all = all.filter(function (t) { return !t.inf; });
    all.forEach(function (t) { t.box = isT(t) ? "t" : "a"; });
    closure = all;
    var nT = all.filter(function (t) { return t.box === "t"; }).length;
    $("nAll").textContent = " " + all.length; $("nT").textContent = " " + nT; $("nA").textContent = " " + (all.length - nT);
    var nInf = all.filter(function (t) { return t.inf; }).length;
    statusEl.className = "status ok";
    statusEl.textContent = "✓ Valid Turtle · " + (all.length - nInf) + " asserted" + (showInf ? " + " + nInf + " inferred" : "");
    Graph.render(graphOf(all, pf).filter(function (t) { return view === "all" || t.box === view; }));
    // inferred table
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
    // goals
    if (goalItems.length) {
      var byKey = {}; all.forEach(function (t) { byKey[t.key] = t; });
      var done = 0;
      goalItems.forEach(function (g) {
        var t = byKey[g.key], ok = !!t && (g.mode === "inferred" ? t.inf : g.mode === "asserted" ? !t.inf : true);
        g.el.classList.toggle("ok", ok); if (ok) done++;
      });
      var b = $("goalStatus"); b.textContent = done === goalItems.length ? "Complete ✓" : done + " / " + goalItems.length; b.classList.toggle("ok", done === goalItems.length);
    }
  }
  [].forEach.call($("viewSeg").children, function (b) { b.onclick = function () { view = b.getAttribute("data-v"); [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x === b); }); run(); }; });
  function graphOf(all, pf) {
    var kind = kinds(all), node = function (t) { return { id: T.termKey(t), label: lbl(t, pf), kind: kind(t) }; };
    return all.map(function (t) { return { s: node(t.s), p: { label: lbl(t.p, pf) }, o: node(t.o), inf: t.inf, box: t.box }; });
  }
  function demo(r) {
    RuleDemo.open({
      title: r.name + " example", eq: [r.eq], ttl: r.demo.replace(/\n$/, "\n"), header: HDR,
      compute: function (src) {
        var save = enabled, en = {}; en[r.id] = true; enabled = en;
        try {
          var res = T.parse(src), all = infer(res.triples, res.prefixes); all.forEach(function (t) { t.box = isT(t) ? "t" : "a"; });
          var txt = function (t) { return lbl(t.s, res.prefixes) + " " + lbl(t.p, res.prefixes) + " " + lbl(t.o, res.prefixes); };
          var asserted = function (box) { return all.filter(function (t) { return !t.inf && t.box === box; }).map(function (t) { return { text: txt(t) }; }); };
          return { graph: graphOf(all, res.prefixes), tbox: asserted("t"), abox: asserted("a"), inferred: all.filter(function (t) { return t.inf; }).map(function (t) { return { text: txt(t), rule: t.rule }; }) };
        } finally { enabled = save; }
      },
      load: function (t) { RULES.forEach(function (x) { enabled[x.id] = true; }); [].forEach.call(rulesEl.querySelectorAll("input"), function (x) { x.checked = true; }); $("infOn").checked = true; setView("all"); ttl.value = HDR + t; run(true); }
    });
  }
  var timer;
  ed = Editor.attach(ttl, $("hl"), function (now) { clearTimeout(timer); timer = setTimeout(run, now ? 0 : 250); });
  Graph.init($("svg-body"));
  load(0);
})();
