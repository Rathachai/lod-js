(function () {
  var P = "@prefix ex: <http://example.org/> .\n@prefix foaf: <http://xmlns.com/foaf/0.1/> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .";
  var inf = function (s, p, o) { return function (c) { return c.has(s, p, o, true); }; };
  var on = function (c) { return c.mode.owl; };
  var N = function (n) { return function (c) { return c.asserted.length === n; }; };
  var SW = { owl: true };
  BG.start({
    prefixes: P, noRdfs: true, splitBox: true,
    lessons: [
      { title: "Same thing, two names: sameAs", short: "sameAs", ref: ["owlPrimer", "owlRL"], switches: true,
        body: "<p>The same real thing often has <b>two URLs</b>, one in each dataset. <code>ex:Bob owl:sameAs ex:Robert</code> says: these two names point to <b>one</b> thing.</p><p>Once the reasoner knows that, everything said about one name is also true for the other. The <b>OWL</b> switch above the graph turns the reasoner on; new facts appear as <b>orange dashed arrows</b>.</p>",
        cards: ["ex:Bob owl:sameAs ex:Robert .", "ex:Bob foaf:knows ex:Alice .", "ex:Eve owl:sameAs ex:Evelyn .", "ex:Carol foaf:knows ex:Dave ."],
        task: "The fact <code>Bob knows Alice</code> is already on the graph. Add the <b>right sameAs card</b> and switch <b>OWL on</b> so the reasoner <b>concludes that Robert knows Alice</b>.",
        goals: [["The sameAs link between Bob and Robert (not the Eve one)", function (c) { return c.has_card(0) && !c.has_card(2); }], ["The OWL switch is on", on], ["The reasoner adds: Robert knows Alice", inf("ex:Robert", "foaf:knows", "ex:Alice")]],
        hint: "Robert is another name for <b>Bob</b>, so you need <code>Bob sameAs Robert</code>. Eve and Evelyn are someone else.", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Two directions: inverseOf", short: "inverseOf", ref: ["owlPrimer", "owlRL"], switches: true,
        body: "<p>Some properties are <b>mirror images</b>: if Alice is the parent of Bob, then Bob is the child of Alice. <code>ex:parentOf owl:inverseOf ex:childOf</code> tells the reasoner this once.</p><p>Then you only need to write one direction. The other is derived.</p>",
        cards: ["ex:parentOf owl:inverseOf ex:childOf .", "ex:Alice ex:parentOf ex:Bob .", "ex:worksFor owl:inverseOf ex:employs .", "ex:Carol ex:worksFor ex:NII ."],
        task: "The fact <code>Alice parentOf Bob</code> is already on the graph. Add the <b>right rule</b> so the reasoner <b>concludes that Bob is a child of Alice</b>.",
        goals: [["The parentOf / childOf rule (not the work one)", function (c) { return c.has_card(0) && !c.has_card(2); }], ["The OWL switch is on", on], ["The reasoner adds: Bob childOf Alice", inf("ex:Bob", "ex:childOf", "ex:Alice")]],
        hint: "The rule must be about <code>parentOf</code>, the property used in the fact.", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Works both ways: symmetric", short: "Symmetric", ref: ["owlPrimer", "owlRL"], switches: true,
        body: "<p>A <b>symmetric</b> property goes both ways: if Alice is married to Bob, Bob is married to Alice. You declare it once with <code>ex:marriedTo a owl:SymmetricProperty</code>.</p><p>Careful: many properties are <b>not</b> symmetric. If Carol is a parent of Dave, Dave is not a parent of Carol.</p>",
        cards: ["ex:marriedTo a owl:SymmetricProperty .", "ex:Alice ex:marriedTo ex:Bob .", "ex:parentOf a owl:SymmetricProperty .", "ex:Carol ex:parentOf ex:Dave ."],
        task: "The fact <code>Alice marriedTo Bob</code> is already on the graph. Add the <b>right declaration</b> so the reasoner <b>concludes that Bob is married to Alice</b>, without making a wrong rule.",
        goals: [["The marriedTo declaration", function (c) { return c.has_card(0); }], ["No wrong rule (parentOf is not symmetric)", function (c) { return !c.has_card(2); }], ["The reasoner adds: Bob marriedTo Alice", inf("ex:Bob", "ex:marriedTo", "ex:Alice")]],
        hint: "Marriage is symmetric; being a parent is not. Pick the declaration about <code>marriedTo</code>.", initial: [1], show: [0, 1], showSwitches: SW },
      { title: "Passing it along: transitive", short: "Transitive", ref: ["owlPrimer", "owlRL"], switches: true,
        body: "<p>A <b>transitive</b> property chains: if Silom is part of Bangkok and Bangkok is part of Thailand, then Silom is part of Thailand. Declare it with <code>ex:partOf a owl:TransitiveProperty</code>.</p><p>Not everything chains: a friend of a friend is not always a friend.</p>",
        cards: ["ex:partOf a owl:TransitiveProperty .", "ex:Silom ex:partOf ex:Bangkok .", "ex:Bangkok ex:partOf ex:Thailand .", "ex:friendOf a owl:TransitiveProperty ."],
        task: "The facts <code>Silom partOf Bangkok</code> and <code>Bangkok partOf Thailand</code> are already on the graph. Add the <b>right declaration</b> so the reasoner <b>concludes that Silom is part of Thailand</b>.",
        goals: [["The partOf declaration (not friendOf)", function (c) { return c.has_card(0) && !c.has_card(3); }], ["The OWL switch is on", on], ["The reasoner adds: Silom partOf Thailand", inf("ex:Silom", "ex:partOf", "ex:Thailand")]],
        hint: "The chain uses <code>partOf</code>, so declare <code>partOf</code> as transitive.", initial: [1, 2], show: [0, 1, 2], showSwitches: SW },
      { title: "Rules working together", short: "Together", ref: ["owlPrimer", "owlRL"], switches: true,
        body: "<p>Rules feed each other. Here <code>ancestorOf</code> is transitive, and <code>descendantOf</code> is its inverse. The reasoner first chains the ancestors, then flips every link, including the new one.</p>",
        cards: ["ex:ancestorOf a owl:TransitiveProperty .", "ex:descendantOf owl:inverseOf ex:ancestorOf .", "ex:Alice ex:ancestorOf ex:Bob .", "ex:Bob ex:ancestorOf ex:Carol ."],
        task: "The two ancestor facts are already on the graph. Add the rules so the reasoner concludes that <b>Carol is a descendant of Alice</b>.",
        goals: [["The reasoner adds: Alice ancestorOf Carol", inf("ex:Alice", "ex:ancestorOf", "ex:Carol")], ["The reasoner adds: Carol descendantOf Alice", inf("ex:Carol", "ex:descendantOf", "ex:Alice")]],
        hint: "You need both rules: transitive first, then inverse. Look at the &ldquo;because&rdquo; lines below the graph.", initial: [2, 3], show: [0, 1, 2, 3], showSwitches: SW },
      { title: "Exercises", short: "Exercises", ref: ["owlPrimer"], switches: true,
        body: "<p>Five practice exercises. Use the numbered circles to move between them; a circle turns green when you solve it. Watch out for rules that sound right but are wrong.</p>",
        exercises: [
          { name: "Two names for Tokyo",
            cards: ["ex:Tokyo owl:sameAs ex:TokyoCity .", "ex:NII ex:locatedIn ex:Tokyo .", "ex:Kyoto owl:sameAs ex:KyotoCity .", "ex:Eve ex:livesIn ex:Kyoto ."],
            task: "Make the reasoner conclude <b>NII is located in TokyoCity</b>, using <b>2 cards</b>.",
            goals: [["The reasoner adds: NII locatedIn TokyoCity", inf("ex:NII", "ex:locatedIn", "ex:TokyoCity")], ["Exactly 2 cards", N(2)]],
            hint: "Pair the Tokyo sameAs link with the fact that mentions Tokyo.", show: [0, 1], showSwitches: SW },
          { name: "Teacher and course",
            cards: ["ex:teaches owl:inverseOf ex:taughtBy .", "ex:Carol ex:teaches ex:SW101 .", "ex:Bob ex:taughtBy ex:Carol .", "ex:worksFor owl:inverseOf ex:employs ."],
            task: "Make the reasoner conclude <b>SW101 is taught by Carol</b>, using <b>2 cards</b>.",
            goals: [["The reasoner adds: SW101 taughtBy Carol", inf("ex:SW101", "ex:taughtBy", "ex:Carol")], ["Exactly 2 cards", N(2)]],
            hint: "You need the rule about <code>teaches</code> and Carol's teaching fact.", show: [0, 1], showSwitches: SW },
          { name: "Friends both ways",
            cards: ["ex:friendOf a owl:SymmetricProperty .", "ex:Alice ex:friendOf ex:Bob .", "ex:Bob ex:friendOf ex:Carol .", "ex:Dave ex:friendOf ex:Eve ."],
            task: "Make the reasoner conclude <b>Bob is a friend of Alice</b> and <b>Carol is a friend of Bob</b>, using <b>3 cards</b>.",
            goals: [["The reasoner adds: Bob friendOf Alice", inf("ex:Bob", "ex:friendOf", "ex:Alice")], ["The reasoner adds: Carol friendOf Bob", inf("ex:Carol", "ex:friendOf", "ex:Bob")], ["Exactly 3 cards", N(3)]],
            hint: "One declaration plus the two facts that involve Alice, Bob and Carol.", show: [0, 1, 2], showSwitches: SW },
          { name: "Up the map",
            cards: ["ex:locatedIn a owl:TransitiveProperty .", "ex:Silom ex:locatedIn ex:Bangkok .", "ex:Bangkok ex:locatedIn ex:Thailand .", "ex:Thailand ex:locatedIn ex:Asia ."],
            task: "Make the reasoner conclude <b>Silom is located in Asia</b>, using all <b>4 cards</b>.",
            goals: [["The reasoner adds: Silom locatedIn Asia", inf("ex:Silom", "ex:locatedIn", "ex:Asia")], ["Exactly 4 cards", N(4)]],
            hint: "Declare <code>locatedIn</code> transitive and put the three facts on the graph. The reasoner chains them step by step.", show: [0, 1, 2, 3], showSwitches: SW },
          { name: "Is a parent of a parent a parent?",
            cards: ["ex:parentOf a owl:TransitiveProperty .", "ex:Alice ex:parentOf ex:Bob .", "ex:Bob ex:parentOf ex:Carol ."],
            task: "Alice is a parent of Bob, and Bob is a parent of Carol. Put the <b>two facts</b> on the graph, <b>without</b> the transitive declaration, and check that <b>Alice is not concluded to be a parent of Carol</b> (she is a grandparent).",
            goals: [["Both facts are on the graph", function (c) { return c.has_card(1) && c.has_card(2); }], ["No transitive declaration for parentOf", function (c) { return !c.has_card(0); }], ["Alice is not wrongly a parent of Carol", function (c) { return c.has_card(1) && c.has_card(2) && !c.has("ex:Alice", "ex:parentOf", "ex:Carol"); }]],
            hint: "Being a parent does not chain: a grandparent is not a parent. Leave the declaration out.", show: [1, 2], showSwitches: SW }
        ] },
      { title: "Play: your own rules", short: "Playground", ref: ["owlPrimer"], switches: true, owlOn: true,
        body: "<p>Free play, with OWL on and some facts already on the graph. Add rules and see what the reasoner adds. Remove a card to see its conclusions disappear.</p>",
        cards: ["ex:partOf a owl:TransitiveProperty .", "ex:marriedTo a owl:SymmetricProperty .", "ex:parentOf owl:inverseOf ex:childOf .", "ex:Silom ex:partOf ex:Bangkok .", "ex:Bangkok ex:partOf ex:Thailand .", "ex:Alice ex:marriedTo ex:Bob .", "ex:Alice ex:parentOf ex:Carol .", "ex:Bob owl:sameAs ex:Robert ."], initial: [3, 4, 5, 6, 7] }
    ]
  });
})();
