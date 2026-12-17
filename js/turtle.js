/* Minimal Turtle parser (subset of the W3C spec, enough for teaching).
   Supports: @prefix/@base/PREFIX/BASE, <iri>, prefix:name, a, ';' and ',' lists,
   "strings" with @lang or ^^datatype, numbers, booleans, _:blank nodes, [ ... ] blank-node property lists.
   Not supported: ( collections ), long-string escapes beyond the basics. */
(function (root) {
  var RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
  var XSD = "http://www.w3.org/2001/XMLSchema#";

  function fail(msg, line, col, len) { var e = new Error(msg); e.line = line; e.col = col; e.len = len || 1; throw e; }

  function tokenize(src) {
    var toks = [], i = 0, line = 1, ls = 0, m;
    var re = {
      ws: /^[ \t\r]+/, nl: /^\n/, cm: /^#[^\n]*/,
      kw: /^(@prefix|@base)\b/,
      iri: /^<[^<>"{}|^`\\\s]*>/,
      str: /^("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/,
      lang: /^@[a-zA-Z]+(?:-[a-zA-Z0-9]+)*/,
      dt: /^\^\^/,
      num: /^[+-]?(?:\d+\.\d+[eE][+-]?\d+|\.\d+[eE][+-]?\d+|\d+[eE][+-]?\d+|\d*\.\d+|\d+)/,
      bn: /^_:[A-Za-z0-9_][\w\-]*/,
      pname: /^(?:[A-Za-z][\w\-.]*)?:[\w\-.%:]*/,
      word: /^[A-Za-z_][\w\-]*/,
      punct: /^[.;,\[\]()]/
    };
    while (i < src.length) {
      var rest = src.slice(i), col = i - ls;
      if ((m = re.nl.exec(rest))) { i++; line++; ls = i; continue; }
      if ((m = re.ws.exec(rest))) { i += m[0].length; continue; }
      if ((m = re.cm.exec(rest))) { toks.push({ t: "cm", v: m[0], line: line, col: col, i: i }); i += m[0].length; continue; }
      var prev = toks.length ? toks[toks.length - 1] : null, t = null;
      if ((m = re.kw.exec(rest))) t = "kw";
      else if ((m = re.iri.exec(rest))) t = "iri";
      else if ((m = re.str.exec(rest))) {
        t = "str";
        var nl = (m[0].match(/\n/g) || []).length;
        toks.push({ t: t, v: m[0], line: line, col: col, i: i });
        i += m[0].length; if (nl) { line += nl; ls = i - (m[0].length - m[0].lastIndexOf("\n") - 1); }
        continue;
      }
      else if (prev && prev.t === "str" && (m = re.lang.exec(rest))) t = "lang";
      else if ((m = re.dt.exec(rest))) t = "dt";
      else if ((m = re.bn.exec(rest))) t = "bn";
      else if ((m = re.pname.exec(rest))) {
        t = "pname";
        // a trailing '.' belongs to the statement terminator
        while (m[0].length > 1 && /[.]$/.test(m[0])) m[0] = m[0].slice(0, -1);
      }
      else if ((m = re.num.exec(rest))) t = "num";
      else if ((m = re.word.exec(rest))) t = "word";
      else if ((m = re.punct.exec(rest))) t = "p";
      else fail("Unexpected character '" + rest[0] + "'", line, col, 1);
      toks.push({ t: t, v: m[0], line: line, col: col, i: i });
      i += m[0].length;
    }
    return toks;
  }

  function unescape(s) {
    return s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, function (_, c) {
      if (c[0] === "u") return String.fromCharCode(parseInt(c.slice(1), 16));
      return { n: "\n", t: "\t", r: "\r", '"': '"', "'": "'", "\\": "\\" }[c] || c;
    });
  }

  function parse(src) {
    var toks = tokenize(src).filter(function (t) { return t.t !== "cm"; });
    var pos = 0, prefixes = {}, base = "", triples = [], bcount = 0, order = [];

    function peek() { return toks[pos]; }
    function next() { return toks[pos++]; }
    function eofErr(what) {
      var last = toks[toks.length - 1] || { line: 1, col: 0, v: "" };
      fail("Unexpected end of input, expected " + what, last.line, last.col + last.v.length, 1);
    }
    function expectP(ch, what) {
      var t = peek();
      if (!t) eofErr(what || "'" + ch + "'");
      if (t.t !== "p" || t.v !== ch) fail("Expected '" + ch + "'" + (what ? " (" + what + ")" : "") + " but found '" + t.v + "'", t.line, t.col, t.v.length);
      return next();
    }
    function expandPname(t) {
      var k = t.v.indexOf(":"), p = t.v.slice(0, k);
      if (!(p in prefixes)) fail("Unknown prefix '" + p + ":'. Declare it with  @prefix " + p + ": <...> .", t.line, t.col, t.v.length);
      return prefixes[p] + t.v.slice(k + 1);
    }
    function iriOf(t) {
      var v = t.v.slice(1, -1);
      if (base && !/^[a-zA-Z][\w+.-]*:/.test(v)) v = base + v;
      return v;
    }
    function bnode(label) { return { k: "bn", v: label || ("b" + (++bcount)) }; }

    function readSubjectOrObjectTerm(t, allowLit) {
      if (t.t === "iri") { next(); return { k: "iri", v: iriOf(t) }; }
      if (t.t === "pname") { next(); return { k: "iri", v: expandPname(t) }; }
      if (t.t === "bn") { next(); return { k: "bn", v: t.v.slice(2) }; }
      if (t.v === "[" && t.t === "p") {
        next();
        var b = bnode();
        var n = peek();
        if (n && n.t === "p" && n.v === "]") { next(); return b; }
        predicateObjectList(b);
        expectP("]", "close the blank node");
        return b;
      }
      if (t.v === "(" && t.t === "p") fail("RDF collections ( ... ) are not supported in this lab", t.line, t.col, 1);
      if (allowLit) {
        if (t.t === "str") {
          next();
          var raw = t.v, q = raw.slice(0, 3) === '"""' || raw.slice(0, 3) === "'''" ? 3 : 1;
          var lit = { k: "lit", v: unescape(raw.slice(q, raw.length - q)), lang: null, dt: null };
          var n2 = peek();
          if (n2 && n2.t === "lang") { next(); lit.lang = n2.v.slice(1).toLowerCase(); }
          else if (n2 && n2.t === "dt") {
            next(); var d = next();
            if (!d) eofErr("a datatype IRI");
            if (d.t === "iri") lit.dt = iriOf(d);
            else if (d.t === "pname") lit.dt = expandPname(d);
            else fail("Expected a datatype after ^^", d.line, d.col, d.v.length);
          }
          return lit;
        }
        if (t.t === "num") {
          next();
          var dt = /[eE]/.test(t.v) ? "double" : /\./.test(t.v) ? "decimal" : "integer";
          return { k: "lit", v: t.v, lang: null, dt: XSD + dt, plain: true };
        }
        if (t.t === "word" && (t.v === "true" || t.v === "false")) {
          next(); return { k: "lit", v: t.v, lang: null, dt: XSD + "boolean", plain: true };
        }
      }
      return null;
    }

    function subjectTerm() {
      var t = peek();
      var term = readSubjectOrObjectTerm(t, false);
      if (!term) {
        if (t.t === "str" || t.t === "num") fail("A subject cannot be a literal value: literals can only be objects", t.line, t.col, t.v.length);
        if (t.t === "word") fail("Unexpected '" + t.v + "'. Names need a prefix, e.g. ex:" + t.v + ", or write a full <IRI>", t.line, t.col, t.v.length);
        fail("Expected a subject but found '" + t.v + "'", t.line, t.col, t.v.length);
      }
      return term;
    }

    function verb() {
      var t = peek();
      if (!t) eofErr("a predicate");
      if (t.t === "word" && t.v === "a") { next(); return { k: "iri", v: RDF_TYPE, isA: true }; }
      if (t.t === "iri") { next(); return { k: "iri", v: iriOf(t) }; }
      if (t.t === "pname") { next(); return { k: "iri", v: expandPname(t) }; }
      if (t.t === "word") fail("Unexpected '" + t.v + "'. Predicates need a prefix, e.g. ex:" + t.v + ", or use 'a' for rdf:type", t.line, t.col, t.v.length);
      if (t.t === "str" || t.t === "num") fail("A predicate cannot be a literal value", t.line, t.col, t.v.length);
      fail("Expected a predicate but found '" + t.v + "'", t.line, t.col, t.v.length);
    }

    function predicateObjectList(s) {
      for (;;) {
        var p = verb();
        for (;;) {
          var t = peek();
          if (!t) eofErr("an object");
          var o = readSubjectOrObjectTerm(t, true);
          if (!o) {
            if (t.t === "word") fail("Unexpected '" + t.v + "'. If it is a thing, write ex:" + t.v + "; if it is a text value, put it in \"quotes\"", t.line, t.col, t.v.length);
            fail("Expected an object but found '" + t.v + "'", t.line, t.col, t.v.length);
          }
          triples.push({ s: s, p: p, o: o });
          var c = peek();
          if (c && c.t === "p" && c.v === ",") { next(); continue; }
          break;
        }
        var sc = peek();
        if (sc && sc.t === "p" && sc.v === ";") {
          while (peek() && peek().t === "p" && peek().v === ";") next();
          var after = peek();
          if (!after || (after.t === "p" && (after.v === "." || after.v === "]"))) return;
          continue;
        }
        return;
      }
    }

    while (pos < toks.length) {
      var t = peek();
      var isSparql = t.t === "word" && /^(prefix|base)$/i.test(t.v);
      if (t.t === "kw" || isSparql) {
        next();
        var kind = t.v.replace("@", "").toLowerCase();
        if (kind === "prefix") {
          var pn = next();
          if (!pn) eofErr("a prefix name");
          if (pn.t !== "pname" || !/:$/.test(pn.v)) fail("Expected a prefix name like  ex:  but found '" + pn.v + "'", pn.line, pn.col, pn.v.length);
          var iri = next();
          if (!iri) eofErr("an <IRI>");
          if (iri.t !== "iri") fail("Expected an <IRI> after the prefix name", iri.line, iri.col, iri.v.length);
          prefixes[pn.v.slice(0, -1)] = iriOf(iri); order.push(pn.v.slice(0, -1));
        } else {
          var b = next();
          if (!b) eofErr("an <IRI>");
          if (b.t !== "iri") fail("Expected an <IRI> after base", b.line, b.col, b.v.length);
          base = b.v.slice(1, -1);
        }
        if (t.t === "kw") expectP(".", "@prefix and @base statements end with a dot");
        continue;
      }
      var s = subjectTerm();
      var n = peek();
      if (n && n.t === "p" && n.v === ".") { // e.g. "[ ... ] ."
        next(); continue;
      }
      predicateObjectList(s);
      var end = peek();
      if (!end) {
        var lt = toks[toks.length - 1];
        fail("Missing '.' at the end of the statement", lt.line, lt.col + lt.v.length, 1);
      }
      if (!(end.t === "p" && end.v === ".")) {
        var hint = end.t === "pname" || end.t === "iri" ? " (did you forget a ';' or ',' or '.' before it?)" : "";
        fail("Expected '.', ';' or ',' but found '" + end.v + "'" + hint, end.line, end.col, end.v.length);
      }
      next();
    }
    return { triples: triples, prefixes: prefixes, prefixOrder: order };
  }

  /* ---- helpers shared with the UI ---- */
  function compact(iri, prefixes) {
    var best = null;
    for (var p in prefixes) {
      var ns = prefixes[p];
      if (ns && iri.indexOf(ns) === 0) {
        var local = iri.slice(ns.length);
        if (/^[\w\-.%]*$/.test(local) && !/\.$/.test(local) && (!best || ns.length > best.ns.length)) best = { p: p, ns: ns, local: local };
      }
    }
    return best ? best.p + ":" + best.local : "<" + iri + ">";
  }
  function termLabel(t, prefixes, full) {
    if (t.k === "iri") {
      if (t.v === RDF_TYPE && !full) return "a";
      return full ? "<" + t.v + ">" : compact(t.v, prefixes);
    }
    if (t.k === "bn") return "_:" + t.v;
    if (t.plain && !full) return t.v;
    var s = '"' + t.v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"';
    if (t.lang) s += "@" + t.lang;
    else if (t.dt) s += "^^" + (full ? "<" + t.dt + ">" : compact(t.dt, prefixes));
    return s;
  }
  function termKey(t) {
    return t.k === "lit" ? "L|" + t.v + "|" + (t.lang || "") + "|" + (t.dt || "") : t.k === "bn" ? "_:" + t.v : t.v;
  }
  function tripleKey(tr) { return termKey(tr.s) + " " + termKey(tr.p) + " " + termKey(tr.o); }

  root.Turtle = { parse: parse, tokenize: tokenize, termLabel: termLabel, termKey: termKey, tripleKey: tripleKey, compact: compact, RDF_TYPE: RDF_TYPE };
  if (typeof module !== "undefined") module.exports = root.Turtle;
})(typeof window !== "undefined" ? window : globalThis);
