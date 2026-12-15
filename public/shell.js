// Shared print controls, demonstration and feedback. Motion lives in design-motion.js.
(function () {
  var t;
  window.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(t);
    t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  };

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-reviews]').forEach(function (section) {
    var rail = section.querySelector('.review-rail'), navigation = section.querySelector('.reviews-navigation');
    if (!rail) return;
    var buttons = navigation.querySelectorAll('button');
    function sync() {
      navigation.hidden = rail.scrollWidth <= rail.clientWidth + 2;
      buttons[0].disabled = rail.scrollLeft <= 2;
      buttons[1].disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    }
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var card = rail.querySelector('.review-note');
        rail.scrollBy({left: Number(button.dataset.reviewDirection) * (card.offsetWidth + parseFloat(getComputedStyle(rail).gap)), behavior: reduceMotion ? 'instant' : 'smooth'});
      });
    });
    rail.addEventListener('scroll', sync, {passive:true});
    window.addEventListener('resize', sync);
    sync();
  });

  document.querySelectorAll('[data-delivery-guide-area]').forEach(function (select) {
    select.addEventListener('change', function () {
      select.closest('.delivery-guide').querySelectorAll('[data-delivery-guide-zone]').forEach(function (block) {
        block.hidden = block.dataset.deliveryGuideZone !== select.value;
      });
    });
  });

  document.querySelectorAll('[data-wallet-offer]').forEach(function (link) {
    link.addEventListener('click', function () { try { sessionStorage.setItem('pk-wallet-offer', JSON.stringify({ id: link.dataset.walletOffer, at: Date.now() })); } catch {} });
  });
  var prompt = document.querySelectorAll('[data-wallet-prompt]')[0];
  if (prompt && typeof prompt.showModal === 'function') {
    var key = 'pk-wallet-prompt:' + prompt.dataset.promptKey, seen = 0;
    try { seen = Number(localStorage.getItem(key) || sessionStorage.getItem(key)); } catch {}
    function remember() { try { localStorage.setItem(key, String(Date.now())); } catch { try { sessionStorage.setItem(key, String(Date.now())); } catch {} } }
    prompt.querySelectorAll('[data-wallet-dismiss]').forEach(function (button) { button.addEventListener('click', function () { prompt.close(); }); });
    prompt.addEventListener('close', remember);
    if ('closedBy' in HTMLDialogElement.prototype) {
      try { prompt.setAttribute('closedby', 'any'); } catch {}
    }
    prompt.addEventListener('click', function (event) { var box = prompt.getBoundingClientRect(); if (event.target === prompt && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) prompt.close(); });
    prompt.addEventListener('change', function () {
      var selected = prompt.querySelector('[name="wallet-prompt-offer"]:checked');
      prompt.querySelector('[data-prompt-amount]').textContent = '₹' + selected.dataset.amount;
      prompt.querySelector('[data-prompt-total]').textContent = '₹' + (Number(selected.dataset.amount) + Number(selected.dataset.bonus));
      var perkEl = prompt.querySelector('[data-prompt-perk]');
      if (perkEl) perkEl.textContent = selected.dataset.perk || 'to print';
      var link = prompt.querySelector('[data-prompt-link]'); link.dataset.walletOffer = selected.value; link.href = '/customer/wallet?offer=' + encodeURIComponent(selected.value);
    });
    prompt.querySelector('[data-prompt-link]').addEventListener('click', remember);
    if (!seen || Date.now() - seen >= 7 * 864e5) { prompt.showModal(); remember(); }
  }

  function wireLightDismiss(dialog) {
    if ('closedBy' in HTMLDialogElement.prototype) {
      try { dialog.setAttribute('closedby', 'any'); } catch {}
      return;
    }
    var outside = function (event) {
      var rect = dialog.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    };
    var pressedOutside = false;
    dialog.addEventListener('pointerdown', function (event) { pressedOutside = outside(event); });
    dialog.addEventListener('pointerup', function (event) { if (pressedOutside && outside(event)) dialog.close(); });
  }

  document.addEventListener('click', function (event) {
    var openBtn = event.target.closest('[data-dialog-open]');
    if (openBtn) {
      var dlg = document.getElementById(openBtn.dataset.dialogOpen);
      if (dlg && typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
      return;
    }
    var closeBtn = event.target.closest('[data-dialog-close]');
    if (closeBtn) {
      var target = document.getElementById(closeBtn.dataset.dialogClose) || closeBtn.closest('dialog');
      if (target && target.open) target.close();
    }
  });

  document.querySelectorAll('[data-share-prompt]').forEach(function (dlg) {
    if (typeof dlg.showModal !== 'function') return;
    wireLightDismiss(dlg);
    dlg.addEventListener('close', function () { dlg.returnValue = ''; });
    if (dlg.dataset.autoOpen === 'once') {
      var sKey = 'pk-share-prompt:' + dlg.dataset.promptKey;
      var shown = 0;
      try { shown = Number(localStorage.getItem(sKey) || sessionStorage.getItem(sKey)); } catch {}
      if (!shown) {
        try { localStorage.setItem(sKey, String(Date.now())); } catch { try { sessionStorage.setItem(sKey, String(Date.now())); } catch {} }
        dlg.showModal();
      }
    }
  });

  if (navigator.share) {
    document.querySelectorAll('[data-native-share]').forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        navigator.share({
          title: btn.dataset.shareTitle || 'PrintKarr',
          text: btn.dataset.shareText || '',
          url: btn.dataset.shareUrl || location.href
        }).catch(function () {});
      });
    });
  }

  var strip = document.querySelector('[data-promo-strip]');
  if (strip) {
    var slides = strip.querySelectorAll('.pk-promo-link');
    var nextBtn = strip.querySelector('[data-promo-next]');
    if (slides.length > 1) {
      var idx = 0, promoTimer = null, paused = false;
      var showSlide = function (n) {
        idx = (n + slides.length) % slides.length;
        slides.forEach(function (el, i) { el.hidden = i !== idx; });
        if (nextBtn) nextBtn.textContent = (idx + 1) + '/' + slides.length + ' ›';
      };
      nextBtn?.addEventListener('click', function () { showSlide(idx + 1); });
      if (!reduceMotion) {
        promoTimer = setInterval(function () { if (!paused) showSlide(idx + 1); }, 5000);
        strip.addEventListener('pointerenter', function () { paused = true; });
        strip.addEventListener('pointerleave', function () { paused = false; });
        strip.addEventListener('focusin', function () { paused = true; });
        strip.addEventListener('focusout', function () { paused = false; });
      }
    }
  }

  var pill = document.querySelector('[data-share-pill]');
  if (pill) {
    var pKey = 'pk-share-pill:' + (pill.dataset.pillKey || 'v1');
    var dismissed = 0;
    try { dismissed = Number(localStorage.getItem(pKey)); } catch {}
    if (!dismissed || Date.now() - dismissed >= 7 * 864e5) {
      var revealPill = function () {
        if (window.scrollY > 260) {
          pill.hidden = false;
          window.removeEventListener('scroll', revealPill);
        }
      };
      window.addEventListener('scroll', revealPill, { passive: true });
      revealPill();
    }
    pill.querySelector('[data-pill-dismiss]')?.addEventListener('click', function () {
      pill.hidden = true;
      try { localStorage.setItem(pKey, String(Date.now())); } catch {}
    });
  }

  // Finite, user-triggered animation: no printing requests are made by this demo.
  document.querySelectorAll('[data-print-demo]').forEach(function (demo) {
    var button = demo.querySelector('.demo-trigger');
    var status = demo.querySelector('.demo-status');
    button.addEventListener('click', function () {
      if (button.disabled) return;
      button.disabled = true;
      demo.classList.remove('is-printed');
      demo.classList.add('is-printing');
      status.textContent = 'A little ink. A little paper. Here it comes…';
      setTimeout(function () {
        demo.classList.remove('is-printing');
        demo.classList.add('is-printed');
        button.disabled = false;
        button.textContent = 'Print it again ↗';
        status.textContent = 'Fresh off the press! Sample only — no real print job.';
      }, reduceMotion ? 0 : 1600);
    });
  });

  document.querySelectorAll('form').forEach(function (form) {
    if (!form.querySelector('input[name="printType"]') || form.classList.contains('quick-order')) return;
    var look = document.createElement('div');
    look.className = 'print-look';
    look.innerHTML = '<div class="print-look-paper" aria-hidden="true"></div><div><b>Your print, your way.</b><p role="status"></p><small>Settings illustration · not a document preview</small></div>';
    form.prepend(look);
    function updateLook() {
      var colour = form.querySelector('input[name="printType"]:checked');
      var sides = form.querySelector('input[name="sides"]:checked');
      var copies = form.querySelector('[name="copies"]');
      var orientation = form.querySelector('[name="orientation"]');
      var isColour = colour && colour.value === 'color';
      var isDouble = sides && sides.value === 'double';
      look.classList.toggle('color', !!isColour);
      look.classList.toggle('double', !!isDouble);
      look.classList.toggle('landscape', !!orientation && orientation.value === 'landscape');
      look.querySelector('p').textContent = (isColour ? 'Full colour' : 'Black & white') + ' · ' + (isDouble ? 'Double-sided' : 'Single-sided') + ' · Copies: ' + (copies ? copies.value : '1');
    }
    form.addEventListener('input', updateLook);
    form.addEventListener('change', updateLook);
    form.addEventListener('click', updateLook);
    updateLook();
  });

  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.pk-feature').forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var bounds = card.getBoundingClientRect();
        card.style.setProperty('--px', (event.clientX - bounds.left) + 'px');
        card.style.setProperty('--py', (event.clientY - bounds.top) + 'px');
      });
    });
  }
  if (!reduceMotion) {
    document.querySelectorAll('.rv').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add('reveal-ready');
    });
  }

  document.querySelectorAll('[data-tick]').forEach(function (el) {
    var value = parseFloat(el.getAttribute('data-tick')) || 0;
    var startAttr = parseFloat(el.getAttribute('data-tick-from'));
    var start0 = isNaN(startAttr) ? 0 : startAttr;
    var down = el.getAttribute('data-tick-dir') === 'down';
    var dec = parseInt(el.getAttribute('data-tick-decimals') || '0', 10) || 0;
    var delayMs = (parseFloat(el.getAttribute('data-tick-delay') || '0') || 0) * 1000;
    var from = down ? value : start0;
    var target = down ? start0 : value;
    function fmt(n) {
      return Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(Number(n.toFixed(dec)));
    }
    if (reduceMotion) { el.textContent = fmt(target); return; }
    var x = from, v = 0, raf = 0, timer = 0, last = 0;
    function step(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      v += (-100 * (x - target) - 60 * v) * dt;
      x += v * dt;
      el.textContent = fmt(x);
      if (Math.abs(x - target) < 0.5 * Math.pow(10, -dec) && Math.abs(v) < 0.05) { el.textContent = fmt(target); return; }
      raf = requestAnimationFrame(step);
    }
    var tio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      tio.disconnect();
      timer = setTimeout(function () { last = performance.now(); raf = requestAnimationFrame(step); }, delayMs);
    });
    tio.observe(el);
  });

  var CONF_COLORS = ['#1746E0', '#FF6B00', '#75b8ff', '#ffffff', '#1238B8'];
  function burst(nx, ny, count) {
    if (reduceMotion) return;
    var cv = document.createElement('canvas');
    cv.className = 'confetti-canvas';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    if (!ctx) { cv.parentNode.removeChild(cv); return; }
    var pr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(window.innerWidth * pr);
    cv.height = Math.round(window.innerHeight * pr);
    var ox = nx * window.innerWidth, oy = ny * window.innerHeight;
    var ps = [];
    for (var i = 0; i < count; i++) {
      var a = (-90 + (Math.random() - 0.5) * 100) * Math.PI / 180;
      var sp = 380 + Math.random() * 420;
      ps.push({
        x: ox, y: oy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        w: 5 + Math.random() * 5, h: 8 + Math.random() * 7,
        r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 12,
        c: CONF_COLORS[(Math.random() * CONF_COLORS.length) | 0],
        life: 1.8 + Math.random() * 1, age: 0,
        sd: Math.random() * 6.2832,
        dot: Math.random() < 0.3
      });
    }
    var last = performance.now();
    function tick(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.scale(pr, pr);
      var alive = false;
      for (var k = 0; k < ps.length; k++) {
        var p = ps[k];
        p.age += dt;
        if (p.age >= p.life) continue;
        alive = true;
        p.vy += 1050 * dt;
        p.vx *= (1 - 1.6 * dt);
        p.vy *= (1 - 0.4 * dt);
        p.x += p.vx * dt;
        p.x += Math.sin(p.age * 5 + p.sd) * 24 * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.globalAlpha = p.age > p.life - 0.4 ? Math.max((p.life - p.age) / 0.4, 0) : 1;
        ctx.fillStyle = p.c;
        if (p.dot) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore();
      }
      ctx.restore();
      if (alive) { requestAnimationFrame(tick); }
      else if (cv.parentNode) { cv.parentNode.removeChild(cv); }
    }
    requestAnimationFrame(tick);
  }
  function burstAt(el, count) {
    var r = el.getBoundingClientRect();
    var fx = (r.left + r.width / 2) / (window.innerWidth || 1);
    var fy = (r.top + r.height / 2) / (window.innerHeight || 1);
    burst(Math.min(Math.max(fx, 0.05), 0.95), Math.min(Math.max(fy, 0.1), 0.9), count);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        burstAt(en.target, parseInt(en.target.getAttribute('data-confetti'), 10) || 70);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll('[data-confetti]').forEach(function (el) { cio.observe(el); });
  }
  document.querySelectorAll('[data-confetti-load]').forEach(function (el) {
    var n = parseInt(el.getAttribute('data-confetti-load'), 10) || 85;
    setTimeout(function () { burstAt(el, n); }, 350);
  });
})();

/* ── Bottom sheet helpers (Phase 2, pk-sheet / pk-overlay pattern) ── */
function pkOpenSheet(id) {
  const sheet = document.getElementById(id);
  const overlay = document.getElementById(id + 'Overlay');
  if (sheet)   sheet.classList.add('pk-open');
  if (overlay) overlay.classList.add('pk-open');
  document.body.style.overflow = 'hidden';
}
function pkCloseSheet(id) {
  const sheet = document.getElementById(id);
  const overlay = document.getElementById(id + 'Overlay');
  if (sheet)   sheet.classList.remove('pk-open');
  if (overlay) overlay.classList.remove('pk-open');
  document.body.style.overflow = '';
}
// Close on overlay click
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', function (e) {
    if (e.target?.classList?.contains?.('pk-overlay') && e.target?.classList?.contains?.('pk-open')) {
      const sheetId = e.target.id ? e.target.id.replace('Overlay', '') : '';
      pkCloseSheet(sheetId);
    }
  });
}
