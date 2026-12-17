(function () {
  var T = Turtle, S = Sparql, R = Reasoner, E = Editor, esc = E.esc, $ = function (id) { return document.getElementById(id); };

  /* ---------- data sets (small, one per lesson) ---------- */
  var PRE = "@prefix ex: <http://example.org/> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n\n";
  var D = {
    people: PRE + 'ex:Alice a ex:Student ; foaf:name "Alice" .\nex:Bob a ex:Student ; foaf:name "Bob" .\nex:Carol a ex:Professor ; foaf:name "Carol" .\n',
    chain: PRE + 'ex:Alice foaf:name "Alice" ; ex:studiesAt ex:KMITL .\nex:Bob foaf:name "Bob" ; ex:studiesAt ex:NII .\nex:Eve foaf:name "Eve" ; ex:studiesAt ex:Todai .\n\nex:KMITL ex:locatedIn ex:Bangkok .\nex:NII ex:locatedIn ex:Tokyo .\nex:Todai ex:locatedIn ex:Tokyo .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Tokyo ex:locatedIn ex:Japan .\n',
    cls: PRE + '# TBox\nex:Student rdfs:subClassOf ex:Person .\nex:Professor rdfs:subClassOf ex:Person .\nex:supervises rdfs:domain ex:Professor .\n\n# ABox\nex:Alice a ex:Student .\nex:Bob a ex:Student .\nex:Carol ex:supervises ex:Alice .\n',
    prop: PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:worksAt rdfs:subPropertyOf ex:affiliatedWith .\n\n# ABox\nex:Alice ex:studiesAt ex:KMITL .\nex:Bob ex:studiesAt ex:NII .\nex:Carol ex:worksAt ex:KMITL .\n',
    sym: PRE + '# TBox\nex:friendOf a owl:SymmetricProperty .\n\n# ABox\nex:Alice ex:friendOf ex:Bob .\nex:Carol ex:friendOf ex:Dave .\n',
    trn: PRE + '# TBox\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:KMITL a ex:University ; ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Thailand ex:locatedIn ex:Asia .\nex:Oxford a ex:University ; ex:locatedIn ex:UK .\nex:UK ex:locatedIn ex:Europe .\n',
    inv: PRE + '# TBox\nex:supervises owl:inverseOf ex:supervisedBy .\n\n# ABox\nex:Carol ex:supervises ex:Alice ;\n  owl:sameAs ex:ProfCarol .\nex:ProfCarol ex:teaches ex:SemanticWeb101 .\n',
    both: PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:worksAt rdfs:subPropertyOf ex:affiliatedWith .\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:Alice ex:studiesAt ex:KMITL .\nex:Carol ex:worksAt ex:KMITL .\nex:Bob ex:studiesAt ex:Oxford .\nex:KMITL ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Thailand ex:locatedIn ex:Asia .\nex:Oxford ex:locatedIn ex:UK .\nex:UK ex:locatedIn ex:Europe .\n',
    free: PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:friendOf a owl:SymmetricProperty .\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:Alice foaf:name "Alice" ; ex:studiesAt ex:KMITL ; ex:friendOf ex:Bob .\nex:Bob foaf:name "Bob" ; ex:studiesAt ex:NII .\nex:Carol foaf:name "Carol" .\nex:KMITL ex:locatedIn ex:Bangkok .\nex:NII ex:locatedIn ex:Tokyo .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Tokyo ex:locatedIn ex:Japan .\n'
  };
  var NONE = {}, RS = { rdfs: true }, OW = { owl: true }, BOTH = { rdfs: true, owl: true };

  /* need = the pattern cards that solve it; junk = tempting wrong ones */
  var LESSONS = [
    { title: "Your first query", short: "Basics", data: "people", mode: NONE, ref: ["sparql"],
      body: "<p>A <b>query</b> asks the graph a question. It is built from <b>triple patterns</b>: a triple in which some parts are <b>variables</b> (they start with <code>?</code>). The engine finds every way of filling the variables so that the triple exists in the data.</p><p><code>?x foaf:name ?name .</code> means &ldquo;find every <code>?x</code> that has a name, and call that name <code>?name</code>&rdquo;.</p><p>You do not type anything: <b>drag a pattern card</b> into the query and the SPARQL is written for you.</p>",
      need: ["?x foaf:name ?name ."], junk: ["?x foaf:mbox ?name .", "?name foaf:name ?x .", "?x rdfs:label ?name .", "?x ex:name ?name ."],
      task: "List the <b>names</b> of everybody in the data.", expected: [["Alice"], ["Bob"], ["Carol"]], vars: ["name"],
      hint: "Only one card has the shape <i>something &rarr; foaf:name &rarr; its value</i>. Watch the direction: the variable for the person comes first." },
    { title: "Adding a type", short: "Types", data: "people", mode: NONE, ref: ["sparql"],
      body: "<p>A second pattern about the <b>same variable</b> narrows the answer: both patterns must be true for the same <code>?x</code>. This is called a <b>join</b>.</p><p><code>?x a ex:Student .</code> keeps only the things that are students (<code>a</code> means &ldquo;is a&rdquo;).</p>",
      need: ["?x a ex:Student .", "?x foaf:name ?name ."], junk: ["?x a ex:Person .", "?x a ex:Professor .", "?name a ex:Student .", "?x ex:Student ?name ."],
      task: "Return the <b>names</b> of the <b>students</b> only (not the professor).", expected: [["Alice"], ["Bob"]], vars: ["name"],
      hint: "Combine two cards: one says <code>?x</code> is a Student, the other gives the name of the same <code>?x</code>." },
    { title: "Chaining patterns", short: "Chains", data: "chain", mode: NONE, ref: ["sparql"],
      body: "<p>Patterns can be <b>chained</b>: the object of one pattern becomes the subject of the next. Here <code>?uni</code> links a person to a place:</p><pre class=\"snip\"><span class=\"t-var\">?p</span> <span class=\"t-iri\">ex:studiesAt</span> <span class=\"t-var\">?uni</span> .\n<span class=\"t-var\">?uni</span> <span class=\"t-iri\">ex:locatedIn</span> <span class=\"t-iri\">ex:Tokyo</span> .</pre><p>Follow the matched arrows in the graph on the right: the purple path is the chain the query walked.</p>",
      need: ["?p foaf:name ?name .", "?p ex:studiesAt ?uni .", "?uni ex:locatedIn ex:Tokyo ."], junk: ["?p ex:worksAt ?uni .", "?uni ex:locatedIn ex:Tokyo .", "ex:Tokyo ex:locatedIn ?uni .", "?uni a ex:University ."],
      task: "Return the <b>names</b> of people who study at a university located in <code>ex:Tokyo</code>.", expected: [["Bob"], ["Eve"]], vars: ["name"],
      hint: "Three cards: the person's name, where the person studies, and where that place is. One card looks identical to a needed one but has the arrow the wrong way." },
    { title: "Questions that need RDFS", short: "RDFS", data: "cls", mode: RS, switches: true, ref: ["sparqlEnt", "rdfs"],
      body: "<p>Some answers are not written in the data; they only <b>follow</b> from it. Here nobody is declared a <code>ex:Person</code>, but Student and Professor are <b>subclasses</b> of Person.</p><p>Run the query first with no inference, then switch <b>RDFS</b> on: the result grows. The orange dashed arrows in the graph are the facts the reasoner added.</p>",
      need: ["?x a ex:Person ."], junk: ["?x a ex:Student .", "?x a ex:Professor .", "?x ex:Person ?y .", "ex:Person a ?x ."],
      task: "Find every <code>ex:Person</code>, with <b>RDFS inference on</b>.", expected: [["ex:Alice"], ["ex:Bob"], ["ex:Carol"]], vars: ["x"],
      hint: "One card is enough. Then switch RDFS on. Carol appears too: <code>ex:supervises</code> has the domain <code>ex:Professor</code>." },
    { title: "Questions that need OWL", short: "OWL", data: "trn", mode: OW, switches: true, ref: ["sparqlEnt", "owlPrimer"],
      body: "<p>OWL adds more rules. In this data <code>ex:locatedIn</code> is <b>transitive</b>, so if KMITL is in Bangkok, Bangkok is in Thailand and Thailand is in Asia, then KMITL is in Asia.</p><p>The plain data only has single steps. Switch <b>OWL</b> on and the long jump appears.</p>",
      need: ["?u a ex:University .", "?u ex:locatedIn ex:Asia ."], junk: ["?u a ex:City .", "ex:Asia ex:locatedIn ?u .", "?u ex:locatedIn ex:Europe .", "?u ex:studiesAt ex:Asia ."],
      task: "Which <code>ex:University</code> is located in <code>ex:Asia</code>? (Oxford is not.) <b>OWL inference on.</b>", expected: [["ex:KMITL"]], vars: ["u"],
      hint: "A university, and located in Asia. In the plain data KMITL is three steps away from Asia." },
    { title: "Exercises", short: "Exercises", ref: ["sparql"],
      body: "<p>Five practice questions. Use the numbered circles to move between them; a circle turns green when you solve it. Some need inference switched on.</p>",
      exercises: [
        { name: "Three hops", data: "chain", mode: NONE,
          need: ["?p foaf:name ?name .", "?p ex:studiesAt ?uni .", "?uni ex:locatedIn ?city .", "?city ex:locatedIn ?country ."], junk: ["?country ex:locatedIn ?city .", "?p ex:friendOf ?uni .", "?uni foaf:name ?city .", "?p ex:locatedIn ?uni ."],
          task: "For each person, return their <b>name</b> and the <b>country</b> of their university's city.", expected: [["Alice", "ex:Thailand"], ["Bob", "ex:Japan"], ["Eve", "ex:Japan"]], vars: ["name", "country"],
          hint: "Person &rarr; university &rarr; city &rarr; country: four cards, each handing its object to the next." },
        { name: "Affiliated people", data: "prop", mode: RS, switches: true,
          need: ["?x ex:affiliatedWith ex:KMITL ."], junk: ["?x ex:studiesAt ex:KMITL .", "?x ex:worksAt ex:KMITL .", "ex:KMITL ex:affiliatedWith ?x .", "?x ex:affiliatedWith ex:NII ."],
          task: "Who is <code>ex:affiliatedWith</code> <code>ex:KMITL</code>? <b>RDFS inference on.</b>", expected: [["ex:Alice"], ["ex:Carol"]], vars: ["x"],
          hint: "The card returns nothing until RDFS is on: studying and working are sub-properties of affiliatedWith." },
        { name: "Bob's friends", data: "sym", mode: OW, switches: true,
          need: ["ex:Bob ex:friendOf ?f ."], junk: ["ex:Bob ex:knows ?f .", "ex:Alice ex:friendOf ?f .", "ex:Bob foaf:name ?f .", "?f ex:friendOf ex:Carol ."],
          task: "Who are <code>ex:Bob</code>'s friends? <b>OWL inference on.</b>", expected: [["ex:Alice"]], vars: ["f"],
          hint: "In the data Alice is the one who has the friend. Friendship is symmetric, so OWL turns it around." },
        { name: "Alice's supervisor's course", data: "inv", mode: OW, switches: true,
          need: ["ex:Alice ex:supervisedBy ?prof .", "?prof ex:teaches ?course ."], junk: ["ex:Alice ex:supervises ?prof .", "?course ex:teaches ?prof .", "ex:Alice ex:teaches ?course .", "?prof ex:studiesAt ?course ."],
          task: "Which course does Alice's supervisor teach? <b>OWL inference on.</b>", expected: [["ex:SemanticWeb101"]], vars: ["course"],
          hint: "Two OWL rules work together here: supervises is the inverse of supervisedBy, and Carol is the same as ProfCarol." },
        { name: "Everything together", data: "both", mode: BOTH, switches: true,
          need: ["?person ex:affiliatedWith ?u .", "?u ex:locatedIn ex:Asia ."], junk: ["?person ex:studiesAt ?u .", "?u ex:locatedIn ex:Europe .", "?person ex:worksAt ?u .", "?person foaf:name ?name ."],
          task: "Who is affiliated with a university located in <code>ex:Asia</code>? <b>RDFS and OWL both on.</b>", expected: [["ex:Alice"], ["ex:Carol"]], vars: ["person"],
          hint: "affiliatedWith needs RDFS (sub-properties), the long locatedIn jump needs OWL (transitive). Bob's university is in Europe." }
      ] },
    { title: "Play: ask your own questions", short: "Playground", data: "free", mode: NONE, switches: true, free: true, ref: ["sparql"],
      body: "<p>Free play. Put any pattern cards into the query, switch inference on and off, and see what comes back. <code>?s ?p ?o .</code> matches every triple.</p>",
      cards: ["?s ?p ?o .", "?x foaf:name ?name .", "?x ex:studiesAt ?u .", "?x ex:affiliatedWith ?u .", "?x ex:friendOf ?f .", "?u ex:locatedIn ?place .", "ex:Alice ?p ?o .", "?x ex:locatedIn ex:Asia ."] },
    { title: "Real data: DBpedia", short: "DBpedia", solo: true, ref: ["sparql"],
      body: "<p>Every card you dragged was a line of real SPARQL: the lines inside <code>WHERE { … }</code> are the same triple patterns, and the <code>?variables</code> work the same way. Now try them on a <b>real graph</b>.</p>" + DBpedia.html() }
  ];

  /* ---------- template ---------- */
  var TPL =
    '<div class="nav" id="lessonNav" role="tablist" aria-label="Lessons"></div>' +
    '<div class="lab" id="lab"><div class="col-left">' +
    '<section class="card lesson"><div class="st-head"><span class="st-n" id="lsNum">1</span><h2 class="st-t" id="lsTitle"></h2><button class="btn ghost st-fold" id="lsFold" aria-expanded="true">Hide explanation</button></div><div class="st-why" id="lsBody"></div>' +
    '<div class="ex-bar" id="exBar" hidden><div class="mq-dots" id="exDots"></div><div class="ex-cur" id="exCur"></div></div><div class="goal-box" id="goalBox" hidden><div class="goal-title">Your task <span class="badge" id="goalBadge"></span></div><p id="taskText" style="margin:0 0 6px"></p><ul id="goalList"></ul>' +
    '<div class="goal-actions"><button class="btn ghost" id="hintBtn">Hint</button><button class="btn ghost" id="solBtn">Show me</button></div><div class="hint" id="hintText" hidden></div></div></section>' +
    '<section class="card"><div class="card-row"><h3 class="card-t">Pattern cards</h3><div class="tools"><button class="btn ghost" id="clearBtn">Clear query</button></div></div>' +
    '<p class="small" style="margin:0 0 8px"><b>Drag</b> a card into the query, or <b>click</b> it. Click again to take it out. Not every card belongs.</p><div class="tray qtray" id="tray"></div></section>' +
    '</div><div class="col-right">' +
    '<section class="card"><div class="gbar"><h3 class="card-t">Your query</h3><div class="gb-grp" id="swBox"><span class="inf-sw" title="Let the reasoner add the facts that follow"><label><input type="checkbox" id="swRdfs"> RDFS</label><label><input type="checkbox" id="swOwl"> OWL</label></span></div></div>' +
    '<div class="dropzone" id="drop"><pre class="qpre" id="qOut"></pre></div><div class="cols-row" id="colsRow"></div></section>' +
    '<section class="card"><h3 class="card-t">Result <span class="badge" id="rowCount">0</span></h3><div class="tbl-wrap" style="max-height:260px"><table class="tbl res-tbl" id="resTbl"><thead></thead><tbody></tbody></table></div><p class="small" id="cmpNote" style="margin:8px 0 0"></p></section>' +
    '<section class="card graph-card"><div class="gbar"><h3 class="card-t">The data</h3><div class="gb-grp fade-grp" title="How visible the parts the query did not match are"><label for="fadeR">Unmatched</label><input type="range" id="fadeR" min="5" max="100" value="45"><span id="fadeV">45%</span></div><div class="gb-grp"><button class="btn ghost" id="relayout" title="Re-layout the graph">&#8635;</button></div></div>' +
    '<div class="gpane tb"><div class="gpane-h"><b>TBox</b><span>the rules (schema)</span></div><div id="svg-t" class="panel-body"></div><div class="gpane-grip" data-w="t" title="Drag to change the height"></div></div>' +
    '<div class="gpane ab"><div class="gpane-h"><b>ABox</b><span>the facts (data)</span></div><div id="svg-body" class="panel-body"></div><div class="gpane-grip" data-w="a" title="Drag to change the height"></div></div><div class="legend"><span><i class="lg res"></i>Individual</span><span><i class="lg cls"></i>Class</span><span><i class="lg lit"></i>Literal</span><span><i class="lg tb"></i>TBox (rules)</span><span><i class="lg inf"></i>Inferred</span><span><i class="lg" style="border-top:3px solid #8a2be2;height:0;width:16px;border-radius:0;vertical-align:3px"></i>Matched by the query</span></div></section>' +
    '<section class="card"><h3 class="card-t">The data as Turtle</h3><pre class="ttl" id="dataOut"></pre></section>' +
    '</div></div>';

  var TBP = {}, RS_ = "http://www.w3.org/2000/01/rdf-schema#", OW_ = "http://www.w3.org/2002/07/owl#";
  TBP[RS_ + "subClassOf"] = TBP[RS_ + "subPropertyOf"] = TBP[RS_ + "domain"] = TBP[RS_ + "range"] = TBP[OW_ + "inverseOf"] = 1;
  function isTbox(t) { return !!TBP[t.p.v] || (t.p.v === T.RDF_TYPE && t.o.k === "iri" && (t.o.v === OW_ + "SymmetricProperty" || t.o.v === OW_ + "TransitiveProperty")); }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }
  var KW = /^(PREFIX|SELECT|DISTINCT|WHERE|FILTER|OPTIONAL|ORDER|BY|LIMIT)$/i;
  function hq(src) {
    var toks; try { toks = S.tokenize(src); } catch (e) { return esc(src); }
    var out = "", last = 0;
    toks.forEach(function (t) {
      out += esc(src.slice(last, t.i));
      var cls = { cm: "t-cm", iri: "t-iri", var: "t-var", str: "t-str", lang: "t-str", num: "t-num", dt: "t-kw", pname: "t-iri" }[t.t] || "";
      if (t.t === "word") cls = t.v === "a" ? "t-a" : KW.test(t.v) ? "t-kw" : "";
      out += cls ? '<span class="' + cls + '">' + esc(t.v) + "</span>" : esc(t.v); last = t.i + t.v.length;
    });
    return out + esc(src.slice(last));
  }

  var cur = 0, exI = 0, solved = {}, placed = [], cards = [], colsOff = {}, foldFor = -1, DS = {}, last = null;
  var L = LESSONS;
  $("app").innerHTML = TPL;
  var G = Graph.create($("svg-body")), GT = Graph.create($("svg-t"));

  function eff() { var ls = L[cur]; return ls.exercises ? Object.assign({}, ls, ls.exercises[exI], { body: ls.body }) : ls; }
  function dataset(id) {
    if (!DS[id]) { var r = T.parse(D[id]); DS[id] = { text: D[id], triples: r.triples, pf: r.prefixes, cache: {} }; }
    return DS[id];
  }
  function mode() { return { rdfs: $("swRdfs").checked, owl: $("swOwl").checked }; }
  function inferred(ds, m) { var k = (m.rdfs ? "r" : "") + (m.owl ? "o" : ""); return ds.cache[k] || (ds.cache[k] = R.infer(ds.triples, ds.pf, m)); }
  function plain(t, pf) { if (!t) return ""; return t.k === "lit" ? t.v : T.termLabel(t, pf, false); }

  function cardEl(txt, i) {
    var p = txt.replace(/\s*\.$/, "").split(/\s+/), d = document.createElement("div");
    d.className = "tcard"; d.draggable = true; d.setAttribute("data-i", i); d.tabIndex = 0;
    var cl = function (x, pos) { return x.charAt(0) === "?" ? "var" : pos === 1 ? "prop" : x.charAt(0) === '"' ? "lit" : "res"; };
    d.innerHTML = p.map(function (x, k) { return '<span class="chip ' + cl(x, k) + '">' + esc(x) + "</span>"; }).join("") + '<span class="tc-dot">.</span>';
    d.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.effectAllowed = "copy"; d.classList.add("dragging"); });
    d.addEventListener("dragend", function () { d.classList.remove("dragging"); });
    d.addEventListener("click", function () { toggle(i); });
    d.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(i); } });
    return d;
  }
  function toggle(i) { var k = placed.indexOf(i); if (k < 0) placed.push(i); else placed.splice(k, 1); update(); }
  var drop = $("drop");
  drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
  drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); var i = parseInt(e.dataTransfer.getData("text/plain"), 10); if (!isNaN(i) && placed.indexOf(i) < 0) { placed.push(i); update(); } });

  function buildQuery() {
    var pats = placed.map(function (i) { return cards[i]; }), vars = [];
    pats.forEach(function (p) { (p.match(/\?[A-Za-z_]\w*/g) || []).forEach(function (v) { if (vars.indexOf(v) < 0) vars.push(v); }); });
    var sel = vars.filter(function (v) { return !colsOff[v]; }); if (!sel.length) sel = vars.slice();
    var txt = pats.join(" ");
    var head = "PREFIX ex: <http://example.org/>\nPREFIX foaf: <http://xmlns.com/foaf/0.1/>\n" + (/rdfs:/.test(txt) ? "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n" : "") + (/owl:/.test(txt) ? "PREFIX owl: <http://www.w3.org/2002/07/owl#>\n" : "") + "\n";
    var dist = sel.length < vars.length;
    var q = head + "SELECT " + (dist ? "DISTINCT " : "") + (sel.length ? sel.join(" ") : "*") + "\nWHERE {\n" + (pats.length ? pats.map(function (p) { return "  " + p; }).join("\n") : "  # drag pattern cards here") + "\n}\n";
    return { q: q, vars: vars, sel: sel, pats: pats };
  }

  function update() {
    var ls = eff(), ds = dataset(ls.data), m = mode(), all = inferred(ds, m), B = buildQuery(), res = null, err = null;
    [].forEach.call($("tray").querySelectorAll(".tcard"), function (el) { el.classList.toggle("placed", placed.indexOf(+el.getAttribute("data-i")) >= 0); });
    $("qOut").innerHTML = hq(B.q);
    var cr = $("colsRow"); cr.innerHTML = "";
    if (B.vars.length > 1) {
      cr.appendChild(Object.assign(document.createElement("span"), { className: "small", textContent: "Columns to return: " }));
      B.vars.forEach(function (v) {
        var b = document.createElement("button"); b.className = "chip qchip" + (B.sel.indexOf(v) >= 0 ? " on" : ""); b.textContent = v;
        b.onclick = function () { if (B.sel.indexOf(v) >= 0 && B.sel.length === 1) return; colsOff[v] = B.sel.indexOf(v) >= 0; update(); };
        cr.appendChild(b);
      });
    }
    if (B.pats.length) { try { res = S.run(S.parse(B.q), all); } catch (e) { err = e.message; } }
    var rows = res ? res.rows : [], pf = ds.pf, plainN = null;
    if (res && (m.rdfs || m.owl)) { try { plainN = S.run(S.parse(B.q), inferred(ds, NONE)).rows.length; } catch (e) {} }
    var th = $("resTbl").tHead, tb = $("resTbl").tBodies[0]; th.innerHTML = ""; tb.innerHTML = "";
    var vs = res ? res.vars : [];
    if (vs.length) th.innerHTML = "<tr>" + vs.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr>";
    rows.forEach(function (r) { var tr = tb.insertRow(); vs.forEach(function (v) { tr.insertCell().textContent = plain(r.cells[v], pf); }); });
    if (!rows.length) { var c0 = tb.insertRow().insertCell(); c0.className = "dim"; c0.colSpan = Math.max(1, vs.length); c0.textContent = !B.pats.length ? "Add a pattern card to run the query." : err ? err : "No rows. " + (ls.switches ? "Check the patterns, or switch inference on." : "Check the patterns."); }
    $("rowCount").textContent = rows.length;
    $("cmpNote").innerHTML = plainN === null ? "" : "Without inference this query returns <b>" + plainN + "</b> row" + (plainN === 1 ? "" : "s") + ". With <b>" + (m.rdfs && m.owl ? "RDFS and OWL" : m.rdfs ? "RDFS" : "OWL") + '</b> it returns <b class="o">' + rows.length + "</b>.";
    // graph
    var used = {}, any = false; rows.forEach(function (r) { r.used.forEach(function (t) { used[t.key] = 1; any = true; }); });
    var cls = {}, k = T.termKey;
    all.forEach(function (t) { if (t.p.v === T.RDF_TYPE && t.o.k === "iri") cls[k(t.o)] = 1; if (t.p.v === RS_ + "subClassOf") { cls[k(t.s)] = 1; cls[k(t.o)] = 1; } });
    var node = function (t) { return { id: k(t), label: T.termLabel(t, pf, false), kind: t.k === "lit" ? "lit" : t.k === "bn" ? "bn" : cls[k(t)] ? "cls" : "res" }; };
    var mk = function (t) { var hl = !!used[t.key]; return { s: node(t.s), p: { label: T.termLabel(t.p, pf, false) }, o: node(t.o), inf: t.inf, box: isTbox(t) ? "t" : "a", hl: hl, dim: any && !hl }; };
    var hasT = all.some(isTbox); document.querySelector(".gpane.tb").style.display = hasT ? "" : "none";
    if (hasT) GT.render(all.filter(isTbox).map(mk), false, "No rules (TBox) in this data");
    G.render(all.filter(function (t) { return !isTbox(t); }).map(mk), false, "No facts");
    // data as turtle
    var inf = all.filter(function (t) { return t.inf; });
    $("dataOut").innerHTML = E.highlight(ds.text.replace(/\n+$/, "")).replace(/\n$/, "") + (inf.length ? "\n\n" + '<span class="t-cm"># Added by the reasoner</span>\n' + inf.map(function (t) { return '<span class="ttl-inf">' + E.highlight(T.termLabel(t.s, pf, false) + " " + T.termLabel(t.p, pf, false) + " " + T.termLabel(t.o, pf, false) + " .").replace(/\n$/, "") + '  <span class="t-cm"># ' + esc(t.rule || "") + "</span></span>"; }).join("\n") : "");
    // goals
    if (ls.task) {
      var goals = [], need = ls.need.map(function (s) { return cards.indexOf(s); });
      var okP = need.every(function (i) { return placed.indexOf(i) >= 0; }) && placed.every(function (i) { return need.indexOf(i) >= 0; });
      goals.push(["Only the needed pattern card" + (need.length > 1 ? "s (" + need.length + ")" : ""), okP]);
      if (ls.mode.rdfs || ls.mode.owl) goals.push(["Inference switched on: " + (ls.mode.rdfs && ls.mode.owl ? "RDFS and OWL" : ls.mode.rdfs ? "RDFS" : "OWL"), (!ls.mode.rdfs || m.rdfs) && (!ls.mode.owl || m.owl)]);
      var got = {}; rows.forEach(function (r) { got[ls.vars.map(function (v) { return plain(r.cells[v], pf); }).join(" | ")] = 1; });
      var exp = ls.expected.map(function (e) { return e.join(" | "); }), gk = Object.keys(got);
      var okR = !!res && ls.vars.every(function (v) { return vs.indexOf(v) >= 0; }) && gk.length === exp.length && exp.every(function (e) { return got[e]; });
      goals.push(["The result is exactly: " + exp.map(function (e) { return "<code>" + esc(e) + "</code>"; }).join(", "), okR]);
      var done = goals.filter(function (g) { return g[1]; }).length;
      $("goalList").innerHTML = goals.map(function (g) { return '<li class="' + (g[1] ? "ok" : "") + '">' + g[0] + "</li>"; }).join("");
      $("goalBadge").textContent = done + " / " + goals.length; $("goalBadge").className = "badge" + (done === goals.length ? " ok" : "");
      if (L[cur].exercises && done === goals.length) { solved[cur + ":" + exI] = 1; exBar(); }
    }
  }

  function fold(h) { $("lsBody").hidden = h; $("lsFold").setAttribute("aria-expanded", String(!h)); $("lsFold").textContent = h ? "Show explanation" : "Hide explanation"; }
  $("lsFold").onclick = function () { fold(!$("lsBody").hidden); };
  function exBar() {
    var ls = L[cur], on = !!ls.exercises; $("exBar").hidden = !on; if (!on) return;
    $("exDots").innerHTML = "";
    ls.exercises.forEach(function (x, k) { var d = document.createElement("button"); d.className = "mq-dot" + (k === exI ? " cur" : "") + (solved[cur + ":" + k] ? " ok first" : ""); d.textContent = k + 1; d.title = x.name; d.onclick = function () { load(cur, k); }; $("exDots").appendChild(d); });
    var n = Object.keys(solved).filter(function (k) { return k.indexOf(cur + ":") === 0; }).length;
    $("exCur").innerHTML = "<b>Question " + (exI + 1) + " of " + ls.exercises.length + ":</b> " + esc(ls.exercises[exI].name) + ' <span class="dim">· solved ' + n + " / " + ls.exercises.length + "</span>" + (exI < ls.exercises.length - 1 ? ' <button class="btn ghost" id="exNext">Next question &rarr;</button>' : "");
    if ($("exNext")) $("exNext").onclick = function () { load(cur, exI + 1); };
  }
  function load(i, k) {
    if (i !== cur) exI = 0; cur = i; if (k !== undefined) exI = k;
    var ls = eff(); placed = []; colsOff = {}; $("lab").classList.toggle("solo", !!ls.solo);
    [].forEach.call($("lessonNav").children, function (b, j) { b.classList.toggle("on", j === i); });
    if (foldFor !== i) { fold(false); foldFor = i; }
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = L[i].title; $("lsBody").innerHTML = ls.body + (ls.ref ? Refs.html(ls.ref) : "");
    if (ls.solo) { $("goalBox").hidden = true; $("hintText").hidden = true; exBar(); return; }
    $("goalBox").hidden = !ls.task; $("taskText").innerHTML = ls.task || ""; $("hintText").hidden = true; $("hintBtn").style.display = ls.hint ? "" : "none"; $("solBtn").style.display = ls.need ? "" : "none";
    cards = ls.free ? ls.cards.slice() : ls.need.concat(ls.junk).sort(function (a, b) { return hash(a) - hash(b); });
    $("tray").innerHTML = ""; cards.forEach(function (c, j) { $("tray").appendChild(cardEl(c, j)); });
    $("swRdfs").checked = false; $("swOwl").checked = false;
    $("swBox").style.display = ls.switches ? "" : "none";
    $("svg-body").innerHTML = ""; $("svg-t").innerHTML = ""; G = Graph.create($("svg-body")); GT = Graph.create($("svg-t"));
    exBar(); update();
  }

  $("swRdfs").onchange = $("swOwl").onchange = update;
  $("relayout").onclick = function () { G.relayout(); GT.relayout(); };
  $("fadeR").oninput = function () { $("app").style.setProperty("--gdim", this.value / 100); $("fadeV").textContent = this.value + "%"; };
  $("app").style.setProperty("--gdim", 0.45);
  [].forEach.call(document.querySelectorAll(".gpane-grip"), function (grip) {
    var body = grip.parentNode.querySelector(".panel-body"), pending = 0;
    grip.addEventListener("pointerdown", function (e) {
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      var y0 = e.clientY, h0 = body.getBoundingClientRect().height; grip.classList.add("on");
      var move = function (ev) {
        body.style.height = Math.max(90, Math.min(700, h0 + ev.clientY - y0)) + "px";
        if (!pending) pending = requestAnimationFrame(function () { pending = 0; var gr = grip.getAttribute("data-w") === "t" ? GT : G; if (gr && gr.refit) gr.refit(); });
      };
      var up = function () { grip.classList.remove("on"); grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); };
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
    });
  });
  $("clearBtn").onclick = function () { placed = []; colsOff = {}; update(); };
  $("hintBtn").onclick = function () { var h = $("hintText"); h.innerHTML = eff().hint; h.hidden = !h.hidden; };
  $("solBtn").onclick = function () { var e = eff(); placed = e.need.map(function (s) { return cards.indexOf(s); }); $("swRdfs").checked = !!e.mode.rdfs; $("swOwl").checked = !!e.mode.owl; update(); };
  L.forEach(function (ls, i) { var b = document.createElement("button"); b.textContent = (i + 1) + " · " + ls.short; b.setAttribute("role", "tab"); b.onclick = function () { load(i); }; $("lessonNav").appendChild(b); });
  DBpedia.bind($("lsBody"));
  load(0);
})();
