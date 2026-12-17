/* Catalogue of specification links + helper that renders a "Ref:" line. */
(function (root) {
  var L = {
    concepts: ["RDF 1.1 Concepts", "https://www.w3.org/TR/rdf11-concepts/"],
    turtle: ["RDF 1.1 Turtle", "https://www.w3.org/TR/turtle/"],
    rdfs: ["RDF Schema 1.1", "https://www.w3.org/TR/rdf-schema/"],
    rdfsType: ["RDF Schema 1.1 · rdf:type", "https://www.w3.org/TR/rdf-schema/#ch_type"],
    rdfsSub: ["RDF Schema 1.1 · rdfs:subClassOf", "https://www.w3.org/TR/rdf-schema/#ch_subclassof"],
    rdfsSubP: ["RDF Schema 1.1 · rdfs:subPropertyOf", "https://www.w3.org/TR/rdf-schema/#ch_subpropertyof"],
    rdfsDom: ["RDF Schema 1.1 · rdfs:domain", "https://www.w3.org/TR/rdf-schema/#ch_domain"],
    rdfsRng: ["RDF Schema 1.1 · rdfs:range", "https://www.w3.org/TR/rdf-schema/#ch_range"],
    semantics: ["RDF 1.1 Semantics (RDFS entailment rules)", "https://www.w3.org/TR/rdf11-semantics/"],
    owlPrimer: ["OWL 2 Primer", "https://www.w3.org/TR/owl2-primer/"],
    owlRL: ["OWL 2 Profiles · OWL 2 RL rules (eq-*, prp-*)", "https://www.w3.org/TR/owl2-profiles/"],
    skos: ["SKOS Reference", "https://www.w3.org/TR/skos-reference/"],
    rfc3986: ["RFC 3986 (URI)", "https://www.rfc-editor.org/rfc/rfc3986"],
    rfc3987: ["RFC 3987 (IRI)", "https://www.rfc-editor.org/rfc/rfc3987"],
    sparql: ["SPARQL 1.1 Query Language", "https://www.w3.org/TR/sparql11-query/"],
    sparqlEnt: ["SPARQL 1.1 Entailment Regimes", "https://www.w3.org/TR/sparql11-entailment/"],
    cool: ["Cool URIs for the Semantic Web", "https://www.w3.org/TR/cooluris/"]
  };
  function html(keys) {
    if (!keys || !keys.length) return "";
    return '<p class="ref"><b>Ref:</b> ' + keys.map(function (k) { return '<a href="' + L[k][1] + '" target="_blank" rel="noopener">' + L[k][0] + "</a>"; }).join(" · ") + "</p>";
  }
  root.Refs = { L: L, html: html };
})(window);
