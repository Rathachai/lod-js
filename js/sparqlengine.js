/* A small SPARQL engine: PREFIX, SELECT [DISTINCT] vars|*, WHERE { triple patterns (; , a), FILTER, OPTIONAL }, ORDER BY, LIMIT. */
(function (root) {
  var T = root.Turtle || require("./turtle.js");
  var XSD = "http://www.w3.org/2001/XMLSchema#";
  function fail(msg, line, col, len) { var e = new Error(msg); e.line = line; e.col = col; e.len = len || 1; throw e; }

  function tokenize(src) {
    var toks = [], i = 0, line = 1, ls = 0, m;
    var re = [
      ["cm", /^#[^\n]*/], ["iri", /^<[^<>"{}|^`\\\s]*>/], ["var", /^[?$][A-Za-z_][A-Za-z0-9_]*/],
      ["str", /^("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/], ["lang", /^@[a-zA-Z]+(?:-[a-zA-Z0-9]+)*/], ["dt", /^\^\^/],
      ["num", /^[+-]?(?:\d*\.\d+|\d+)(?:[eE][+-]?\d+)?/],
      ["pname", /^(?:[A-Za-z][\w\-.]*)?:[\w\-.%:]*/], ["word", /^[A-Za-z_][\w]*/],
      ["op", /^(?:!=|<=|>=|&&|\|\||[{}().;,*=!<>])/]
    ];
    while (i < src.length) {
      var rest = src.slice(i), col = i - ls;
      if (rest[0] === "\n") { i++; line++; ls = i; continue; }
      if ((m = /^[ \t\r]+/.exec(rest))) { i += m[0].length; continue; }
      var hit = null;
      for (var r = 0; r < re.length; r++) {
        if (re[r][0] === "lang" && !(toks.length && toks[toks.length - 1].t === "str")) continue;
        if ((m = re[r][1].exec(rest))) { hit = [re[r][0], m[0]]; break; }
      }
      if (!hit) fail("Unexpected character '" + rest[0] + "'", line, col, 1);
      if (hit[0] === "pname") while (hit[1].length > 1 && /\.$/.test(hit[1])) hit[1] = hit[1].slice(0, -1);
      toks.push({ t: hit[0], v: hit[1], line: line, col: col, i: i });
      i += hit[1].length;
    }
    return toks;
  }

  function unescape(s) { return s.replace(/\\(.)/g, function (_, c) { return { n: "\n", t: "\t", r: "\r" }[c] || c; }); }

  function parse(src) {
    var toks = tokenize(src).filter(function (t) { return t.t !== "cm"; }), pos = 0, prefixes = {};
    var peek = function () { return toks[pos]; }, next = function () { return toks[pos++]; };
    function eof(what) { var l = toks[toks.length - 1] || { line: 1, col: 0, v: "" }; fail("Unexpected end of query, expected " + what, l.line, l.col + l.v.length, 1); }
    function kw(t, k) { return t && t.t === "word" && t.v.toUpperCase() === k; }
    function isOp(t, v) { return t && t.t === "op" && t.v === v; }
    function expectOp(v, what) { var t = peek(); if (!t) eof("'" + v + "'"); if (!isOp(t, v)) fail("Expected '" + v + "'" + (what ? " " + what : "") + " but found '" + t.v + "'", t.line, t.col, t.v.length); return next(); }
    function expand(t) {
      var k = t.v.indexOf(":"), p = t.v.slice(0, k);
      if (!(p in prefixes)) fail("Unknown prefix '" + p + ":'. Add  PREFIX " + p + ": <...>  at the top of the query.", t.line, t.col, t.v.length);
      return prefixes[p] + t.v.slice(k + 1);
    }
    function literalTerm(t) {
      if (t.t === "str") {
        next(); var lit = { k: "lit", v: unescape(t.v.slice(1, -1)), lang: null, dt: null }, n = peek();
        if (n && n.t === "lang") { next(); lit.lang = n.v.slice(1).toLowerCase(); }
        else if (n && n.t === "dt") { next(); var d = next(); if (!d) eof("a datatype"); lit.dt = d.t === "iri" ? d.v.slice(1, -1) : d.t === "pname" ? expand(d) : fail("Expected a datatype after ^^", d.line, d.col, d.v.length); }
        return lit;
      }
      if (t.t === "num") { next(); return { k: "lit", v: t.v, lang: null, dt: XSD + (/[eE]/.test(t.v) ? "double" : /\./.test(t.v) ? "decimal" : "integer"), plain: true }; }
      if (t.t === "word" && /^(true|false)$/.test(t.v)) { next(); return { k: "lit", v: t.v, lang: null, dt: XSD + "boolean", plain: true }; }
      return null;
    }
    function term(allowLit, what) {
      var t = peek(); if (!t) eof(what);
      if (t.t === "var") { next(); return { v: t.v.slice(1) }; }
      if (t.t === "iri") { next(); return { t: { k: "iri", v: t.v.slice(1, -1) } }; }
      if (t.t === "pname") { next(); return { t: { k: "iri", v: expand(t) } }; }
      if (allowLit) { var l = literalTerm(t); if (l) return { t: l }; }
      if (t.t === "word") fail("Unexpected '" + t.v + "'. Names need a prefix (e.g. ex:" + t.v + "), variables start with ?", t.line, t.col, t.v.length);
      fail("Expected " + what + " but found '" + t.v + "'", t.line, t.col, t.v.length);
    }

    /* expressions */
    function parseExpr() { return parseOr(); }
    function parseOr() { var l = parseAnd(); while (isOp(peek(), "||")) { next(); l = { op: "||", a: l, b: parseAnd() }; } return l; }
    function parseAnd() { var l = parseRel(); while (isOp(peek(), "&&")) { next(); l = { op: "&&", a: l, b: parseRel() }; } return l; }
    function parseRel() {
      var l = parseUnary(), t = peek();
      if (t && t.t === "op" && /^(=|!=|<|>|<=|>=)$/.test(t.v)) { next(); return { op: t.v, a: l, b: parseUnary() }; }
      return l;
    }
    function parseUnary() {
      var t = peek(); if (!t) eof("an expression");
      if (isOp(t, "!")) { next(); return { op: "!", a: parseUnary() }; }
      if (isOp(t, "(")) { next(); var e = parseExpr(); expectOp(")"); return e; }
      if (t.t === "var") { next(); return { v: t.v.slice(1) }; }
      if (t.t === "word" && !/^(true|false)$/.test(t.v)) {
        next(); var args = []; expectOp("(", "after the function name " + t.v);
        if (!isOp(peek(), ")")) for (;;) { args.push(parseExpr()); if (isOp(peek(), ",")) { next(); continue; } break; }
        expectOp(")"); return { fn: t.v.toUpperCase(), args: args, tok: t };
      }
      var tm = term(true, "a value or variable"); return tm.v ? { v: tm.v } : { c: tm.t };
    }

    /* group */
    function parseGroup() {
      expectOp("{", "to start the graph pattern"); var g = { patterns: [], filters: [], optionals: [] };
      for (;;) {
        var t = peek(); if (!t) eof("'}'");
        if (isOp(t, "}")) { next(); return g; }
        if (isOp(t, ".")) { next(); continue; }
        if (kw(t, "FILTER")) { next(); var ex = isOp(peek(), "(") ? (next(), (function () { var e = parseExpr(); expectOp(")"); return e; })()) : parseUnary(); g.filters.push(ex); continue; }
        if (kw(t, "OPTIONAL")) { next(); g.optionals.push(parseGroup()); continue; }
        var s = term(false, "a subject (variable or name)");
        for (;;) {
          var vt = peek(), p;
          if (vt && vt.t === "word" && vt.v === "a") { next(); p = { t: { k: "iri", v: T.RDF_TYPE } }; }
          else p = term(false, "a predicate");
          for (;;) {
            var o = term(true, "an object"); g.patterns.push({ s: s, p: p, o: o, tok: t });
            if (isOp(peek(), ",")) { next(); continue; } break;
          }
          if (isOp(peek(), ";")) { while (isOp(peek(), ";")) next(); var af = peek(); if (!af || isOp(af, ".") || isOp(af, "}")) break; continue; }
          break;
        }
        var e = peek();
        if (e && !(isOp(e, ".") || isOp(e, "}") || kw(e, "FILTER") || kw(e, "OPTIONAL"))) fail("Expected '.' or '}' after the triple pattern but found '" + e.v + "'", e.line, e.col, e.v.length);
      }
    }

    var q = { vars: [], star: false, distinct: false, group: null, order: null, limit: null };
    while (kw(peek(), "PREFIX")) {
      next(); var pn = next(); if (!pn) eof("a prefix name");
      if (pn.t !== "pname" || !/:$/.test(pn.v)) fail("Expected a prefix name like  ex:  but found '" + pn.v + "'", pn.line, pn.col, pn.v.length);
      var iri = next(); if (!iri || iri.t !== "iri") fail("Expected an <IRI> after the prefix name", pn.line, pn.col, pn.v.length);
      prefixes[pn.v.slice(0, -1)] = iri.v.slice(1, -1);
    }
    var st = next(); if (!st) eof("SELECT");
    if (!kw(st, "SELECT")) fail("A query must start with SELECT (after any PREFIX lines), found '" + st.v + "'", st.line, st.col, st.v.length);
    if (kw(peek(), "DISTINCT")) { next(); q.distinct = true; }
    if (isOp(peek(), "*")) { next(); q.star = true; }
    else { while (peek() && peek().t === "var") q.vars.push(next().v.slice(1)); if (!q.vars.length) { var b = peek() || st; fail("Select at least one variable, e.g. SELECT ?name", b.line, b.col, b.v.length); } }
    if (kw(peek(), "WHERE")) next();
    q.group = parseGroup();
    while (peek()) {
      var t2 = next();
      if (kw(t2, "ORDER")) {
        if (!kw(peek(), "BY")) fail("Expected BY after ORDER", t2.line, t2.col, 5); next();
        var dir = 1, wrapped = false;
        if (kw(peek(), "DESC") || kw(peek(), "ASC")) { dir = kw(next(), "DESC") ? -1 : 1; if (isOp(peek(), "(")) { next(); wrapped = true; } }
        var ov = next(); if (!ov || ov.t !== "var") fail("ORDER BY needs a variable", t2.line, t2.col, 5);
        if (wrapped) expectOp(")");
        q.order = { v: ov.v.slice(1), dir: dir };
      } else if (kw(t2, "LIMIT")) {
        var n = next(); if (!n || n.t !== "num") fail("LIMIT needs a number", t2.line, t2.col, 5); q.limit = parseInt(n.v, 10);
      } else fail("Unexpected '" + t2.v + "' after the closing }", t2.line, t2.col, t2.v.length);
    }
    q.prefixes = prefixes;
    return q;
  }

  /* ---------- evaluation ---------- */
  var tk = T.termKey;
  function val(x) {
    if (x && x.k) {
      if (x.k === "lit") {
        if (/#(integer|decimal|double|float)$/.test(x.dt || "")) return Number(x.v);
        if (/#boolean$/.test(x.dt || "")) return x.v === "true";
        return x.v;
      }
      return x.v;
    }
    return x;
  }
  function ev(n, b) {
    if (n.v !== undefined && !n.op && !n.fn) { if (!(n.v in b)) throw new Error("unbound"); return b[n.v]; }
    if (n.c) return n.c;
    if (n.fn) {
      var a = n.args;
      switch (n.fn) {
        case "BOUND": return a[0].v in b;
        case "STR": return String(val(ev(a[0], b)));
        case "LCASE": return String(val(ev(a[0], b))).toLowerCase();
        case "CONTAINS": return String(val(ev(a[0], b))).indexOf(String(val(ev(a[1], b)))) >= 0;
        case "STRSTARTS": return String(val(ev(a[0], b))).indexOf(String(val(ev(a[1], b)))) === 0;
        case "REGEX": return new RegExp(String(val(ev(a[1], b))), a[2] ? String(val(ev(a[2], b))) : "").test(String(val(ev(a[0], b))));
        default: fail("Unsupported function " + n.fn + "(). Try STR, REGEX, CONTAINS, STRSTARTS, LCASE or BOUND", n.tok.line, n.tok.col, n.fn.length);
      }
    }
    switch (n.op) {
      case "||": return !!val(ev(n.a, b)) || !!val(ev(n.b, b));
      case "&&": return !!val(ev(n.a, b)) && !!val(ev(n.b, b));
      case "!": return !val(ev(n.a, b));
    }
    var x = val(ev(n.a, b)), y = val(ev(n.b, b));
    switch (n.op) { case "=": return x === y; case "!=": return x !== y; case "<": return x < y; case ">": return x > y; case "<=": return x <= y; case ">=": return x >= y; }
  }
  function matchT(p, term, b) {
    if (p.v !== undefined && !p.t) {
      if (p.v in b) return tk(b[p.v]) === tk(term) ? b : null;
      var nb = {}; for (var k in b) nb[k] = b[k]; nb[p.v] = term; return nb;
    }
    return tk(p.t) === tk(term) ? b : null;
  }
  function evalGroup(g, sols, data) {
    g.patterns.forEach(function (pt) {
      var out = [];
      sols.forEach(function (sol) {
        data.forEach(function (tr) {
          var b = matchT(pt.s, tr.s, sol.b); if (!b) return;
          b = matchT(pt.p, tr.p, b); if (!b) return;
          b = matchT(pt.o, tr.o, b); if (!b) return;
          out.push({ b: b, used: sol.used.concat(tr) });
        });
      });
      sols = out;
    });
    g.optionals.forEach(function (og) {
      var out = [];
      sols.forEach(function (sol) { var r = evalGroup(og, [sol], data); if (r.length) r.forEach(function (x) { out.push(x); }); else out.push(sol); });
      sols = out;
    });
    g.filters.forEach(function (f) { sols = sols.filter(function (s) { try { return !!val(ev(f, s.b)); } catch (e) { if (e.line) throw e; return false; } }); });
    return sols;
  }
  function varsOf(g, acc) {
    g.patterns.forEach(function (p) { [p.s, p.p, p.o].forEach(function (x) { if (x.v !== undefined && !x.t && acc.indexOf(x.v) < 0) acc.push(x.v); }); });
    g.optionals.forEach(function (o) { varsOf(o, acc); }); return acc;
  }
  /* data: [{s,p,o,key,inf,rule}] -> {vars, rows:[{cells, used:[triple], rules:[...]}]} */
  function run(q, data) {
    var vars = q.star ? varsOf(q.group, []) : q.vars;
    var sols = q.group.patterns.length ? evalGroup(q.group, [{ b: {}, used: [] }], data) : [];
    var rows = [], seen = {};
    sols.forEach(function (s) {
      var cells = {}; vars.forEach(function (v) { cells[v] = s.b[v] || null; });
      var key = vars.map(function (v) { return cells[v] ? tk(cells[v]) : ""; }).join("\u0001");
      if (q.distinct && seen[key] !== undefined) { rows[seen[key]].used = rows[seen[key]].used.concat(s.used); return; }
      seen[key] = rows.length; rows.push({ cells: cells, used: s.used, key: key });
    });
    if (q.order) rows.sort(function (a, b) {
      var x = a.cells[q.order.v] ? val(a.cells[q.order.v]) : "", y = b.cells[q.order.v] ? val(b.cells[q.order.v]) : "";
      return (x < y ? -1 : x > y ? 1 : 0) * q.order.dir;
    });
    if (q.limit !== null) rows = rows.slice(0, q.limit);
    rows.forEach(function (r) {
      var u = {}, list = []; r.used.forEach(function (t) { if (!u[t.key]) { u[t.key] = 1; list.push(t); } }); r.used = list;
      r.rules = []; list.forEach(function (t) { if (t.inf && r.rules.indexOf(t.rule) < 0) r.rules.push(t.rule); });
    });
    return { vars: vars, rows: rows, empty: !q.group.patterns.length };
  }
  root.Sparql = { tokenize: tokenize, parse: parse, run: run };
  if (typeof module !== "undefined") module.exports = root.Sparql;
})(typeof window !== "undefined" ? window : globalThis);
