/* Linked Data: publishing your own RDF by reusing vocabularies. */
(function () {
  "use strict";
  var T = Turtle, R = Reasoner, S = Sparql, E = Editor, esc = E.esc;
  function $(id) { return document.getElementById(id); }

  var NS = {
    ex: "http://example.org/", id: "https://data.kmitl.example/id/", kmitl: "http://kmitl.example/", nii: "https://www.nii.ac.jp/",
    rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#", rdfs: "http://www.w3.org/2000/01/rdf-schema#", owl: "http://www.w3.org/2002/07/owl#",
    xsd: "http://www.w3.org/2001/XMLSchema#", foaf: "http://xmlns.com/foaf/0.1/", schema: "https://schema.org/", org: "http://www.w3.org/ns/org#",
    dcterms: "http://purl.org/dc/terms/", skos: "http://www.w3.org/2004/02/skos/core#", geo: "http://www.w3.org/2003/01/geo/wgs84_pos#",
    prov: "http://www.w3.org/ns/prov#", dcat: "http://www.w3.org/ns/dcat#", dbr: "http://dbpedia.org/resource/", dbo: "http://dbpedia.org/ontology/",
    vcard: "http://www.w3.org/2006/vcard/ns#"
  };
  function hdr(body) {
    var out = "";
    Object.keys(NS).forEach(function (p) { if (new RegExp("(^|[^A-Za-z0-9_])" + p + ":").test(body)) out += "@prefix " + p + ": <" + NS[p] + "> .\n"; });
    return out ? out + "\n" : "";
  }

  /* ---------- graph + turtle panel ---------- */
  var G = Graph.create($("svg-body"));
  $("relayout").onclick = function () { G.relayout(); };

  function kindFn(all) {
    var cls = {}, k = T.termKey;
    all.forEach(function (t) {
      if (t.p.v === T.RDF_TYPE && t.o.k === "iri") cls[k(t.o)] = 1;
      if (t.p.v === NS.rdfs + "subClassOf") { cls[k(t.s)] = 1; cls[k(t.o)] = 1; }
    });
    return function (t) { if (t.k === "lit") return "lit"; if (t.k === "bn") return "bn"; return cls[k(t)] ? "cls" : "res"; };
  }
  /* body: Turtle without prefixes. opt: {rdfs:bool, title:str} */
  function show(body, opt) {
    opt = opt || {};
    var ttl = hdr(body) + body, res;
    $("ttlTitle").textContent = opt.title || "Turtle";
    try { res = T.parse(ttl); } catch (e) {
      $("ttlPre").innerHTML = E.highlight(ttl);
      G.render([], false, "Turtle error: " + e.message);
      return null;
    }
    var all = R.infer(res.triples, res.prefixes, { rdfs: !!opt.rdfs }), pf = res.prefixes, kind = kindFn(all);
    var node = function (t) { return { id: T.termKey(t), label: T.termLabel(t, pf, false), kind: kind(t) }; };
    G.render(all.map(function (t) { return { s: node(t.s), p: { label: T.termLabel(t.p, pf, false) }, o: node(t.o), inf: t.inf }; }), false, "Nothing to draw yet.");
    var inf = all.filter(function (t) { return t.inf; });
    var shown = E.highlight(ttl).replace(/\n$/, "");
    if (inf.length) shown += "\n\n<span class=\"t-cm\"># inferred by RDFS (not written by you)</span>\n" + inf.map(function (t) {
      return E.highlight(T.termLabel(t.s, pf, false) + " " + T.termLabel(t.p, pf, false) + " " + T.termLabel(t.o, pf, false) + " .").replace(/\n$/, "");
    }).join("\n");
    $("ttlPre").innerHTML = shown;
    return { all: all, pf: pf, triples: res.triples };
  }
  function plain(t, pf) { return !t ? "" : t.k === "lit" ? t.v : T.termLabel(t, pf, false); }
  function resTable(res, pf) {
    var h = "<table class=\"tbl\"><thead><tr>" + res.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>";
    res.rows.forEach(function (r) { h += "<tr>" + res.vars.map(function (v) { return "<td>" + esc(plain(r.cells[v], pf)) + "</td>"; }).join("") + "</tr>"; });
    if (!res.rows.length) h += "<tr><td colspan=\"" + res.vars.length + "\" class=\"dim\">No results.</td></tr>";
    return h + "</tbody></table>";
  }
  function runQ(src, all) {
    var q = S.parse("PREFIX foaf: <" + NS.foaf + ">\nPREFIX org: <" + NS.org + ">\n" + src);
    return S.run(q, all);
  }
  function seg(items, cur, onPick) {
    var d = document.createElement("div"); d.className = "seg";
    items.forEach(function (it) {
      var b = document.createElement("button"); b.textContent = it[1]; if (it[0] === cur) b.className = "on";
      b.onclick = function () { onPick(it[0]); }; d.appendChild(b);
    });
    return d;
  }

  /* ---------- lesson 1: why reuse ---------- */
  var OWN = "kmitl:alice a kmitl:Teacher ; kmitl:fullName \"Alice Smith\" .\nkmitl:bob a kmitl:Teacher ; kmitl:fullName \"Bob Jones\" .\n\nnii:carol a nii:Lecturer ; nii:nom \"Carol Lee\" .\nnii:dave a nii:Lecturer ; nii:nom \"Dave Kim\" .\n";
  var REUSED = "kmitl:alice a foaf:Person ; foaf:name \"Alice Smith\" .\nkmitl:bob a foaf:Person ; foaf:name \"Bob Jones\" .\n\nnii:carol a foaf:Person ; foaf:name \"Carol Lee\" .\nnii:dave a foaf:Person ; foaf:name \"Dave Kim\" .\n";
  var Q1 = "SELECT ?name\nWHERE {\n  ?p a foaf:Person ;\n     foaf:name ?name .\n}";
  function w1(w) {
    var mode = "reused";
    function draw() {
      var data = mode === "own" ? OWN : REUSED, r = show(data, { title: "Merged data from two universities" });
      var res = runQ(Q1, r.all);
      w.innerHTML = "";
      var top = document.createElement("div"); top.style.margin = "0 0 10px";
      top.appendChild(seg([["own", "Each invents its own terms"], ["reused", "Both reuse FOAF"]], mode, function (m) { mode = m; draw(); }));
      w.appendChild(top);
      var d = document.createElement("div");
      d.innerHTML = "<p class=\"small\" style=\"margin-top:0\">Two universities each published a list of staff. We merge both files and ask one question.</p><pre class=\"snip\">" + E.highlight(Q1).replace(/\n$/, "") + "</pre>" +
        "<div class=\"ld-res " + (res.rows.length ? "good" : "bad") + "\"><b>" + res.rows.length + " row" + (res.rows.length === 1 ? "" : "s") + "</b> " +
        (mode === "own" ? "&mdash; nothing matches, because <code>kmitl:fullName</code>, <code>nii:nom</code>, <code>kmitl:Teacher</code> and <code>nii:Lecturer</code> are four unrelated words to a machine. You would need a custom query (or a mapping) for every source."
          : "&mdash; one query works on <i>every</i> source that uses the same vocabulary, today and in the future.") + "</div>" + resTable(res, r.pf);
      w.appendChild(d);
    }
    draw();
  }

  /* ---------- lesson 2: workflow ---------- */
  var S4 = "id:GraduateStudent rdfs:subClassOf foaf:Person .\n\nid:alice a id:GraduateStudent ;\n  foaf:name \"Alice\" ;\n  org:memberOf id:kmitl .\nid:kmitl a org:Organization ;\n  rdfs:label \"KMITL\"@en";
  var STEPS = [
    ["List your facts in plain words", "Before looking at any vocabulary, write what you know: <i>Alice is a person, her name is Alice, she is a member of KMITL.</i> Nouns become <b>classes</b> or <b>things</b>, verbs and attributes become <b>properties</b>.",
      "ex:alice ex:name \"Alice\" ;\n  ex:university ex:kmitl ."],
    ["Search for existing terms", "For every class and property, search before you invent. Look in <b>LOV</b>, <b>schema.org</b>, <b>prefix.cc</b> and the table on the URIs page. Prefer terms from W3C standards and widely used vocabularies.",
      "ex:alice a foaf:Person ;\n  foaf:name \"Alice\" ;\n  org:memberOf ex:kmitl .\nex:kmitl a org:Organization ;\n  rdfs:label \"KMITL\"@en ."],
    ["Nothing fits? Extend, don't replace", "If you need something more specific, create your own term <b>and attach it to a reused one</b> with <code>rdfs:subClassOf</code> or <code>rdfs:subPropertyOf</code>. Tools that only know FOAF still understand your data (see lesson 5).",
      "ex:GraduateStudent rdfs:subClassOf foaf:Person .\n\nex:alice a ex:GraduateStudent ;\n  foaf:name \"Alice\" ;\n  org:memberOf ex:kmitl .\nex:kmitl a org:Organization ;\n  rdfs:label \"KMITL\"@en ."],
    ["Mint good URIs for your things", "Choose a domain you control and a pattern that will not change (<i>cool URIs don't change</i>). Do not reuse someone else's namespace for your own things, and do not put technology in it (no <code>.php</code>).",
      S4 + " ."],
    ["Link to well-known things", "Say that your <code>id:bangkok</code> is the same as the one in DBpedia, and anyone who knows DBpedia can follow the link to more data. Linking is what makes data <i>Linked</i> Data.",
      S4 + " ;\n  schema:location id:bangkok .\nid:bangkok a schema:City ;\n  rdfs:label \"Bangkok\"@en ;\n  owl:sameAs dbr:Bangkok ."],
    ["Describe and publish the dataset", "Add labels so people can read it, say who made it and under which licence, then publish it at your URIs (and, ideally, as a SPARQL endpoint or downloadable file).",
      S4 + " ;\n  schema:location id:bangkok .\nid:bangkok a schema:City ;\n  rdfs:label \"Bangkok\"@en ;\n  owl:sameAs dbr:Bangkok .\n\nid:people a dcat:Dataset ;\n  dcterms:title \"KMITL people\"@en ;\n  dcterms:creator id:kmitl ;\n  dcterms:license <https://creativecommons.org/licenses/by/4.0/> ."]
  ];
  function w2(w) {
    var cur = 0;
    function draw() {
      w.innerHTML = "<div class=\"ld-steps\"></div><div class=\"ld-step-body\"></div>";
      var box = w.firstChild;
      STEPS.forEach(function (s, i) {
        var b = document.createElement("button"); b.className = "ld-step" + (i === cur ? " on" : i < cur ? " done" : ""); b.innerHTML = "<span>" + (i + 1) + "</span>" + esc(s[0]);
        b.onclick = function () { cur = i; draw(); }; box.appendChild(b);
      });
      w.lastChild.innerHTML = "<h4 style=\"margin:10px 0 4px\">Step " + (cur + 1) + ": " + esc(STEPS[cur][0]) + "</h4><p style=\"margin:0\">" + STEPS[cur][1] + "</p><p class=\"small\">The Turtle on the right shows the data <b>after</b> this step.</p>";
      show(STEPS[cur][2], { rdfs: true, title: "Turtle after step " + (cur + 1) });
    }
    draw();
  }

  /* ---------- lesson 3: find a term ---------- */
  var DOMAINS = [
    ["People", "foaf", "foaf:Person, foaf:name, foaf:knows, foaf:mbox, foaf:homepage", "schema:Person, schema:name, schema:email", "FOAF was made for exactly this and is understood almost everywhere.",
      "ex:alice a foaf:Person ;\n  foaf:name \"Alice\" ;\n  foaf:knows ex:bob .\nex:bob a foaf:Person ;\n  foaf:name \"Bob\" ."],
    ["Documents and books", "dcterms", "dcterms:title, dcterms:creator, dcterms:issued, dcterms:subject, dcterms:license", "schema:Book, schema:author, schema:datePublished", "Dublin Core terms are the standard for describing any resource. Remember: a person's name is <code>foaf:name</code>, a document's title is <code>dcterms:title</code>.",
      "ex:book1 dcterms:title \"Semantic Web Primer\" ;\n  dcterms:creator ex:alice ;\n  dcterms:issued \"2008\"^^xsd:gYear .\nex:alice foaf:name \"Alice\" ."],
    ["Places", "schema / geo", "geo:lat, geo:long, schema:City, schema:address, dbo:Place", "dbo:City, dbo:country (DBpedia ontology)", "geo: is tiny and reliable for coordinates; schema.org covers addresses and place types.",
      "ex:kmitl a schema:CollegeOrUniversity ;\n  rdfs:label \"KMITL\"@en ;\n  geo:lat \"13.7279\"^^xsd:decimal ;\n  geo:long \"100.7757\"^^xsd:decimal ."],
    ["Organizations", "org", "org:Organization, org:memberOf, org:hasMember, org:headOf", "schema:Organization, schema:affiliation, foaf:Organization", "The W3C Organization ontology models membership and structure; schema.org is simpler.",
      "ex:alice org:memberOf ex:kmitl .\nex:kmitl a org:Organization ;\n  rdfs:label \"KMITL\"@en ."],
    ["Topics and thesauri", "skos", "skos:Concept, skos:prefLabel, skos:broader, skos:narrower, skos:inScheme", "rdfs:label for simple names", "Use SKOS for keyword lists, categories and taxonomies: anything &ldquo;broader / narrower&rdquo;.",
      "ex:SemanticWeb a skos:Concept ;\n  skos:prefLabel \"Semantic Web\"@en ;\n  skos:broader ex:ComputerScience .\nex:ComputerScience a skos:Concept ;\n  skos:prefLabel \"Computer science\"@en ."],
    ["Datasets", "dcat", "dcat:Dataset, dcat:distribution, dcat:downloadURL, dcterms:title, dcterms:license", "schema:Dataset", "DCAT describes catalogues of datasets, so portals can find yours.",
      "ex:people a dcat:Dataset ;\n  dcterms:title \"KMITL people\"@en ;\n  dcterms:license <https://creativecommons.org/licenses/by/4.0/> ;\n  dcat:distribution ex:peopleTtl .\nex:peopleTtl dcat:downloadURL <https://data.kmitl.example/people.ttl> ."],
    ["Events", "schema", "schema:Event, schema:startDate, schema:location, schema:organizer", "(few lighter alternatives)", "schema.org is the most complete choice for events, products, reviews and other everyday things.",
      "ex:workshop a schema:Event ;\n  schema:name \"Semantic Web Workshop\" ;\n  schema:startDate \"2026-03-12\"^^xsd:date ;\n  schema:location ex:kmitl ."],
    ["Provenance", "prov", "prov:Entity, prov:wasDerivedFrom, prov:wasAttributedTo, prov:generatedAtTime", "dcterms:source, dcterms:creator", "Use PROV-O when you need to say where data came from and who changed it.",
      "ex:report prov:wasDerivedFrom ex:rawData ;\n  prov:wasAttributedTo ex:alice ;\n  prov:generatedAtTime \"2026-01-05T10:00:00Z\"^^xsd:dateTime ."]
  ];
  var WHERE = [
    ["LOV: Linked Open Vocabularies", "https://lov.linkeddata.es/dataset/lov", "search thousands of vocabularies by word, with usage statistics"],
    ["schema.org", "https://schema.org/docs/full.html", "browse the whole type hierarchy"],
    ["prefix.cc", "https://prefix.cc/", "find the namespace behind a prefix"],
    ["DBpedia ontology", "https://dbpedia.org/ontology/", "classes and properties used on Wikipedia data"]
  ];
  function w3(w) {
    var cur = 0;
    function draw() {
      var d = DOMAINS[cur], h = "<p class=\"small\" style=\"margin-top:0\">What are you describing? Pick one.</p><div class=\"chips-row ld-pills\">";
      DOMAINS.forEach(function (x, i) { h += "<button class=\"chip " + (i === cur ? "pick" : "") + "\" data-i=\"" + i + "\">" + esc(x[0]) + "</button>"; });
      h += "</div><div class=\"ld-card\"><div><span class=\"ld-k\">First choice</span> <b>" + esc(d[1]) + ":</b> <code>" + esc(d[2]) + "</code></div>" +
        "<div><span class=\"ld-k\">Alternatives</span> <code>" + esc(d[3]) + "</code></div><p style=\"margin:8px 0 0\">" + d[4] + "</p></div>";
      h += "<h4 style=\"margin:14px 0 6px\">Where to search</h4><ul class=\"ld-where\">" + WHERE.map(function (x) { return "<li><a href=\"" + x[1] + "\" target=\"_blank\" rel=\"noopener\">" + esc(x[0]) + " ↗</a> &mdash; " + esc(x[2]) + "</li>"; }).join("") + "</ul>";
      h += "<h4 style=\"margin:14px 0 6px\">Which one wins?</h4><ol class=\"ld-order\"><li>A <b>W3C standard</b> (rdf, rdfs, owl, skos, org, prov, dcat)</li><li>A <b>widely used</b> vocabulary (foaf, schema.org, dcterms)</li><li>A <b>domain</b> vocabulary used by your community</li><li>Your <b>own</b> term, linked to one of the above</li></ol>";
      w.innerHTML = h;
      [].forEach.call(w.querySelectorAll(".ld-pills .chip"), function (b) { b.onclick = function () { cur = +b.getAttribute("data-i"); draw(); }; });
      show(d[5], { title: "Example: " + d[0].toLowerCase() });
    }
    draw();
  }

  /* ---------- lesson 4: map your table ---------- */
  var ROWS = [["alice", "Alice Smith", "alice@kmitl.ac.th"], ["bob", "Bob Jones", "bob@kmitl.ac.th"], ["carol", "Carol Lee", "carol@nii.ac.jp"]];
  var COLS = [
    { h: "What is each row?", opts: [
      ["foaf:Person", 1, "Reused: the standard class for people."], ["schema:Person", 1, "Reused: also fine, very common on the web."],
      ["ex:Human", 0, "Invented: nobody else uses this word, and it adds nothing foaf:Person does not say."], ["ex:Row", 0, "Invented and meaningless: describe the thing, not the table row."]] },
    { h: "Name", opts: [
      ["foaf:name", 1, "Reused: the usual property for a person's name."], ["schema:name", 1, "Reused: works for any kind of thing."],
      ["ex:fullName", 0, "Invented: <code>foaf:name</code> already means this."], ["ex:nameOfPerson", 0, "Invented: harder to match with other data."]] },
    { h: "Email", opts: [
      ["foaf:mbox", 1, "Reused: its value is a <code>mailto:</code> IRI, not a string."], ["schema:email", 1, "Reused: its value is a plain string."],
      ["ex:emailAddress", 0, "Invented: <code>schema:email</code> already exists."], ["ex:contact", 0, "Invented and vague: which kind of contact?"]] },
    { h: "University", opts: [
      ["org:memberOf", 1, "Reused: W3C Organization ontology."], ["schema:affiliation", 1, "Reused: schema.org."],
      ["ex:studiesAt", 0, "Own term: acceptable only if you link it to a reused one (lesson 5)."], ["ex:belongsTo", 0, "Invented and vague: belongs how?"]] }
  ];
  function w4(w) {
    var pick = [0, 0, 0, 0];
    function uni(r) { return r[2].indexOf("nii") > -1 ? "nii" : "kmitl"; }
    function turtle() {
      var t = pick.map(function (p, i) { return COLS[i].opts[p][0]; });
      return ROWS.map(function (r) {
        var em = t[2] === "foaf:mbox" ? "<mailto:" + r[2] + ">" : "\"" + r[2] + "\"";
        return "ex:" + r[0] + " a " + t[0] + " ;\n  " + t[1] + " \"" + r[1] + "\" ;\n  " + t[2] + " " + em + " ;\n  " + t[3] + " ex:" + uni(r) + " .";
      }).join("\n");
    }
    function draw() {
      var score = pick.reduce(function (a, p, i) { return a + COLS[i].opts[p][1]; }, 0), pct = score * 25;
      var h = "<p class=\"small\" style=\"margin-top:0\">This table is your source data. Choose a term for each column and watch the Turtle and graph appear.</p><div class=\"tbl-wrap\"><table class=\"tbl ld-map\"><thead><tr>";
      COLS.forEach(function (c, i) {
        h += "<th><div class=\"ld-h\">" + esc(c.h) + "</div><select data-i=\"" + i + "\">" + c.opts.map(function (o, j) { return "<option value=\"" + j + "\"" + (j === pick[i] ? " selected" : "") + ">" + esc(o[0]) + (o[1] ? "" : "  (own)") + "</option>"; }).join("") + "</select></th>";
      });
      h += "</tr></thead><tbody>" + ROWS.map(function (r) { return "<tr><td class=\"dim\">person</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + (uni(r) === "nii" ? "NII" : "KMITL") + "</td></tr>"; }).join("") + "</tbody></table></div>";
      h += "<div class=\"ld-score\"><div class=\"mq-bar\"><i style=\"width:" + pct + "%;background:" + (pct === 100 ? "#1a8a4a" : pct >= 50 ? "#E35205" : "#c0261c") + "\"></i></div><b>Reuse: " + pct + "%</b></div><ul class=\"ld-why\">";
      COLS.forEach(function (c, i) { var o = c.opts[pick[i]]; h += "<li class=\"" + (o[1] ? "ok" : "no") + "\"><b>" + esc(c.h) + "</b> " + o[2] + "</li>"; });
      h += "</ul>" + (pct === 100 ? "<p class=\"ld-res good\">Every column reuses an existing term: other people's tools can read this without any explanation.</p>" : "");
      w.innerHTML = h;
      [].forEach.call(w.querySelectorAll("select"), function (s) { s.onchange = function () { pick[+s.getAttribute("data-i")] = +s.value; draw(); }; });
      show(turtle(), { title: "Your data as Turtle" });
    }
    draw();
  }

  /* ---------- lesson 5: mint your own ---------- */
  var BASE5 = "ex:alice a foaf:Person ;\n  foaf:name \"Alice\" ;\n  org:memberOf ex:kmitl .\n\nex:bob a foaf:Person ;\n  foaf:name \"Bob\" ;\n  ex:studiesAt ex:nii .\n\nex:carol a ex:GraduateStudent ;\n  foaf:name \"Carol\" ;\n  ex:studiesAt ex:kmitl .\n";
  var LINK_C = "ex:GraduateStudent rdfs:subClassOf foaf:Person .\n", LINK_P = "ex:studiesAt rdfs:subPropertyOf org:memberOf .\n";
  var Q5 = [["Who is a foaf:Person?", "SELECT ?name\nWHERE {\n  ?p a foaf:Person ;\n     foaf:name ?name .\n}"], ["Who is a member of which organization?", "SELECT ?name ?org\nWHERE {\n  ?p org:memberOf ?org ;\n     foaf:name ?name .\n}"]];
  function w5(w) {
    var lc = false, lp = false;
    function draw() {
      var data = BASE5 + (lc || lp ? "\n# links to reused terms\n" : "") + (lc ? LINK_C : "") + (lp ? LINK_P : "");
      var r = show(data, { rdfs: true, title: "Data + links to reused terms" });
      var h = "<p class=\"small\" style=\"margin-top:0\">Carol and Bob use <b>your own</b> terms <code>ex:GraduateStudent</code> and <code>ex:studiesAt</code>. Ask two questions using only <b>reused</b> terms, with RDFS inference on.</p>" +
        "<label class=\"chk\"><input type=\"checkbox\" id=\"lc\"" + (lc ? " checked" : "") + "> <code>ex:GraduateStudent rdfs:subClassOf foaf:Person</code></label>" +
        "<label class=\"chk\"><input type=\"checkbox\" id=\"lp\"" + (lp ? " checked" : "") + "> <code>ex:studiesAt rdfs:subPropertyOf org:memberOf</code></label>";
      Q5.forEach(function (q) {
        var res = runQ(q[1], r.all);
        h += "<h4 style=\"margin:12px 0 4px\">" + q[0] + " <span class=\"badge" + (res.rows.length === 3 ? " ok" : "") + "\">" + res.rows.length + " / 3</span></h4><pre class=\"snip\">" + E.highlight(q[1]).replace(/\n$/, "") + "</pre>" + resTable(res, r.pf);
      });
      h += "<p class=\"small\">Rules for your own terms: put them in a namespace <b>you control</b>, give each an <code>rdfs:label</code> and <code>rdfs:comment</code>, and always connect them to the closest reused term.</p>";
      w.innerHTML = h;
      $("lc").onchange = function () { lc = this.checked; draw(); };
      $("lp").onchange = function () { lp = this.checked; draw(); };
    }
    draw();
  }

  /* ---------- lesson 6: link out (editor challenge) ---------- */
  var START6 = "ex:kmitl a ex:University ;\n  ex:locatedIn ex:bangkok .\n\nex:bangkok a ex:City .\n";
  var SOL6 = "ex:kmitl a schema:CollegeOrUniversity ;\n  rdfs:label \"KMITL\"@en ;\n  schema:location ex:bangkok .\n\nex:bangkok a schema:City ;\n  rdfs:label \"Bangkok\"@en ;\n  owl:sameAs dbr:Bangkok .\n";
  var H6 = "@prefix ex: <http://example.org/> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix schema: <https://schema.org/> .\n@prefix dbr: <http://dbpedia.org/resource/> .\n";
  var GOALS6 = [
    ["Every <code>ex:</code> thing has an <code>rdfs:label</code>", function (ts) {
      var subj = {}, lab = {}; ts.forEach(function (t) { if (t.s.k === "iri" && t.s.v.indexOf(NS.ex) === 0) { subj[t.s.v] = 1; if (t.p.v === NS.rdfs + "label") lab[t.s.v] = 1; } });
      var k = Object.keys(subj); return k.length > 0 && k.every(function (s) { return lab[s]; });
    }],
    ["Types come from a reused vocabulary (no <code>ex:</code> class)", function (ts) {
      var ty = ts.filter(function (t) { return t.p.v === T.RDF_TYPE; }); return ty.length > 0 && ty.every(function (t) { return t.o.k === "iri" && t.o.v.indexOf(NS.ex) !== 0; });
    }],
    ["Properties come from a reused vocabulary (no <code>ex:</code> property)", function (ts) { return ts.length > 0 && ts.every(function (t) { return t.p.v.indexOf(NS.ex) !== 0; }); }],
    ["Bangkok is linked to DBpedia with <code>owl:sameAs</code>", function (ts) {
      return ts.some(function (t) { return t.p.v === NS.owl + "sameAs" && t.o.k === "iri" && t.o.v === NS.dbr + "Bangkok"; });
    }]
  ];
  function w6(w) {
    w.innerHTML = "<p class=\"small\" style=\"margin-top:0\">Fix this dataset so it is ready to publish. The prefixes are already declared; you can use them in the editor.</p>" +
      "<pre class=\"snip\">" + E.highlight(H6).replace(/\n$/, "") + "</pre>" +
      "<div class=\"code-wrap\" style=\"margin-top:8px\"><pre class=\"hl\" id=\"ldHl\" aria-hidden=\"true\"></pre><textarea id=\"ldIn\" spellcheck=\"false\" autocomplete=\"off\" autocapitalize=\"off\" aria-label=\"Turtle editor\"></textarea></div>" +
      "<div class=\"status\" id=\"ldSt\" role=\"status\"></div>" +
      "<div class=\"goal-box\" style=\"margin-top:10px\"><div class=\"goal-title\">Goals <span class=\"badge\" id=\"ldBadge\"></span></div><ul id=\"ldGoals\"></ul>" +
      "<div class=\"goal-actions\"><button class=\"btn ghost\" id=\"ldHint\">Hint</button><button class=\"btn ghost\" id=\"ldSol\">Show solution</button><button class=\"btn ghost\" id=\"ldReset\">Reset</button></div><div class=\"hint\" id=\"ldHintT\" hidden></div></div>" +
      "<h4 style=\"margin:16px 0 6px\">How linked is your data? (the 5-star scheme)</h4><ol class=\"ld-stars\">" +
      "<li>&#9733; On the web, <b>any format</b>, with an open licence</li><li>&#9733;&#9733; Machine-readable (a spreadsheet instead of a scan)</li>" +
      "<li>&#9733;&#9733;&#9733; A <b>non-proprietary</b> format (CSV instead of Excel)</li><li>&#9733;&#9733;&#9733;&#9733; Use <b>URIs and RDF</b> to name things</li>" +
      "<li>&#9733;&#9733;&#9733;&#9733;&#9733; <b>Link</b> your data to other people's data</li></ol>";
    var ta = $("ldIn"), timer, ed = E.attach(ta, $("ldHl"), function (now) { clearTimeout(timer); timer = setTimeout(check, now ? 0 : 250); });
    ta.value = START6;
    function check() {
      var body = ta.value, res;
      try { res = T.parse(H6 + body); } catch (e) {
        var line = e.line ? Math.max(1, e.line - H6.split("\n").length + 1) : 0; $("ldSt").className = "status err"; $("ldSt").textContent = (line ? "Line " + line + ": " : "") + e.message;
        $("ldGoals").innerHTML = GOALS6.map(function (g) { return "<li class=\"todo\">" + g[0] + "</li>"; }).join(""); $("ldBadge").textContent = ""; return;
      }
      ed.ok(); $("ldSt").className = "status ok"; $("ldSt").textContent = "✓ Valid Turtle · " + res.triples.length + " triples";
      var done = 0; $("ldGoals").innerHTML = GOALS6.map(function (g) { var ok = g[1](res.triples); if (ok) done++; return "<li class=\"" + (ok ? "ok" : "todo") + "\">" + g[0] + "</li>"; }).join("");
      $("ldBadge").textContent = done + " / " + GOALS6.length; $("ldBadge").className = "badge" + (done === GOALS6.length ? " ok" : "");
      show(body, { title: "Your Turtle" });
    }
    $("ldHint").onclick = function () { var h = $("ldHintT"); h.hidden = !h.hidden; h.innerHTML = "Replace <code>ex:University</code> with <code>schema:CollegeOrUniversity</code>, <code>ex:City</code> with <code>schema:City</code> and <code>ex:locatedIn</code> with <code>schema:location</code>. Add <code>rdfs:label \"…\"@en</code> to each thing, and <code>owl:sameAs dbr:Bangkok</code> to <code>ex:bangkok</code>."; };
    $("ldSol").onclick = function () { ta.value = SOL6; ta.dispatchEvent(new Event("input")); };
    $("ldReset").onclick = function () { ta.value = START6; ta.dispatchEvent(new Event("input")); };
    check();
  }

  /* ---------- lessons ---------- */
  var LESSONS = [
    { title: "Why reuse vocabularies?", short: "Why reuse", wt: "Try it: merge two datasets", w: w1, ref: ["concepts", "cool"],
      body: "<p>Imagine two universities publish lists of their staff as RDF. If each one invents its own words for &ldquo;name&rdquo; and &ldquo;teacher&rdquo;, the files are valid RDF, but a program cannot tell that they describe the same kind of thing.</p><p>Linked Data works because many publishers <b>agree on the same terms</b>. When you reuse <code>foaf:name</code> instead of inventing <code>myuni:fullName</code>, every tool, query and dataset that knows FOAF understands yours too, and merging data becomes free.</p>" },
    { title: "The workflow: reuse, extend, link", short: "Workflow", wt: "Six steps", w: w2, ref: ["concepts", "cool"],
      body: "<p>You do not need to design a vocabulary to publish data. Follow this order of preference for every term:</p><p><b>1. Reuse</b> an existing term &rarr; <b>2. Extend</b> it with a more specific one of your own &rarr; <b>3. Invent</b> only if nothing is close.</p><p>Click each step; the Turtle on the right grows with your data.</p>" },
    { title: "Finding the right term", short: "Find a term", wt: "What are you describing?", w: w3, ref: ["rdfs", "skos"],
      body: "<p>Most data falls into a few common kinds. For each kind there is a well-known vocabulary, so your first move is to <b>look</b>, not to design. You met many of them in the vocabulary table on the URIs page.</p>" },
    { title: "Map your table to vocabularies", short: "Map a table", wt: "Choose a term for each column", w: w4, ref: ["concepts"],
      body: "<p>Most real data starts as a spreadsheet or database table. Publishing it as RDF means choosing, for each <b>column</b>, a property, and for each <b>row</b>, a class and a URI.</p><p>Try the reused options and the invented ones, and compare the reuse score.</p>" },
    { title: "When nothing fits: extend, don't replace", short: "Mint your own", wt: "Link your terms to reused ones", w: w5, ref: ["rdfs", "rdfsSub", "rdfsSubP"],
      body: "<p>Sometimes you need a term that no vocabulary has, for example a <i>graduate student</i>. Create it in your own namespace, but declare how it <b>relates to a reused term</b>.</p><p>With <code>rdfs:subClassOf</code> and <code>rdfs:subPropertyOf</code>, RDFS inference does the rest: queries written with the reused terms also find your data.</p>" },
    { title: "Link out and ship it", short: "Link out", wt: "Challenge: make it publishable", w: w6, ref: ["cool", "owlPrimer"],
      body: "<p>The last step is what turns RDF into <b>Linked</b> Data: link your things to well-known identifiers such as DBpedia or Wikidata with <code>owl:sameAs</code>, label everything for humans, and use only reused terms where they exist.</p>" }
  ];

  var nav = $("lessonNav");
  LESSONS.forEach(function (l, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = (i + 1) + " · " + l.short;
    b.onclick = function () { load(i); }; nav.appendChild(b);
  });
  function load(i) {
    var l = LESSONS[i];
    [].forEach.call(nav.children, function (b, j) { b.classList.toggle("on", j === i); });
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = l.title; $("lsBody").innerHTML = l.body + Refs.html(l.ref); $("hdrPage").textContent = l.title; $("wTitle").textContent = l.wt;
    l.w($("widget"));
  }
  load(0);
})();
