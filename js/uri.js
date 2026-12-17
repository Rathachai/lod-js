(function () {
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* group, prefix, namespace, purpose, example terms */
  var VOCABS = [
    ["Core", "rdf", "http://www.w3.org/1999/02/22-rdf-syntax-ns#", "The RDF basics: types and statements", "type, Property, Statement, List"],
    ["Core", "rdfs", "http://www.w3.org/2000/01/rdf-schema#", "Simple schemas: classes, hierarchies, labels", "Class, subClassOf, domain, range, label, comment"],
    ["Core", "owl", "http://www.w3.org/2002/07/owl#", "Richer ontologies: equivalence, restrictions", "Class, sameAs, ObjectProperty, equivalentClass"],
    ["Core", "xsd", "http://www.w3.org/2001/XMLSchema#", "Datatypes for literal values", "integer, decimal, boolean, date, dateTime"],
    ["General", "foaf", "http://xmlns.com/foaf/0.1/", "People, their names and social links", "Person, name, knows, mbox, homepage"],
    ["General", "dc", "http://purl.org/dc/elements/1.1/", "Dublin Core: classic document metadata", "title, creator, subject, date, language"],
    ["General", "dcterms", "http://purl.org/dc/terms/", "Dublin Core terms: the refined, typed version", "created, modified, license, publisher"],
    ["General", "skos", "http://www.w3.org/2004/02/skos/core#", "Thesauri, taxonomies and concept schemes", "Concept, prefLabel, broader, narrower"],
    ["General", "schema", "https://schema.org/", "Everyday things on the web: places, events, products", "Person, Organization, Event, name, address"],
    ["General", "vcard", "http://www.w3.org/2006/vcard/ns#", "Contact information and address books", "Individual, hasEmail, hasTelephone, fn"],
    ["General", "geo", "http://www.w3.org/2003/01/geo/wgs84_pos#", "Latitude and longitude", "lat, long, Point, SpatialThing"],
    ["General", "prov", "http://www.w3.org/ns/prov#", "Provenance: who made this, from what, when", "Entity, Activity, Agent, wasGeneratedBy"],
    ["General", "dcat", "http://www.w3.org/ns/dcat#", "Describing datasets and data catalogues", "Dataset, Distribution, Catalog, keyword"],
    ["Linked data", "dbo", "http://dbpedia.org/ontology/", "DBpedia ontology: classes and properties of Wikipedia data", "Person, City, birthPlace, populationTotal"],
    ["Linked data", "dbr", "http://dbpedia.org/resource/", "DBpedia things: one IRI per Wikipedia article", "Bangkok, Thailand, Alan_Turing"],
    ["Linked data", "wd", "http://www.wikidata.org/entity/", "Wikidata items (Q-numbers)", "Q1861 (Bangkok), Q869 (Thailand)"]
  ];
  function endsWith(ns) { return ns.slice(-1) === "#" ? "#" : "/"; }

  /* ---------- 1. anatomy ---------- */
  var presets = ["https://example.org/people/alice?lang=en#me", "http://xmlns.com/foaf/0.1/knows", "http://www.w3.org/2000/01/rdf-schema#label", "urn:isbn:9780262033848", "mailto:alice@example.org", "http://example.org/ไทย/กรุงเทพ"];
  presets.forEach(function (p) {
    var c = document.createElement("span"); c.className = "chip res"; c.textContent = p.length > 38 ? p.slice(0, 36) + "…" : p; c.title = p;
    c.onclick = function () { $("iriIn").value = p; anatomy(); }; $("iriPresets").appendChild(c);
  });
  function anatomy() {
    var s = $("iriIn").value.trim(), view = $("iriView"), parts = $("iriParts"), kind = $("iriKind");
    var m = /^([A-Za-z][A-Za-z0-9+.\-]*):(?:\/\/([^\/?#]*))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/.exec(s);
    parts.innerHTML = ""; kind.textContent = "";
    if (!m) { view.innerHTML = '<span style="color:var(--err)">' + esc(s || " ") + "</span>"; kind.textContent = "Not a valid IRI: it must start with a scheme such as http: or urn:"; return; }
    var scheme = m[1], auth = m[2], path = m[3], query = m[4], frag = m[5], h = "";
    h += '<span class="p-scheme">' + esc(scheme) + '</span><span class="p-sep">:</span>';
    if (auth !== undefined) h += '<span class="p-sep">//</span><span class="p-auth">' + esc(auth) + "</span>";
    h += '<span class="p-path">' + esc(path) + "</span>";
    if (query !== undefined) h += '<span class="p-sep">?</span><span class="p-query">' + esc(query) + "</span>";
    if (frag !== undefined) h += '<span class="p-sep">#</span><span class="p-frag">' + esc(frag) + "</span>";
    view.innerHTML = h;
    function row(k, v, c, d) { parts.insertAdjacentHTML("beforeend", '<dt class="' + c + '">' + k + "</dt><dd>" + esc(v) + ' <span class="dim" style="font-family:var(--sans)">' + d + "</span></dd>"); }
    row("scheme", scheme, "p-scheme", "how to interpret the rest (http, https, urn, mailto…)");
    if (auth !== undefined) row("authority", auth, "p-auth", "who owns the name: the domain");
    if (path) row("path", path, "", "names something within that authority");
    if (query !== undefined) row("query", query, "p-query", "extra parameters");
    if (frag !== undefined) row("fragment", frag, "p-frag", "a part inside the document; never sent to the server");
    var k;
    if (/^urn$/i.test(scheme)) k = "This is a URN: a pure name that says nothing about where to find it.";
    else if (/^https?$/i.test(scheme)) k = "This is also a URL (it can be fetched). In RDF it is still just a name: it identifies a thing, and the page behind it, if any, is a separate matter." + (frag !== undefined ? " The #" + frag + " fragment suggests a hash-style name." : "");
    else k = "A valid URI. In Turtle, wrap any full IRI in < > to use it as is.";
    if (/[^\x00-\x7F]/.test(s)) k += " It contains non-ASCII characters, so strictly it is an IRI.";
    kind.textContent = k;
  }
  $("iriIn").addEventListener("input", anatomy); anatomy();

  /* ---------- 2. shorthand ---------- */
  function shorthand() {
    var p = $("pfName").value.trim(), ns = $("pfNs").value.trim(), l = $("pfLocal").value.trim(), h = "";
    var badP = !/^([A-Za-z][\w\-]*)?$/.test(p), badL = !/^[\w\-.%]*$/.test(l) || /\.$/.test(l);
    h += '<div><span class="t-kw">@prefix</span> ' + esc(p) + ': <span class="t-iri">&lt;' + esc(ns) + '&gt;</span> .</div>';
    if (badP) h += '<div class="bad">✗ prefix names use letters, digits, - and _ and start with a letter</div>';
    if (!/[\/#]$/.test(ns)) h += '<div class="bad">⚠ the namespace does not end with / or #: names will be glued on without a separator</div>';
    if (badL) h += '<div class="bad">✗ “' + esc(l) + '” cannot be written as a prefixed name (no / ? # spaces; no trailing dot). Write the full <span class="t-iri">&lt;' + esc(ns + l) + "&gt;</span> instead.</div>";
    else h += "<div>" + esc(p) + ":" + esc(l) + '  <span class="dim">=</span>  <span class="t-iri">&lt;' + esc(ns + l) + "&gt;</span></div>";
    $("pfOut").innerHTML = h;
  }
  ["pfName", "pfNs", "pfLocal"].forEach(function (i) { $(i).addEventListener("input", shorthand); }); shorthand();
  function reverse() {
    var s = $("revIn").value.trim().replace(/^<|>$/g, ""), best = null;
    VOCABS.forEach(function (v) { if (s.indexOf(v[2]) === 0 && (!best || v[2].length > best[2].length)) best = v; });
    var h;
    if (best && /^[\w\-.%]+$/.test(s.slice(best[2].length))) h = '<div class="good">' + esc(best[1]) + ":" + esc(s.slice(best[2].length)) + '</div><span class="note">using <b>@prefix ' + esc(best[1]) + ": &lt;" + esc(best[2]) + "&gt;</b></span>";
    else h = '<div>&lt;' + esc(s) + '&gt;</div><span class="note">No known prefix matches (or the rest is not a valid local name), so keep the full IRI in &lt; &gt; or declare your own @prefix.</span>';
    $("revOut").innerHTML = h;
  }
  $("revIn").addEventListener("input", reverse); reverse();

  /* ---------- 3. slash / hash ---------- */
  function sh() {
    var b = $("shBase").value.trim(), sep = document.querySelector("input[name=shSepR]:checked").value, t = $("shTerm").value.trim();
    var h = '<div class="' + (sep ? "good" : "bad") + '">' + esc(b) + '<b style="color:var(--signal)">' + esc(sep) + "</b>" + esc(t) + "</div>";
    h += '<span class="note">' + (sep === "#" ? "Hash style: a client fetches <code>" + esc(b) + "</code> (the whole vocabulary file) and looks for the <i>" + esc(t) + "</i> fragment inside it."
      : sep === "/" ? "Slash style: the term has its own address and can be served on its own."
      : "Without a separator the name is glued on: this is a different, almost certainly unintended, IRI. That is the most common prefix mistake.") + "</span>";
    $("shOut").innerHTML = h;
  }
  ["shBase", "shTerm"].forEach(function (i) { $(i).addEventListener("input", sh); }); [].forEach.call(document.querySelectorAll("input[name=shSepR]"), function (r) { r.onchange = sh; }); sh();

  var sFirst, sSolved, sMode = "one", sCur = 0, sItems, sDots;
  function sqStart() {
    var box = $("quiz");
    sFirst = 0; sSolved = 0; sCur = 0;
    var html = '<div class="mq-sum"><div class="mq-bar"><i id="sqBar" style="width:0"></i></div><div class="mq-top"><span id="sqProg"></span><span id="sqScore"></span>' +
      '<span class="seg" id="sqMode" role="group" aria-label="Quiz layout"><button data-m="one">One at a time</button><button data-m="all">Show all</button></span>' +
      '<button class="btn ghost" id="sqReset">↺ Restart</button></div></div><div class="mq-dots" id="sqDots"></div>';
    shuf(VOCABS.map(function (_, i) { return i; })).forEach(function (vi, n) {
      var v = VOCABS[vi];
      html += '<div class="mq-item" data-i="' + vi + '"><div class="mq-q"><span class="mq-n">' + (n + 1) + '.</span> <code class="mq-term">@prefix <b>' + esc(v[1]) + ":</b> &lt;" + esc(v[2].replace(/[\/#]$/, "")) + '<b style="color:var(--signal)">?</b>&gt; .</code></div>' +
        '<div class="mq-opts"><button class="mq-opt" data-o="/"><b>(a)</b> ends with <code>/</code></button><button class="mq-opt" data-o="#"><b>(b)</b> ends with <code>#</code></button></div><div class="mq-fb"></div></div>';
    });
    html += '<div class="mq-nav" id="sqNav"><button class="btn" id="sqPrev">← Back</button><span id="sqPos"></span><button class="btn primary" id="sqNext">Next →</button></div><div class="mq-done" id="sqDone" hidden></div>';
    box.innerHTML = html;
    sItems = [].slice.call(box.querySelectorAll(".mq-item"));
    sDots = sItems.map(function (_, i) { var d = document.createElement("button"); d.className = "mq-dot"; d.textContent = i + 1; d.onclick = function () { sCur = i; sqView(); }; $("sqDots").appendChild(d); return d; });
    sItems.forEach(function (item) {
      var v = VOCABS[+item.getAttribute("data-i")], right = endsWith(v[2]), tries = 0, fb = item.querySelector(".mq-fb");
      [].forEach.call(item.querySelectorAll(".mq-opt"), function (b) {
        b.onclick = function () {
          if (b.getAttribute("data-o") === right) {
            if (!tries) { sFirst++; item.setAttribute("data-first", "1"); } sSolved++;
            [].forEach.call(item.querySelectorAll(".mq-opt"), function (x) { x.disabled = true; });
            b.classList.add("right"); item.classList.add("solved");
            fb.innerHTML = '<span class="mq-ok">✓ ' + (tries ? "Correct" : "Correct on the first try") + ':</span> <span class="mq-exp"><b>' + esc(v[1]) + "</b> is a " + (right === "#" ? "hash" : "slash") + " vocabulary: <code>" + esc(v[2]) + "</code> (e.g. " + esc(v[4]) + ").</span>";
            sqProgress(); if (sMode === "one") $("sqNext").focus();
          } else {
            tries++; b.disabled = true; b.classList.add("wrong");
            fb.innerHTML = '<span class="mq-no">✗ Not quite: look at the end of the real namespace. Try the other one.</span>';
          }
        };
      });
    });
    [].forEach.call($("sqMode").children, function (b) { b.onclick = function () { sMode = b.getAttribute("data-m"); sqView(); }; });
    $("sqReset").onclick = sqStart;
    $("sqPrev").onclick = function () { if (sCur > 0) { sCur--; sqView(); } };
    $("sqNext").onclick = function () { if (sCur < sItems.length - 1) { sCur++; sqView(); } };
    sqProgress(); sqView();
  }
  function sqView() {
    var one = sMode === "one";
    sItems.forEach(function (it, i) { it.hidden = one && i !== sCur; });
    $("sqNav").hidden = !one; $("sqDots").hidden = !one;
    [].forEach.call($("sqMode").children, function (b) { b.classList.toggle("on", b.getAttribute("data-m") === sMode); });
    sDots.forEach(function (d, i) { d.classList.toggle("cur", i === sCur); d.classList.toggle("ok", sItems[i].classList.contains("solved")); d.classList.toggle("first", sItems[i].getAttribute("data-first") === "1"); });
    $("sqPrev").disabled = sCur === 0;
    var isSolved = sItems[sCur].classList.contains("solved"), last = sCur === sItems.length - 1;
    $("sqNext").disabled = last || !isSolved;
    $("sqNext").textContent = !isSolved ? "Answer to continue" : last ? "Last question" : "Next →";
    $("sqPos").textContent = "Question " + (sCur + 1) + " of " + sItems.length;
  }
  function sqProgress() {
    var n = VOCABS.length; $("sqProg").textContent = "Solved " + sSolved + " / " + n; $("sqScore").innerHTML = "First-try: <b>" + sFirst + "</b>";
    $("sqBar").style.width = (100 * sSolved / n) + "%";
    var d = $("sqDone");
    if (sSolved === n) {
      var pct = Math.round(100 * sFirst / n);
      d.hidden = false; d.innerHTML = '<div class="mq-big">' + sFirst + " / " + n + "</div><div>correct on the first try (" + pct + '%)</div><button class="btn primary" id="sqAgain">↺ Play again</button>';
      $("sqAgain").onclick = sqStart; d.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else d.hidden = true;
    if (sItems) sqView();
  }

  sqStart();
  /* ---------- 4. vocab table ---------- */
  function table() {
    var f = $("vFilter").value.trim().toLowerCase(), g = $("vGroup").value, tb = document.querySelector("#vTbl tbody"); tb.innerHTML = "";
    VOCABS.forEach(function (v) {
      var hay = v.join(" ").toLowerCase();
      if ((g && v[0] !== g) || (f && hay.indexOf(f) < 0)) return;
      var r = tb.insertRow();
      r.insertCell().textContent = v[1] + ":";
      var n = r.insertCell(); n.innerHTML = esc(v[2]).replace(/([\/#])$/, '<b style="color:var(--signal);font-size:1.25em">$1</b>');
      var e = r.insertCell(); e.innerHTML = "<code>" + endsWith(v[2]) + '</code><span class="tag">' + esc(v[0]) + "</span>";
      r.insertCell().textContent = v[3];
      var x = r.insertCell(); x.className = "ex"; x.textContent = v[4];
      var c = r.insertCell(), b = document.createElement("button"); b.className = "btn ghost"; b.textContent = "Copy @prefix";
      b.onclick = function () {
        var line = "@prefix " + v[1] + ": <" + v[2] + "> .";
        var done = function () { b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy @prefix"; }, 1200); };
        if (navigator.clipboard) navigator.clipboard.writeText(line).then(done, done); else done();
      };
      c.appendChild(b);
    });
    if (!tb.rows.length) { var r2 = tb.insertRow(), c2 = r2.insertCell(); c2.colSpan = 6; c2.textContent = "No vocabulary matches."; c2.className = "dim"; }
  }
  $("vFilter").addEventListener("input", table); $("vGroup").onchange = table; table();

  /* ---------- 5. multiple-choice quiz ---------- */
  var NSMAP = {}; VOCABS.forEach(function (v) { NSMAP[v[1]] = v[2]; });
  var QS = [
    ["knows", "a person knows another person", "foaf:knows", ["rdf:knows", "skos:knows", "dc:knows"], "FOAF describes people and their social links."],
    ["name", "of a person", "foaf:name", ["rdfs:name", "dc:name", "skos:name"], "For a person's name use foaf:name. A document's name is different: see dc:title."],
    ["name", "of a document or book (not a person)", "dc:title", ["foaf:name", "rdfs:name", "skos:name"], "The same word, a different vocabulary: a document's name is dc:title, while foaf:name is for people."],
    ["author", "who created a document", "dc:creator", ["foaf:author", "rdfs:creator", "skos:creator"], "Dublin Core describes documents: title, creator, date, subject."],
    ["label", "a human-readable name for anything at all", "rdfs:label", ["foaf:label", "dc:label", "owl:label"], "rdfs:label and rdfs:comment are the standard way to annotate anything."],
    ["type", "which class a thing belongs to (what Turtle writes as a)", "rdf:type", ["rdfs:type", "owl:type", "foaf:type"], "rdf:type is part of the RDF core."],
    ["subclass of", "every member of one class is a member of another", "rdfs:subClassOf", ["rdf:subClassOf", "owl:subClassOf", "skos:subClassOf"], "Class hierarchies come from RDF Schema."],
    ["same as", "two IRIs name the very same individual", "owl:sameAs", ["rdfs:sameAs", "rdf:sameAs", "skos:sameAs"], "OWL provides identity between individuals."],
    ["last modified", "when a resource was last changed", "dcterms:modified", ["dc:modified", "rdfs:modified", "foaf:modified"], "Dublin Core terms has created, modified, issued and more."],
    ["preferred label", "the preferred name of a concept in a thesaurus", "skos:prefLabel", ["rdfs:prefLabel", "foaf:prefLabel", "dcterms:prefLabel"], "SKOS has prefLabel, altLabel and hiddenLabel."],
    ["broader", "a more general concept in a hierarchy", "skos:broader", ["rdfs:broader", "owl:broader", "dcterms:broader"], "SKOS: broader and narrower link concepts."],
    ["mailbox", "the email address of a person", "foaf:mbox", ["schema:mbox", "vcard:mbox", "dc:mbox"], "foaf:mbox points to a mailto: IRI."],
    ["homepage", "the home page of a person or organisation", "foaf:homepage", ["schema:homepage", "rdfs:homepage", "dc:homepage"], "foaf:homepage points to a web document."],
    ["Dataset", "the class of a published dataset", "dcat:Dataset", ["rdfs:Dataset", "foaf:Dataset", "skos:Dataset"], "DCAT describes catalogues, datasets and distributions."],
    ["domain", "the class of things that can have a property", "rdfs:domain", ["rdf:domain", "owl:domain", "foaf:domain"], "rdfs:domain and rdfs:range constrain properties."],
    ["inverse of", "two properties that point in opposite directions", "owl:inverseOf", ["rdfs:inverseOf", "rdf:inverseOf", "skos:inverseOf"], "OWL property characteristics."],
    ["latitude", "the latitude of a place", "geo:lat", ["foaf:lat", "dc:lat", "vcard:lat"], "The W3C WGS84 vocabulary has lat, long and alt."],
    ["integer", "the datatype of whole numbers", "xsd:integer", ["rdf:integer", "rdfs:integer", "owl:integer"], "Literal datatypes come from XML Schema."],
    ["was generated by", "which activity produced an entity (provenance)", "prov:wasGeneratedBy", ["dcat:wasGeneratedBy", "dc:wasGeneratedBy", "foaf:wasGeneratedBy"], "PROV-O links entities, activities and agents."],
    ["Alan Turing", "the DBpedia thing for the Wikipedia article Alan_Turing", "dbr:Alan_Turing", ["dbo:Alan_Turing", "wd:Alan_Turing", "foaf:Alan_Turing"], "dbr: names things, dbo: names the ontology's classes and properties."],
    ["Bangkok (Q1861)", "the Wikidata item for Bangkok", "wd:Q1861", ["dbr:Q1861", "dbo:Q1861", "schema:Q1861"], "Wikidata items are numbered Q-IDs under wd:."],
    ["population", "the total population of a place in the DBpedia ontology", "dbo:populationTotal", ["dbr:populationTotal", "foaf:populationTotal", "schema:populationTotal"], "dbo: holds DBpedia's classes and properties."]
  ];
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function full(q) { var i = q.indexOf(":"); return (NSMAP[q.slice(0, i)] || "") + q.slice(i + 1); }
  var first, solved, mqMode = "one", mqCur = 0, items, dots;
  function mcStart() {
    var box = $("mcq"), letters = "abcd";
    first = 0; solved = 0; mqCur = 0;
    var html = '<div class="mq-sum"><div class="mq-bar"><i id="mqBar" style="width:0"></i></div><div class="mq-top"><span id="mqProg"></span><span id="mqScore"></span>' +
      '<span class="seg" id="mqMode" role="group" aria-label="Quiz layout"><button data-m="one">One at a time</button><button data-m="all">Show all</button></span>' +
      '<button class="btn ghost" id="mqReset">↺ Restart</button></div></div>';
    html += '<div class="mq-dots" id="mqDots"></div>';
    shuf(QS.map(function (_, i) { return i; })).forEach(function (qIdx, n) {
      var q = QS[qIdx], opts = shuf([q[2]].concat(q[3]));
      html += '<div class="mq-item" data-i="' + qIdx + '"><div class="mq-q"><span class="mq-n">' + (n + 1) + '.</span> <code class="mq-term">' + esc(q[0]) + '</code> <span class="mq-gloss">(' + esc(q[1]) + ')</span></div>' +
        '<div class="mq-opts">' + opts.map(function (o, i) { return '<button class="mq-opt" data-o="' + esc(o) + '"><b>(' + letters[i] + ')</b> <code>' + esc(o) + "</code></button>"; }).join("") + '</div><div class="mq-fb"></div></div>';
    });
    html += '<div class="mq-nav" id="mqNav"><button class="btn" id="mqPrev">← Back</button><span id="mqPos"></span><button class="btn primary" id="mqNext">Next →</button></div>';
    html += '<div class="mq-done" id="mqDone" hidden></div>';
    box.innerHTML = html;
    items = [].slice.call(box.querySelectorAll(".mq-item"));
    var dbox = $("mqDots");
    dots = items.map(function (_, i) { var d = document.createElement("button"); d.className = "mq-dot"; d.textContent = i + 1; d.title = "Question " + (i + 1); d.onclick = function () { mqCur = i; view(); }; dbox.appendChild(d); return d; });
    items.forEach(function (item) {
      var q = QS[+item.getAttribute("data-i")], tries = 0, fb = item.querySelector(".mq-fb");
      [].forEach.call(item.querySelectorAll(".mq-opt"), function (b) {
        b.onclick = function () {
          var o = b.getAttribute("data-o");
          if (o === q[2]) {
            if (!tries) { first++; item.setAttribute("data-first", "1"); } solved++;
            [].forEach.call(item.querySelectorAll(".mq-opt"), function (x) { x.disabled = true; });
            b.classList.add("right"); item.classList.add("solved");
            fb.innerHTML = '<span class="mq-ok">✓ ' + (tries ? "Correct" : "Correct on the first try") + ": <code>" + esc(q[2]) + '</code></span> <span class="mq-exp"><code>' + esc(full(q[2])) + "</code> · " + esc(q[4]) + "</span>";
            progress(); if (mqMode === "one") $("mqNext").focus();
          } else {
            tries++; b.disabled = true; b.classList.add("wrong");
            fb.innerHTML = '<span class="mq-no">✗ <code>' + esc(o) + "</code> would mean <code>" + esc(full(o)) + "</code>, and that vocabulary has no such term. Try another.</span>";
          }
        };
      });
    });
    [].forEach.call($("mqMode").children, function (b) { b.onclick = function () { mqMode = b.getAttribute("data-m"); view(); }; });
    $("mqReset").onclick = mcStart;
    $("mqPrev").onclick = function () { if (mqCur > 0) { mqCur--; view(); } };
    $("mqNext").onclick = function () { if (mqCur < items.length - 1) { mqCur++; view(); } };
    progress(); view();
  }
  function view() {
    var one = mqMode === "one";
    items.forEach(function (it, i) { it.hidden = one && i !== mqCur; });
    $("mqNav").hidden = !one; $("mqDots").hidden = !one;
    [].forEach.call($("mqMode").children, function (b) { b.classList.toggle("on", b.getAttribute("data-m") === mqMode); });
    dots.forEach(function (d, i) { d.classList.toggle("cur", i === mqCur); d.classList.toggle("ok", items[i].classList.contains("solved")); d.classList.toggle("first", items[i].getAttribute("data-first") === "1"); });
    $("mqPrev").disabled = mqCur === 0;
    var isSolved = items[mqCur].classList.contains("solved"), last = mqCur === items.length - 1;
    $("mqNext").disabled = last || !isSolved;
    $("mqNext").textContent = !isSolved ? "Answer to continue" : last ? "Last question" : "Next →";
    $("mqPos").textContent = "Question " + (mqCur + 1) + " of " + items.length;
  }
  function progress() {
    $("mqProg").textContent = "Solved " + solved + " / " + QS.length; $("mqScore").innerHTML = "First-try: <b>" + first + "</b>";
    $("mqBar").style.width = (100 * solved / QS.length) + "%";
    var d = $("mqDone");
    if (solved === QS.length) {
      var pct = Math.round(100 * first / QS.length);
      d.hidden = false; d.innerHTML = '<div class="mq-big">' + first + " / " + QS.length + "</div><div>correct on the first try (" + pct + "%)</div><p class=\"small\">" +
        (pct >= 85 ? "Excellent! You know your vocabularies." : pct >= 60 ? "Good. Revisit the vocabulary table in section 4 for the ones you missed." : "Keep practising: the table in section 4 lists what each prefix is for.") + '</p><button class="btn primary" id="mqAgain">↺ Play again</button>';
      $("mqAgain").onclick = mcStart; d.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else d.hidden = true;
    if (items) view();
  }
  mcStart();

  /* tabs: show one section at a time */
  var secs = [].slice.call(document.querySelectorAll("main > section.sec")), nav = $("secNav");
  var names = ["What is a URI?", "Shorthand", "Slash or hash?", "Known vocabularies", "Quiz"];
  nav.innerHTML = "";
  secs.forEach(function (s, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = (i + 1) + " · " + names[i];
    b.onclick = function () { show(i); }; nav.appendChild(b);
  });
  function show(i) { secs.forEach(function (s, k) { s.hidden = k !== i; }); [].forEach.call(nav.children, function (b, k) { b.classList.toggle("on", k === i); }); history.replaceState(null, "", "#s" + (i + 1)); }
  var m = /^#s([1-5])$/.exec(location.hash); show(m ? +m[1] - 1 : 0);
})();
