(function () {
  var T = Turtle, S = Sparql, R = Reasoner, $ = function (id) { return document.getElementById(id); };
  var esc = Editor.esc;

  var PRE = "@prefix ex: <http://example.org/> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n\n";
  /* One small graph per challenge keeps the picture readable. */
  var D_PEOPLE = PRE + 'ex:Alice a ex:Student ; foaf:name "Alice" .\nex:Bob a ex:Student ; foaf:name "Bob" .\nex:Carol a ex:Professor ; foaf:name "Carol" .\n';
  var D_CHAIN = PRE + 'ex:Alice foaf:name "Alice" ; ex:studiesAt ex:KMITL .\nex:Bob foaf:name "Bob" ; ex:studiesAt ex:NII .\nex:Eve foaf:name "Eve" ; ex:studiesAt ex:Todai .\n\nex:KMITL ex:locatedIn ex:Bangkok .\nex:NII ex:locatedIn ex:Tokyo .\nex:Todai ex:locatedIn ex:Tokyo .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Tokyo ex:locatedIn ex:Japan .\n';
  var D_CLASS = PRE + '# TBox\nex:Student rdfs:subClassOf ex:Person .\nex:Professor rdfs:subClassOf ex:Person .\nex:supervises rdfs:domain ex:Professor .\n\n# ABox\nex:Alice a ex:Student .\nex:Bob a ex:Student .\nex:Carol ex:supervises ex:Alice .\n';
  var D_PROP = PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:worksAt rdfs:subPropertyOf ex:affiliatedWith .\n\n# ABox\nex:Alice ex:studiesAt ex:KMITL .\nex:Bob ex:studiesAt ex:NII .\nex:Carol ex:worksAt ex:KMITL .\n';
  var D_SYM = PRE + '# TBox\nex:friendOf a owl:SymmetricProperty .\n\n# ABox\nex:Alice ex:friendOf ex:Bob .\nex:Carol ex:friendOf ex:Dave .\n';
  var D_TRN = PRE + '# TBox\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:KMITL a ex:University ; ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Thailand ex:locatedIn ex:Asia .\nex:Oxford a ex:University ; ex:locatedIn ex:UK .\nex:UK ex:locatedIn ex:Europe .\n';
  var D_INV = PRE + '# TBox\nex:supervises owl:inverseOf ex:supervisedBy .\n\n# ABox\nex:Carol ex:supervises ex:Alice ;\n  owl:sameAs ex:ProfCarol .\nex:ProfCarol ex:teaches ex:SemanticWeb101 .\n';
  var D_BOTH = PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:worksAt rdfs:subPropertyOf ex:affiliatedWith .\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:Alice ex:studiesAt ex:KMITL .\nex:Carol ex:worksAt ex:KMITL .\nex:Bob ex:studiesAt ex:Oxford .\nex:KMITL ex:locatedIn ex:Bangkok .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Thailand ex:locatedIn ex:Asia .\nex:Oxford ex:locatedIn ex:UK .\nex:UK ex:locatedIn ex:Europe .\n';
  var D_FREE = PRE + '# TBox\nex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .\nex:friendOf a owl:SymmetricProperty .\nex:locatedIn a owl:TransitiveProperty .\n\n# ABox\nex:Alice foaf:name "Alice" ; ex:studiesAt ex:KMITL ; ex:friendOf ex:Bob .\nex:Bob foaf:name "Bob" ; ex:studiesAt ex:NII .\nex:Carol foaf:name "Carol" .\nex:KMITL ex:locatedIn ex:Bangkok .\nex:NII ex:locatedIn ex:Tokyo .\nex:Bangkok ex:locatedIn ex:Thailand .\nex:Tokyo ex:locatedIn ex:Japan .\n';
  var base, PF;

  var HEAD = "PREFIX ex: <http://example.org/>\nPREFIX foaf: <http://xmlns.com/foaf/0.1/>\n\n";
  function starter(vars) { return HEAD + "SELECT " + vars + "\nWHERE {\n  # write your graph pattern here\n}\n"; }
  var NONE = {}, RS = { rdfs: true }, OW = { owl: true }, BOTH = { rdfs: true, owl: true };

  var DBP = [["Explore", [["Cities of Thailand", "A class (<code>dbo:City</code>), a property (<code>dbo:country</code>) and a label. <code>FILTER(lang(…)=\"en\")</code> keeps one language.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?city ?name\nWHERE {\n  ?city a dbo:City ;\n        dbo:country dbr:Thailand ;\n        rdfs:label ?name .\n  FILTER(lang(?name) = \"en\")\n}\nORDER BY ?name\nLIMIT 30"], ["Everything about Bangkok", "A variable in the <i>predicate</i> position lists every fact known about one resource.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?property ?value\nWHERE {\n  dbr:Bangkok ?property ?value .\n}\nLIMIT 100"], ["The English abstract of a page", "The text comes from the first paragraph of the Wikipedia article.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?abstract\nWHERE {\n  dbr:Bangkok dbo:abstract ?abstract .\n  FILTER(lang(?abstract) = \"en\")\n}"], ["Programming languages and their designers", "Two labels in one query: always filter the language of each.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?language ?designer\nWHERE {\n  ?l a dbo:ProgrammingLanguage ;\n     dbo:designer ?d ;\n     rdfs:label ?language .\n  ?d rdfs:label ?designer .\n  FILTER(lang(?language) = \"en\" && lang(?designer) = \"en\")\n}\nLIMIT 30"]]], ["Chains of 2 and 3 hops", [["People born in Bangkok", "One hop from a person to a place.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?person ?name\nWHERE {\n  ?person dbo:birthPlace dbr:Bangkok ;\n          rdfs:label ?name .\n  FILTER(lang(?name) = \"en\")\n}\nLIMIT 30"], ["Universities in Bangkok", "Class + a link to the city, with its English label.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?university ?name\nWHERE {\n  ?university a dbo:University ;\n              dbo:city dbr:Bangkok ;\n              rdfs:label ?name .\n  FILTER(lang(?name) = \"en\")\n}\nORDER BY ?name\nLIMIT 50"], ["Films by directors born in Thailand (3 hops)", "film → director → birth place → country.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?film ?director ?place\nWHERE {\n  ?film dbo:director ?director .\n  ?director dbo:birthPlace ?place .\n  ?place dbo:country dbr:Thailand .\n}\nLIMIT 30"], ["Where do the alumni of a university come from? (3 hops)", "person → university → city → country, a chain like the ones you wrote above.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?person ?university ?country\nWHERE {\n  ?person dbo:almaMater ?university .\n  ?university dbo:city ?city .\n  ?city dbo:country ?country .\n  ?university dbo:country dbr:Thailand .\n}\nLIMIT 30"]]], ["FILTER, OPTIONAL, ORDER BY", [["Biggest Thai cities, population if known", "<code>OPTIONAL</code> keeps rows that lack a population; <code>ORDER BY DESC</code> sorts them.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?name ?population\nWHERE {\n  ?city a dbo:City ;\n        dbo:country dbr:Thailand ;\n        rdfs:label ?name .\n  OPTIONAL { ?city dbo:populationTotal ?population }\n  FILTER(lang(?name) = \"en\")\n}\nORDER BY DESC(?population)\nLIMIT 20"], ["People born in Bangkok after 1990", "Compare dates with <code>FILTER</code>.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?name ?born\nWHERE {\n  ?person dbo:birthPlace dbr:Bangkok ;\n          dbo:birthDate ?born ;\n          rdfs:label ?name .\n  FILTER(lang(?name) = \"en\" && ?born > \"1990-01-01\"^^xsd:date)\n}\nORDER BY ?born\nLIMIT 30"], ["Languages whose name contains “script”", "Text search with <code>REGEX</code>; <code>\"i\"</code> ignores case.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?language\nWHERE {\n  ?l a dbo:ProgrammingLanguage ;\n     rdfs:label ?language .\n  FILTER(lang(?language) = \"en\" && REGEX(?language, \"script\", \"i\"))\n}\nORDER BY ?language"]]], ["Inference you already know", [["Types of Bangkok", "One city has many types, from <code>dbo:City</code> up to <code>owl:Thing</code>: the class hierarchy (<code>rdfs:subClassOf</code>) at work.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?type\nWHERE {\n  dbr:Bangkok a ?type .\n}"], ["Super-classes of dbo:City", "Ask the TBox directly: the <code>rdfs:subClassOf</code> links of the DBpedia ontology.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?superClass\nWHERE {\n  dbo:City rdfs:subClassOf ?superClass .\n}"], ["The same thing elsewhere (owl:sameAs)", "DBpedia links Bangkok to Wikidata, GeoNames and more. This is <code>owl:sameAs</code> from the OWL page.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?same\nWHERE {\n  dbr:Bangkok owl:sameAs ?same .\n}"], ["Categories of a page", "Wikipedia categories are SKOS-style concepts linked by <code>dct:subject</code>.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?category\nWHERE {\n  dbr:Bangkok dct:subject ?category .\n}\nLIMIT 30"]]], ["Beyond this page (not supported by our small engine)", [["Cities per country: COUNT and GROUP BY", "Aggregates summarise many rows into one number.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?country (COUNT(?city) AS ?cities)\nWHERE {\n  ?city a dbo:City ;\n        dbo:country ?country .\n}\nGROUP BY ?country\nORDER BY DESC(?cities)\nLIMIT 10"], ["Property paths: everything below dbo:Place", "<code>*</code> follows a property any number of times: transitivity written inside the query.", "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\nSELECT ?class\nWHERE {\n  ?class rdfs:subClassOf* dbo:Place .\n}\nLIMIT 50"]]]];
  var DB_PRE = "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\nPREFIX dct: <http://purl.org/dc/terms/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX owl: <http://www.w3.org/2002/07/owl#>\nPREFIX xsd: <http://www.w3.org/2001/XMLSchema#>\n\n";
  function dbBody() {
    var n = 0, h = "<p><b>DBpedia</b> turns Wikipedia into a huge RDF graph (hundreds of millions of triples) and publishes a public SPARQL endpoint. Everything you practised, patterns, chains, <code>FILTER</code>, <code>OPTIONAL</code>, class hierarchies and <code>owl:sameAs</code>, works there on real data.</p>" +
      "<p><a class=\"dbbtn\" href=\"https://dbpedia.org/sparql\" target=\"_blank\" rel=\"noopener\">Open the DBpedia SPARQL endpoint ↗</a></p>" +
      "<p class=\"small\">Each example below has two buttons: <b>Copy</b> puts the query on your clipboard to paste into the endpoint; <b>Run on DBpedia ↗</b> opens the endpoint with the query already filled in. The queries are not run on this page, and the live data may change, so your results can differ. Always keep a <code>LIMIT</code>: the data is big.</p>";
    DBP.forEach(function (g) {
      h += "<h3 class=\"dbsec\">" + g[0] + "</h3>";
      g[1].forEach(function (q) {
        var url = "https://dbpedia.org/sparql?default-graph-uri=" + encodeURIComponent("http://dbpedia.org") + "&query=" + encodeURIComponent(q[2]) + "&format=" + encodeURIComponent("text/html") + "&timeout=30000";
        h += "<div class=\"dbq\"><div class=\"dbq-t\"><span class=\"dbq-n\">" + (++n) + "</span> " + q[0] + "</div><div class=\"small\">" + q[1] + "</div>" +
          "<pre class=\"snip dbq-code\">" + Editor.highlight(q[2].replace(DB_PRE, "")).replace(/\n$/, "") + "</pre>" +
          "<div class=\"dbq-b\"><button class=\"btn ghost dbcopy\" data-i=\"" + (n - 1) + "\">Copy</button><a class=\"btn primary\" href=\"" + url.replace(/&/g, "&amp;") + "\" target=\"_blank\" rel=\"noopener\">Run on DBpedia ↗</a></div></div>";
      });
    });
    return h + "<p class=\"small\">Prefixes used (already included in each query): <code>dbo:</code> ontology, <code>dbr:</code> resources, <code>dct:</code>, <code>rdfs:</code>, <code>owl:</code>, <code>xsd:</code>.</p>";
  }
  var LESSONS = [
    { title: "SELECT basics", chips: ["?x foaf:name ?name ."], junk: ["?x foaf:mbox ?name .", "?name foaf:name ?x .", "?x rdfs:label ?name .", "?x ex:name ?name ."], short: "Basics", data: D_PEOPLE, mode: NONE, ref: ["sparql"],
      body: "<p>A query has two parts: <code>SELECT</code> says which <b>variables</b> to return, and <code>WHERE { … }</code> holds a <b>triple pattern</b>. A triple pattern is a triple in which any position may be a <code>?variable</code>. The engine returns every way of filling the variables so that the triple exists in the graph.</p><p>The simplest pattern has one variable for the subject and one for the value:</p><pre class=\"snip\"><span class=\"t-var\">?x</span> <span class=\"t-iri\">foaf:name</span> <span class=\"t-var\">?name</span> .</pre><p>Read it as &ldquo;find every <code>?x</code> that has a <code>foaf:name</code>, and call that value <code>?name</code>&rdquo;. Each match is one row of the result.</p>",
      task: "List the <b>names</b> of everybody in the data. Select <code>?name</code>.", query: HEAD + "SELECT ?name\nWHERE {\n  # one triple pattern, e.g.  ?x foaf:name ?name .\n}\n",
      check: { vars: ["name"], expected: [["Alice"], ["Bob"], ["Carol"]] },
      solution: HEAD + "SELECT ?name\nWHERE {\n  ?x foaf:name ?name .\n}\n",
      hint: "Write exactly the pattern from above inside the braces: <code>?x foaf:name ?name .</code> (don't forget the dot)." },
    { title: "Adding a type", chips: ["?x a ex:Student .", "?x foaf:name ?name ."], junk: ["?x a ex:Person .", "?x a ex:Professor .", "?name a ex:Student .", "?x ex:Student ?name ."], short: "Types", data: D_PEOPLE, mode: NONE, ref: ["sparql"],
      body: "<p>Add a second pattern about the <b>same variable</b> and you narrow the answer: both patterns must hold for the same <code>?x</code>. This is a <b>join</b>.</p><p>Here <code>?x a ex:Student</code> keeps only the things typed as students. The Turtle shorthands work in queries too: <code>a</code> means <code>rdf:type</code>, and <code>;</code> repeats the subject:</p><pre class=\"snip\"><span class=\"t-var\">?x</span> <span class=\"t-a\">a</span> <span class=\"t-iri\">ex:Student</span> ;\n   <span class=\"t-iri\">foaf:name</span> <span class=\"t-var\">?name</span> .</pre>",
      task: "Return the <b>names</b> of the <b>students</b> only (not the professor). Select <code>?name</code>.", query: starter("?name"),
      check: { vars: ["name"], expected: [["Alice"], ["Bob"]] },
      solution: HEAD + "SELECT ?name\nWHERE {\n  ?x a ex:Student ;\n     foaf:name ?name .\n}\n",
      hint: "Start from the previous query and add a second pattern: <code>?x a ex:Student .</code>" },
    { title: "Chaining: 2 hops", chips: ["?p foaf:name ?name .", "?p ex:studiesAt ?uni .", "?uni ex:locatedIn ex:Tokyo ."], junk: ["?p ex:worksAt ?uni .", "?uni ex:locatedIn ex:Tokyo .", "ex:Tokyo ex:locatedIn ?uni .", "?uni a ex:University ."], data: D_CHAIN, short: "2 hops", mode: NONE, ref: ["sparql"],
      body: "<p>Reuse a variable in two patterns and you have <b>joined</b> them: the object of one pattern becomes the subject of the next. That follows a path through the graph.</p><p><code>?person → ex:studiesAt → ?uni → ex:locatedIn → ex:Tokyo</code> is a path of two edges, written as two patterns that share <code>?uni</code>.</p>",
      task: "Return the <b>names</b> of people who study at a university located in <code>ex:Tokyo</code>. Select <code>?name</code>.", query: starter("?name"),
      check: { vars: ["name"], expected: [["Bob"], ["Eve"]] },
      solution: HEAD + "SELECT ?name\nWHERE {\n  ?p foaf:name ?name ;\n     ex:studiesAt ?uni .\n  ?uni ex:locatedIn ex:Tokyo .\n}\n",
      hint: "<code>?p ex:studiesAt ?uni .</code> then <code>?uni ex:locatedIn ex:Tokyo .</code> and ask for the person's <code>foaf:name</code>." },
    { title: "Chaining: 3 hops", chips: ["?p foaf:name ?name .", "?p ex:studiesAt ?uni .", "?uni ex:locatedIn ?city .", "?city ex:locatedIn ?country ."], junk: ["?country ex:locatedIn ?city .", "?p ex:friendOf ?uni .", "?uni foaf:name ?city .", "?p ex:locatedIn ?uni ."], data: D_CHAIN, short: "3 hops", mode: NONE, ref: ["sparql"],
      body: "<p>The chain can be as long as you like. Each extra hop is just one more pattern that shares a variable with the previous one. Notice that the middle variables (<code>?uni</code>, <code>?city</code>) are joined but not returned.</p>",
      task: "For each person, return their <b>name</b> and the <b>country</b> of the city that their university is in. Select <code>?name ?country</code>: person → university → city → country.", query: starter("?name ?country"),
      check: { vars: ["name", "country"], expected: [["Alice", "ex:Thailand"], ["Bob", "ex:Japan"], ["Eve", "ex:Japan"]] },
      solution: HEAD + "SELECT ?name ?country\nWHERE {\n  ?p foaf:name ?name ;\n     ex:studiesAt ?uni .\n  ?uni ex:locatedIn ?city .\n  ?city ex:locatedIn ?country .\n}\n",
      hint: "Four patterns: name and <code>studiesAt ?uni</code>, then <code>?uni ex:locatedIn ?city</code>, then <code>?city ex:locatedIn ?country</code>." },
    { title: "Needs RDFS: classes", chips: ["?x a ex:Person ."], junk: ["?x a ex:Student .", "?x a ex:Professor .", "?x ex:Person ?y .", "ex:Person a ?x ."], data: D_CLASS, short: "RDFS 1", mode: RS, ref: ["sparqlEnt", "rdfs"],
      body: "<p>Nobody in this data is <i>written</i> as an <code>ex:Person</code>. But the schema says students and professors are persons, and that anyone who supervises is a professor. A query over the plain triples cannot see that. With <b>RDFS inference</b> the reasoner adds the missing <code>rdf:type</code> triples first.</p><p>Run the query below with inference off, then switch RDFS on.</p>",
      task: "Find every <code>ex:Person</code>. Select <code>?x</code>. <i>This task is checked with RDFS inference on.</i>", query: starter("?x"),
      check: { vars: ["x"], expected: [["ex:Alice"], ["ex:Bob"], ["ex:Carol"]] },
      solution: HEAD + "SELECT ?x\nWHERE {\n  ?x a ex:Person .\n}\n",
      hint: "A single pattern: <code>?x a ex:Person .</code> Then try the RDFS switch. Carol appears too, because <code>ex:supervises</code> has the domain <code>ex:Professor</code>." },
    { title: "Needs RDFS: properties", chips: ["?x ex:affiliatedWith ex:KMITL ."], junk: ["?x ex:studiesAt ex:KMITL .", "?x ex:worksAt ex:KMITL .", "ex:KMITL ex:affiliatedWith ?x .", "?x ex:affiliatedWith ex:NII ."], data: D_PROP, short: "RDFS 2", mode: RS, ref: ["sparqlEnt", "rdfs"],
      body: "<p>Alice <i>studies at</i> KMITL and Carol <i>works at</i> KMITL, but nobody wrote <code>ex:affiliatedWith</code>. The schema says both are sub-properties of it, so RDFS inference copies each fact under the broader property.</p>",
      task: "Who is <code>ex:affiliatedWith</code> <code>ex:KMITL</code>? Select <code>?x</code>. <i>Checked with RDFS inference on.</i>", query: starter("?x"),
      check: { vars: ["x"], expected: [["ex:Alice"], ["ex:Carol"]] },
      solution: HEAD + "SELECT ?x\nWHERE {\n  ?x ex:affiliatedWith ex:KMITL .\n}\n",
      hint: "<code>?x ex:affiliatedWith ex:KMITL .</code> returns nothing until RDFS is switched on." },
    { title: "Needs OWL: symmetric", chips: ["ex:Bob ex:friendOf ?f ."], junk: ["ex:Bob ex:knows ?f .", "ex:Alice ex:friendOf ?f .", "ex:Bob foaf:name ?f .", "?f ex:friendOf ex:Carol ."], data: D_SYM, short: "OWL 1", mode: OW, ref: ["sparqlEnt", "owlPrimer"],
      body: "<p>The data says <i>Alice friendOf Bob</i> and declares <code>ex:friendOf</code> to be a <b>symmetric</b> property. Asking from Bob's side only works once OWL inference has added the reverse triple.</p>",
      task: "Who are <code>ex:Bob</code>'s friends? Select <code>?f</code>. <i>Checked with OWL inference on.</i>", query: starter("?f"),
      check: { vars: ["f"], expected: [["ex:Alice"]] },
      solution: HEAD + "SELECT ?f\nWHERE {\n  ex:Bob ex:friendOf ?f .\n}\n",
      hint: "<code>ex:Bob ex:friendOf ?f .</code> Bob is the <i>subject</i> here, but in the data he is only the object." },
    { title: "Needs OWL: transitive", chips: ["?u a ex:University .", "?u ex:locatedIn ex:Asia ."], junk: ["?u a ex:City .", "ex:Asia ex:locatedIn ?u .", "?u ex:locatedIn ex:Europe .", "?u ex:studiesAt ex:Asia ."], data: D_TRN, short: "OWL 2", mode: OW, ref: ["sparqlEnt", "owlPrimer"],
      body: "<p>KMITL is in Bangkok, Bangkok is in Thailand, Thailand is in Asia. Without inference you would need to know how many hops to write. Because <code>ex:locatedIn</code> is <b>transitive</b>, OWL inference adds every shortcut, so a <i>single</i> pattern reaches Asia.</p>",
      task: "Which <code>ex:University</code> is <code>ex:locatedIn</code> <code>ex:Asia</code>? (Oxford is not.) Select <code>?u</code>. <i>Checked with OWL inference on.</i>", query: starter("?u"),
      check: { vars: ["u"], expected: [["ex:KMITL"]] },
      solution: HEAD + "SELECT ?u\nWHERE {\n  ?u a ex:University ;\n     ex:locatedIn ex:Asia .\n}\n",
      hint: "<code>?u a ex:University ; ex:locatedIn ex:Asia .</code> In the plain data KMITL is 3 hops away from Asia." },
    { title: "Needs OWL: inverse + sameAs", chips: ["ex:Alice ex:supervisedBy ?prof .", "?prof ex:teaches ?course ."], junk: ["ex:Alice ex:supervises ?prof .", "?course ex:teaches ?prof .", "ex:Alice ex:teaches ?course .", "?prof ex:studiesAt ?course ."], data: D_INV, short: "OWL 3", mode: OW, ref: ["sparqlEnt", "owlPrimer"],
      body: "<p>Two facts are hidden here. Nobody wrote <code>ex:supervisedBy</code>: it is the <b>inverse</b> of <code>ex:supervises</code>. And the course is taught by <code>ex:ProfCarol</code>, who is declared <code>owl:sameAs</code> Carol, so facts about one hold for the other.</p><p>The query is a 2-hop chain that needs both kinds of inference.</p>",
      task: "Which course does Alice's supervisor teach? Select <code>?course</code>. <i>Checked with OWL inference on.</i>", query: starter("?course"),
      check: { vars: ["course"], expected: [["ex:SemanticWeb101"]] },
      solution: HEAD + "SELECT DISTINCT ?course\nWHERE {\n  ex:Alice ex:supervisedBy ?prof .\n  ?prof ex:teaches ?course .\n}\n",
      hint: "<code>ex:Alice ex:supervisedBy ?prof .</code> then <code>?prof ex:teaches ?course .</code> Click a result row to see the chain of inferred triples." },
    { title: "RDFS + OWL together", chips: ["?person ex:affiliatedWith ?u .", "?u ex:locatedIn ex:Asia ."], junk: ["?person ex:studiesAt ?u .", "?u ex:locatedIn ex:Europe .", "?person ex:worksAt ?u .", "?person foaf:name ?name ."], data: D_BOTH, short: "Both", mode: BOTH, ref: ["sparqlEnt"],
      body: "<p>Some questions need both. Here the answer depends on a sub-property (RDFS: studies/works at ⊑ affiliated with) <i>and</i> a transitive property (OWL: located in). Try the query with only one of the switches on: neither is enough.</p>",
      task: "Return everyone <code>ex:affiliatedWith</code> a university that is <code>ex:locatedIn</code> <code>ex:Asia</code>. Select <code>?person</code>. <i>Checked with both switched on.</i>", query: starter("?person"),
      check: { vars: ["person"], expected: [["ex:Alice"], ["ex:Carol"]] },
      solution: HEAD + "SELECT DISTINCT ?person\nWHERE {\n  ?person ex:affiliatedWith ?u .\n  ?u ex:locatedIn ex:Asia .\n}\n",
      hint: "<code>?person ex:affiliatedWith ?u .</code> then <code>?u ex:locatedIn ex:Asia .</code> Bob is excluded because his university is in Europe." },
    { title: "Free play", data: D_FREE, short: "Free play", mode: null, ref: ["sparql"],
      body: "<p>Explore. More of SPARQL you can use here: <code>DISTINCT</code>, <code>ORDER BY ?x</code> / <code>DESC(?x)</code>, <code>LIMIT n</code>, <code>OPTIONAL { … }</code>, and <code>FILTER</code> with <code>=</code>, <code>!=</code>, <code>REGEX(?x, \"^A\")</code>, <code>CONTAINS</code>, <code>STR</code>, <code>BOUND</code>. Use <code>SELECT *</code> to see every variable.</p>",
      task: "", query: HEAD + "SELECT ?name ?friend\nWHERE {\n  ?p foaf:name ?name .\n  OPTIONAL { ?p ex:friendOf ?friend }\n}\nORDER BY ?name\n" },
    { title: "Real data: DBpedia", data: D_PEOPLE, short: "DBpedia", mode: null, solo: true, ref: ["sparql"], body: dbBody(), task: "", query: HEAD + "SELECT ?name WHERE { ?x foaf:name ?name }\n" }
  ];

  /* ---------- state ---------- */
  var cur = 0, sel = -1, view = "all", cache = {}, ed, last = null, timer;
  var modeKey = function (m) { return (m.rdfs ? "r" : "") + (m.owl ? "o" : ""); };
  function inferred(m) { var k = modeKey(m); return cache[k] || (cache[k] = R.infer(base.triples, PF, m)); }
  function curMode() { return { rdfs: $("swRdfs").checked, owl: $("swOwl").checked }; }
  function modeName(m) { return m.rdfs && m.owl ? "RDFS and OWL" : m.rdfs ? "RDFS" : m.owl ? "OWL" : "no inference"; }

  /* ---------- query highlighting ---------- */
  var KW = /^(PREFIX|SELECT|DISTINCT|WHERE|FILTER|OPTIONAL|ORDER|BY|ASC|DESC|LIMIT|REGEX|STR|CONTAINS|STRSTARTS|LCASE|BOUND)$/i;
  function hq(src) {
    var toks; try { toks = S.tokenize(src); } catch (e) { return esc(src) + "\n"; }
    var out = "", last = 0;
    toks.forEach(function (t) {
      out += esc(src.slice(last, t.i));
      var cls = { cm: "t-cm", iri: "t-iri", var: "t-var", str: "t-str", lang: "t-str", num: "t-num", dt: "t-kw", pname: "t-iri" }[t.t] || "";
      if (t.t === "word") cls = t.v === "a" ? "t-a" : KW.test(t.v) ? "t-kw" : /^(true|false)$/.test(t.v) ? "t-num" : "";
      out += cls ? '<span class="' + cls + '">' + esc(t.v) + "</span>" : esc(t.v); last = t.i + t.v.length;
    });
    return out + esc(src.slice(last)) + "\n";
  }

  /* ---------- UI setup ---------- */
  var nav = $("lessonNav");
  LESSONS.forEach(function (ls, i) {
    var b = document.createElement("button"); b.textContent = (i + 1) + " · " + ls.short; b.setAttribute("role", "tab");
    b.onclick = function () { load(i); }; nav.appendChild(b);
  });
  $("swRdfs").onchange = $("swOwl").onchange = function () { sel = -1; run(); };
  [].forEach.call($("viewSeg").children, function (b) { b.onclick = function () { view = b.getAttribute("data-v"); [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x === b); }); draw(); }; });
  $("relayout").onclick = function () { Graph.relayout(); };
  var qIn = $("qIn");
  ed = Editor.attach(qIn, $("qHl"), function (now) { clearTimeout(timer); timer = setTimeout(function () { sel = -1; run(); }, now ? 0 : 350); }, hq);

  function load(i) {
    cur = i; var ls = LESSONS[i]; sel = -1;
    base = T.parse(ls.data); PF = base.prefixes; cache = {}; last = null;
    $("dataPre").innerHTML = Editor.highlight(ls.data.replace(PRE, "")).replace(/\n$/, "");
    [].forEach.call(nav.children, function (b, j) { b.classList.toggle("on", j === i); });
    $("lsNum").textContent = i + 1; $("lsTitle").textContent = ls.title; $("lsBody").innerHTML = ls.body + Refs.html(ls.ref); $("hdrPage").textContent = ls.title;
    $("taskBox").hidden = !ls.task; $("taskText").innerHTML = ls.task; $("hintText").hidden = true; $("chipBox").hidden = true; $("chkMsg").textContent = ""; $("taskBadge").textContent = ""; $("taskBadge").className = "badge";
    $("hintBtn").style.display = ls.hint ? "" : "none"; $("solBtn").style.display = ls.solution ? "" : "none";
    $("swRdfs").checked = false; $("swOwl").checked = false; view = "all"; [].forEach.call($("viewSeg").children, function (x) { x.classList.toggle("on", x.getAttribute("data-v") === "all"); });
    $("lab").classList.toggle("solo", !!ls.solo);
    qIn.value = ls.query; if (!ls.solo) run();
  }
  $("lsBody").addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".dbcopy"); if (!b) return;
    var flat = []; DBP.forEach(function (g) { g[1].forEach(function (q) { flat.push(q[2]); }); });
    var txt = flat[+b.getAttribute("data-i")], done = function () { b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy"; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt); done(); });
    else { fallback(txt); done(); }
  });
  function fallback(t) { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (x) {} a.remove(); }
  $("resetBtn").onclick = function () { qIn.value = LESSONS[cur].query; sel = -1; run(); };
  $("hintBtn").onclick = function () {
    var ls = LESSONS[cur], h = $("hintText"), cb = $("chipBox"), show = h.hidden;
    h.innerHTML = ls.hint; h.hidden = !show;
    cb.hidden = !show || !ls.chips;
    if (show && ls.chips) renderChips(ls);
  };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function renderChips(ls) {
    var box = $("chipList"); box.innerHTML = "";
    shuffle(ls.chips.concat(ls.junk)).forEach(function (t) {
      var c = document.createElement("button"); c.type = "button"; c.className = "chip qchip"; c.textContent = t; c.title = "Click to add to the query";
      c.onclick = function () { insertChip(t); }; box.appendChild(c);
    });
  }
  function insertChip(t) {
    var v = qIn.value, p = qIn.selectionStart, open = v.indexOf("{"), close = v.lastIndexOf("}");
    if (close < 0) { qIn.value = v + "\n" + t; }
    else if (open >= 0 && p > open && p <= close) {
      var before = v.slice(0, p), lead = before === "" || /[\s{]$/.test(before) ? "" : " ";
      qIn.value = before + lead + t + v.slice(p); p = (before + lead + t).length;
    } else {
      var pre = v.slice(0, close), nl = /\n[ \t]*$/.test(pre) ? "" : "\n";
      qIn.value = pre.replace(/[ \t]*$/, "") + nl + "  " + t + "\n" + v.slice(close); p = (pre.replace(/[ \t]*$/, "") + nl + "  " + t).length;
    }
    qIn.focus(); try { qIn.setSelectionRange(p, p); } catch (e) {}
    qIn.dispatchEvent(new Event("input"));
  }
  $("solBtn").onclick = function () { qIn.value = LESSONS[cur].solution; sel = -1; run(); };

  /* ---------- run ---------- */
  function infPanel() {
    var m = curMode(), list = last ? last.all.filter(function (t) { return t.inf; }) : [];
    $("infCount").textContent = list.length;
    $("infNote").textContent = !(m.rdfs || m.owl) ? "Switch on RDFS and/or OWL above the graph to see what the reasoner adds." : list.length ? "Added by the reasoner (the dashed orange edges). The comment names the rule." : "The reasoner finds nothing new in this data.";
    var w = 0; list.forEach(function (t) { w = Math.max(w, (T.termLabel(t.s, PF, false) + " " + T.termLabel(t.p, PF, false) + " " + T.termLabel(t.o, PF, false) + " .").length); });
    $("infPre").hidden = !list.length;
    $("infPre").innerHTML = list.map(function (t) {
      var line = T.termLabel(t.s, PF, false) + " " + T.termLabel(t.p, PF, false) + " " + T.termLabel(t.o, PF, false) + " .";
      return Editor.highlight(line).replace(/\n$/, "") + "  <span class=\"t-cm\"># " + esc(t.rule || "") + "</span>";
    }).join("\n");
  }
  function plain(t, pf) { if (!t) return ""; return t.k === "lit" ? t.v : T.termLabel(t, pf, false); }
  function run() {
    var src = qIn.value, q, st = $("qStatus"), m = curMode();
    try { q = S.parse(src); } catch (e) {
      st.className = "status err"; st.textContent = "Line " + e.line + ": " + e.message + (last ? "  (showing the previous result)" : ""); ed.err(e); return;
    }
    ed.ok();
    var all = inferred(m), res;
    try { res = S.run(q, all); } catch (e) { st.className = "status err"; st.textContent = (e.line ? "Line " + e.line + ": " : "") + e.message; return; }
    var plainRes = S.run(q, inferred(NONE));
    last = { q: q, res: res, all: all, plainCount: plainRes.rows.length };
    st.className = "status ok";
    st.textContent = res.empty ? "Write at least one triple pattern inside { }." : "✓ Valid query · " + res.rows.length + " row" + (res.rows.length === 1 ? "" : "s");
    table(); compare(); check(); draw(); infPanel();
  }
  function table() {
    var res = last.res, thead = $("resTbl").tHead, tb = $("resTbl").tBodies[0];
    thead.innerHTML = "<tr>" + res.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "<th>Source</th></tr>"; tb.innerHTML = "";
    res.rows.forEach(function (r, i) {
      var tr = tb.insertRow(); if (i === sel) tr.className = "sel";
      res.vars.forEach(function (v) { tr.insertCell().textContent = plain(r.cells[v], PF); });
      var c = tr.insertCell(); c.className = "src " + (r.rules.length ? "i" : "a"); c.textContent = r.rules.length ? "inferred · " + r.rules.join(", ") : "asserted";
      tr.onclick = function () { sel = sel === i ? -1 : i; table(); draw(); };
    });
    if (!res.rows.length) { var r0 = tb.insertRow(), c0 = r0.insertCell(); c0.colSpan = res.vars.length + 1; c0.className = "dim"; c0.textContent = res.empty ? "" : "No results."; }
    $("rowCount").textContent = res.rows.length;
  }
  function compare() {
    var n = last.res.rows.length, p = last.plainCount, el = $("cmpNote"), m = curMode();
    if (last.res.empty) { el.innerHTML = ""; return; }
    if (!m.rdfs && !m.owl) {
      el.innerHTML = 'Inference is <b>off</b>: the query sees only the triples written in the data. Try the switches above.'; return;
    }
    if (n === p) el.innerHTML = "With <b>" + modeName(m) + "</b> the result is the same as without inference (" + p + " row" + (p === 1 ? "" : "s") + "): the plain data already answers this question.";
    else el.innerHTML = 'Without inference this query returns <b>' + p + "</b> row" + (p === 1 ? "" : "s") + ". With <b>" + modeName(m) + '</b> it returns <b class="o">' + n + "</b>. " + (n > p ? "The extra rows depend on inferred triples and could not be found in the data alone." : "");
  }
  function check() {
    var ls = LESSONS[cur], msg = $("chkMsg"), badge = $("taskBadge");
    if (!ls.check) return;
    var m = curMode(), want = ls.mode, res = last.res;
    badge.textContent = ""; badge.className = "badge"; msg.className = "chk-msg no";
    if (modeKey(m) !== modeKey(want)) { msg.textContent = "This challenge is checked with " + modeName(want) + (want.rdfs || want.owl ? " switched on (and nothing else)." : ": switch both inference options off.") ; return; }
    if (res.empty) { msg.textContent = ""; return; }
    var miss = ls.check.vars.filter(function (v) { return res.vars.indexOf(v) < 0; });
    if (miss.length) { msg.textContent = "Select " + miss.map(function (v) { return "?" + v; }).join(" ") + "."; return; }
    var got = {}; res.rows.forEach(function (r) { got[ls.check.vars.map(function (v) { return plain(r.cells[v], PF); }).join(" | ")] = 1; });
    var exp = {}; ls.check.expected.forEach(function (e) { exp[e.join(" | ")] = 1; });
    var gk = Object.keys(got), ek = Object.keys(exp);
    var ok = gk.length === ek.length && ek.every(function (k) { return got[k]; });
    if (ok) { msg.className = "chk-msg ok"; msg.textContent = "✓ Correct! The query returns exactly the expected answer" + (ek.length > 1 ? "s" : "") + "."; badge.textContent = "Solved ✓"; badge.className = "badge ok"; }
    else msg.textContent = "Not yet: your query returns " + gk.length + " distinct answer" + (gk.length === 1 ? "" : "s") + " but " + ek.length + " " + (ek.length === 1 ? "is" : "are") + " expected.";
  }

  /* ---------- graph ---------- */
  function kinds(all) {
    var NS = R.NS, cls = {}, prop = {}, OP = {}; OP[NS.OWL + "SymmetricProperty"] = OP[NS.OWL + "TransitiveProperty"] = 1;
    all.forEach(function (t) {
      var p = t.p.v, k = T.termKey;
      if (p === T.RDF_TYPE && t.o.k === "iri") { if (OP[t.o.v]) prop[k(t.s)] = 1; else cls[k(t.o)] = 1; }
      if (p === NS.RDFS + "subClassOf") { cls[k(t.s)] = 1; cls[k(t.o)] = 1; }
      if (p === NS.RDFS + "subPropertyOf" || p === NS.OWL + "inverseOf") { prop[k(t.s)] = 1; prop[k(t.o)] = 1; }
      if (p === NS.RDFS + "domain" || p === NS.RDFS + "range") { prop[k(t.s)] = 1; cls[k(t.o)] = 1; }
    });
    return function (t) { if (t.k === "lit") return "lit"; if (t.k === "bn") return "bn"; var key = T.termKey(t); return cls[key] ? "cls" : prop[key] ? "prop" : "res"; };
  }
  function draw() {
    if (!last) return;
    var all = last.all, rows = last.res.rows, used = {}, any = false;
    (sel >= 0 && rows[sel] ? [rows[sel]] : rows).forEach(function (r) { r.used.forEach(function (t) { used[t.key] = 1; any = true; }); });
    var kind = kinds(all), node = function (t) { return { id: T.termKey(t), label: T.termLabel(t, PF, false), kind: kind(t) }; };
    var list = all.filter(function (t) { return view !== "m" || used[t.key]; });
    Graph.render(list.map(function (t) {
      var hl = view === "q" && !!used[t.key];
      return { s: node(t.s), p: { label: T.termLabel(t.p, PF, false) }, o: node(t.o), inf: t.inf, hl: hl, dim: view === "q" && any && !hl };
    }), false, "No matching triples. Edit the query, or switch inference on.");
  }

  Graph.init($("svg-body"));
  load(0);
})();
