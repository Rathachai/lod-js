/* Why Linked Open Data? Small static graphs on the left are imported into one big live graph on the right. */
(function () {
  var T = Turtle, S = Sparql, E = Editor, esc = E.esc;
  function $(id) { return document.getElementById(id); }
  var HDR = "@prefix ht: <https://hotels.com/> .\n@prefix eat: <https://eatings.com/> .\n@prefix tat: <https://tourismthailand.org/> .\n@prefix schema: <https://schema.org/> .\n@prefix dbr: <http://dbpedia.org/resource/> .\n";
  var SRC = [
    { id: "a-ht", group: "own", cls: "src-ht", name: "Hotel booking site", dom: "hotels.com", ttl: 'ht:grand a ht:Hotel .\nht:grand ht:hotelName "Grand Riverside" .\nht:grand ht:inCity ht:bangkok .' },
    { id: "a-eat", group: "own", cls: "src-eat", name: "Restaurant review site", dom: "eatings.com", ttl: 'eat:noodle a eat:Eatery .\neat:noodle eat:eateryName "Boat Noodle House" .\neat:noodle eat:town eat:bkk .' },
    { id: "a-tat", group: "own", cls: "src-tat", name: "Tourism website", dom: "tourismthailand.org", ttl: 'tat:arun a tat:Attraction .\ntat:arun tat:label "Wat Arun" .\ntat:arun tat:province tat:krungthep .' },
    { id: "b-ht", group: "reuse", cls: "src-ht", name: "Hotel booking site", dom: "hotels.com", ttl: 'ht:grand a schema:Hotel .\nht:grand schema:name "Grand Riverside" .\nht:grand schema:containedInPlace dbr:Bangkok .' },
    { id: "b-eat", group: "reuse", cls: "src-eat", name: "Restaurant review site", dom: "eatings.com", ttl: 'eat:noodle a schema:Restaurant .\neat:noodle schema:name "Boat Noodle House" .\neat:noodle schema:containedInPlace dbr:Bangkok .' },
    { id: "b-tat", group: "reuse", cls: "src-tat", name: "Tourism website", dom: "tourismthailand.org", ttl: 'tat:arun a schema:TouristAttraction .\ntat:arun schema:name "Wat Arun" .\ntat:arun schema:containedInPlace dbr:Bangkok .' }
  ];
  var BG = 'dbr:Bangkok a schema:City .\ndbr:Bangkok schema:name "Bangkok" .\ndbr:Bangkok schema:containedInPlace dbr:Thailand .\ndbr:Thailand a schema:Country .\ndbr:Thailand schema:name "Thailand" .';
  var PF = T.parse(HDR).prefixes;
  function parse(ttl) { return T.parse(HDR + ttl).triples; }
  SRC.forEach(function (s) { s.triples = parse(s.ttl); });
  var BGT = parse(BG);
  var NS = [["https://hotels.com/", "src-ht"], ["https://eatings.com/", "src-eat"], ["https://tourismthailand.org/", "src-tat"], ["http://dbpedia.org/resource/", "src-db"]];
  function ncls(t) { if (t.k !== "iri") return ""; for (var i = 0; i < NS.length; i++) if (t.v.indexOf(NS[i][0]) === 0) return NS[i][1]; return ""; }
  var on = {};

  /* ---------- left: static mini graphs ---------- */
  var NSVG = "http://www.w3.org/2000/svg";
  function el(n, a, txt) { var e = document.createElementNS(NSVG, n); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
  function mini(s) {
    var svg = el("svg", { viewBox: "0 0 420 120", class: "lod-mini", role: "img", "aria-label": s.name + " as a graph" });
    var sx = 50, sy = 60, tx = 262, ys = [20, 60, 100], subj = s.triples[0].s;
    s.triples.forEach(function (t, i) {
      var y = ys[i], lit = t.o.k === "lit", rw = lit ? Math.max(30, T.termLabel(t.o, PF, false).length * 6.4 + 14) : 0;
      var ex = lit ? tx - 6 : tx - 10, ey = y, dx = ex - sx, dy = ey - sy, d = Math.sqrt(dx * dx + dy * dy), bx = sx + dx / d * 10, by = sy + dy / d * 10;
      svg.appendChild(el("line", { x1: bx, y1: by, x2: ex, y2: ey, class: "ml " + s.group, "marker-end": "url(#end-" + s.group + ")" }));
      svg.appendChild(el("text", { x: (bx + ex) / 2 - (i === 1 ? 0 : 0), y: (by + ey) / 2 - 4, class: "mp " + s.group, "text-anchor": "middle" }, T.termLabel(t.p, PF, false)));
      if (lit) {
        svg.appendChild(el("rect", { x: tx - 6, y: y - 11, width: rw, height: 22, rx: 4, class: "node lit" }));
        svg.appendChild(el("text", { x: tx - 6 + rw / 2, y: y + 4, class: "mt lit", "text-anchor": "middle" }, T.termLabel(t.o, PF, false)));
      } else {
        svg.appendChild(el("circle", { cx: tx, cy: y, r: 8, class: "node " + (i === 0 ? "cls" : "res " + (ncls(t.o) || "")) }));
        svg.appendChild(el("text", { x: tx + 13, y: y + 4, class: "mt" }, T.termLabel(t.o, PF, false)));
      }
    });
    svg.appendChild(el("circle", { cx: sx, cy: sy, r: 8, class: "node res " + ncls(subj) }));
    svg.appendChild(el("text", { x: sx, y: sy + 25, class: "mt", "text-anchor": "middle" }, T.termLabel(subj, PF, false)));
    return svg;
  }
  function defs() {
    var s = el("svg", { width: 0, height: 0, style: "position:absolute" }), d = el("defs", {});
    [["own", "#8b9099"], ["reuse", "#E35205"]].forEach(function (m) {
      var mk = el("marker", { id: "end-" + m[0], viewBox: "0 -5 10 10", refX: 10, refY: 0, markerWidth: 7, markerHeight: 7, orient: "auto" });
      mk.appendChild(el("polyline", { points: "0,-5 10,0 0,5", fill: m[1], stroke: m[1] })); d.appendChild(mk);
    }); s.appendChild(d); document.body.appendChild(s);
  }
  defs();
  var cards = {};
  SRC.forEach(function (s) {
    var c = document.createElement("div"); c.className = "lod-card " + s.group; c.id = "c-" + s.id;
    c.innerHTML = '<div class="lod-ch"><b>' + esc(s.name) + '</b><span>' + esc(s.dom) + '</span></div>';
    c.appendChild(mini(s));
    var bar = document.createElement("div"); bar.className = "lod-cb";
    bar.innerHTML = '<span class="lod-state">Not in the big graph</span><button class="btn lod-add" type="button">+ Add to graph</button><button class="btn ghost lod-rm" type="button" disabled>− Remove</button>';
    c.appendChild(bar);
    bar.querySelector(".lod-add").onclick = function () { set(s.id, true); };
    bar.querySelector(".lod-rm").onclick = function () { set(s.id, false); };
    $(s.group === "own" ? "grpOwn" : "grpReuse").appendChild(c); cards[s.id] = c;
  });
  function set(id, v) { if (v) on[id] = 1; else delete on[id]; update(); }
  [["own", "addOwn", "rmOwn"], ["reuse", "addReuse", "rmReuse"]].forEach(function (g) {
    $(g[1]).onclick = function () { SRC.forEach(function (s) { if (s.group === g[0]) on[s.id] = 1; }); update(); };
    $(g[2]).onclick = function () { SRC.forEach(function (s) { if (s.group === g[0]) delete on[s.id]; }); update(); };
  });
  $("clearBtn").onclick = function () { on = {}; update(); };
  $("relayout").onclick = function () { G.relayout(); };

  /* ---------- right: the big graph ---------- */
  var G = Graph.create($("bigGraph"), { linkDistance: 52, charge: -330, gravity: 0.12 });
  function kindOf(tr) { return function (t, isObj) { if (t.k === "lit") return "lit"; return isObj && tr.p.v === T.RDF_TYPE ? "cls" : "res"; }; }
  function all() { var out = []; BGT.forEach(function (t) { out.push({ t: t, c: "bg" }); }); SRC.forEach(function (s) { if (on[s.id]) s.triples.forEach(function (t) { out.push({ t: t, c: s.group }); }); }); return out; }
  var seenCls = {};
  function components(list) {
    var par = {}; function f(x) { return par[x] === x ? x : (par[x] = f(par[x])); }
    list.forEach(function (e) { var a = T.termKey(e.t.s), b = T.termKey(e.t.o); if (!(a in par)) par[a] = a; if (!(b in par)) par[b] = b; par[f(a)] = f(b); });
    var r = {}; Object.keys(par).forEach(function (k) { r[f(k)] = 1; }); return Object.keys(r).length;
  }
  var Q = {
    places: { label: "What is in Bangkok?", src: "SELECT ?name ?type\nWHERE {\n  ?place schema:containedInPlace dbr:Bangkok .\n  ?place schema:name ?name .\n  ?place a ?type .\n}" },
    country: { label: "Which country is each one in?", src: "SELECT ?name ?country\nWHERE {\n  ?place schema:containedInPlace ?city .\n  ?city schema:containedInPlace ?c .\n  ?c a schema:Country .\n  ?place schema:name ?name .\n  ?c schema:name ?country .\n}" }
  };
  var curQ = "places";
  function hq(s) { return esc(s).replace(/\?\w+/g, '<span class="t-var">$&</span>').replace(/\b(SELECT|WHERE)\b/g, '<span class="t-kw">$1</span>'); }
  function runQ() {
    var q = Q[curQ], list = all().map(function (e) { return e.t; });
    $("qCode").innerHTML = hq(q.src);
    var res; try { res = S.run(S.parse(HDR.replace(/@prefix (\w+): (<[^>]+>) \./g, "PREFIX $1: $2") + q.src), list); } catch (e) { res = { vars: [], rows: [] }; }
    var any = SRC.some(function (s) { return on[s.id]; }), n = res.rows.length;
    $("qBadge").textContent = n + (n === 1 ? " result" : " results"); $("qBadge").className = "badge" + (n ? " ok" : "");
    var h = "";
    if (!any) h = '<p class="small lod-note">Add one or more graphs on the left, then see what the question finds.</p>';
    else if (!n) h = '<p class="lod-none"><b>No results.</b> The data uses its own words, so a question written with shared words cannot find it.</p>';
    else {
      h = '<table class="tbl"><thead><tr>' + res.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>";
      res.rows.forEach(function (r) { h += "<tr>" + res.vars.map(function (v) { var t = r.cells[v]; return "<td>" + esc(!t ? "" : t.k === "lit" ? t.v : T.termLabel(t, PF, false)) + "</td>"; }).join("") + "</tr>"; });
      h += "</tbody></table>";
    }
    $("qOut").innerHTML = h;
  }
  [].forEach.call(document.querySelectorAll("#qSeg button"), function (b) { b.onclick = function () { curQ = b.getAttribute("data-q"); [].forEach.call(document.querySelectorAll("#qSeg button"), function (x) { x.classList.toggle("on", x === b); }); runQ(); }; });

  function update() {
    var list = all();
    G.render(list.map(function (e) {
      var t = e.t, isType = t.p.v === T.RDF_TYPE;
      return { s: { id: T.termKey(t.s), label: T.termLabel(t.s, PF, false), kind: "res", cls: ncls(t.s) }, p: { label: T.termLabel(t.p, PF, false) },
        o: { id: T.termKey(t.o), label: T.termLabel(t.o, PF, false), kind: t.o.k === "lit" ? "lit" : isType ? "cls" : "res", cls: ncls(t.o) }, cls: e.c };
    }), false, " ");
    SRC.forEach(function (s) {
      var c = cards[s.id], i = !!on[s.id];
      c.classList.toggle("in", i); c.querySelector(".lod-add").disabled = i; c.querySelector(".lod-rm").disabled = !i;
      c.querySelector(".lod-state").textContent = i ? "✓ In the big graph" : "Not in the big graph";
    });
    var cnt = SRC.filter(function (s) { return on[s.id]; }).length, comp = components(list);
    $("stGraphs").textContent = cnt; $("stNodes").textContent = Object.keys(list.reduce(function (m, e) { m[T.termKey(e.t.s)] = 1; m[T.termKey(e.t.o)] = 1; return m; }, {})).length;
    $("stIslands").textContent = comp; $("stIslandsBox").className = "lod-stat " + (comp > 1 ? "warn" : "good");
    $("clearBtn").disabled = !cnt;
    runQ();
  }
  update();

  /* ---------- tab 1: three ways of writing the same facts ---------- */
  var KG = Graph.create($("kgGraph"), { linkDistance: 95, charge: -650, gravity: 0.1 });
  function lit(v) { return { id: "L|" + v, label: '"' + v + '"', kind: "lit" }; }
  var KGM = {
    text: { title: "Text only", text: "Everything is a piece of text, like the cells of a spreadsheet or the words on a web page.",
      code: '"Grand Riverside"  "is a"  "Hotel" .\n"Grand Riverside"  "is in"  "Bangkok" .\n"Bangkok"  "is in"  "Thailand" .',
      triples: function () { return [["Grand Riverside", "is a", "Hotel"], ["Grand Riverside", "is in", "Bangkok"], ["Bangkok", "is in", "Thailand"]].map(function (r) { return { s: lit(r[0]), p: { label: '"' + r[1] + '"' }, o: lit(r[2]) }; }); },
      checks: [["no", "Can others point at the same thing?", "“Bangkok” is only letters. It could be a city, a person or a typo."], ["no", "Does the computer know what it is?", "“Hotel” is just a word. Nothing says what a hotel is."], ["no", "Does it connect to other data?", "Another file that says “Bangkok” will not join this one reliably."]] },
    own: { title: "URLs, own words", text: "Every thing now has a web address (here ht: for hotels.com). The words for the kinds and relations are still the site's own.",
      ttl: 'ht:grand a ht:Hotel .\nht:grand ht:inCity ht:bangkok .\nht:bangkok ht:inCountry ht:thailand .', group: "own",
      checks: [["yes", "Can others point at the same thing?", "ht:bangkok is a web address, so anyone can refer to exactly this thing."], ["part", "Does the computer know what it is?", "ht:Hotel means “hotel” only to hotels.com. No one else knows the word."], ["no", "Does it connect to other data?", "Other sites say eat:town or tat:province, so nothing joins up."]] },
    reuse: { title: "URLs, shared vocabulary", text: "Things have web addresses and the kinds and relations come from shared vocabularies such as schema.org, and the city is the one DBpedia already has.",
      ttl: 'ht:grand a schema:Hotel .\nht:grand schema:containedInPlace dbr:Bangkok .\ndbr:Bangkok schema:containedInPlace dbr:Thailand .', group: "reuse",
      checks: [["yes", "Can others point at the same thing?", "dbr:Bangkok is a public address that everyone already uses."], ["yes", "Does the computer know what it is?", "schema:Hotel is a public definition that tools understand."], ["yes", "Does it connect to other data?", "Anything that says dbr:Bangkok joins this graph by itself."]] }
  };
  KGM.own.triples = function () { return KGM._ttl("own"); }; KGM.reuse.triples = function () { return KGM._ttl("reuse"); };
  KGM._ttl = function (m) { var g = KGM[m].group; return parse(KGM[m].ttl).map(function (t) { var ty = t.p.v === T.RDF_TYPE;
    return { s: { id: T.termKey(t.s), label: T.termLabel(t.s, PF, false), kind: "res", cls: ncls(t.s) }, p: { label: T.termLabel(t.p, PF, false) },
      o: { id: T.termKey(t.o), label: T.termLabel(t.o, PF, false), kind: ty ? "cls" : "res", cls: ncls(t.o) }, cls: g }; }); };
  var kgMode = "text";
  function kgShow(m) {
    kgMode = m; var d = KGM[m];
    [].forEach.call(document.querySelectorAll("#kgSeg button"), function (b) { b.classList.toggle("on", b.getAttribute("data-m") === m); });
    $("kgTitle").textContent = d.title; $("kgText").textContent = d.text;
    $("kgCode").innerHTML = E.highlight(d.code || d.ttl);
    $("kgChecks").innerHTML = d.checks.map(function (c) { return '<li class="' + c[0] + '"><i></i><div><b>' + esc(c[1]) + "</b><span>" + esc(c[2]) + "</span></div></li>"; }).join("");
    KG.render(d.triples(), false, " ");
  }
  [].forEach.call(document.querySelectorAll("#kgSeg button"), function (b) { b.onclick = function () { kgShow(b.getAttribute("data-m")); }; });

  /* ---------- tab 3: 5-star open data ---------- */
  var ROWS = [["Grand Riverside", "Bang Kho Laem", "4"], ["Silom Garden", "Bang Rak", "3"], ["Old City Inn", "Phra Nakhon", "3"]];
  var STARS = [
    { n: "On the web", head: "Available on the web, with an open licence", file: "hotels.pdf", effort: 1, value: 1,
      prev: function () { return '<div class="lod-pdf"><div class="lod-pdf-t">Hotels in Bangkok</div>' + ROWS.map(function (r) { return "<p>" + esc(r[0]) + " &mdash; " + esc(r[1]) + " &mdash; " + r[2] + " stars</p>"; }).join("") + '<div class="lod-pdf-f">scanned page &middot; open licence</div></div>'; },
      can: ["People can read, print and share it.", "Anyone may reuse it legally."] },
    { n: "Structured", head: "Machine-readable, structured data", file: "hotels.xlsx", effort: 2, value: 2,
      prev: function () { return '<table class="lod-xls"><tr><th></th><th>A</th><th>B</th><th>C</th></tr><tr><th>1</th><td><b>name</b></td><td><b>district</b></td><td><b>stars</b></td></tr>' + ROWS.map(function (r, i) { return "<tr><th>" + (i + 2) + "</th><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</table>"; },
      can: ["Programs can read the cells.", "You can sort, filter and calculate."] },
    { n: "Open format", head: "A non-proprietary format", file: "hotels.csv", effort: 2, value: 3,
      prev: function () { return '<pre class="snip">' + esc("name,district,stars\n" + ROWS.map(function (r) { return r.join(","); }).join("\n")) + "</pre>"; },
      can: ["Any tool on any computer can open it, for free."] },
    { n: "URLs (RDF)", head: "Use URLs to name things, and RDF to describe them", file: "hotels.ttl", effort: 4, value: 4,
      prev: function () { return '<pre class="snip">' + E.highlight("ht:grand  a  schema:Hotel .\nht:grand  schema:name  \"Grand Riverside\" .\nht:grand  schema:containedInPlace  ht:bangKhoLaem .\nht:bangKhoLaem  schema:name  \"Bang Kho Laem\" .") + "</pre>"; },
      can: ["Others can point at ht:grand, because it has a web address.", "Each fact is a triple that tools understand."] },
    { n: "Linked", head: "Link your data to other people's data", file: "hotels.ttl + links", effort: 5, value: 5,
      prev: function () { return '<pre class="snip">' + E.highlight("ht:grand  a  schema:Hotel .\nht:grand  schema:name  \"Grand Riverside\" .\nht:grand  schema:containedInPlace  ht:bangKhoLaem .\nht:bangKhoLaem  schema:name  \"Bang Kho Laem\" .\nht:bangKhoLaem  schema:containedInPlace  dbr:Bangkok .") + "</pre>"; },
      can: ["Follow dbr:Bangkok to learn more, such as its country, from DBpedia.", "Join your hotels with any other data that mentions Bangkok."] }
  ];
  var CRIT = ["Available on the web, in any format, with an open licence", "Machine-readable and structured (a table, not a scan)", "A non-proprietary format (CSV, not Excel)", "Things are named with URLs, so others can point at them", "Linked to other people's data, to give context"];
  var star = 0;
  STARS.forEach(function (s, i) {
    var b = document.createElement("button"); b.type = "button"; b.className = "lod-star"; b.setAttribute("role", "tab");
    b.innerHTML = '<span class="lod-glyph">' + "★".repeat(i + 1) + "</span><span>" + esc(s.n) + "</span>"; b.onclick = function () { starShow(i); }; $("starRow").appendChild(b);
  });
  function dots(n) { var h = ""; for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? "on" : "") + '"></i>'; return h; }
  function starShow(i) {
    star = i; var s = STARS[i];
    [].forEach.call($("starRow").children, function (b, k) { b.classList.toggle("on", k === i); b.classList.toggle("reached", k < i); });
    $("starBody").innerHTML = '<div class="lod-sb"><div class="lod-sb-l"><h3 class="card-t"><span class="lod-glyph">' + "★".repeat(i + 1) + "</span> " + esc(s.head) + '</h3><div class="lod-file">' + esc(s.file) + "</div>" + s.prev() + "</div>" +
      '<div class="lod-sb-r"><h4>Criteria</h4><ol class="lod-crit">' + CRIT.map(function (c, k) { return '<li class="' + (k <= i ? "ok" : k === i + 1 ? "next" : "") + '"><i></i><div><b>' + "★".repeat(k + 1) + "</b> " + esc(c) + "</div></li>"; }).join("") + "</ol>" +
      (i === 4 ? '<p class="lod-done">✓ All five criteria are met: the data is open, structured, in an open format, named with URLs and linked.</p>' : "") +
      '<h4>You can</h4><ul class="lod-yes">' + s.can.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<div class="lod-meter"><span>Effort for the publisher</span><span class="dots eff">' + dots(s.effort) + '</span><span>Value for people who reuse it</span><span class="dots val">' + dots(s.value) + "</span></div></div></div>";
  }

  /* ---------- tab 4: growth of the LOD cloud (dataset counts from the lod-cloud.net history table) ---------- */
  var HIST = [["2007-05-01", 12], ["2007-10-08", 25], ["2007-11-07", 28], ["2007-11-10", 28], ["2008-02-28", 32], ["2008-03-31", 34], ["2008-09-18", 45], ["2009-03-05", 89], ["2009-03-27", 93], ["2009-07-14", 95], ["2010-09-22", 203], ["2011-09-19", 295], ["2014-08-30", 570], ["2017-01-26", 1146], ["2017-02-20", 1139], ["2017-08-22", 1163], ["2018-04-30", 1184], ["2018-05-30", 1186], ["2018-06-28", 1205], ["2018-07-30", 1220], ["2018-10-31", 1229], ["2018-11-26", 1231], ["2019-01-08", 1234], ["2019-03-29", 1239], ["2020-05-20", 1255], ["2022-11-03", 1268], ["2023-09-03", 1314], ["2024-07-04", 1345], ["2025-06-30", 1357], ["2026-12-01", 1373]];
  var MILE = { "2007-05-01": 1, "2008-09-18": 1, "2009-07-14": 1, "2010-09-22": 1, "2011-09-19": 1, "2014-08-30": 1, "2017-02-20": 1, "2020-05-20": 1, "2026-12-01": 1 };
  function yr(d) { var p = d.split("-"); return +p[0] + ((+p[1] - 1) * 30.4 + +p[2]) / 365; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function growth() {
    var W = 760, H = 230, L = 50, R = 24, Tp = 24, B = 36, x0 = 2007, x1 = 2027, ymax = 1500, ymin = 0;
    var X = function (d) { return L + (yr(d) - x0) / (x1 - x0) * (W - L - R); };
    var Y = function (n) { var f = (n - ymin) / (ymax - ymin); return H - B - f * (H - B - Tp); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Number of datasets in the LOD cloud by year">';
    [0, 500, 1000, 1500].forEach(function (v) { s += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ga" x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + fmt(v) + "</text>"; });
    for (var y = 2008; y <= 2026; y += 2) s += '<text class="ga" x="' + (L + (y - x0) / (x1 - x0) * (W - L - R)) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + y + "</text>";
    var pts = HIST.map(function (h) { return X(h[0]).toFixed(1) + "," + Y(h[1]).toFixed(1); });
    s += '<polygon class="garea" points="' + X(HIST[0][0]).toFixed(1) + "," + (H - B) + " " + pts.join(" ") + " " + X(HIST[HIST.length - 1][0]).toFixed(1) + "," + (H - B) + '"/><polyline class="gline" points="' + pts.join(" ") + '"/>';
    HIST.forEach(function (h) {
      var m = MILE[h[0]], cx = X(h[0]), cy = Y(h[1]);
      s += '<circle class="gdot' + (m ? " m" : "") + '" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (m ? 5 : 2.5) + '"><title>' + h[0] + ": " + fmt(h[1]) + " datasets</title></circle>";
      if (m) s += '<text class="gv" x="' + cx.toFixed(1) + '" y="' + (cy - 11).toFixed(1) + '" text-anchor="middle">' + fmt(h[1]) + "</text>";
    });
    $("growth").innerHTML = s + "</svg>";
    var last = HIST[HIST.length - 1]; $("gNow").textContent = fmt(last[1]) + " in Dec 2026";
  }

  /* diagram images of each version (hosted by lod-cloud.net on GitHub; not copied into this site) */
  var REL = "https://github.com/lod-cloud/lod-cloud-site/releases/download/clouds-";
  var VERS = [["2007-05-01", "lod-cloud.png"], ["2008-09-18", "lod-cloud.png"], ["2009-07-14", "lod-cloud.png"], ["2010-09-22", "lod-cloud.png"], ["2011-09-19", "lod-cloud.png"], ["2014-08-30", "lod-cloud.png"], ["2017-02-20", "lod.png"], ["2020-05-20", "lod-cloud.png"], ["2026-12-01", "lod-cloud.webp"]];
  var COUNT = {}; HIST.forEach(function (h) { COUNT[h[0]] = h[1]; });
  function verShow(i) {
    var v = VERS[i], url = REL + v[0] + "/" + v[1];
    [].forEach.call($("vers").children, function (b, k) { b.classList.toggle("on", k === i); });
    $("vImg").src = url; $("vImg").alt = "LOD cloud diagram, " + v[0] + ", " + COUNT[v[0]] + " datasets"; $("vLink").href = url; $("vNow").textContent = v[0].slice(0, 7) + " · " + fmt(COUNT[v[0]]) + " datasets";
  }
  VERS.forEach(function (v, i) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<b>" + v[0].slice(0, 4) + "</b><span>" + fmt(COUNT[v[0]]) + "</span>"; b.onclick = function () { verShow(i); }; $("vers").appendChild(b); });
  verShow(VERS.length - 1);

  /* ---------- tab 5: what the graph gives an AI agent ---------- */
  var AGQ = "What can I visit or stay at in Bangkok, and which country is that?";
  function agRows() {
    var data = BGT.slice(); SRC.forEach(function (s) { if (s.group === "reuse") data = data.concat(s.triples); });
    var res; try { res = S.run(S.parse(HDR.replace(/@prefix (\w+): (<[^>]+>) \./g, "PREFIX $1: $2") + Q.country.src), data); } catch (e) { res = { vars: [], rows: [] }; }
    return res;
  }
  var AGS = [
    ["1 · Question", function () { return '<div class="ag-q"><span>You ask</span>' + esc(AGQ) + '</div><p class="small">An agent has to turn this into something precise. It must find the right Bangkok, the right kinds of place and the right relation.</p>'; }],
    ["2 · Query", function () { return '<p class="small" style="margin-top:0">The model does what it is good at, <b>language to query</b>. It can do this because <code>schema:</code> and <code>dbr:</code> have public, shared meanings.</p><pre class="snip">' + hq(Q.country.src) + "</pre>"; }],
    ["3 · Facts", function () {
      var r = agRows(), h = '<p class="small" style="margin-top:0">The graph runs the query and returns <b>exact rows</b> from three websites and DBpedia. Nothing is guessed.</p><table class="tbl"><thead><tr>' + r.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>";
      r.rows.forEach(function (x) { h += "<tr>" + r.vars.map(function (v) { var t = x.cells[v]; return "<td>" + esc(!t ? "" : t.k === "lit" ? t.v : T.termLabel(t, PF, false)) + "</td>"; }).join("") + "</tr>"; });
      return h + "</tbody></table>"; }],
    ["4 · Answer", function () {
      var r = agRows(), names = r.rows.map(function (x) { return x.cells.name.v; }), country = r.rows.length ? r.rows[0].cells.country.v : "?";
      return '<div class="ag-a"><span>The agent replies</span>In Bangkok, ' + country + ", you can visit or stay at: <b>" + names.map(esc).join("</b>, <b>") + ".</b><div class=\"ag-src\">Sources: <code>hotels.com</code>, <code>eatings.com</code>, <code>tourismthailand.org</code> (facts), <code>dbpedia.org</code> (Bangkok and its country)</div></div><p class=\"small\">Because every fact has an address, the agent can <b>show where it came from</b>, and you can check it.</p>"; }]
  ];
  var agI = 0;
  AGS.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = s[0]; b.onclick = function () { agShow(i); }; $("agSteps").appendChild(b); });
  var AG = Graph.create($("agGraph"), { linkDistance: 62, charge: -420, gravity: 0.12 });
  function agData() { var d = BGT.map(function (t) { return { t: t, c: "bg" }; }); SRC.forEach(function (s) { if (s.group === "reuse") s.triples.forEach(function (t) { d.push({ t: t, c: "reuse" }); }); }); return d; }
  function agMatched(d) {
    var P = "https://schema.org/", key = T.termKey, names = agRows().rows.map(function (r) { return r.cells.name.v; }), by = {};
    d.forEach(function (e) { var t = e.t; if (t.p.v === P + "name" && t.o.k === "lit") (by[key(t.s)] = by[key(t.s)] || {}).name = t.o.v; if (t.p.v === P + "containedInPlace") (by[key(t.s)] = by[key(t.s)] || {}).in = key(t.o); });
    var places = {}, cities = {}, countries = {};
    Object.keys(by).forEach(function (k) { var p = by[k]; if (p.name && names.indexOf(p.name) >= 0 && p.in && by[p.in] && by[p.in].in) { var c = by[p.in].in; if (d.some(function (e) { return key(e.t.s) === c && e.t.p.v === T.RDF_TYPE && e.t.o.v === P + "Country"; })) { places[k] = 1; cities[p.in] = 1; countries[c] = 1; } } });
    return function (t) { var s = key(t.s), p = t.p.v;
      if (places[s] && (p === P + "name" || p === P + "containedInPlace")) return true;
      if (cities[s] && p === P + "containedInPlace") return true;
      if (countries[s] && (p === T.RDF_TYPE || p === P + "name")) return true; return false; };
  }
  function agGraph() {
    var d = agData(), m = agI >= 1 ? agMatched(d) : function () { return false; };
    AG.render(d.map(function (e) { var t = e.t, ty = t.p.v === T.RDF_TYPE;
      return { s: { id: T.termKey(t.s), label: T.termLabel(t.s, PF, false), kind: "res", cls: ncls(t.s) }, p: { label: T.termLabel(t.p, PF, false) },
        o: { id: T.termKey(t.o), label: T.termLabel(t.o, PF, false), kind: t.o.k === "lit" ? "lit" : ty ? "cls" : "res", cls: ncls(t.o) }, cls: e.c, hl: m(t) }; }), false, "\u00a0");
  }
  function agShow(i) { agI = i; [].forEach.call($("agSteps").children, function (b, k) { b.classList.toggle("on", k === i); b.classList.toggle("reached", k < i); }); $("agBody").innerHTML = AGS[i][1](); agGraph(); }
  var BEN = [["Grounded answers", "Facts come from data, not from the model's memory, so they can be checked.", "★★ and up", "ground"], ["No name confusion", "A URL says exactly which Bangkok: the city, not a person or a hotel.", "★★★★", "name"], ["Exact questions", "The agent writes a query and gets exact lists and counts, not a best guess.", "★★★★", "plug"], ["Shared meaning", "schema:Hotel means the same everywhere, so the agent needs no manual for each site.", "★★★★ with shared vocabulary", "plug"], ["Connect the dots", "Hotel, city, country: links let an agent follow facts across many sources.", "★★★★★", "links"], ["Cite and update", "Open licences and addresses let it show sources. New facts need no retraining.", "★ and ★★★★", "plug"]];
  $("agBen").innerHTML = BEN.map(function (b, i) { return '<button type="button" class="lod-b" data-i="' + i + '"><b>' + esc(b[0]) + "</b><p>" + esc(b[1]) + '</p><span>' + esc(b[2]) + '</span><em>Try it →</em></button>'; }).join("");
  var NEWSITE = 'sl:inn a schema:Hotel .\nsl:inn schema:name "Sleep-In Hostel" .\nsl:inn schema:containedInPlace dbr:Bangkok .\nsl:cafe a schema:Restaurant .\nsl:cafe schema:name "Mango Corner" .\nsl:cafe schema:containedInPlace dbr:Bangkok .';
  var NEWOWN = 'sl:inn a sl:Lodging .\nsl:inn sl:title "Sleep-In Hostel" .\nsl:inn sl:city sl:bkk .\nsl:cafe a sl:Cafe .\nsl:cafe sl:title "Mango Corner" .\nsl:cafe sl:city sl:bkk .';
  var plugMode = "none";
  function plugRows() {
    var data = BGT.slice(); SRC.forEach(function (s) { if (s.group === "reuse") data = data.concat(s.triples); });
    if (plugMode !== "none") data = data.concat(T.parse(HDR + "@prefix sl: <https://sleepin.example/> .\n" + (plugMode === "shared" ? NEWSITE : NEWOWN)).triples);
    var q = "PREFIX schema: <https://schema.org/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n" + Q.places.src.replace("?place a ?type .", "?place a ?type .");
    try { return S.run(S.parse(q), data); } catch (e) { return { vars: [], rows: [] }; }
  }
  function wowPlug() {
    var r = plugRows(), n = r.rows.length;
    var h = '<h4>The same question, a website it has never seen</h4><p class="small" style="margin-top:0">The agent keeps asking one question: <b>what is in Bangkok?</b> Now a new website, <code>sleepin.example</code>, goes online. Nobody edits the agent.</p><div class="lod-xtools"><button class="btn' + (plugMode === "shared" ? " on" : " ghost") + '" data-p="shared" type="button">+ Site using schema.org</button><button class="btn' + (plugMode === "own" ? " on" : " ghost") + '" data-p="own" type="button">+ Site using its own words</button><button class="btn ghost" data-p="none" type="button">↺ Reset</button></div>';
    h += '<pre class="snip">' + hq(Q.places.src) + '</pre><div class="lod-xstat"><span><b>' + n + '</b> answers</span></div><table class="tbl"><thead><tr>' + r.vars.map(function (v) { return "<th>?" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>";
    r.rows.forEach(function (x) { h += "<tr>" + r.vars.map(function (v) { var t = x.cells[v]; return "<td>" + esc(!t ? "" : t.k === "lit" ? t.v : T.termLabel(t, PF, false)) + "</td>"; }).join("") + "</tr>"; });
    h += "</tbody></table>";
    h += plugMode === "shared" ? '<p class="lod-win"><b>Wow:</b> two new places appeared in the answer straight away. The agent was not changed, retrained or told about the site. It only had to understand <code>schema:</code> and <code>dbr:Bangkok</code>.</p>' : plugMode === "own" ? '<p class="lod-none"><b>Nothing new.</b> The site is online and its data is fine, but its words (<code>sl:title</code>, <code>sl:city</code>) are private. The agent would need a custom connector for this site, and one more for every other.</p>' : '<p class="small">Pick a site type above.</p>';
    return h;
  }
  var WOW = {
    ground: function () { return '<h4>Memory versus lookup</h4><div class="lod-two"><div class="lod-bad"><span>From memory only</span><p>“Grand Riverside is in Bangkok, probably near the river, and I think it is a hotel.”</p><small>Sounds sure. No source. You cannot tell what was guessed.</small></div><div class="lod-good"><span>From the graph</span><p><code>ht:grand</code> <code>a</code> <code>schema:Hotel</code><br><code>ht:grand</code> <code>schema:containedInPlace</code> <code>dbr:Bangkok</code></p><small>Stated by <code>hotels.com</code>. Every fact has an address you can open and check.</small></div></div><p class="lod-win"><b>Wow:</b> the agent can say “according to hotels.com” instead of “I think”.</p>'; },
    name: function () { return '<h4>Which “Paris” did you mean?</h4><p class="small" style="margin-top:0">The word is the same. The addresses are not. Click a sentence to see which Paris an agent would use.</p><div class="lod-chips" id="parChips"><button type="button" data-u="dbr:Paris" data-d="The capital of France.">“I flew to Paris.”</button><button type="button" data-u="dbr:Paris,_Texas" data-d="A city in Texas, USA.">“We drove to Paris on Route 66.”</button><button type="button" data-u="dbr:Paris_(mythology)" data-d="The prince of Troy in Greek myth.">“Paris took Helen to Troy.”</button></div><div class="lod-par" id="parOut">Click a sentence.</div><p class="lod-win"><b>Wow:</b> one word, three different things. A URL removes the guess. Text search would mix all three.</p>'; },
    plug: wowPlug,
    links: function () { return '<h4>Follow the links</h4><p class="small" style="margin-top:0">This one has its own player above.</p><button class="btn" id="goLinks" type="button">↑ Show the link-following demo</button>'; }
  };
  var wowKey = null;
  function wowShow(k, idx) {
    wowKey = k; [].forEach.call($("agBen").children, function (b) { b.classList.toggle("on", +b.getAttribute("data-i") === idx); });
    $("agWow").innerHTML = WOW[k](); $("agWow").classList.add("show");
    [].forEach.call($("agWow").querySelectorAll("[data-p]"), function (b) { b.onclick = function () { plugMode = b.getAttribute("data-p"); wowShow("plug", +$("agBen").querySelector(".on").getAttribute("data-i")); }; });
    [].forEach.call($("agWow").querySelectorAll("#parChips button"), function (b) { b.onclick = function () { [].forEach.call($("parChips").children, function (x) { x.classList.toggle("on", x === b); }); $("parOut").innerHTML = 'Agent uses <code>' + esc(b.getAttribute("data-u")) + '</code> → ' + esc(b.getAttribute("data-d")); }; });
    var g = $("goLinks"); if (g) g.onclick = function () { $("xPlay").scrollIntoView({ behavior: "smooth", block: "center" }); };
  }
  [].forEach.call($("agBen").children, function (b) { b.onclick = function () { var i = +b.getAttribute("data-i"); wowShow(BEN[i][3], i); }; });
  wowShow("plug", 2);
  agShow(0);

  /* ---------- tab 5: an agent follows links across datasets ---------- */
  var XP = {}; for (var xk in PF) XP[xk] = PF[xk];
  XP.dbo = "http://dbpedia.org/ontology/"; XP.wd = "http://www.wikidata.org/entity/"; XP.wdt = "http://www.wikidata.org/prop/direct/"; XP.gn = "http://sws.geonames.org/"; XP.geo = "http://www.w3.org/2003/01/geo/wgs84_pos#"; XP.owl = "http://www.w3.org/2002/07/owl#";
  XP.rdfs = "http://www.w3.org/2000/01/rdf-schema#"; XP.schema = "https://schema.org/";
  function I(p, l) { return { k: "iri", v: XP[p] + l }; }
  function Lt(v) { return { k: "lit", v: v }; }
  var xHotel = I("ht", "grand"), xDB = I("dbr", "Bangkok"), xWD = I("wd", "Q1861"), xGN = I("gn", "1609350"), xTH = I("dbr", "Thailand"), xWTH = I("wd", "Q869"), xLang = I("wd", "Q9217");
  var X_SHARED = [
    { at: xHotel, ds: "hotels.com", say: "The agent starts at the hotel. Its data says the hotel is in <code>dbr:Bangkok</code>, an address anyone can open.", add: [[xHotel, I("schema", "containedInPlace"), xDB]] },
    { at: xDB, ds: "DBpedia", say: "It opens <code>dbr:Bangkok</code> on <b>DBpedia</b> and finds the country, plus two links that say “this is the same thing” in other datasets.", add: [[xDB, I("dbo", "country"), xTH], [xDB, I("owl", "sameAs"), xWD], [xDB, I("owl", "sameAs"), xGN]] },
    { at: xWD, ds: "Wikidata", say: "It follows <code>owl:sameAs</code> to <b>Wikidata</b> and learns the country there, as Wikidata names it.", add: [[xWD, I("wdt", "P17"), xWTH]] },
    { at: xGN, ds: "GeoNames", say: "It follows the other link to <b>GeoNames</b> and gets a name and coordinates.", add: [[xGN, I("gn", "name"), Lt("Bangkok")], [xGN, I("geo", "lat"), Lt("13.75")], [xGN, I("geo", "long"), Lt("100.50")]] },
    { at: xWTH, ds: "Wikidata", say: "Back in Wikidata it opens the country and finds its official language. It never needed a custom connector: every step was a web address and a link.", add: [[xWTH, I("wdt", "P37"), xLang], [xLang, I("rdfs", "label"), Lt("Thai")]] }
  ];
  var xOwnBkk = I("ht", "bangkok");
  var X_OWN = [
    { at: xHotel, ds: "hotels.com", say: "The agent starts at the hotel. Its data says the hotel is in <code>ht:bangkok</code>, a name that belongs to hotels.com.", add: [[xHotel, I("ht", "inCity"), xOwnBkk]] },
    { at: xOwnBkk, ds: "hotels.com", dead: true, say: "<b>Dead end.</b> <code>ht:bangkok</code> exists only on hotels.com. No other dataset uses it, so there is nothing to follow. The trail stops here.", add: [] }
  ];
  var xMode = "shared", xStep = -1, xTimer = null;
  var XNS = [["http://sws.geonames.org/", "src-gn"], ["http://www.wikidata.org/", "src-wd"], ["http://dbpedia.org/", "src-db"], ["https://hotels.com/", "src-ht"]];
  function xcls(t, cur) { var c = ""; if (t.k === "iri") for (var i = 0; i < XNS.length; i++) if (t.v.indexOf(XNS[i][0]) === 0) { c = XNS[i][1]; break; } return (c + (cur && t.v === cur.v ? " cur" : "")).trim(); }
  var XG = Graph.create($("xGraph"), { linkDistance: 66, charge: -430, gravity: 0.12 });
  function xSteps() { return xMode === "shared" ? X_SHARED : X_OWN; }
  function xDraw() {
    var S_ = xSteps(), seen = [], cur = xStep >= 0 ? S_[xStep].at : null, ds = {};
    for (var i = 0; i <= xStep; i++) { S_[i].add.forEach(function (t) { seen.push(t); }); ds[S_[i].ds] = 1; }
    XG.render(seen.map(function (t) { var ty = t[1].v === T.RDF_TYPE;
      return { s: { id: T.termKey(t[0]), label: T.termLabel(t[0], XP, false), kind: "res", cls: xcls(t[0], cur) }, p: { label: T.termLabel(t[1], XP, false) },
        o: { id: T.termKey(t[2]), label: T.termLabel(t[2], XP, false), kind: t[2].k === "lit" ? "lit" : "res", cls: xcls(t[2], cur) }, cls: xMode === "shared" ? "reuse" : "own" }; }), false, xStep < 0 ? "Press Play to start the agent at the hotel" : " ");
    $("xLog").innerHTML = S_.slice(0, xStep + 1).map(function (s, i) { return '<li class="' + (i === xStep ? "cur" : "") + (s.dead ? " dead" : "") + '"><b>' + esc(s.ds) + "</b><span>" + s.say + "</span></li>"; }).join("");
    $("xHops").textContent = Math.max(0, xStep); var n = Object.keys(ds).length; $("xDs").textContent = Math.max(1, n); $("xDsS").textContent = n === 1 || n === 0 ? "" : "s"; $("xTri").textContent = seen.length;
    var last = xStep >= S_.length - 1; $("xPlay").textContent = xTimer ? "❚❚ Pause" : last ? "↻ Play again" : "▶ Play"; $("xStep").disabled = last;
  }
  function xNext() { if (xStep < xSteps().length - 1) { xStep++; xDraw(); } if (xStep >= xSteps().length - 1) xStop(); }
  function xStop() { if (xTimer) { clearInterval(xTimer); xTimer = null; } xDraw(); }
  $("xPlay").onclick = function () { if (xTimer) { xStop(); return; } if (xStep >= xSteps().length - 1) xStep = -1; xNext(); if (xStep < xSteps().length - 1) xTimer = setInterval(xNext, 2200); xDraw(); };
  $("xStep").onclick = function () { xStop(); xNext(); };
  $("xReset").onclick = function () { xStop(); xStep = -1; xDraw(); };
  [].forEach.call(document.querySelectorAll("#xSeg button"), function (b) { b.onclick = function () { xStop(); xMode = b.getAttribute("data-m"); xStep = -1; [].forEach.call(document.querySelectorAll("#xSeg button"), function (x) { x.classList.toggle("on", x === b); }); xDraw(); }; });
  xDraw();

  /* ---------- tabs ---------- */
  var TABS = ["Knowledge graph", "Combine graphs", "5-star data", "Growth", "AI agents"], panes = [1, 2, 3, 4, 5].map(function (i) { return $("t" + i); }), tabNav = $("lodTabs");
  TABS.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.textContent = (i + 1) + " · " + n; b.onclick = function () { showTab(i); }; tabNav.appendChild(b); });
  function showTab(i) {
    panes.forEach(function (p, k) { p.hidden = k !== i; }); [].forEach.call(tabNav.children, function (b, k) { b.classList.toggle("on", k === i); });
    history.replaceState(null, "", "#t" + (i + 1));
    setTimeout(function () { if (i === 0) kgShow(kgMode); else if (i === 1) G.refit(); else if (i === 4) { agGraph(); xDraw(); } }, 0);
  }
  kgShow("text"); starShow(0); growth();
  var hm = /^#t([1-5])$/.exec(location.hash); showTab(hm ? +hm[1] - 1 : 0);
})();
