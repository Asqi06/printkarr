// PrintKarr Motion, Tagline Reveal & Mouse-Reactive Hero Dot-Field
// Follows akillness/jeo-skills (optimize-web-animations) + elayadesign B7/B11:
// - Offscreen IntersectionObserver pause for canvas rAF loop
// - visibilitychange pause, DPR cap <= 2, ResizeObserver, clean teardown
// - Respects prefers-reduced-motion

declare global {
  interface Window {
    pkAnimatePrice?: (el: HTMLElement | null, target: number) => void;
    pkOpenAssistant?: (opts?: { prompt?: string; prefill?: string }) => void;
  }
}

function initHeroCanvas(prefersReduced: boolean) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-pk-hero-canvas]');
  const section = canvas?.closest<HTMLElement>('[data-hero-section]');
  if (!canvas || !section) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let spacing = 34;
  let cols = 0;
  let rows = 0;
  let rafId = 0;
  let inView = true;
  let pageVisible = !document.hidden;

  // Smooth spring-eased pointer state (mouse on desktop, gentle ambient wave on touch/mobile)
  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
  const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;

  const resize = () => {
    const rect = section.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    spacing = width < 640 ? 28 : 34;
    cols = Math.ceil(width / spacing) + 1;
    rows = Math.ceil(height / spacing) + 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prefersReduced) drawFrame(0);
  };

  const drawFrame = (time: number) => {
    ctx.clearRect(0, 0, width, height);
    const t = time * 0.001;

    // Gentle cursor easing
    if (pointer.active) {
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
    } else if (!prefersReduced) {
      // Soft moving focal point so mobile and idle desktop feel subtly alive
      const cx = width * (0.5 + Math.sin(t * 0.42) * (isTouchOnly ? 0.28 : 0.22));
      const cy = height * (0.48 + Math.cos(t * 0.31) * 0.18);
      pointer.x = cx;
      pointer.y = cy;
    }

    const radius = width < 640 ? 125 : 195;
    const radiusSq = radius * radius;
    const ox = (width - (cols - 1) * spacing) * 0.5;
    const oy = (height - (rows - 1) * spacing) * 0.5;

    for (let r = 0; r < rows; r++) {
      const by = oy + r * spacing;
      for (let c = 0; c < cols; c++) {
        const bx = ox + c * spacing;
        const dx = bx - pointer.x;
        const dy = by - pointer.y;
        const distSq = dx * dx + dy * dy;

        let x = bx;
        let y = by;
        let dotR = 1.25;
        let alpha = 0.14;
        let accent = 0;

        // Subtle breathing print-sheet ripple
        if (!prefersReduced) {
          const wave = Math.sin(c * 0.36 + r * 0.28 + t * 0.9);
          alpha += wave * 0.03;
        }

        if (distSq < radiusSq && !prefersReduced) {
          const dist = Math.sqrt(distSq) || 1;
          const strength = 1 - dist / radius;
          const eased = strength * strength;
          // Gentle magnetic push away from pointer like ink particles
          const push = eased * (pointer.active ? 12 : 6);
          x += (dx / dist) * push;
          y += (dy / dist) * push;
          dotR = 1.25 + eased * (pointer.active ? 2.2 : 1.15);
          accent = eased * (pointer.active ? 0.82 : 0.34);
          alpha = Math.min(0.85, alpha + eased * (pointer.active ? 0.62 : 0.2));
        }

        if (accent > 0.05) {
          const cr = Math.round(17 + (201 - 17) * accent);
          const cg = Math.round(19 + (56 - 19) * accent);
          const cb = Math.round(21 + (25 - 21) * accent);
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(17, 19, 21, ${Math.max(0.06, alpha).toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const loop = (now: number) => {
    rafId = 0;
    if (!inView || !pageVisible || prefersReduced) return;
    drawFrame(now);
    rafId = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    if (prefersReduced || rafId || !inView || !pageVisible) return;
    rafId = requestAnimationFrame(loop);
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = section.getBoundingClientRect();
    pointer.tx = e.clientX - rect.left;
    pointer.ty = e.clientY - rect.top;
    if (!pointer.active) {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
    }
    pointer.active = true;
  };

  const onPointerLeave = () => {
    pointer.active = false;
  };

  const onVisibility = () => {
    pageVisible = !document.hidden;
    if (pageVisible) startLoop();
    else stopLoop();
  };

  let ro: ResizeObserver | null = null;
  if ('ResizeObserver' in window) {
    ro = new ResizeObserver(resize);
    ro.observe(section);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(section);
  }

  if (!prefersReduced) {
    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerdown', onPointerMove, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
  }

  resize();
  if (!prefersReduced) startLoop();

  window.addEventListener(
    'pagehide',
    () => {
      stopLoop();
      ro?.disconnect();
      io?.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerdown', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      if (!ro) window.removeEventListener('resize', resize);
    },
    { once: true }
  );
}

function initInteractiveSurfaces(root: HTMLElement, prefersReduced: boolean) {
  if (prefersReduced) return;

  // 1. Lightweight scroll-linked reading progress hairline
  const hairline = document.querySelector<HTMLElement>('.pk-scroll-hairline');
  if (hairline) {
    let hTicking = false;
    const updateHairline = () => {
      hTicking = false;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / max));
      hairline.style.transform = `scaleX(${progress.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!hTicking) {
        hTicking = true;
        requestAnimationFrame(updateHairline);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateHairline();
    window.addEventListener('pagehide', () => window.removeEventListener('scroll', onScroll), { once: true });
  }

  // 2. Delegated cursor-following spotlight (--mx / --my) with rAF throttle
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer) {
    let pendingEl: HTMLElement | null = null;
    let pendingX = 0;
    let pendingY = 0;
    let sRaf = 0;

    const flushSpotlight = () => {
      sRaf = 0;
      if (!pendingEl) return;
      const rect = pendingEl.getBoundingClientRect();
      pendingEl.style.setProperty('--mx', `${Math.round(pendingX - rect.left)}px`);
      pendingEl.style.setProperty('--my', `${Math.round(pendingY - rect.top)}px`);
    };

    const onMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('.pk-spotlight');
      if (!target) return;
      pendingEl = target;
      pendingX = e.clientX;
      pendingY = e.clientY;
      if (!sRaf) sRaf = requestAnimationFrame(flushSpotlight);
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener(
      'pagehide',
      () => {
        if (sRaf) cancelAnimationFrame(sRaf);
        root.removeEventListener('pointermove', onMove);
      },
      { once: true }
    );
  }

  // 3. Subtle cursor-linked magnetic tilt on hero text wrapper (GPU transform only)
  const heroSection = root.querySelector<HTMLElement>('[data-hero-section]');
  const heroText = root.querySelector<HTMLElement>('[data-hero-kinetic]');
  if (finePointer && heroSection && heroText) {
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let kRaf = 0;

    const step = () => {
      kRaf = 0;
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      if (Math.abs(tx - cx) < 0.04 && Math.abs(ty - cy) < 0.04) {
        cx = tx;
        cy = ty;
      } else {
        kRaf = requestAnimationFrame(step);
      }
      heroText.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
    };

    const kick = () => {
      if (!kRaf) kRaf = requestAnimationFrame(step);
    };

    const onHeroMove = (e: PointerEvent) => {
      const rect = heroSection.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      tx = nx * 8;
      ty = ny * 5;
      kick();
    };
    const onHeroLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    heroSection.addEventListener('pointermove', onHeroMove, { passive: true });
    heroSection.addEventListener('pointerleave', onHeroLeave, { passive: true });
    window.addEventListener(
      'pagehide',
      () => {
        if (kRaf) cancelAnimationFrame(kRaf);
        heroSection.removeEventListener('pointermove', onHeroMove);
        heroSection.removeEventListener('pointerleave', onHeroLeave);
      },
      { once: true }
    );
  }

  // 4. Pause offscreen CSS animations per optimize-web-animations
  if ('IntersectionObserver' in window) {
    const sections = Array.from(root.querySelectorAll<HTMLElement>(':scope > section'));
    const secIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          (entry.target as HTMLElement).classList.toggle('is-offscreen', !entry.isIntersecting);
        });
      },
      { threshold: 0.01 }
    );
    sections.forEach((s) => secIO.observe(s));
    window.addEventListener('pagehide', () => secIO.disconnect(), { once: true });
  }
}

function initPrintKarrMotion() {
  const root = document.querySelector<HTMLElement>('[data-pk-home]');
  if (!root) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Interactive mouse-reactive & mobile-adaptive hero canvas background
  initHeroCanvas(prefersReduced);

  // 0.5. Scroll progress hairline, spotlight cards, hero kinetic parallax & offscreen pause
  initInteractiveSurfaces(root, prefersReduced);

  // 1. Smooth Rupee Price Counter (instant in reduced motion)
  window.pkAnimatePrice = (el, target) => {
    if (!el) return;
    const formatRs = (v: number) => {
      const rounded = Math.round(v * 100) / 100;
      const isInt = Math.abs(rounded - Math.round(rounded)) < 0.005;
      return `₹${isInt ? Math.round(rounded) : rounded.toFixed(2)}`;
    };
    if (prefersReduced) {
      el.textContent = formatRs(target);
      return;
    }
    const startVal = Number(String(el.textContent || '0').replace(/[^\d.]/g, '')) || 0;
    const startTime = performance.now();
    const duration = 280;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatRs(startVal + (target - startVal) * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = formatRs(target);
    };
    requestAnimationFrame(tick);
  };

  // 2. B11 Word-by-word Tagline Reveal (rAF-throttled, instant in reduced motion)
  const taglineEl = root.querySelector<HTMLElement>('[data-pk-tagline-reveal]');
  if (taglineEl) {
    const words = Array.from(taglineEl.querySelectorAll<HTMLElement>('.pk-tagline-word'));
    if (prefersReduced) {
      words.forEach((w) => w.classList.add('is-lit'));
    } else if (words.length > 0) {
      let ticking = false;
      const updateTagline = () => {
        ticking = false;
        const rect = taglineEl.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const start = vh * 0.88;
        const end = vh * 0.32;
        const progress = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
        const litCount = Math.round(progress * words.length);
        words.forEach((w, idx) => {
          w.classList.toggle('is-lit', idx < litCount);
        });
      };
      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateTagline);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      updateTagline();
    }
  }

  // 3. One-shot IntersectionObserver Section Reveals
  const revealItems = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-item]'));
  if (revealItems.length) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) return;
            const el = entry.target as HTMLElement;
            io.unobserve(el);
            el.style.transition =
              'opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 650ms cubic-bezier(0.22, 1, 0.36, 1)';
            el.style.opacity = '1';
            el.style.transform = 'translate3d(0, 0, 0)';
          });
        },
        { rootMargin: '40px 0px -24px 0px', threshold: 0.01 }
      );

      revealItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < (window.innerHeight || 800) * 0.96) {
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else {
          el.style.opacity = '0';
          el.style.transform = 'translate3d(0, 32px, 0)';
          io.observe(el);
        }
      });
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPrintKarrMotion, { once: true });
} else {
  initPrintKarrMotion();
}
