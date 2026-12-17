(function () {
  var T = Turtle, S = Sparql, E = Editor, esc = E.esc;
  var P = "@prefix ex: <http://example.org/> .\n@prefix kmitl: <http://kmitl.example/> .\n@prefix nii: <https://www.nii.ac.jp/> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n@prefix schema: <https://schema.org/> .\n@prefix org: <http://www.w3.org/ns/org#> .\n@prefix dcterms: <http://purl.org/dc/terms/> .\n@prefix geo: <http://www.w3.org/2003/01/geo/wgs84_pos#> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .\n@prefix dbr: <http://dbpedia.org/resource/> .";
  var SW = { rdfs: true };
  function hq(src) { return esc(src).replace(/\?\w+/g, '<span class="t-var">$&</span>').replace(/\b(SELECT|WHERE|PREFIX)\b/g, '<span class="t-kw">$1</span>'); }
  function plain(t, pf) { return !t ? "" : t.k === "lit" ? t.v : T.termLabel(t, pf, false); }
  function runQ(src, all) { return S.run(S.parse("PREFIX foaf: <http://xmlns.com/foaf/0.1/>\nPREFIX org: <http://www.w3.org/ns/org#>\n" + src), all); }
  function table(res, pf) {
    var h = '<table class="tbl"><thead><tr>' + res.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>";
    res.rows.forEach(function (r) { h += "<tr>" + res.vars.map(function (v) { return "<td>" + esc(plain(r.cells[v], pf)) + "</td>"; }).join("") + "</tr>"; });
    if (!res.rows.length) h += '<tr><td colspan="' + res.vars.length + '" class="dim">No results.</td></tr>';
    return h + "</tbody></table>";
  }
  /* one question, run on whatever is on the graph */
  function asker(title, q) {
    return function (ctx, el, pf) {
      var res = runQ(q, ctx.all);
      el.innerHTML = '<h3 class="card-t" style="margin-bottom:6px">' + title + ' <span class="badge' + (res.rows.length ? " ok" : "") + '">' + res.rows.length + '</span></h3><pre class="snip">' + hq(q) + "</pre>" + table(res, pf);
    };
  }
  var own = function (t) { return t.p.v.indexOf("http://example.org/") === 0 || (t.p.v === T.RDF_TYPE && t.o.k === "iri" && t.o.v.indexOf("http://example.org/") === 0); };
  var noOwn = function (c) { return !c.asserted.some(own); };
  var allOf = function (ix) { return function (c) { return ix.every(function (i) { return c.has_card(i); }); }; };
  var noneOf = function (ix) { return function (c) { return !ix.some(function (i) { return c.has_card(i); }); }; };

  /* reasons for lesson 2 */
  var WHY2 = [
    ["foaf:Person", 1, "the standard class for people."], ["ex:Human", 0, "invented: nobody else uses this word."],
    ["foaf:name", 1, "the usual property for a person's name."], ["ex:fullName", 0, "invented: foaf:name already means this."],
    ["schema:email", 1, "schema.org already has an email property."], ["ex:emailAddress", 0, "invented: schema:email already exists."],
    ["org:memberOf", 1, "W3C Organization ontology."], ["ex:belongsTo", 0, "invented and vague: belongs how?"],
    ["foaf:mbox", 1, "reused: FOAF's email property. Its value is a mailto: URL, not a plain string."]
  ];
  function why2(ctx, el) {
    var good = ctx.placed.filter(function (i) { return WHY2[i][1]; }).length, bad = ctx.placed.length - good, pct = ctx.placed.length ? Math.round(100 * good / ctx.placed.length) : 0;
    el.innerHTML = '<h3 class="card-t" style="margin-bottom:6px">Reuse score <span class="badge' + (pct === 100 && ctx.placed.length ? " ok" : "") + '">' + pct + "%</span></h3>" +
      '<div class="mq-bar"><i style="width:' + pct + "%;background:" + (pct === 100 && ctx.placed.length ? "#1a8a4a" : pct >= 50 ? "#E35205" : "#c0261c") + '"></i></div>' +
      (ctx.placed.length ? '<ul class="ld-why">' + ctx.placed.map(function (i) { return '<li class="' + (WHY2[i][1] ? "ok" : "no") + '"><b>' + esc(WHY2[i][0]) + "</b> " + WHY2[i][2] + "</li>"; }).join("") + "</ul>" : '<p class="small" style="margin:8px 0 0">Place cards to see which terms are reused and which are invented.</p>');
  }

  /* exercise builder: good = reused cards needed, bad = invented lookalikes */
  function ex(name, cards, good, task, hint) {
    return { name: name, cards: cards, task: task, hint: hint, show: good,
      goals: [["The reused card for every fact (" + good.length + ")", allOf(good)], ["No invented term on the graph", function (c) { return noOwn(c); }], ["Exactly " + good.length + " cards", function (c) { return c.asserted.length === good.length; }]] };
  }

  BG.start({
    prefixes: P, noOwl: true, splitBox: true,
    lessons: [
      { title: "Why reuse vocabularies?", short: "Why reuse", ref: ["concepts", "cool"], noTbox: true,
        body: "<p>Two universities each published a list of staff. You want to merge the files and ask <b>one question</b> of both.</p><p>That only works if they described their people with the <b>same words</b>. If each invented its own (<code>kmitl:fullName</code>, <code>nii:nom</code>), a machine sees unrelated words. If both reused a shared vocabulary such as <b>FOAF</b>, one query works on every source.</p>",
        cards: ["kmitl:alice kmitl:fullName \"Alice Smith\" .", "kmitl:alice foaf:name \"Alice Smith\" .", "kmitl:bob kmitl:fullName \"Bob Jones\" .", "kmitl:bob foaf:name \"Bob Jones\" .", "nii:carol nii:nom \"Carol Lee\" .", "nii:carol foaf:name \"Carol Lee\" .", "nii:dave nii:nom \"Dave Kim\" .", "nii:dave foaf:name \"Dave Kim\" ."],
        task: "Merge the two staff lists on the graph: put <b>one card per person</b> (four people). Choose the cards so that the <b>one question below finds all four names</b>.",
        goals: [["One card for each of the four people", function (c) { var s = {}; c.asserted.forEach(function (t) { s[t.s.v] = 1; }); return Object.keys(s).length === 4 && c.asserted.length === 4; }], ["The question finds all 4 names", function (c) { try { return runQ("SELECT ?name WHERE { ?p foaf:name ?name }", c.all).rows.length === 4; } catch (e) { return false; } }]],
        hint: "Both universities can be asked with <code>foaf:name</code>, but only the cards that actually use <code>foaf:name</code> answer it.", show: [1, 3, 5, 7],
        extra: asker("The one question", "SELECT ?name\nWHERE {\n  ?p foaf:name ?name .\n}") },
      { title: "Finding the right term", short: "Find a term", ref: ["concepts"], noTbox: true,
        body: "<p>Before inventing a word, <b>search for an existing one</b>. For people, <b>FOAF</b> is understood almost everywhere. For emails, <b>schema.org</b> works. For membership, the W3C <b>Organization</b> ontology (<code>org:</code>).</p><p>Each fact below has two cards: one <b>reuses</b> a known term, one <b>invents</b> its own.</p>",
        cards: ["ex:alice a ex:Human .", "ex:alice a foaf:Person .", "ex:alice ex:fullName \"Alice Smith\" .", "ex:alice foaf:name \"Alice Smith\" .", "ex:alice ex:emailAddress \"alice@kmitl.ac.th\" .", "ex:alice schema:email \"alice@kmitl.ac.th\" .", "ex:alice ex:belongsTo ex:kmitl .", "ex:alice org:memberOf ex:kmitl .", "ex:alice foaf:mbox <mailto:alice@kmitl.ac.th> ."],
        task: "Describe <b>Alice</b>: what she is, her name, her email and where she belongs. For each, choose the card that <b>reuses</b> an existing term. (There are two good ways to say the email.)",
        goals: [["The reused card for each of the four facts", function (c) { return allOf([1, 3, 7])(c) && (c.has_card(5) || c.has_card(8)); }], ["No invented term", noneOf([0, 2, 4, 6])]],
        hint: "Terms from FOAF, schema.org and the W3C <code>org:</code> vocabulary are reused. Terms starting with <code>ex:</code> are invented. Email can be <code>schema:email</code> or <code>foaf:mbox</code>.", show: [1, 3, 5, 7],
        extra: (function () { var map = [1, 0, 3, 2, 5, 4, 7, 6, 8]; return function (ctx, el) { why2({ placed: ctx.placed.map(function (i) { return map[i]; }) }, el); }; })() },
      { title: "Nothing fits? Extend, don't replace", short: "Extend", ref: ["rdfs", "rdfsSub", "rdfsSubP"], switches: true, rdfsOn: false,
        body: "<p>Sometimes you need something more specific than the standard terms: <code>ex:GraduateStudent</code>, <code>ex:studiesAt</code>. Create your own, but <b>attach it to a reused term</b> with <code>rdfs:subClassOf</code> or <code>rdfs:subPropertyOf</code>.</p><p>Then tools that only know FOAF and <code>org:</code> still understand your data (switch <b>RDFS</b> on to see).</p>",
        cards: ["ex:GraduateStudent rdfs:subClassOf foaf:Person .", "ex:studiesAt rdfs:subPropertyOf org:memberOf .", "foaf:Person rdfs:subClassOf ex:GraduateStudent .", "ex:studiesAt rdfs:subPropertyOf foaf:knows .", "ex:alice a foaf:Person .", "ex:alice org:memberOf ex:kmitl .", "ex:bob a foaf:Person .", "ex:bob ex:studiesAt ex:nii .", "ex:carol a ex:GraduateStudent .", "ex:carol ex:studiesAt ex:kmitl ."],
        task: "Bob and Carol use <b>your own</b> terms. Add the <b>two right links</b> to reused terms and switch <b>RDFS on</b>, so both questions find <b>all 3 people</b>.",
        goals: [["The class link, in the right direction", function (c) { return c.has_card(0) && !c.has_card(2); }], ["The property link, to the right term", function (c) { return c.has_card(1) && !c.has_card(3); }], ["The RDFS switch is on", function (c) { return c.mode.rdfs; }], ["Both questions find all 3 people", function (c) { try { return runQ("SELECT ?p WHERE { ?p a foaf:Person }", c.all).rows.length === 3 && runQ("SELECT ?p WHERE { ?p org:memberOf ?o }", c.all).rows.length === 3; } catch (e) { return false; } }]],
        hint: "A <b>GraduateStudent</b> is a kind of <b>Person</b> (small class first), and <b>studiesAt</b> is a kind of <b>memberOf</b>. Watch the direction of <code>subClassOf</code>.", initial: [4, 5, 6, 7, 8, 9], show: [0, 1, 4, 5, 6, 7, 8, 9], showSwitches: SW,
        extra: function (ctx, el, pf) {
          var a = runQ("SELECT ?p WHERE { ?p a foaf:Person }", ctx.all), b = runQ("SELECT ?p ?org WHERE { ?p org:memberOf ?org }", ctx.all);
          el.innerHTML = '<h3 class="card-t" style="margin-bottom:6px">Who is a foaf:Person? <span class="badge' + (a.rows.length === 3 ? " ok" : "") + '">' + a.rows.length + " / 3</span></h3>" + table(a, pf) +
            '<h3 class="card-t" style="margin:12px 0 6px">Who is a member of an organization? <span class="badge' + (b.rows.length === 3 ? " ok" : "") + '">' + b.rows.length + " / 3</span></h3>" + table(b, pf) +
            '<p class="small" style="margin:8px 0 0">Rules for your own terms: use a namespace <b>you control</b>, give each an <code>rdfs:label</code>, and always connect it to the closest reused term.</p>';
        } },
      { title: "Link out and ship it", short: "Link out", ref: ["cool", "owlPrimer"], noTbox: true,
        body: "<p>Last steps before publishing: give every thing a <b>readable label</b>, use <b>reused</b> types and properties, and <b>link your things to well-known ones</b>. Saying <code>ex:bangkok owl:sameAs dbr:Bangkok</code> lets anyone who knows DBpedia follow the link to more data. That is what makes it <i>Linked</i> Data.</p>",
        cards: ["ex:kmitl a ex:University .", "ex:kmitl a schema:CollegeOrUniversity .", "ex:kmitl rdfs:label \"KMITL\"@en .", "ex:kmitl ex:locatedIn ex:bangkok .", "ex:kmitl schema:location ex:bangkok .", "ex:bangkok a ex:City .", "ex:bangkok a schema:City .", "ex:bangkok rdfs:label \"Bangkok\"@en .", "ex:bangkok owl:sameAs ex:Krung .", "ex:bangkok owl:sameAs dbr:Bangkok ."],
        task: "Make the KMITL data <b>ready to publish</b>: KMITL and Bangkok, each with a type, a label, KMITL's location, and Bangkok linked to DBpedia.",
        goals: [["KMITL and Bangkok both have a label", allOf([2, 7])], ["Both types come from a reused vocabulary", function (c) { return c.has_card(1) && c.has_card(6) && !c.has_card(0) && !c.has_card(5); }], ["The location uses a reused property", function (c) { return c.has_card(4) && !c.has_card(3); }], ["Bangkok is linked to DBpedia with owl:sameAs", function (c) { return c.has_card(9) && !c.has_card(8); }]],
        hint: "Pick <code>schema:</code> types and <code>schema:location</code>; add both labels; link to <code>dbr:Bangkok</code>, a name that other datasets know.", show: [1, 2, 4, 6, 7, 9] },
      { title: "Exercises", short: "Exercises", ref: ["concepts"], noTbox: true,
        body: "<p>Five practice questions. Use the numbered circles; a circle turns green when you solve it. In each, some cards use an <b>invented</b> term where a reused one already exists.</p>",
        exercises: [
          ex("A book", ["ex:book1 ex:name \"Semantic Web Primer\" .", "ex:book1 dcterms:title \"Semantic Web Primer\" .", "ex:book1 ex:author ex:alice .", "ex:book1 dcterms:creator ex:alice .", "ex:alice dcterms:title \"Alice Smith\" .", "ex:alice foaf:name \"Alice Smith\" ."], [1, 3, 5], "Describe a <b>book</b> and its author with <b>3 cards</b>, all reused terms. (A person's name is not a <i>title</i>.)", "Documents use <code>dcterms:title</code>, people use <code>foaf:name</code>."),
          ex("A place", ["ex:kmitl ex:latitude \"13.7279\"^^xsd:decimal .", "ex:kmitl geo:lat \"13.7279\"^^xsd:decimal .", "ex:kmitl ex:longitude \"100.7757\"^^xsd:decimal .", "ex:kmitl geo:long \"100.7757\"^^xsd:decimal .", "ex:kmitl ex:placeName \"KMITL\" .", "ex:kmitl rdfs:label \"KMITL\"@en ."], [1, 3, 5], "Give KMITL its <b>coordinates and a name</b> with <b>3 cards</b>, all reused terms.", "The small <code>geo:</code> vocabulary is the usual choice for coordinates; names use <code>rdfs:label</code>."),
          ex("An event", ["ex:ws a ex:Workshop .", "ex:ws a schema:Event .", "ex:ws ex:title \"Semantic Web Workshop\" .", "ex:ws schema:name \"Semantic Web Workshop\" .", "ex:ws ex:date \"2026-03-12\" .", "ex:ws schema:startDate \"2026-03-12\"^^xsd:date .", "ex:ws ex:where ex:kmitl .", "ex:ws schema:location ex:kmitl ."], [1, 3, 5, 7], "Describe a <b>workshop</b>: what it is, its name, its start date and where. <b>4 cards</b>, all reused.", "schema.org has types and properties for events: <code>schema:Event</code>, <code>schema:startDate</code>, <code>schema:location</code>."),
          ex("An organization", ["ex:kmitl a ex:University .", "ex:kmitl a org:Organization .", "ex:alice ex:worksFor ex:kmitl .", "ex:alice org:memberOf ex:kmitl .", "ex:kmitl ex:name \"KMITL\" .", "ex:kmitl rdfs:label \"KMITL\"@en ."], [1, 3, 5], "Say that <b>KMITL is an organization</b>, that <b>Alice is a member</b> of it, and give it a label. <b>3 cards</b>.", "The W3C <code>org:</code> vocabulary covers organizations and membership."),
          { name: "Is every ex: card bad?", noTbox: false,
            cards: ["ex:Student rdfs:subClassOf foaf:Person .", "ex:alice a ex:Student .", "ex:alice a foaf:Person .", "ex:Person rdfs:subClassOf ex:Student ."],
            task: "Inventing a <b>specific</b> class is fine <b>when you link it</b> to a reused one. Place the two cards that say <b>Alice is a Student</b> and that <b>Student is a kind of foaf:Person</b>.",
            goals: [["Alice is a Student, and Student is linked to foaf:Person", function (c) { return c.has_card(0) && c.has_card(1); }], ["No backwards link", function (c) { return !c.has_card(3); }], ["Exactly 2 cards", function (c) { return c.asserted.length === 2; }]],
            hint: "Your own term is welcome as long as it hangs below a reused one, in the right direction.", show: [0, 1] }
        ] },
      { title: "The workflow", short: "Workflow", solo: true, ref: ["concepts", "cool"],
        body: "<h3 class=\"dbsec\">Six steps</h3><ol class=\"ld-order\"><li><b>List your facts in plain words.</b> <i>Alice is a person, her name is Alice, she is a member of KMITL.</i></li><li><b>Search for existing terms</b> for every class and property, before inventing any.</li><li><b>Nothing fits? Extend, don't replace</b>: your own term, linked with <code>rdfs:subClassOf</code> or <code>rdfs:subPropertyOf</code>.</li><li><b>Mint good URLs</b> in a domain you control, that will not change (cool URLs don't change).</li><li><b>Link to well-known things</b> such as DBpedia with <code>owl:sameAs</code>.</li><li><b>Describe and publish</b>: labels, creator, licence; at your URLs, ideally with a SPARQL endpoint or download.</li></ol>" +
          "<h3 class=\"dbsec\">Where to search</h3><ul class=\"ld-where\"><li><a href=\"https://lov.linkeddata.es/dataset/lov\" target=\"_blank\" rel=\"noopener\">LOV: Linked Open Vocabularies ↗</a> &mdash; search thousands of vocabularies</li><li><a href=\"https://schema.org/docs/full.html\" target=\"_blank\" rel=\"noopener\">schema.org ↗</a> &mdash; browse the whole type hierarchy</li><li><a href=\"https://prefix.cc/\" target=\"_blank\" rel=\"noopener\">prefix.cc ↗</a> &mdash; find the namespace behind a prefix</li><li><a href=\"https://dbpedia.org/ontology/\" target=\"_blank\" rel=\"noopener\">DBpedia ontology ↗</a> &mdash; classes and properties used on Wikipedia data</li></ul>" +
          "<h3 class=\"dbsec\">Which term wins?</h3><ol class=\"ld-order\"><li>A <b>W3C standard</b> (rdf, rdfs, owl, skos, org, prov, dcat)</li><li>A <b>widely used</b> vocabulary (foaf, schema.org, dcterms)</li><li>A <b>domain</b> vocabulary used by your community</li><li>Your <b>own</b> term, linked to one of the above</li></ol>" +
          "<h3 class=\"dbsec\">How linked is your data? (5 stars)</h3><ol class=\"ld-stars\"><li>&#9733; On the web, <b>any format</b>, with an open licence</li><li>&#9733;&#9733; Machine-readable (a spreadsheet instead of a scan)</li><li>&#9733;&#9733;&#9733; A <b>non-proprietary</b> format (CSV instead of Excel)</li><li>&#9733;&#9733;&#9733;&#9733; Use <b>URLs and RDF</b> to name things</li><li>&#9733;&#9733;&#9733;&#9733;&#9733; <b>Link</b> your data to other people's data</li></ol>" }
    ]
  });
})();
