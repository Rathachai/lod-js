/* Lesson content. Each lesson: prefixes used by its header, start Turtle, palette chips, goal triples (as Turtle), solution. */
(function (root) {
  var P = {
    ex: "http://example.org/", foaf: "http://xmlns.com/foaf/0.1/",
    rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#", rdfs: "http://www.w3.org/2000/01/rdf-schema#",
    xsd: "http://www.w3.org/2001/XMLSchema#", schema: "https://schema.org/", dc: "http://purl.org/dc/elements/1.1/"
  };
  function hdr(names) { return names.map(function (n) { return "@prefix " + n + ": <" + P[n] + "> ."; }).join("\n") + "\n\n"; }
  function r(t) { return { t: t, k: "res" }; }
  function p(t) { return { t: t, k: "prop" }; }
  function l(t) { return { t: t, k: "lit" }; }

  var lessons = [
    { id: "triple", ref: ["concepts", "turtle"], title: "The triple", short: "Triple",
      body: "<p>Everything in the Semantic Web is built from one tiny sentence pattern, the <b>triple</b>:</p>" +
        "<p><code>subject  predicate  object</code></p>" +
        "<p>For example <i>Alice knows Bob</i>. <b>Alice</b> and <b>Bob</b> are things identified by a name (an IRI), and <b>knows</b> is the relation between them. Each triple is one arrow in the graph.</p>" +
        "<p>Build <i>Alice knows Bob</i>: put Alice in the subject slot, <code>foaf:knows</code> in the predicate slot and Bob in the object slot. Then press <b>Add triple</b>.</p>",
      prefixes: ["ex", "foaf"], start: "", chips: [r("ex:Alice"), r("ex:Bob"), r("ex:Carol"), p("foaf:knows")],
      goal: "ex:Alice foaf:knows ex:Bob .", solution: "ex:Alice foaf:knows ex:Bob .",
      hint: "Subject = <code>ex:Alice</code>, predicate = <code>foaf:knows</code>, object = <code>ex:Bob</code>. In Turtle every triple ends with a dot." },

    { id: "literal", ref: ["concepts", "turtle"], title: "Things and values", short: "Literals",
      body: "<p>An object can be another <b>thing</b> (an arrow to another node) or a plain <b>value</b> called a <b>literal</b>: text, a number, a date. Literals are written in <code>\"quotes\"</code> (numbers need none) and can only be objects, never subjects.</p>" +
        "<p>In the graph, literals are the grey-blue boxes. Add these facts about Alice: her name, her age, and that she knows Bob.</p>",
      prefixes: ["ex", "foaf"], start: "", chips: [r("ex:Alice"), r("ex:Bob"), p("foaf:name"), p("foaf:age"), p("foaf:knows"), l('"Alice"'), l('"Bob"'), l("30"), l('"Alicia"@es')],
      goal: 'ex:Alice foaf:name "Alice" .\nex:Alice foaf:age 30 .\nex:Alice foaf:knows ex:Bob .',
      solution: 'ex:Alice foaf:name "Alice" .\nex:Alice foaf:age 30 .\nex:Alice foaf:knows ex:Bob .',
      hint: "Use three triples with the same subject. Try <code>\"Alicia\"@es</code> as a bonus to see a language tag." },

    { id: "type", ref: ["turtle", "rdfsType"], title: "Classes with “a”", short: "Types",
      body: "<p>To say <i>what kind of thing</i> something is, we use the predicate <code>rdf:type</code>. Turtle gives it a short name: <code>a</code>.</p>" +
        "<p><code>ex:Alice a foaf:Person .</code> reads &ldquo;Alice <u>is a</u> Person&rdquo;. Classes like <code>foaf:Person</code> are nodes too.</p>" +
        "<p>Declare Alice and Bob as persons and keep the knows link between them.</p>",
      prefixes: ["ex", "foaf", "rdf"], start: "", chips: [r("ex:Alice"), r("ex:Bob"), r("foaf:Person"), p("a"), p("foaf:knows")],
      goal: "ex:Alice a foaf:Person .\nex:Bob a foaf:Person .\nex:Alice foaf:knows ex:Bob .",
      solution: "ex:Alice a foaf:Person .\nex:Bob a foaf:Person .\nex:Alice foaf:knows ex:Bob .",
      hint: "Subject <code>ex:Alice</code>, predicate <code>a</code>, object <code>foaf:Person</code>. Then repeat for Bob. Notice that <code>foaf:Person</code> appears as one shared node." },

    { id: "graph", ref: ["concepts"], title: "Growing a graph", short: "Graph",
      body: "<p>The same name always means the same node, so triples <b>connect</b> into a graph. Alice already knows Bob below. Extend the network:</p>" +
        "<ul><li>Bob knows Carol, and Carol knows Alice (a cycle).</li><li>Bob lives in Bangkok, and Bangkok is a City.</li></ul>" +
        "<p>Terms are reusable: you can also create your own with <i>Make your own term</i>.</p>",
      prefixes: ["ex", "foaf"], start: "ex:Alice foaf:knows ex:Bob .\n",
      chips: [r("ex:Alice"), r("ex:Bob"), r("ex:Carol"), r("ex:Bangkok"), r("ex:City"), p("foaf:knows"), p("ex:livesIn"), p("a")],
      goal: "ex:Alice foaf:knows ex:Bob .\nex:Bob foaf:knows ex:Carol .\nex:Carol foaf:knows ex:Alice .\nex:Bob ex:livesIn ex:Bangkok .\nex:Bangkok a ex:City .",
      solution: "ex:Alice foaf:knows ex:Bob .\nex:Bob foaf:knows ex:Carol .\nex:Carol foaf:knows ex:Alice .\nex:Bob ex:livesIn ex:Bangkok .\nex:Bangkok a ex:City .",
      hint: "Four new triples. Bangkok is the <i>object</i> of one triple and the <i>subject</i> of another, which is what links the pieces." },

    { id: "prefix", ref: ["turtle", "rfc3987"], title: "Prefixes and IRIs", short: "Prefixes",
      body: "<p>Names like <code>ex:Alice</code> are only shorthand. A <code>@prefix</code> line maps <code>ex:</code> to a namespace, and the real identifier is the full <b>IRI</b>: <code>&lt;http://example.org/Alice&gt;</code>.</p>" +
        "<p>Tick <b>Full IRIs</b> above the graph to see them. Now <b>edit the Turtle</b>: change the <code>ex:</code> prefix to <code>&lt;http://example.org/people/&gt;</code> and watch every IRI change. Aim for <code>&lt;http://example.org/people/Alice&gt;</code> knows <code>&lt;http://example.org/people/Bob&gt;</code>.</p>",
      prefixes: ["ex", "foaf"], start: "ex:Alice foaf:knows ex:Bob .\n", chips: [],
      goalTurtle: "<http://example.org/people/Alice> <http://xmlns.com/foaf/0.1/knows> <http://example.org/people/Bob> .",
      goalLabel: "<http://example.org/people/Alice> foaf:knows <http://example.org/people/Bob>",
      solutionFull: "@prefix ex: <http://example.org/people/> .\n@prefix foaf: <" + P.foaf + "> .\n\nex:Alice foaf:knows ex:Bob .\n",
      hint: "Edit the first line to read <code>@prefix ex: &lt;http://example.org/people/&gt; .</code>" },

    { id: "short", ref: ["turtle"], title: "Shorthand: ; and ,", short: "Shorthand",
      body: "<p>Repeating the subject gets tedious. Turtle lets you abbreviate:</p>" +
        "<ul><li><code>;</code> &mdash; same subject, new predicate</li><li><code>,</code> &mdash; same subject and predicate, new object</li></ul>" +
        "<p><b>Rewrite</b> the six verbose lines in the editor so that <code>ex:Carol</code> appears only once, using <code>;</code> and <code>,</code>. The graph must stay the same.</p>",
      prefixes: ["ex", "foaf"],
      start: 'ex:Carol a foaf:Person .\nex:Carol foaf:name "Carol" .\nex:Carol foaf:age 28 .\nex:Carol foaf:knows ex:Alice .\nex:Carol foaf:knows ex:Bob .\nex:Carol foaf:interest ex:Music .\n', chips: [],
      goal: 'ex:Carol a foaf:Person .\nex:Carol foaf:name "Carol" .\nex:Carol foaf:age 28 .\nex:Carol foaf:knows ex:Alice .\nex:Carol foaf:knows ex:Bob .\nex:Carol foaf:interest ex:Music .',
      needs: [{ re: /;/, label: "uses ;" }, { re: /,/, label: "uses ," }],
      solutionBody: 'ex:Carol a foaf:Person ;\n  foaf:name "Carol" ;\n  foaf:age 28 ;\n  foaf:knows ex:Alice, ex:Bob ;\n  foaf:interest ex:Music .\n',
      hint: "Write <code>ex:Carol a foaf:Person ;</code> then continue with the next predicate on a new line. Use a comma between <code>ex:Alice, ex:Bob</code>. Only the very last line ends with a dot." },

    { id: "sandbox", ref: ["turtle", "concepts"], title: "Sandbox", short: "Sandbox",
      body: "<p>Free play. Write any Turtle, or load an example from the list in the editor and change it. Try blank nodes with <code>[ ... ]</code>, typed literals like <code>\"2024-01-01\"^^xsd:date</code>, or your own vocabulary.</p>" +
        "<p>Parse errors are shown under the editor with the line number; the graph keeps the last valid version.</p>",
      prefixes: ["ex", "foaf", "rdf", "rdfs", "xsd", "schema"], start: "", sandbox: true,
      chips: [r("ex:Alice"), r("ex:Bob"), r("ex:Carol"), r("ex:Thailand"), r("ex:KMITL"), p("foaf:knows"), p("foaf:name"), p("rdfs:label"), p("ex:studiesAt"), p("ex:locatedIn"), p("a"), r("foaf:Person"), r("schema:University"), l('"Alice"'), l('"King Mongkut\'s Institute"@en'), l("21")] }
  ];

  var examples = {
    "Friends": "@prefix ex: <" + P.ex + "> .\n@prefix foaf: <" + P.foaf + "> .\n\nex:Alice a foaf:Person ;\n  foaf:name \"Alice\" ;\n  foaf:knows ex:Bob, ex:Carol .\nex:Bob a foaf:Person ;\n  foaf:name \"Bob\" ;\n  foaf:knows ex:Carol .\nex:Carol a foaf:Person ;\n  foaf:name \"Carol\" .\n",
    "University": "@prefix ex: <" + P.ex + "> .\n@prefix schema: <" + P.schema + "> .\n@prefix rdfs: <" + P.rdfs + "> .\n\nex:KMITL a schema:University ;\n  rdfs:label \"KMITL\"@en ;\n  schema:location ex:Bangkok .\nex:Bangkok a schema:City ;\n  schema:containedInPlace ex:Thailand .\nex:Alice schema:alumniOf ex:KMITL ;\n  schema:birthDate \"2002-05-14\"^^<" + P.xsd + "date> .\n",
    "Library (blank nodes)": "@prefix ex: <" + P.ex + "> .\n@prefix dc: <" + P.dc + "> .\n@prefix foaf: <" + P.foaf + "> .\n\nex:Book1 dc:title \"Semantic Web Primer\" ;\n  dc:creator [ a foaf:Person ; foaf:name \"Grigoris Antoniou\" ] ;\n  dc:language \"en\" .\n"
  };

  root.Lessons = { list: lessons, prefixes: P, examples: examples, header: hdr };
})(window);
