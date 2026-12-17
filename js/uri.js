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
    var b = $("shBase").value.trim(), sep = $("shSep").value, t = $("shTerm").value.trim();
    var h = '<div class="' + (sep ? "good" : "bad") + '">' + esc(b) + '<b style="color:var(--signal)">' + esc(sep) + "</b>" + esc(t) + "</div>";
    h += '<span class="note">' + (sep === "#" ? "Hash style: a client fetches <code>" + esc(b) + "</code> (the whole vocabulary file) and looks for the <i>" + esc(t) + "</i> fragment inside it."
      : sep === "/" ? "Slash style: the term has its own address and can be served on its own."
      : "Without a separator the name is glued on: this is a different, almost certainly unintended, IRI. That is the most common prefix mistake.") + "</span>";
    $("shOut").innerHTML = h;
  }
  ["shBase", "shTerm"].forEach(function (i) { $(i).addEventListener("input", sh); }); $("shSep").onchange = sh; sh();

  var score = 0, asked = 0, qv;
  function ask() {
    qv = VOCABS[Math.floor(Math.random() * VOCABS.length)];
    var q = $("quiz");
    q.innerHTML = '<div class="q">@prefix <b>' + esc(qv[1]) + ":</b> &lt;" + esc(qv[2].replace(/[\/#]$/, "")) + '<b style="color:var(--signal)">?</b>&gt; .</div>' +
      '<div class="ans"><button class="btn" data-a="/">ends with  /</button><button class="btn" data-a="#">ends with  #</button><span class="dim" id="qScore">' + (asked ? "Score " + score + " / " + asked : "") + '</span></div><div class="fb" id="qFb"></div>';
    [].forEach.call(q.querySelectorAll("button"), function (b) { b.onclick = function () { answer(b.getAttribute("data-a")); }; });
  }
  function answer(a) {
    var ok = a === endsWith(qv[2]); asked++; if (ok) score++;
    $("qFb").innerHTML = (ok ? '<span style="color:var(--ok)">✓ Correct.</span> ' : '<span style="color:var(--err)">✗ Not quite.</span> ') + "<b>" + esc(qv[1]) + "</b> is " + esc(endsWith(qv[2]) === "#" ? "a hash" : "a slash") + " vocabulary: <code>" + esc(qv[2]) + '</code> <button class="btn ghost" id="qNext" style="margin-left:6px">Next →</button>';
    [].forEach.call($("quiz").querySelectorAll(".ans button"), function (b) { b.disabled = true; });
    $("qScore").textContent = "Score " + score + " / " + asked; $("qNext").onclick = ask;
  }
  ask();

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
})();
