(function () {
  var P = "@prefix ex: <http://example.org/> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .";
  var inf = function (s, p, o) { return function (c) { return c.has(s, p, o, true); }; };
  var on = function (c) { return c.mode.rdfs; };
  var N = function (n) { return function (c) { return c.asserted.length === n; }; };
  var SW = { rdfs: true };
  BG.start({
    prefixes: P, noOwl: true, splitBox: true,
    lessons: [
      { title: "Smaller classes: subClassOf", short: "subClassOf", ref: ["rdfsSub"], switches: true,
        body: "<p>A <b>class</b> is a kind of thing. <code>ex:Student rdfs:subClassOf ex:Person</code> says &ldquo;every Student is also a Person&rdquo;.</p><p>You only write that rule once. After that, a reasoner can <b>work out</b> that Alice, who is a Student, is a Person too. Nobody has to write it.</p><p>The <b>RDFS</b> switch above the graph turns the reasoner on. New facts appear as <b>orange dashed arrows</b>.</p>",
        cards: ["ex:Student rdfs:subClassOf ex:Person .", "ex:Alice a ex:Student .", "ex:Bob a ex:Professor .", "ex:Professor rdfs:subClassOf ex:Person ."],
        task: "The fact <code>Alice is a Student</code> is already on the graph. Drag the <b>right rule</b> onto the graph and switch <b>RDFS on</b> so the reasoner <b>concludes that Alice is a Person</b>.",
        goals: [["The rule: Student is a kind of Person (and not the Professor rule)", function (c) { return c.has_card(0) && !c.has_card(3); }], ["The RDFS switch is on", on], ["The reasoner adds: Alice is a Person", inf("ex:Alice", "a", "ex:Person")]],
        hint: "Alice is a <b>Student</b>, so you need the rule about Students (<code>Student subClassOf Person</code>). The Professor rule is about Bob.", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Smaller properties: subPropertyOf", short: "subPropertyOf", ref: ["rdfsSubP"], switches: true,
        body: "<p>Properties can be <b>specialised</b> too. <code>ex:studiesAt rdfs:subPropertyOf ex:affiliatedWith</code> says: whoever studies somewhere is also affiliated with that place.</p><p>So from <code>Alice studiesAt KMITL</code> the reasoner derives <code>Alice affiliatedWith KMITL</code>: the same two things, now linked by the more general property.</p>",
        cards: ["ex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .", "ex:Alice ex:studiesAt ex:KMITL .", "ex:worksAt rdfs:subPropertyOf ex:affiliatedWith .", "ex:Carol ex:worksAt ex:KMITL ."],
        task: "The fact <code>Alice studiesAt KMITL</code> is already on the graph. Drag the <b>right rule</b> and switch RDFS on so the reasoner <b>concludes that Alice is affiliated with KMITL</b>.",
        goals: [["The reasoner adds: Alice affiliatedWith KMITL", inf("ex:Alice", "ex:affiliatedWith", "ex:KMITL")], ["The rule about studying (not the one about working)", function (c) { return c.has_card(0) && !c.has_card(2); }]],
        hint: "Alice <b>studies</b> at KMITL, so pick the rule that says studying is a kind of being affiliated.", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Who can do it: domain", short: "domain", ref: ["rdfsDom"], switches: true,
        body: "<p><code>rdfs:domain</code> says what kind of thing a property starts <b>from</b>. <code>ex:supervises rdfs:domain ex:Professor</code> means: anyone who supervises someone <b>must be</b> a Professor.</p><p>So from <code>Carol supervises Alice</code> the reasoner concludes <code>Carol a Professor</code>, even though nobody wrote it.</p>",
        cards: ["ex:supervises rdfs:domain ex:Professor .", "ex:Carol ex:supervises ex:Alice .", "ex:supervises rdfs:range ex:Student ."],
        task: "The fact <code>Carol supervises Alice</code> is already on the graph. Add <b>one rule</b> so the reasoner <b>concludes that Carol is a Professor</b>.",
        goals: [["The reasoner adds: Carol is a Professor", inf("ex:Carol", "a", "ex:Professor")], ["Only one rule added", N(2)]],
        hint: "The domain rule looks at the <i>subject</i> of the fact (the one who supervises).", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Who receives it: range", short: "range", ref: ["rdfsRng"], switches: true,
        body: "<p><code>rdfs:range</code> is the mirror image: it says what kind of thing a property points <b>to</b>. <code>ex:supervises rdfs:range ex:Student</code> means: anyone who is supervised <b>must be</b> a Student.</p><p>From <code>Carol supervises Alice</code> the reasoner concludes <code>Alice a Student</code>.</p>",
        cards: ["ex:supervises rdfs:range ex:Student .", "ex:Carol ex:supervises ex:Alice .", "ex:supervises rdfs:domain ex:Professor ."],
        task: "The fact <code>Carol supervises Alice</code> is already on the graph. Add <b>one rule</b> so the reasoner <b>concludes that Alice is a Student</b>.",
        goals: [["The reasoner adds: Alice is a Student", inf("ex:Alice", "a", "ex:Student")], ["Only one rule added", N(2)]],
        hint: "The range rule looks at the <i>object</i> of the fact (the one being supervised).", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Rules working together", short: "Together", ref: ["rdfs", "semantics"], switches: true,
        body: "<p>The reasoner keeps going until nothing new follows, so one conclusion can feed the next rule. Domain says Carol is a Professor; subClassOf then says every Professor is a Person; so Carol is a Person.</p><p>Look at the &ldquo;because&rdquo; line under each orange fact to see which two facts it came from.</p>",
        cards: ["ex:supervises rdfs:domain ex:Professor .", "ex:Professor rdfs:subClassOf ex:Person .", "ex:Carol ex:supervises ex:Alice .", "ex:supervises rdfs:range ex:Student .", "ex:Student rdfs:subClassOf ex:Person ."],
        task: "The fact <code>Carol supervises Alice</code> is already on the graph. Add the rules so the reasoner concludes that <b>both Carol and Alice are Persons</b>.",
        goals: [["The reasoner adds: Carol is a Person", inf("ex:Carol", "a", "ex:Person")], ["The reasoner adds: Alice is a Person", inf("ex:Alice", "a", "ex:Person")]],
        hint: "Each person needs two rules in a row: first domain (or range) gives a class, then subClassOf lifts it to Person. You need all four rules.", initial: [2], show: [0, 1, 2, 3, 4], showSwitches: SW },
      { title: "Exercises", short: "Exercises", ref: ["rdfs"], switches: true,
        body: "<p>Five practice exercises. Use the numbered circles to move between them; a circle turns green when you solve it.</p>",
        exercises: [
          { name: "Bob is a Person",
            cards: ["ex:Student rdfs:subClassOf ex:Person .", "ex:Bob a ex:Student .", "ex:Alice a ex:Student .", "ex:Professor rdfs:subClassOf ex:Person .", "ex:Bob a ex:Professor ."],
            task: "Make the reasoner conclude <b>Bob is a Person</b>, using <b>2 cards</b> and the RDFS switch.",
            goals: [["The reasoner adds: Bob is a Person", inf("ex:Bob", "a", "ex:Person")], ["Exactly 2 cards", N(2)]],
            hint: "Bob is stated to be a Student (and, in another card, a Professor). Either route works, but you need the matching rule.", show: [0, 1], showSwitches: SW },
          { name: "Dave and NII",
            cards: ["ex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .", "ex:Dave ex:studiesAt ex:NII .", "ex:Dave ex:worksAt ex:NII .", "ex:worksAt rdfs:subPropertyOf ex:affiliatedWith ."],
            task: "Make the reasoner conclude <b>Dave is affiliated with NII</b>, using <b>2 cards</b>.",
            goals: [["The reasoner adds: Dave affiliatedWith NII", inf("ex:Dave", "ex:affiliatedWith", "ex:NII")], ["Exactly 2 cards", N(2)]],
            hint: "Pair a subProperty rule with the fact that uses <i>that</i> property.", show: [0, 1], showSwitches: SW },
          { name: "A chain of classes",
            cards: ["ex:Student rdfs:subClassOf ex:Person .", "ex:Person rdfs:subClassOf ex:Agent .", "ex:Alice a ex:Student .", "ex:Bob a ex:Person ."],
            task: "Make the reasoner conclude <b>Alice is an Agent</b>, using <b>3 cards</b>.",
            goals: [["The reasoner adds: Alice is an Agent", inf("ex:Alice", "a", "ex:Agent")], ["Exactly 3 cards", N(3)]],
            hint: "Student is a kind of Person, and Person is a kind of Agent. Follow Alice up the ladder.", show: [0, 1, 2], showSwitches: SW },
          { name: "Does it work backwards?",
            cards: ["ex:Student rdfs:subClassOf ex:Person .", "ex:Alice a ex:Person .", "ex:Bob a ex:Student ."],
            task: "Alice is a Person, and every Student is a Person. <b>Does it follow that Alice is a Student?</b> Put those two cards on the graph, switch RDFS on, and check: the answer is no.",
            goals: [["The two cards are on the graph", function (c) { return c.has_card(0) && c.has_card(1) && !c.has_card(2); }], ["The RDFS switch is on", on], ["Alice is NOT concluded to be a Student", function (c) { return c.has_card(0) && c.has_card(1) && !c.has("ex:Alice", "a", "ex:Student"); }]],
            hint: "subClassOf only goes <b>upwards</b>: every Student is a Person, but not every Person is a Student.", show: [0, 1], showSwitches: SW },
          { name: "Domain and range together",
            cards: ["ex:teaches rdfs:domain ex:Professor .", "ex:teaches rdfs:range ex:Course .", "ex:Carol ex:teaches ex:SW101 .", "ex:SW101 a ex:Course .", "ex:Bob ex:teaches ex:Carol ."],
            task: "With <b>3 cards</b>, make the reasoner conclude both <b>Carol is a Professor</b> and <b>SW101 is a Course</b>.",
            goals: [["The reasoner adds: Carol is a Professor", inf("ex:Carol", "a", "ex:Professor")], ["The reasoner adds: SW101 is a Course", inf("ex:SW101", "a", "ex:Course")], ["Exactly 3 cards", N(3)]],
            hint: "One fact, plus the domain rule and the range rule. The card that already says SW101 is a Course would spoil the surprise.", show: [0, 1, 2], showSwitches: SW }
        ] },
      { title: "Play: your own schema", short: "Playground", ref: ["rdfs"], switches: true, rdfsOn: true,
        body: "<p>Free play, with RDFS on and some facts already on the graph. Add rules and see what the reasoner adds. Try removing a rule to see a conclusion disappear.</p>",
        cards: ["ex:Student rdfs:subClassOf ex:Person .", "ex:Professor rdfs:subClassOf ex:Person .", "ex:studiesAt rdfs:subPropertyOf ex:affiliatedWith .", "ex:supervises rdfs:domain ex:Professor .", "ex:supervises rdfs:range ex:Student .", "ex:Alice a ex:Student .", "ex:Alice ex:studiesAt ex:KMITL .", "ex:Carol ex:supervises ex:Alice .", "ex:Bob ex:supervises ex:Dave ."], initial: [5, 6, 7, 8] }
    ]
  });
})();
