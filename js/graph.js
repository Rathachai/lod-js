/* Graph renderer. Based on the triplesToGraph()/update() approach with d3 v3 force layout:
   every triple becomes  subject --link--> [predicate node] --link--> object,
   and the two links are drawn as ONE smooth curve passing through the predicate node. */
(function (root) {
  var NODE_R = 9, LIT_H = 22;
  
  function filterNodesById(nodes, id) { return nodes.filter(function (n) { return n.id === id; }); }
  function filterNodesByType(nodes, value) { return nodes.filter(function (n) { return n.type === value; }); }

  /* triples: [{s:{id,label,kind}, p:{label}, o:{id,label,kind}}] */
  function triplesToGraph(triples, prevPos) {
    var g = { nodes: [], links: [], triples: [] };
    triples.forEach(function (t, i) {
      var subjNode = filterNodesById(g.nodes, t.s.id)[0];
      var objNode = filterNodesById(g.nodes, t.o.id)[0];
      if (!subjNode) { subjNode = { id: t.s.id, label: t.s.label, kind: t.s.kind, ncls: t.s.cls, weight: 1, type: "node" }; g.nodes.push(subjNode); }
      if (!objNode) { objNode = { id: t.o.id, label: t.o.label, kind: t.o.kind, ncls: t.o.cls, weight: 1, type: "node" }; g.nodes.push(objNode); }
      var predNode = { id: "P" + i + "|" + t.s.id + "|" + t.p.label + "|" + t.o.id, label: t.p.label, weight: 1, type: "pred" };
      g.nodes.push(predNode);
      g.links.push({ source: subjNode, target: predNode, weight: 1 });
      g.links.push({ source: predNode, target: objNode, weight: 1 });
      g.triples.push({ s: subjNode, p: predNode, o: objNode, inf: !!t.inf, box: t.box, hl: !!t.hl, dim: !!t.dim, cls: t.cls });
      if (t.hl) { subjNode.hl = true; objNode.hl = true; }
    });
    g.nodes.forEach(function (n) { // keep earlier positions so the layout doesn't jump
      var q = prevPos[n.id];
      if (q) { n.x = q.x; n.y = q.y; }
    });
    return g;
  }

  function measure(n) {
    if (n.kind === "lit") n.w = Math.max(28, n.label.length * 7.2 + 16);
  }
  // point on the border of node n, on the ray from n towards (px,py)
  function edge(n, px, py) {
    var dx = px - n.x, dy = py - n.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / d, uy = dy / d, k;
    if (n.kind === "lit") {
      var hw = n.w / 2, hh = LIT_H / 2;
      k = Math.min(Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : 1e9);
    } else k = NODE_R + 1;
    return { x: n.x + ux * k, y: n.y + uy * k };
  }

  function create(el0, opts) {
  opts = opts || {};
  var svg, force, graph, container, prevPos = {};
  function init(el) {
    container = d3.select(el);
    force = d3.layout.force();
    root.addEventListener("resize", function () { if (graph && container.node().isConnected) render(graph.raw, true); });
  }

  function size() {
    var node = container.node();
    return { w: Math.max(300, node.clientWidth), h: Math.max(100, node.clientHeight) };
  }

  var lastTriples = [], lastEmpty;
  function render(triples, resized, emptyMsg) {
    lastTriples = triples; lastEmpty = emptyMsg;
    // remember positions
    if (graph) graph.nodes.forEach(function (n) { if (n.x != null) prevPos[n.id] = { x: n.x, y: n.y }; });
    container.selectAll("*").remove();
    var sz = size();
    if (!triples.length) {
      container.append("div").attr("class", "empty-msg").text(emptyMsg || "No triples yet. Build one on the left to see the graph.");
      force.stop(); graph = null; return;
    }
    svg = container.append("svg").attr("viewBox", "0 0 " + sz.w + " " + sz.h).attr("preserveAspectRatio", "xMidYMid meet");
    force.size([sz.w, sz.h]);
    graph = triplesToGraph(triples, prevPos);
    graph.raw = triples;
    graph.nodes.forEach(measure);
    var anyHl = triples.some(function (t) { return t.hl; });

    // ==================== Marker ====================
    svg.append("svg:defs").selectAll("marker").data(["end", "end-inf", "end-tbox", "end-hl", "end-own", "end-reuse", "end-bg"]).enter().append("svg:marker")
      .attr("id", String).attr("class", function (d) { return d === "end" ? "" : d === "end-inf" ? "inf" : d === "end-hl" ? "hl" : d === "end-own" ? "own" : d === "end-reuse" ? "reuse" : d === "end-bg" ? "bg" : "tbox"; }).attr("viewBox", "0 -5 10 10").attr("refX", 10).attr("refY", 0)
      .attr("markerWidth", 7).attr("markerHeight", 7).attr("orient", "auto")
      .append("svg:polyline").attr("points", "0,-5 10,0 0,5");

    // ==================== Links ====================
    var links = svg.selectAll(".link").data(graph.triples).enter().append("path")
      .attr("marker-end", function (d) { return d.hl ? "url(#end-hl)" : d.cls ? "url(#end-" + d.cls + ")" : d.inf ? "url(#end-inf)" : d.box === "t" ? "url(#end-tbox)" : "url(#end)"; })
      .attr("class", function (d) { return "link" + (d.cls ? " " + d.cls : "") + (d.inf ? " inf" : d.box === "t" ? " tbox" : "") + (d.hl ? " hl" : "") + (d.dim ? " gdim" : ""); });

    // ==================== Predicate labels ====================
    var linkTexts = svg.selectAll(".link-text").data(graph.triples).enter().append("text")
      .attr("class", function (d) { return "link-text" + (d.cls ? " " + d.cls : "") + (d.inf ? " inf" : d.box === "t" ? " tbox" : "") + (d.hl ? " hl" : "") + (d.dim ? " gdim" : ""); }).text(function (d) { return d.p.label; });

    // ==================== Nodes ====================
    var nodeData = filterNodesByType(graph.nodes, "node");
    var nodes = svg.selectAll(".nodeg").data(nodeData).enter().append("g").attr("class", function (d) { return "nodeg" + (anyHl && !d.hl ? " gdim" : ""); }).call(force.drag);
    nodes.each(function (d) {
      var g = d3.select(this);
      if (d.kind === "lit") g.append("rect").attr("class", "node lit").attr("rx", 4).attr("height", LIT_H).attr("y", -LIT_H / 2).attr("width", d.w).attr("x", -d.w / 2);
      else g.append("circle").attr("class", "node " + d.kind + (d.ncls ? " " + d.ncls : "")).attr("r", NODE_R);
      g.append("title").text(d.label);
    });
    var nodeTexts = svg.selectAll(".node-text").data(nodeData).enter().append("text")
      .attr("class", function (d) { return "node-text" + (d.kind === "lit" ? " lit" : "") + (anyHl && !d.hl ? " gdim" : ""); })
      .text(function (d) { return d.label; });

    // ==================== Force ====================
    force.on("tick", function () {
      var pad = 14;
      graph.nodes.forEach(function (d) { // keep inside the canvas
        if (d.x != null) { d.x = Math.max(pad, Math.min(sz.w - pad, d.x)); d.y = Math.max(pad, Math.min(sz.h - pad, d.y)); }
      });
      nodes.attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
      links.attr("d", function (d) {
        var a = edge(d.s, d.p.x, d.p.y), b = edge(d.o, d.p.x, d.p.y);
        return "M" + a.x + "," + a.y + "S" + d.p.x + "," + d.p.y + " " + b.x + "," + b.y;
      });
      nodeTexts
        .attr("x", function (d) { return d.kind === "lit" ? d.x : d.x + 13; })
        .attr("y", function (d) { return d.kind === "lit" ? d.y + 4 : d.y + 4; });
      linkTexts // midpoint of the curve (quadratic through the predicate node)
        .attr("x", function (d) { return 0.25 * d.s.x + 0.5 * d.p.x + 0.25 * d.o.x; })
        .attr("y", function (d) { return 0.25 * d.s.y + 0.5 * d.p.y + 0.25 * d.o.y - 5; });
    });

    force.nodes(graph.nodes).links(graph.links)
      .charge(opts.charge || -420).linkDistance(opts.linkDistance || 70).gravity(opts.gravity || 0.08).friction(0.85)
      .start();
    // pre-settle a few steps for new graphs
    if (!resized) for (var i = 0; i < 40; i++) force.tick();
  }

  if (el0) init(el0);
  return { init: init, render: render, refit: function () { if (lastTriples.length) render(lastTriples, true, lastEmpty); }, relayout: function () { prevPos = {}; graph = null; render(lastTriples, false, lastEmpty); } };
  }
  var def = create();
  root.Graph = { create: create, init: def.init, render: def.render, relayout: def.relayout };
})(window);
