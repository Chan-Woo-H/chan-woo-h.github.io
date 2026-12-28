(() => {
  const root = document.getElementById('student-activities');
  const dialog = document.querySelector('.activity-dialog');
  if (!root || !dialog?.showModal) return;

  const tools = root.querySelector('.activity-tools');
  const sections = Array.from(root.querySelectorAll('.activity-year'));
  const years = Array.from(tools.querySelectorAll('button[data-year]'));
  const albums = Array.from(root.querySelectorAll('[data-album]'));
  const body = dialog.querySelector('.activity-body');
  const title = dialog.querySelector('h2');
  const meta = dialog.querySelector('small');
  const progress = root.querySelector('.activity-progress');
  const allYears = years.find(button => button.dataset.year === 'all');
  const positions = new WeakMap();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pageScrolled = -Infinity;
  let current;
  let openButton;
  let timer = 0;

  function track() {
    timer = 0;
    const edge = tools.getBoundingClientRect().bottom;
    const visible = sections.filter(section => !section.hidden);
    const active = visible.find(section => section.getBoundingClientRect().bottom > edge + 20) || visible.at(-1);
    if (!active) return;
    current = active;
    const box = active.getBoundingClientRect();
    const read = (edge - box.top) / Math.max(1, box.height - (innerHeight - edge));
    progress.style.setProperty('--read', Math.min(1, Math.max(0, read)));
    years.forEach(button => {
      const isHere = button.dataset.year === active.dataset.year;
      button.classList.toggle('is-here', isHere && allYears.getAttribute('aria-pressed') === 'true');
      if (isHere) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }

  function requestTrack() {
    if (!timer) timer = requestAnimationFrame(track);
  }

  function switchView(view) {
    sections.forEach(section => {
      section.querySelector('.activity-albums').hidden = view !== 'events';
      section.querySelector('.activity-collections').hidden = view !== 'covers';
    });
  }

  tools.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const sticky = tools.getBoundingClientRect().top <= parseFloat(getComputedStyle(tools).top) + 1;
    const { year, view } = button.dataset;
    const target = year ? sections.find(s => s.dataset.year === year) || sections[0] : current;
    button.parentElement.querySelectorAll('button').forEach(other => {
      other.setAttribute('aria-pressed', String(other === button));
    });
    if (view) switchView(view);
    if (year) sections.forEach(section => {
      section.hidden = year !== 'all' && section.dataset.year !== year;
    });
    // A shorter view must not leave the reader at the footer.
    if (sticky && target) {
      const top = target.getBoundingClientRect().top + scrollY - tools.getBoundingClientRect().bottom - 8;
      window.scrollTo({ top, behavior: 'instant' });
    }
    requestTrack();
  });

  function show(button) {
    const section = button.closest('.activity-year');
    openButton = button;
    const collection = document.getElementById(button.dataset.album);
    const list = collection.querySelector('ul');
    meta.textContent = section.dataset.year + ' · ' + list.children.length + ' covers';
    title.textContent = collection.querySelector('h3').textContent;
    body.replaceChildren(list.cloneNode(true));
    if (!dialog.open) dialog.showModal();
    const selected = positions.get(button);
    const links = Array.from(body.querySelectorAll('a'));
    const link = links.find(item => item.href === selected);
    if (link) link.classList.add('previewed');
    dialog.scrollTop = 0;
    if (link && link.getBoundingClientRect().bottom > dialog.getBoundingClientRect().bottom) {
      dialog.scrollTop = link.getBoundingClientRect().top - dialog.querySelector('header').getBoundingClientRect().bottom - 18;
    }
  }

  function step(direction) {
    const choices = albums.filter(button => !button.closest('.activity-year').hidden);
    const i = choices.indexOf(openButton);
    show(choices[(i + direction + choices.length) % choices.length]);
  }

  // Each album has its own ordered strip. Reuse the same cover files as the full grid.
  function enableStrip(button) {
    const surface = button.querySelector('.poster-stack, .poster-fan');
    const fan = surface.classList.contains('poster-fan');
    const initial = surface.lastElementChild;
    const links = Array.from(document.getElementById(button.dataset.album).querySelectorAll('a'));
    const source = link => link.querySelector('img').src;
    const lead = links.find(link => source(link) === initial.src);
    if (!lead || links.length < 2) return;
    const ordered = [lead, ...links.filter(link => link !== lead)];
    const count = ordered.length;
    const frame = document.createElement('span');
    const strip = document.createElement('span');
    const badge = document.createElement('span');
    const meter = document.createElement('span');
    frame.className = 'strip-window';
    strip.className = 'cover-strip';
    badge.className = 'strip-counter';
    meter.className = 'strip-meter';
    frame.append(strip, badge, meter);
    initial.replaceWith(frame);
    strip.append(initial);
    frame.setAttribute('aria-hidden', 'true');
    surface.classList.add('scrollable');
    const label = button.querySelector('strong').textContent;
    button.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight');
    let index = 0;
    let lastWheel = -Infinity;
    let lastMove = -Infinity;
    let lastDirection = 0;
    let distance = 0;
    let drag;
    let suppressClickUntil = 0;
    let fade;

    function prepare() {
      if (strip.children.length > 1) return;
      for (const link of ordered.slice(1)) {
        const image = link.querySelector('img').cloneNode();
        image.loading = 'eager';
        image.draggable = false;
        strip.append(image);
      }
    }

    function describe() {
      badge.textContent = (index + 1) + ' / ' + count;
      meter.style.setProperty('--fraction', (index + 1) / count);
      const item = ordered[index].querySelector('strong').textContent.replace('↗', '').trim();
      button.setAttribute('aria-label', label + ', ' + item + ', cover ' + (index + 1) + ' of ' + count + '. Open collection');
    }

    function move(next) {
      if (next === index || next < 0 || next >= count) return false;
      prepare();
      index = next;
      positions.set(button, ordered[index].href);
      strip.style.transform = 'translate3d(' + (-100 * index) + '%,0,0)';
      if (fan) {
        surface.children[0].src = source(ordered[(index + count - 1) % count]);
        surface.children[1].src = source(ordered[(index + 1) % count]);
      }
      describe();
      surface.classList.add('turning');
      clearTimeout(fade);
      fade = setTimeout(() => surface.classList.remove('turning'), 950);
      return true;
    }

    surface.addEventListener('pointerenter', prepare, { once: true });
    button.addEventListener('focus', prepare, { once: true });
    surface.addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || !event.cancelable) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const delta = horizontal ? event.deltaX : event.deltaY;
      if (!delta) return;
      const now = performance.now();
      const dir = Math.sign(delta);
      // Let a page gesture pass through thumbnails that roll under a stationary pointer.
      if (!horizontal && now - pageScrolled < 160) return;
      const fresh = now - lastWheel > 170 || dir !== lastDirection;
      const settling = now - lastMove < 500;
      lastWheel = now;
      lastDirection = dir;
      if (fresh) distance = 0;
      // Don't let the tail of a gesture pull the last cover off screen.
      if (index + dir < 0 || index + dir >= count) {
        distance = 0;
        if (!fresh && settling && !horizontal) event.preventDefault();
        return;
      }
      event.preventDefault();
      // Discard momentum while the current cover settles. Never queue turns.
      if (settling) {
        distance = 0;
        return;
      }
      distance += delta * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 400 : 1);
      if (Math.abs(distance) < 32) return;
      if (move(index + dir)) {
        distance = 0;
        lastMove = now;
      }
    }, { passive: false });

    button.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });

    surface.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.pointerType === 'mouse') return;
      prepare();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, offset: 0 };
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      if (!drag.offset && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y))) return;
      const edge = index === 0 && dx > 0 || index === count - 1 && dx < 0;
      drag.offset = Math.max(-1, Math.min(1, dx / frame.clientWidth)) * (edge ? .15 : 1);
      if (reduced.matches) return;
      strip.style.transition = 'none';
      strip.style.transform = 'translate3d(' + ((drag.offset - index) * 100) + '%,0,0)';
    });
    function finish(event) {
      if (!drag || drag.id !== event.pointerId) return;
      strip.style.transition = '';
      if (drag.offset) suppressClickUntil = performance.now() + 350;
      if (event.type === 'pointerup' && Math.abs(drag.offset) > .16) move(index - Math.sign(drag.offset));
      strip.style.transform = 'translate3d(' + (-100 * index) + '%,0,0)';
      drag = null;
    }
    surface.addEventListener('pointerup', finish);
    surface.addEventListener('pointercancel', finish);
    button.addEventListener('click', event => {
      if (event.detail && performance.now() < suppressClickUntil) event.stopPropagation();
    });
    describe();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-album]');
    if (button) show(button);
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) return step(Number(button.dataset.step));
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    body.replaceChildren();
    requestTrack();
  });
  switchView('events');
  tools.querySelectorAll('[role=group]').forEach(group => { group.hidden = false; });
  albums.forEach(enableStrip);
  window.addEventListener('scroll', () => {
    pageScrolled = performance.now();
    requestTrack();
  }, { passive: true });
  window.addEventListener('resize', requestTrack);
  track();
})();
