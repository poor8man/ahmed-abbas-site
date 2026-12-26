(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- sticky header ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- reveal on scroll ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (items.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- hero numbers ---------- */
  var nums = Array.prototype.slice.call(document.querySelectorAll('.num[data-count]'));
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!target || reduce) { el.textContent = String(target || 0); return; }
    var start = null, dur = 620;
    el.textContent = '0';
    function step(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if (nums.length) {
    if (!('IntersectionObserver' in window)) { nums.forEach(countUp); }
    else {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); io2.unobserve(e.target); } });
      }, { threshold: 0.5 });
      nums.forEach(function (el) { io2.observe(el); });
    }
  }

  /* ---------- screenshot viewer ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('a.zoom'));
  var lb = document.getElementById('lb');
  if (links.length && lb) {
    var stage = lb.querySelector('.lb-stage');
    var lbImg = lb.querySelector('.lb-stage img');
    var capEl = lb.querySelector('.lb-cap');
    var countEl = lb.querySelector('.lb-count');
    var closeBtn = lb.querySelector('.lb-close');
    var prevBtn = lb.querySelector('.lb-nav.prev');
    var nextBtn = lb.querySelector('.lb-nav.next');
    var shots = links.map(function (a) { return { src: a.getAttribute('href'), cap: a.getAttribute('data-cap') || '' }; });
    var idx = 0, opener = null;

    function paint() {
      var it = shots[idx];
      lbImg.setAttribute('src', it.src);
      lbImg.setAttribute('alt', it.cap);
      capEl.textContent = it.cap;
      countEl.textContent = (idx + 1) + ' / ' + shots.length;
      var many = shots.length > 1;
      prevBtn.style.display = many ? '' : 'none';
      nextBtn.style.display = many ? '' : 'none';
      countEl.style.display = many ? '' : 'none';
    }
    function open(i, from) {
      idx = i; opener = from || null;
      paint();
      lb.hidden = false;
      document.body.classList.add('lb-open');
      window.requestAnimationFrame(function () { lb.classList.add('open'); });
      closeBtn.focus({ preventScroll: true });
    }
    function close() {
      lb.classList.remove('open');
      document.body.classList.remove('lb-open');
      window.setTimeout(function () { lb.hidden = true; lbImg.removeAttribute('src'); }, 200);
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }
    function go(dir) { idx = (idx + dir + shots.length) % shots.length; paint(); }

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
      if (ev.key === 'Escape') close();
      else if (ev.key === 'ArrowRight') go(1);
      else if (ev.key === 'ArrowLeft') go(-1);
    });
    var tx = 0, ty = 0;
    stage.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) return;
      tx = ev.touches[0].clientX; ty = ev.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (ev) {
      var t = ev.changedTouches[0];
      var dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) go(1); else go(-1); }
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    }, { passive: true });
  }

  /* ---------- videos: one at a time ---------- */
  var plays = Array.prototype.slice.call(document.querySelectorAll('.vplay'));
  plays.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-yt');
      if (!id) return;
      plays.forEach(function (other) {
        var f = other.querySelector('iframe');
        if (f) f.parentNode.removeChild(f);
        other.setAttribute('aria-label', other.getAttribute('aria-label').replace(/^إيقاف/, 'شغّل'));
      });
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1&modestbranding=1';
      frame.title = btn.querySelector('.vtitle') ? btn.querySelector('.vtitle').textContent : 'فيديو';
      frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('loading', 'lazy');
      btn.appendChild(frame);
    });
  });

  /* ---------- site assistant (rule based, no model, no network) ---------- */
  var asst = document.getElementById('asst');
  if (!asst) return;
  var launch = document.getElementById('asstLaunch');
  var panel = document.getElementById('asstPanel');
  var log = document.getElementById('asstLog');
  var form = document.getElementById('asstForm');
  var input = document.getElementById('asstInput');
  var chips = document.getElementById('asstChips');
  var closeB = document.getElementById('asstClose');
  var WA = 'https://wa.me/201507599554?text=';
  var opened = false;

  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function waLink(text) { return WA + encodeURIComponent(text); }

  var KB = [
    { k: ['سعر', 'السعر', 'اسعار', 'بكام', 'كام', 'تكلفه', 'تكلفة', 'ميزانيه', 'فلوس', 'price', 'cost', 'quote', 'عرض سعر'],
      h: 'الأسعار مش بتنشر على الموقع، وكل شغل بيتحسب على قد طلبه. ابعتها لي على واتساب وأنا أرد عليك بنفسي.',
      pre: 'السلام عليكم أحمد، شفت الموقع وعايز أعرف السعر والتفاصيل لشغل عندي.' },
    { k: ['مده', 'مدة', 'وقت التنفيذ', 'امتي', 'امتى', 'تسليم', 'ميعاد', 'موعد التسليم', 'deadline', 'كم يوم', 'شهر'],
      h: 'المدة بتتحدد بعد ما نفهم الشغل. ابعتلي التفاصيل على واتساب وأنا أقولك المدة المتوقعة.',
      pre: 'السلام عليكم أحمد، عايز أعرف المدة المتوقعة لشغل عندي.' },
    { k: ['خدمات', 'بتعمل ايه', 'بتقدم ايه', 'ايه اللي بتعمله', 'services', 'بتشتغل في ايه', 'تخصص'],
      h: 'بشتغل في: برامج ويندوز على المقاس، أنظمة حضور وبصمة، شبكات وسيرفرات، دعم فني وصيانة، تصميم وهوية بصرية، وفيديوهات ومحتوى. ولو شغلك محتاج حاجة تانية في التكنولوجيا، قولّي.' },
    { k: ['برامج', 'برنامج', 'برامجك', 'اعمالك', 'شغلك', 'مشاريع', 'portfolio', 'pmis', 'بيان الشركات'],
      h: 'أقرب حاجة لشغلك: PMIS لسجل شركات المقاولات، ومواعيدي لتذكير المواعيد بالصوت، ونظام حضور بالبصمة (ZKTeco وVirdi)، وأداة بتنصّب الطابعات على الشبكة، ومساعد ذكي بيشتغل من غير إنترنت. كلهم شغالين فعلًا، مش نماذج.',
      link: { t: 'شوف الشغل على الصفحة', h: '#work' } },
    { k: ['مواعيدي', 'mawaidi', 'تطبيق المواعيد'],
      h: 'مواعيدي تطبيق تذكير مواعيد بالعربي: بتضيف الموعد بصوتك، بيشتغل من غير نت، ومواعيدك بتتزامن على أي جهاز. تقدر تفتحه وتجربه.',
      link: { t: 'افتح مواعيدي', h: 'https://remind.mawaidi.workers.dev/' } },
    { k: ['حضور', 'بصمه', 'بصمة', 'انصراف', 'zkteco', 'virdi', 'ماكينه البصمه'],
      h: 'نظام الحضور بيسحب الحركات من ماكينات ZKTeco وVirdi على الشبكة، وبيطلع تقارير يومية وشهرية وسنوية، مع إجازات وورديات وتعديل يدوي بصلاحيات وتصدير Excel.' },
    { k: ['شبكه', 'شبكة', 'سيرفر', 'سيرفرات', 'راوتر', 'طابعات', 'domain', 'دومين', 'نسخ احتياطي'],
      h: 'بجهّز الشبكة الداخلية: دومين وصلاحيات مستخدمين، طابعات مشتركة، نسخ احتياطي، وربط الأجهزة في مكان واحد. وفي أداة بتنصّب الطابعات على أجهزة الموظفين بضغطة.' },
    { k: ['دعم', 'صيانه', 'مشكله', 'مشاكل', 'بطيء', 'بيهنج', 'فيروس', 'فديه'],
      h: 'في دعم فني وصيانة: متابعة الأجهزة والطابعات والمستخدمين، وحل المشاكل قبل ما توقف شغل. لو عندك مشكلة دلوقتي، ابعتها لي على واتساب.' },
    { k: ['تصميم', 'لوجو', 'هويه', 'فيديو', 'محتوي', 'سوشيال'],
      h: 'بعمل هوية كاملة (لوجو، كروت، بوسترات، تصاميم سوشيال) وفيديوهات قصيرة تعرّف بشغلك. وبانشر معلومة تقنية كل يوم على «دقيقة IT».' },
    { k: ['فيديوهات', 'فيديو', 'يوتيوب', 'youtube', 'تيك توك', 'tiktok', 'قناه', 'قناة', 'منصات'],
      h: 'بنشر معلومة تقنية كل يوم الساعة 8 مساءً على يوتيوب وتيك توك وإنستجرام وفيسبوك وثريدز وإكس. في ناس من الفيديوهات دي بتوصلني وبتبدأ شغل.',
      link: { t: 'شوف الفيديوهات', h: '#videos' } },
    { k: ['تواصل', 'اتواصل', 'رقم', 'تليفون', 'واتساب', 'whatsapp', 'اميل', 'ايميل', 'email', 'كلمك'],
      h: 'أسهل حاجة واتساب: 0150 759 9554. ابعت رسالة وقولّي شغلك محتاج إيه.',
      link: { t: 'افتح واتساب', h: 'wa' } },
    { k: ['فين', 'مكان', 'عنوان', 'دمياط', 'القاهره', 'القاهرة', 'محافظه', 'بتشتغل فين', 'منصورة'],
      h: 'مقري في دمياط، والشغل بيتم حسب طبيعة المشروع. ابعتلي نوع الشغل ومكانه وأنا أقولك أقدر أوصله ولا لأ.',
      pre: 'السلام عليكم أحمد، عندي شغل في ... وعايز أعرف لو تقدر توصله.' },
    { k: ['خبره', 'خبرة', 'سنين', 'قد ايه', 'experience', 'سيره', 'cv'],
      h: '14 سنة في تكنولوجيا المعلومات. اتبنى 5 أنظمة بتشتغل فعلًا، وبنشر محتوى تقني على 6 منصات. الشغل كله معروض على الصفحة بالأدلة.' },
    { k: ['ازاي ابدا', 'نبدأ', 'ابدا', 'خطوات', 'طريقه الشغل', 'بيتم ازاي', 'how'],
      h: 'بنمشي على 3 خطوات: نتكلم ونفهم شغلك، أبني نسخة تجربها بنفسك، وبعدها التسليم مع شرح وفترة متابعة. التعديل جزء من الشغل.',
      link: { t: 'طريقة الشغل', h: '#how' } },
    { k: ['اوفلاين', 'بدون نت', 'من غير انترنت', 'انترنت', 'offline'],
      h: 'البرامج اللي بعملها بتشتغل على ويندوز ومن غير إنترنت خالص، وبتطلع تقارير وملفات Excel وWord، والبيانات بتفضل على جهازك.' },
    { k: ['مساعد ذكي', 'ذكاء اصطناعي', 'ai', 'شات جي بي تي', 'بوت'],
      h: 'عملت مساعد ذكي بيشتغل على سيرفر داخلي من غير إنترنت، بيرد على الموظفين بالعربي وبيطلع ملفات Word وExcel وPowerPoint. وده غير المساعد اللي بتكلمه دلوقتي، ده بسيط وردوده جاهزة.' },
    { k: ['السلام', 'اهلا', 'هاي', 'hi', 'hello', 'صباح', 'مساء'],
      h: 'أهلًا بيك. اسألني عن الخدمات أو البرامج اللي عملتها، أو قولّي شغلك محتاج إيه وأنا أوصلك لأحمد.' }
  ];

  function answerFor(q) {
    var n = ' ' + norm(q) + ' ';
    var best = null, bestScore = 0;
    KB.forEach(function (row) {
      var score = 0;
      row.k.forEach(function (key) {
        var kk = norm(key);
        if (kk && n.indexOf(kk) > -1) score += kk.length > 3 ? 2 : 1;
      });
      if (score > bestScore) { bestScore = score; best = row; }
    });
    return bestScore > 0 ? best : null;
  }

  function addMsg(text, who, link, pre) {
    var el = document.createElement('div');
    el.className = 'asst-msg ' + (who === 'me' ? 'me' : 'bot');
    el.textContent = text;
    if (link) {
      el.appendChild(document.createElement('br'));
      var a = document.createElement('a');
      a.href = link.h === 'wa' ? waLink(pre || 'السلام عليكم أحمد، شفت الموقع وعايز أتكلم معاك.') : link.h;
      if (link.h !== 'wa' && link.h.charAt(0) === '#') { a.addEventListener('click', function () { closePanel(); }); }
      else { a.target = '_blank'; a.rel = 'noopener'; }
      a.textContent = link.t;
      el.appendChild(a);
    }
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function handover(q, pre) {
    addMsg('السؤال ده محتاج أحمد يرد عليه بنفسه، ومش هخمّن فيه. ابعتلي على واتساب وأنا برد عليك.', 'bot', { t: 'افتح واتساب', h: 'wa' }, pre || ('السلام عليكم أحمد، شفت الموقع وسألت المساعد عن: ' + q));
  }

  function ask(q) {
    if (!q || !q.trim()) return;
    addMsg(q.trim(), 'me');
    var row = answerFor(q);
    if (!row) { handover(q); return; }
    addMsg(row.h, 'bot', row.link, row.pre);
    if (row.h && row.h.indexOf('واتساب') > -1 && !row.link) return;
  }

  function openPanel() {
    panel.hidden = false;
    launch.setAttribute('aria-expanded', 'true');
    if (!opened) {
      opened = true;
      addMsg('أهلًا بيك. أنا مساعد بسيط على الموقع، برد من معلومات أحمد الجاهزة. اسألني عن الخدمات، البرامج اللي عملها، أو طريقة الشغل. أي حاجة عن السعر أو الميعاد بتحوّلك له على واتساب.', 'bot');
    }
    window.setTimeout(function () { input.focus({ preventScroll: true }); }, 30);
  }
  function closePanel() {
    panel.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    launch.focus({ preventScroll: true });
  }

  launch.addEventListener('click', function () {
    if (panel.hidden) openPanel(); else closePanel();
  });
  closeB.addEventListener('click', closePanel);
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = input.value;
    input.value = '';
    ask(q);
  });
  if (chips) {
    chips.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      ask(b.textContent);
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !panel.hidden) closePanel();
  });
})();

