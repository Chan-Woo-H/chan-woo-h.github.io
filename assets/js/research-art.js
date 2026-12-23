// Optional pointer enhancement. CSS covers keyboard, touch and no-script use.
(function () {
  'use strict';
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  document.querySelectorAll('.q-art .rob-scene, .q-art .dfk-scene').forEach(scene => {
    const svg = scene.ownerSVGElement;
    const host = svg.closest('.layer-card') || svg.closest('.q-art');
    const lens = scene.classList.contains('dfk-scene');
    const key = lens ? 'dfk' : 'rob';
    let frame = 0;
    let x, y;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      scene.classList.remove(key + '-track');
      scene.style.removeProperty('--' + key + '-x');
      scene.style.removeProperty('--' + key + '-y');
    }

    function update() {
      frame = 0;
      const matrix = svg.getScreenCTM();
      if (!matrix || !fine.matches) return;
      // Convert viewport coordinates to the 360 by 200 drawing, including any crop.
      const p = new DOMPoint(x, y).matrixTransform(matrix.inverse());
      // Keep the glass over the print. Both the rim and its clipping circle move.
      const dx = lens ? clamp(p.x, 111, 202) - 194 : clamp((p.x - 180) / 11, -12, 12);
      const dy = lens ? clamp(p.y, 71, 101) - 99 : clamp((p.y - 95) / 7, -10, 10);
      scene.style.setProperty('--' + key + '-x', dx.toFixed(2) + 'px');
      scene.style.setProperty('--' + key + '-y', dy.toFixed(2) + 'px');
      scene.classList.add(key + '-track');
    }

    function move(event) {
      if (!fine.matches || event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }
    host.addEventListener('pointerenter', move, {passive:true});
    host.addEventListener('pointermove', move, {passive:true});
    host.addEventListener('pointerleave', reset);
    host.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    if (fine.addEventListener) fine.addEventListener('change', reset);
  });
})();
