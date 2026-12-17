/* Combined RDFS + OWL (subset) forward-chaining reasoner used by the SPARQL page.
   RDFS: domain, range, subClassOf, subPropertyOf (+ transitivity). OWL: sameAs, inverseOf, SymmetricProperty, TransitiveProperty. */
(function (root) {
  var T = root.Turtle || require("./turtle.js");
  var RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#", RDFS = "http://www.w3.org/2000/01/rdf-schema#", OWL = "http://www.w3.org/2002/07/owl#";
  var TYPE = RDF + "type", SUBC = RDFS + "subClassOf", SUBP = RDFS + "subPropertyOf", DOM = RDFS + "domain", RNG = RDFS + "range",
      SAME = OWL + "sameAs", INV = OWL + "inverseOf", SYM = OWL + "SymmetricProperty", TRN = OWL + "TransitiveProperty";

  function infer(asserted, pf, opt) {
    opt = opt || {};
    var all = [], keys = {}, tk = T.termKey;
    asserted.forEach(function (t) { var k = T.tripleKey(t); if (keys[k]) return; keys[k] = 1; all.push({ s: t.s, p: t.p, o: t.o, inf: false, key: k }); });
    function name(t) { return T.termLabel(t.s, pf, false) + " " + T.termLabel(t.p, pf, false) + " " + T.termLabel(t.o, pf, false); }
    function add(s, p, o, rule, because) {
      if (s.k === "lit") return false;
      if (p === SAME && tk(s) === tk(o)) return false;
      var tr = { s: s, p: { k: "iri", v: p }, o: o }, k = T.tripleKey(tr);
      if (keys[k]) return false;
      keys[k] = 1; tr.inf = true; tr.key = k; tr.rule = rule; tr.because = because; all.push(tr); return true;
    }
    var changed = true, guard = 0;
    while (changed && guard++ < 40 && all.length < 1500) {
      changed = false;
      var snap = all.slice();
      var by = function (p) { return snap.filter(function (t) { return t.p.v === p; }); };
      var C = function (v) { changed = v || changed; };
      if (opt.rdfs) {
        var sc = by(SUBC), sp = by(SUBP), ty = by(TYPE);
        sc.forEach(function (a) { sc.forEach(function (b) { if (a.o.k === "iri" && tk(a.o) === tk(b.s)) C(add(a.s, SUBC, b.o, "rdfs11", [name(a), name(b)])); }); });
        sc.forEach(function (a) { ty.forEach(function (t) { if (a.s.k === "iri" && t.o.k === "iri" && t.o.v === a.s.v) C(add(t.s, TYPE, a.o, "rdfs9", [name(a), name(t)])); }); });
        sp.forEach(function (a) { sp.forEach(function (b) { if (a.o.k === "iri" && tk(a.o) === tk(b.s)) C(add(a.s, SUBP, b.o, "rdfs5", [name(a), name(b)])); }); });
        sp.forEach(function (a) { if (a.o.k !== "iri") return; snap.forEach(function (t) { if (t.p.v === a.s.v) C(add(t.s, a.o.v, t.o, "rdfs7", [name(a), name(t)])); }); });
        by(DOM).forEach(function (d) { if (d.o.k !== "iri") return; snap.forEach(function (t) { if (t.p.v === d.s.v) C(add(t.s, TYPE, d.o, "rdfs2", [name(d), name(t)])); }); });
        by(RNG).forEach(function (r) { if (r.o.k !== "iri") return; snap.forEach(function (t) { if (t.p.v === r.s.v && t.o.k !== "lit") C(add(t.o, TYPE, r.o, "rdfs3", [name(r), name(t)])); }); });
      }
      if (opt.owl) {
        var sa = by(SAME).filter(function (a) { return a.o.k !== "lit"; });
        sa.forEach(function (a) { C(add(a.o, SAME, a.s, "eq-sym", [name(a)])); });
        sa.forEach(function (a) { sa.forEach(function (b) { if (tk(a.o) === tk(b.s)) C(add(a.s, SAME, b.o, "eq-trans", [name(a), name(b)])); }); });
        sa.forEach(function (a) { snap.forEach(function (t) {
          if (t.p.v === SAME) return;
          if (tk(t.s) === tk(a.s)) C(add(a.o, t.p.v, t.o, "eq-rep-s", [name(a), name(t)]));
          if (tk(t.o) === tk(a.s)) C(add(t.s, t.p.v, a.o, "eq-rep-o", [name(a), name(t)]));
        }); });
        by(INV).forEach(function (a) { if (a.o.k !== "iri") return; snap.forEach(function (t) {
          if (t.p.v === a.s.v) C(add(t.o, a.o.v, t.s, "prp-inv1", [name(a), name(t)]));
          if (t.p.v === a.o.v) C(add(t.o, a.s.v, t.s, "prp-inv2", [name(a), name(t)]));
        }); });
        var decl = function (cls) { return by(TYPE).filter(function (t) { return t.o.v === cls && t.s.k === "iri"; }); };
        decl(SYM).forEach(function (d) { snap.forEach(function (t) { if (t.p.v === d.s.v) C(add(t.o, d.s.v, t.s, "prp-symp", [name(d), name(t)])); }); });
        decl(TRN).forEach(function (d) {
          var ts = snap.filter(function (t) { return t.p.v === d.s.v; });
          ts.forEach(function (a) { ts.forEach(function (b) { if (tk(a.o) === tk(b.s)) C(add(a.s, d.s.v, b.o, "prp-trp", [name(d), name(a), name(b)])); }); });
        });
      }
    }
    return all;
  }
  root.Reasoner = { infer: infer, NS: { RDF: RDF, RDFS: RDFS, OWL: OWL } };
  if (typeof module !== "undefined") module.exports = root.Reasoner;
})(typeof window !== "undefined" ? window : globalThis);
