/* Agence Virtuose : navigation, vidéos, apparitions, formulaire. */
(function () {
  var doc = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Barre de navigation ---------- */

  var nav = document.querySelector('.nav');
  var hero = document.querySelector('.hero');
  var main = document.querySelector('.main');
  var footer = document.querySelector('.footer');
  var heroVideo = document.querySelector('.hero-media[src$=".mp4"], video.hero-media');

  function playSafe(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  function syncNav() {
    if (!nav) return;
    var navH = nav.offsetHeight;
    var clear = body.classList.contains('is-menu-open');
    var mainTop = main ? main.getBoundingClientRect().top : 0;
    var heroShown = !!hero && mainTop > navH;
    if (heroShown) clear = true;
    var footShown = false;
    if (main && footer && getComputedStyle(footer).position === 'sticky') {
      footShown = main.getBoundingClientRect().bottom < navH;
    }
    if (footShown) clear = true;
    nav.classList.toggle('is-clear', clear);
    nav.classList.toggle('is-bare', (heroShown || footShown) && !body.classList.contains('is-menu-open'));
    nav.classList.toggle('is-on-green', footShown && !heroShown && !body.classList.contains('is-menu-open'));
    if (heroVideo) {
      var visible = !!main && mainTop > 0;
      if (visible && heroVideo.paused && !document.hidden) playSafe(heroVideo);
      if (!visible && !heroVideo.paused) heroVideo.pause();
    }
  }

  window.addEventListener('scroll', syncNav, { passive: true });
  window.addEventListener('resize', syncNav);

  /* ---------- Menu plein écran ---------- */

  var burger = document.querySelector('.nav-burger');
  var menu = document.getElementById('siteMenu');

  function setMenu(open) {
    body.classList.toggle('is-menu-open', open);
    body.style.overflow = open ? 'hidden' : '';
    if (burger) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    }
    if (menu) menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    syncNav();
  }

  if (burger && menu) {
    burger.addEventListener('click', function () {
      setMenu(!body.classList.contains('is-menu-open'));
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1240 && body.classList.contains('is-menu-open')) setMenu(false);
    });
  }

  /* Logo : retour en haut quand on est déjà sur l'accueil */
  document.querySelectorAll('a.nav-logo, a.footer-logo').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hero) return;
      e.preventDefault();
      setMenu(false);
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (location.hash && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    });
  });

  /* ---------- Vidéos ---------- */

  document.querySelectorAll('video').forEach(function (v) {
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.loop = true;
    v.volume = 0;
  });

  var inView = new Set();

  if (heroVideo) {
    playSafe(heroVideo);
    document.addEventListener('visibilitychange', syncNav);
  }

  var loops = document.querySelectorAll('video.loop');
  if (loops.length && !reduce && 'IntersectionObserver' in window) {
    var loopWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          inView.add(v);
          if (v.getAttribute('preload') === 'none') v.preload = 'auto';
          playSafe(v);
        } else {
          inView.delete(v);
          v.pause();
        }
      });
    }, { threshold: 0.35 });
    loops.forEach(function (v) { loopWatch.observe(v); });
  }

  /* iOS en économie d'énergie refuse la lecture auto : chaque geste relance les vidéos visibles */
  var gestures = ['touchend', 'click', 'keydown'];
  function kick() {
    var waiting = [];
    if (heroVideo && main && main.getBoundingClientRect().top > 0) waiting.push(heroVideo);
    inView.forEach(function (v) { waiting.push(v); });
    waiting.forEach(function (v) {
      if (v.paused) playSafe(v);
    });
  }
  gestures.forEach(function (ev) { document.addEventListener(ev, kick, { passive: true }); });

  /* ---------- Apparitions au défilement ---------- */

  var reveals = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealWatch.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { revealWatch.observe(el); });
  }

  /* ---------- Formulaire de contact ---------- */

  var form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = (document.getElementById('contactMsg') || {}).value || '';
      var mail = (document.getElementById('contactMail') || {}).value || '';
      var btn = form.querySelector('button[type="submit"]');
      var status = form.querySelector('.contact-status');
      var mailto = 'mailto:hello@agencevirtuose.fr?subject=' +
        encodeURIComponent('Nouveau projet') +
        '&body=' + encodeURIComponent('Email : ' + mail + '\n\n' + msg);
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Envoi…';
      }
      fetch('https://formsubmit.co/ajax/hello@agencevirtuose.fr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email: mail, message: msg, _subject: 'Nouveau projet' })
      }).then(function (r) {
        if (!r.ok) throw new Error('envoi');
        return r.json();
      }).then(function () {
        form.reset();
        if (status) status.textContent = 'Message envoyé, merci.';
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Envoyer';
        }
      }).catch(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Envoyer';
        }
        window.location.href = mailto;
      });
    });
  }

  /* ---------- Aperçu photo au survol d'un client ---------- */

  var lists = document.querySelector('.clients-lists');
  var peek = document.getElementById('clientPeek');
  var peekImg = peek && peek.querySelector('img');
  var fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (lists && peek && peekImg && fineHover) {
    var mx = 0, my = 0, px = 0, py = 0, on = false, running = false;

    function follow() {
      if (!on) {
        running = false;
        return;
      }
      px += (mx - px) * 0.2;
      py += (my - py) * 0.2;
      var maxX = window.innerWidth - peek.offsetWidth - 40;
      var maxY = window.innerHeight - peek.offsetHeight - 30;
      peek.style.transform = 'translate3d(' + Math.min(px, maxX) + 'px,' + Math.min(py, maxY) + 'px,0)';
      requestAnimationFrame(follow);
    }

    function hide() {
      on = false;
      peek.classList.remove('is-on');
    }

    window.addEventListener('mousemove', function (e) {
      mx = e.clientX;
      my = e.clientY;
    }, { passive: true });

    lists.querySelectorAll('a[data-shot]').forEach(function (a) {
      a.addEventListener('mouseenter', function () {
        peekImg.src = a.getAttribute('data-shot');
        if (!on) {
          px = mx;
          py = my;
        }
        on = true;
        peek.classList.add('is-on');
        if (!running) {
          running = true;
          follow();
        }
      });
    });
    lists.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);
    window.addEventListener('pageshow', hide);
    window.addEventListener('scroll', hide, { passive: true });
  }

  syncNav();
  doc.classList.add('is-ready');
})();
