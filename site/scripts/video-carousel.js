/* Turns the "Watch Relique SMP" grid (built by data/videos.js) into a swipeable carousel with arrows.
   Add or remove videos in scripts/data/videos.js; this file needs no editing. */
(function () {
  var root = document.getElementById('hx-videos');
  var grid = root && root.querySelector('.vd-grid');
  if (!grid) return;
  var head = root.querySelector('.vd-head');
  var ctrl = document.createElement('div');
  ctrl.className = 'rqc-ctrl vd-ctrl';
  var arrow = function (dir, label, d) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'rqc-btn'; b.setAttribute('aria-label', label);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
    b.addEventListener('click', function () {
      var tile = grid.querySelector('.vd-tile');
      var step = tile ? tile.getBoundingClientRect().width + 22 : grid.clientWidth * 0.8;
      grid.scrollBy({ left: dir * step, behavior: 'smooth' });
    });
    return b;
  };
  var prev = arrow(-1, 'Previous video', 'm14.5 5.5-6.5 6.5 6.5 6.5');
  var next = arrow(1, 'Next video', 'm9.5 5.5 6.5 6.5-6.5 6.5');
  ctrl.appendChild(prev); ctrl.appendChild(next);
  if (head) head.appendChild(ctrl);
  function sync() {
    prev.disabled = grid.scrollLeft < 4;
    next.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4;
  }
  grid.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  grid.setAttribute('tabindex', '0');
  grid.setAttribute('aria-label', 'Relique SMP videos');
  sync();

  /* Auto-slide every 4 s; pauses while the user touches, hovers or focuses the row, loops back at the end. */
  var busy = 0, idleAt = 0;
  function hold() { idleAt = Date.now() + 6000; }
  ['pointerdown', 'touchstart', 'wheel', 'focusin', 'mouseenter'].forEach(function (ev) { grid.addEventListener(ev, hold, { passive: true }); });
  prev.addEventListener('click', hold); next.addEventListener('click', hold);
  if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    setInterval(function () {
      if (Date.now() < idleAt || document.hidden || grid.querySelector('iframe')) return;
      var tile = grid.querySelector('.vd-tile');
      var step = tile ? tile.getBoundingClientRect().width + 22 : grid.clientWidth * 0.8;
      if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4) grid.scrollTo({ left: 0, behavior: 'smooth' });
      else grid.scrollBy({ left: step, behavior: 'smooth' });
    }, 4000);
  }
})();
