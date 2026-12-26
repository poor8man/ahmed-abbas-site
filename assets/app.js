(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* sticky header hairline */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* reveal on scroll: 320ms, once each */
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (items.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  /* hero numbers count up */
  var nums = Array.prototype.slice.call(document.querySelectorAll('.num[data-count]'));
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!target || reduce) { el.textContent = String(target || 0); return; }
    var start = null, dur = 620;
    el.textContent = '0';
    function step(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if (nums.length) {
    if (!('IntersectionObserver' in window)) {
      nums.forEach(countUp);
    } else {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { countUp(e.target); io2.unobserve(e.target); }
        });
      }, { threshold: 0.6 });
      nums.forEach(function (el) { io2.observe(el); });
    }
  }

  /* screenshot viewer */
  var links = Array.prototype.slice.call(document.querySelectorAll('a.zoom'));
  var lb = document.getElementById('lb');
  if (!links.length || !lb) return;

  var stage = lb.querySelector('.lb-stage');
  var img = lb.querySelector('.lb-stage img');
  var capEl = lb.querySelector('.lb-cap');
  var countEl = lb.querySelector('.lb-count');
  var closeBtn = lb.querySelector('.lb-close');
  var prevBtn = lb.querySelector('.lb-nav.prev');
  var nextBtn = lb.querySelector('.lb-nav.next');
  var items2 = links.map(function (a) {
    return { src: a.getAttribute('href'), cap: a.getAttribute('data-cap') || '' };
  });
  var idx = 0, opener = null;

  function paint() {
    var it = items2[idx];
    img.setAttribute('src', it.src);
    img.setAttribute('alt', it.cap);
    capEl.textContent = it.cap;
    countEl.textContent = (idx + 1) + ' / ' + items2.length;
    var many = items2.length > 1;
    prevBtn.style.display = many ? '' : 'none';
    nextBtn.style.display = many ? '' : 'none';
    countEl.style.display = many ? '' : 'none';
  }
  function open(i, from) {
    idx = i;
    opener = from || null;
    paint();
    lb.hidden = false;
    document.body.classList.add('lb-open');
    window.requestAnimationFrame(function () { lb.classList.add('open'); });
    closeBtn.focus({ preventScroll: true });
  }
  function close() {
    lb.classList.remove('open');
    document.body.classList.remove('lb-open');
    window.setTimeout(function () {
      lb.hidden = true;
      img.removeAttribute('src');
    }, 200);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  function go(dir) {
    idx = (idx + dir + items2.length) % items2.length;
    paint();
  }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
      ev.preventDefault();
      open(i, a);
    });
  });
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { go(1); });
  nextBtn.addEventListener('click', function () { go(-1); });
  stage.addEventListener('click', function (ev) { if (ev.target === stage) close(); });
  lb.addEventListener('click', function (ev) { if (ev.target === lb) close(); });

  document.addEventListener('keydown', function (ev) {
    if (lb.hidden) return;
    if (ev.key === 'Escape') { close(); }
    else if (ev.key === 'ArrowRight') { go(1); }
    else if (ev.key === 'ArrowLeft') { go(-1); }
  });

  var tx = 0, ty = 0;
  stage.addEventListener('touchstart', function (ev) {
    if (ev.touches.length !== 1) return;
    tx = ev.touches[0].clientX; ty = ev.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', function (ev) {
    var t = ev.changedTouches[0];
    var dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) go(1); else go(-1);
    } else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
      close();
    }
  }, { passive: true });
})();
