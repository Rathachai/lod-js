/* Faint animated knowledge-graph background for the landing page: nodes drift at random, near ones are linked. No labels. */
(function () {
  var cv = document.createElement("canvas"); cv.id = "kgbg"; cv.setAttribute("aria-hidden", "true");
  document.body.insertBefore(cv, document.body.firstChild);
  var cx = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), N = [], LINK = 150;
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size() {
    W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.max(24, Math.min(90, Math.round(W * H / 16000)));
    while (N.length < want) N.push(mk()); N.length = want;
  }
  function mk() {
    var a = Math.random() * 6.283, s = .12 + Math.random() * .3, hot = Math.random() < .22;
    return { x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: hot ? 4 + Math.random() * 3 : 2.5 + Math.random() * 2.5, c: hot ? "227,82,5" : "90,100,115" };
  }
  function step() {
    N.forEach(function (n) {
      n.vx += (Math.random() - .5) * .03; n.vy += (Math.random() - .5) * .03;
      var sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy), mx = .5; if (sp > mx) { n.vx *= mx / sp; n.vy *= mx / sp; }
      n.x += n.vx; n.y += n.vy;
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
    });
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    cx.lineWidth = 1;
    for (var i = 0; i < N.length; i++) for (var j = i + 1; j < N.length; j++) {
      var dx = N[i].x - N[j].x, dy = N[i].y - N[j].y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < LINK) { cx.strokeStyle = "rgba(120,130,145," + (0.3 * (1 - d / LINK)).toFixed(3) + ")"; cx.beginPath(); cx.moveTo(N[i].x, N[i].y); cx.lineTo(N[j].x, N[j].y); cx.stroke(); }
    }
    N.forEach(function (n) { cx.fillStyle = "rgba(" + n.c + ",.4)"; cx.beginPath(); cx.arc(n.x, n.y, n.r, 0, 6.283); cx.fill(); });
  }
  function loop() { step(); draw(); requestAnimationFrame(loop); }
  size(); window.addEventListener("resize", size);
  if (still) draw(); else requestAnimationFrame(loop);
})();