/* ---------- theme, clock, weather ---------- */
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('themeBtn');
  function setTheme(t, store) {
    root.setAttribute('data-theme', t);
    if (btn) btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    if (store) { try { localStorage.setItem('aa-theme', t); } catch (e) {} }
  }
  if (btn) {
    btn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
    btn.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  var dEl = document.getElementById('stripDate');
  var cEl = document.getElementById('stripClock');
  var df = null, tf = null;
  try {
    df = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    tf = new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {}
  function tick() {
    var n = new Date();
    if (dEl && df) dEl.textContent = df.format(n);
    if (cEl && tf) cEl.textContent = tf.format(n);
  }
  if (dEl || cEl) { tick(); window.setInterval(tick, 15000); }

  var wx = document.getElementById('stripWx');
  var wxT = document.getElementById('stripWxText');
  var wxI = document.getElementById('stripWxIcon');
  if (!wx || !wxT || !wxI || !window.fetch) return;

  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" stroke-linecap="round"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CLOUD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 18h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6-1.3A3.6 3.6 0 0 0 7 18Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var RAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 15h10a3.4 3.4 0 0 0 .3-6.8 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 7 15Z" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 18.5l-.8 2M13 18.5l-.8 2M17 18.5l-.8 2" stroke-linecap="round"/></svg>';

  function describe(code) {
    var night = root.getAttribute('data-theme') === 'dark';
    if (code === 0) return { t: night ? 'صافي' : 'مشمس', i: night ? MOON : SUN };
    if (code <= 2) return { t: 'غائم جزئيًا', i: CLOUD };
    if (code === 3) return { t: 'غائم', i: CLOUD };
    if (code === 45 || code === 48) return { t: 'شبورة', i: CLOUD };
    if (code >= 51 && code <= 57) return { t: 'رشّة خفيفة', i: RAIN };
    if (code >= 61 && code <= 67) return { t: 'مطر', i: RAIN };
    if (code >= 71 && code <= 77) return { t: 'ثلج', i: RAIN };
    if (code >= 80 && code <= 82) return { t: 'زخات مطر', i: RAIN };
    if (code >= 95) return { t: 'رعد ومطر', i: RAIN };
    return { t: 'الجو', i: CLOUD };
  }

  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 4500);
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=31.44&longitude=31.67&current=temperature_2m,weather_code&timezone=Africa%2FCairo';
  window.fetch(url, ctrl ? { signal: ctrl.signal } : {}).then(function (r) {
    return r.ok ? r.json() : null;
  }).then(function (data) {
    window.clearTimeout(timer);
    var cur = data && data.current;
    if (!cur || typeof cur.temperature_2m !== 'number') return;
    var d = describe(cur.weather_code);
    wxI.innerHTML = d.i;
    wxT.textContent = 'دمياط الجديدة ' + Math.round(cur.temperature_2m) + '° · ' + d.t;
    wx.hidden = false;
  }).catch(function () { window.clearTimeout(timer); });
})();
