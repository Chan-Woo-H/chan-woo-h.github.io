// Site chrome: theme toggle, reveal-on-scroll, and the publication filters.
// The active page in the top nav is set at build time.
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- theme ----
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  });

  // ---- reveal ----
  var targets = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    targets.forEach(function (el) { io.observe(el); });
  }

  // ---- publication filters (publications page only) ----
  var box = document.getElementById('pub-filters');
  if (box) {
    box.hidden = false;
    document.querySelectorAll('.copy-bib').forEach(function (button) {
      var source = document.getElementById(button.getAttribute('aria-controls'));
      var label = button.querySelector('span');
      var reset;
      button.hidden = false;
      button.addEventListener('click', async function () {
        if (!source.hidden) {
          source.hidden = true;
          label.textContent = button.title = 'Copy BibTeX';
          return;
        }
        clearTimeout(reset);
        try {
          await navigator.clipboard.writeText(source.value);
          label.textContent = 'Copied!';
          reset = setTimeout(function () { label.textContent = 'Copy BibTeX'; }, 2000);
        } catch (err) {
          // A browser may deny clipboard access. Leave a selectable citation in place.
          label.textContent = button.title = 'Hide BibTeX';
          source.hidden = false;
          source.focus();
          source.select();
        }
      });
    });
    var state = { type: 'all', thread: 'all' };
    var pubs = document.querySelectorAll('.pub-list .pub');
    var groups = document.querySelectorAll('[data-group]');
    var empty = document.querySelector('.filter-empty');
    function apply() {
      var shown = 0;
      pubs.forEach(function (el) {
        var ok = (state.type === 'all' || el.getAttribute('data-type') === state.type) &&
                 (state.thread === 'all' || el.getAttribute('data-thread') === state.thread);
        el.hidden = !ok; if (ok) shown++;
      });
      groups.forEach(function (g) { g.hidden = !g.querySelector('.pub:not([hidden])'); });
      if (empty) empty.hidden = shown > 0;
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]'); if (!b) return;
      var key = b.getAttribute('data-filter');
      state[key] = b.getAttribute('data-value');
      box.querySelectorAll('button[data-filter="' + key + '"]').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      apply();
    });
  }
})();
