/* Manah: ink line, gentle reveals, hero parallax, spray selector.
   Everything here is an enhancement: the pages read fine without it. */
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- gentle reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- the ink line ---------- */
  var flow = document.querySelector('.flow');
  var svg, path, dot, samples = [], total = 0;

  // small deterministic wobble so the line feels hand drawn
  function wob(i, k) { return Math.sin(i * 12.9898 + k * 78.233) * 0.5; }

  function buildInk() {
    if (!flow) return;
    var anchors = flow.querySelectorAll('[data-ink]');
    if (anchors.length < 2) return;
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ink');
      svg.setAttribute('aria-hidden', 'true');
      path = document.createElementNS(svg.namespaceURI, 'path');
      dot = document.createElementNS(svg.namespaceURI, 'circle');
      dot.setAttribute('class', 'dot'); dot.setAttribute('r', '4');
      svg.appendChild(path); svg.appendChild(dot);
      flow.insertBefore(svg, flow.firstChild);
    }
    var box = flow.getBoundingClientRect();
    var W = box.width;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + box.height);
    var pts = [];
    anchors.forEach(function (a) {
      var r = a.getBoundingClientRect();
      var fx = parseFloat(a.getAttribute('data-ink'));
      var x, y;
      if (a.getAttribute('data-ink') === 'start') { // begins just under the hero button
        x = r.left + 28 - box.left; y = r.bottom - box.top + 14;
      } else if (isNaN(fx)) { // end point: arrives at the left side of the order button
        x = r.left - box.left - 12; y = r.top + r.height / 2 - box.top;
      } else {
        // on phones keep the pen in the side margins, except where it passes behind a photo
        if (W < 760 && !a.matches('figure, .photo')) fx = fx < 0.5 ? 8 / W : 1 - 8 / W;
        x = fx * W; y = r.top + r.height / 2 - box.top;
      }
      pts.push([x, y]);
    });
    // Catmull-Rom through the anchors, as cubic Béziers, with a slight wobble
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var t = 0.9;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6 * t + wob(i, 1) * 18;
      var c1y = p1[1] + (p2[1] - p0[1]) / 6 * t;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6 * t + wob(i, 2) * 18;
      var c2y = p2[1] - (p3[1] - p1[1]) / 6 * t;
      d += ' C' + [c1x, c1y, c2x, c2y, p2[0], p2[1]].map(function (n) { return n.toFixed(1); }).join(' ');
    }
    path.setAttribute('d', d);
    total = path.getTotalLength();
    path.style.strokeDasharray = total + ' ' + total;
    // sample the path so scroll position maps to a length along it
    samples = [];
    var N = 240, maxY = -Infinity;
    for (var s = 0; s <= N; s++) {
      var L = total * s / N, pt = path.getPointAtLength(L);
      maxY = Math.max(maxY, pt.y);
      samples.push([maxY, L]);
    }
    var end = pts[pts.length - 1];
    dot.setAttribute('cx', end[0]); dot.setAttribute('cy', end[1]);
    drawInk();
  }

  function drawInk() {
    if (!path || !total) return;
    if (reduce.matches) { path.style.strokeDashoffset = 0; dot.style.opacity = '.55'; return; }
    var box = flow.getBoundingClientRect();
    var y = window.innerHeight * 0.62 - box.top; // pen sits a little below mid-screen
    var L = 0;
    for (var i = 0; i < samples.length; i++) { if (samples[i][0] <= y) L = samples[i][1]; else break; }
    path.style.strokeDashoffset = (total - L).toFixed(1);
    dot.style.opacity = L >= total - 1 ? '.55' : '0';
  }

  /* ---------- hero parallax (hero only, small) ---------- */
  var heroImg = document.querySelector('[data-parallax]');
  function parallax() {
    if (!heroImg || reduce.matches) return;
    var y = Math.min(window.scrollY, window.innerHeight);
    heroImg.style.transform = 'translate3d(0,' + (y * 0.08).toFixed(1) + 'px,0)';
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { drawInk(); parallax(); ticking = false; });
  }, { passive: true });

  var rt;
  function rebuild() { clearTimeout(rt); rt = setTimeout(buildInk, 150); }
  window.addEventListener('resize', rebuild);
  window.addEventListener('load', buildInk);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildInk);
  document.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', rebuild); });
  document.querySelectorAll('details').forEach(function (d) { d.addEventListener('toggle', rebuild); });
  buildInk();

  /* ---------- spray selector + mist ---------- */
  var buttons = document.querySelectorAll('.spray');
  var stageNum = document.querySelector('[data-stage-num]');
  var stageName = document.querySelector('[data-stage-name]');
  var stageHi = document.querySelector('[data-stage-hi]');
  var bottleNum = document.querySelector('[data-bottle-num]');
  var mist = document.querySelector('.mist');
  var current = null;

  function setActive(btn, withMist) {
    if (!btn || btn === current) return;
    current = btn;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
    var n = btn.getAttribute('data-n');
    if (stageNum) stageNum.textContent = 'SOS ' + n;
    if (bottleNum) bottleNum.textContent = n;
    if (stageName) stageName.textContent = btn.querySelector('.en').textContent;
    if (stageHi) stageHi.textContent = btn.querySelector('.hi').textContent;
    if (mist && withMist && !reduce.matches) {
      mist.classList.remove('puff');
      void mist.getBoundingClientRect(); // restart the animation
      mist.classList.add('puff');
    }
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setActive(b, true); });
  });
  if (buttons.length) setActive(buttons[0], false);

  // as you read down the list, the spray in the middle of the screen becomes active
  if (buttons.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target, true); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    buttons.forEach(function (b) { so.observe(b); });
  }
})();
