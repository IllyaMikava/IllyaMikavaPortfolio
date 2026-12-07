/* project cards: equal resting height per row (an opened card grows alone, its neighbour keeps the resting height) */
(function () {
  var grid = document.querySelector('.projects');
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.proj'));
  var mq = window.matchMedia('(max-width: 820px)');
  function extra(card) {
    var d = card.querySelector('details'), dl = d && d.querySelector('dl');
    if (!d || !dl || !d.open) return 0;
    var cs = getComputedStyle(dl);
    return dl.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
  }
  function equalize() {
    cards.forEach(function (c) { c.style.minHeight = ''; });
    if (mq.matches) return;
    var rows = {};
    cards.forEach(function (c) {
      var k = Math.round(c.getBoundingClientRect().top + window.scrollY);
      (rows[k] = rows[k] || []).push(c);
    });
    Object.keys(rows).forEach(function (k) {
      var rest = rows[k].map(function (c) { return c.offsetHeight - extra(c); });
      var max = Math.max.apply(null, rest);
      rows[k].forEach(function (c, i) { if (rest[i] < max) c.style.minHeight = max + 'px'; });
    });
  }
  equalize();
  window.addEventListener('load', equalize);
  window.addEventListener('resize', equalize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalize);
})();

/* project details: animated open / close (falls back to native toggle with reduced motion) */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.proj details').forEach(function (d) {
    var s = d.querySelector('summary'), c = d.querySelector('dl'), anim = null;
    if (!s || !c || !c.animate || reduce) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (anim) { anim.cancel(); anim = null; }
      var opening = !d.open || d.classList.contains('closing');
      d.classList.remove('closing');
      if (opening) d.open = true;
      var cs = getComputedStyle(c);
      var full = { height: c.offsetHeight + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 };
      var none = { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 };
      if (!opening) d.classList.add('closing');
      anim = c.animate(opening ? [none, full] : [full, none], { duration: opening ? 550 : 420, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
      anim.onfinish = function () { anim = null; if (!opening) { d.open = false; d.classList.remove('closing'); } };
      anim.oncancel = function () { anim = null; };
    });
  });
})();
