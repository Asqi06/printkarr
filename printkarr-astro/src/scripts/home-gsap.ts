import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    pkAnimatePrice?: (el: HTMLElement | null, target: number) => void;
    pkPenguinSay?: (text: string, opts?: { badge?: string; stage?: 'hero' | 'delivery' }) => void;
    pkOpenAssistant?: (opts?: { prompt?: string; prefill?: string }) => void;
  }
}

function initPrintKarrDynamics() {
  const root = document.querySelector<HTMLElement>('[data-pk-home]');
  if (!root) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Smooth GSAP Rupee Price Counter Helper (works gracefully in reduced motion too)
  const priceTrackers = new WeakMap<HTMLElement, { val: number }>();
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

    const current = priceTrackers.get(el) || {
      val: Number(String(el.textContent || '75').replace(/[^\d.]/g, '')) || 0,
    };
    priceTrackers.set(el, current);

    gsap.killTweensOf(current);
    gsap.to(current, {
      val: target,
      duration: 0.38,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = formatRs(current.val);
      },
      onComplete: () => {
        el.textContent = formatRs(target);
      },
    });
    gsap.fromTo(
      el,
      { scale: 1.055 },
      { scale: 1, duration: 0.32, ease: 'back.out(2)', overwrite: 'auto' }
    );
  };

  // 2. Interactive Reactive Penguin Controller (auto-rotates every 5s + instant click reaction)
  const stageControllers = new Map<string, (text: string, badge?: string) => void>();

  root.querySelectorAll<HTMLElement>('[data-penguin-stage]').forEach((stageEl) => {
    const stageKey = stageEl.dataset.penguinStage || 'hero';
    const bubble = stageEl.querySelector<HTMLElement>('[data-penguin-bubble]');
    const textEl = stageEl.querySelector<HTMLElement>('[data-penguin-text]');
    const bodyEl = stageEl.querySelector<HTMLElement>('[data-penguin-body]');
    const waveEl = stageEl.querySelector<HTMLElement>('[data-penguin-wave]');
    const triggerBtn = stageEl.querySelector<HTMLButtonElement>('[data-penguin-trigger]');
    const timerBar = stageEl.querySelector<HTMLElement>('[data-penguin-timer-bar]');
    const askCtaWrap = stageEl.querySelector<HTMLElement>('[data-penguin-ask-cta]');
    const confirmChatBtn = stageEl.querySelector<HTMLButtonElement>('[data-penguin-confirm-chat]');
    const askIndex = Number(stageEl.dataset.penguinAskIndex ?? '-1');

    let lines: string[] = [];
    try {
      lines = JSON.parse(stageEl.dataset.penguinLines || '[]');
    } catch {
      lines = [];
    }
    let lineIdx = 0;
    const AUTO_MS = 5000;
    let autoTimerId: number | null = null;
    let timerTween: gsap.core.Tween | null = null;
    let isHovered = false;

    const syncAskCta = (activeMessage: string) => {
      if (!askCtaWrap) return;
      const isAskLine = askIndex >= 0 && lines[askIndex] === activeMessage;
      askCtaWrap.classList.toggle('hidden', !isAskLine);
    };

    const openAssistantChat = () => {
      if (typeof window.pkOpenAssistant === 'function') {
        window.pkOpenAssistant();
      } else {
        window.dispatchEvent(new CustomEvent('pk:open-assistant'));
      }
    };

    confirmChatBtn?.addEventListener('click', () => {
      react(lines[askIndex] || 'Chat khol di! Jo puchna hai puch lo.', 'Chat open!', false);
      openAssistantChat();
    });

    const resetAutoRotation = () => {
      if (autoTimerId !== null) {
        window.clearTimeout(autoTimerId);
        autoTimerId = null;
      }
      if (timerTween) {
        timerTween.kill();
        timerTween = null;
      }
      if (!lines.length || lines.length < 2 || prefersReduced) {
        if (timerBar) timerBar.style.transform = 'scaleX(0)';
        return;
      }
      if (isHovered) return;

      if (timerBar) {
        timerTween = gsap.fromTo(
          timerBar,
          { scaleX: 0 },
          { scaleX: 1, duration: AUTO_MS / 1000, ease: 'none' }
        );
      }

      autoTimerId = window.setTimeout(() => {
        if (document.hidden) {
          resetAutoRotation();
          return;
        }
        lineIdx = (lineIdx + 1) % lines.length;
        const autoBadges = ['Hiii!', 'Puch lo!', '20 mins!', 'Bulk ₹1.50!', '100 GSM!', 'Safe PDF!'];
        react(lines[lineIdx], autoBadges[lineIdx % autoBadges.length], true);
      }, AUTO_MS);
    };

    const react = (message: string, badgeText = 'Hiii!', gentle = false) => {
      syncAskCta(message);
      if (textEl) {
        if (!prefersReduced) {
          gsap.fromTo(
            textEl,
            { opacity: 0.2, y: 4 },
            { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' }
          );
        }
        textEl.textContent = message;
      }

      if (!prefersReduced) {
        if (bubble) {
          gsap.fromTo(
            bubble,
            { scale: gentle ? 0.97 : 0.93, y: gentle ? 3 : 6 },
            { scale: 1, y: 0, duration: gentle ? 0.36 : 0.42, ease: 'back.out(2)', overwrite: 'auto' }
          );
        }

        if (bodyEl) {
          const hopTl = gsap.timeline();
          if (gentle) {
            hopTl
              .to(bodyEl, { y: -6, rotation: -2, duration: 0.16, ease: 'power2.out' })
              .to(bodyEl, { y: 0, rotation: 1.5, duration: 0.16, ease: 'power2.in' })
              .to(bodyEl, { rotation: 0, duration: 0.28, ease: 'power2.out' });
          } else {
            hopTl
              .to(bodyEl, { y: -15, rotation: -4, scale: 1.03, duration: 0.16, ease: 'power2.out' })
              .to(bodyEl, { y: 0, rotation: 3, scale: 0.99, duration: 0.16, ease: 'power2.in' })
              .to(bodyEl, { rotation: 0, scale: 1, duration: 0.35, ease: 'elastic.out(1, 0.45)' });
          }
        }

        if (waveEl && !gentle) {
          waveEl.textContent = badgeText;
          gsap.killTweensOf(waveEl);
          gsap
            .timeline()
            .fromTo(
              waveEl,
              { autoAlpha: 0, y: 12, scale: 0.6, rotation: -10 },
              { autoAlpha: 1, y: -4, scale: 1.06, rotation: 4, duration: 0.32, ease: 'back.out(2.2)' }
            )
            .to(waveEl, { autoAlpha: 0, y: -16, scale: 0.9, duration: 0.35, delay: 1.15, ease: 'power2.in' });
        }
      }

      resetAutoRotation();
    };

    stageControllers.set(stageKey, (text, badge) => react(text, badge || 'Hiii!', false));

    // Pause auto-rotation while hovering/focusing bubble so reading or clicking chips is effortless
    if (bubble) {
      bubble.addEventListener('pointerenter', () => {
        isHovered = true;
        if (autoTimerId !== null) window.clearTimeout(autoTimerId);
        if (timerTween) timerTween.pause();
      });
      bubble.addEventListener('pointerleave', () => {
        isHovered = false;
        resetAutoRotation();
      });
    }

    // Tap/click penguin to immediately hop & cycle banter lines
    triggerBtn?.addEventListener('click', () => {
      if (!lines.length) return;
      lineIdx = (lineIdx + 1) % lines.length;
      const badges = ['Hiii!', 'Puch lo!', '20 mins!', 'Bulk ₹1.50!', '100 GSM!', 'Safe PDF!'];
      react(lines[lineIdx], badges[lineIdx % badges.length], false);
    });

    // Quick reaction chips inside speech bubble
    stageEl.querySelectorAll<HTMLButtonElement>('[data-penguin-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const line = chip.dataset.penguinChip || lines[0] || '';
        const scrollSel = chip.dataset.penguinScroll || '';
        const shouldOpenChat = chip.dataset.penguinOpenChat === '1';
        const matchedIdx = lines.indexOf(line);
        if (matchedIdx >= 0) lineIdx = matchedIdx;
        react(line, shouldOpenChat ? 'Puch lo!' : chip.textContent?.trim() || 'Hiii!', false);
        if (shouldOpenChat) {
          setTimeout(openAssistantChat, 180);
        } else if (scrollSel) {
          const target = document.querySelector(scrollSel);
          if (target) {
            setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260);
          }
        }
      });
    });

    // Kick off automatic 5-second rotation on load
    syncAskCta(lines[0] || '');
    resetAutoRotation();
  });

  window.pkPenguinSay = (text, opts = {}) => {
    const fn = stageControllers.get(opts.stage || 'hero');
    if (fn) fn(text, opts.badge || 'Hiii!');
  };

  window.addEventListener('pk:penguin-say', ((ev: CustomEvent) => {
    const d = ev?.detail;
    if (d && d.text) window.pkPenguinSay?.(d.text, { badge: d.badge, stage: d.stage });
  }) as EventListener);

  // Hovering the hero primary Upload CTA makes Pingu cheer you on
  const heroPrimaryCta = root.querySelector<HTMLElement>('[data-hero-primary-cta]');
  let ctaHoveredOnce = false;
  heroPrimaryCta?.addEventListener('pointerenter', () => {
    if (ctaHoveredOnce) return;
    ctaHoveredOnce = true;
    window.pkPenguinSay?.('Chalo! PDF upload karo, abhi Chala desk pe crisp print nikalta hu!', {
      badge: 'Let’s print!',
      stage: 'hero',
    });
  });

  // 3. Interactive 20-Minute Print Journey Track
  const journeyBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-journey-btn]'));
  const journeyPanels = Array.from(root.querySelectorAll<HTMLElement>('[data-journey-panel]'));
  const journeyBar = root.querySelector<HTMLElement>('[data-journey-progress]');
  if (journeyBtns.length && journeyPanels.length) {
    const activateStage = (idx: number) => {
      journeyBtns.forEach((btn, i) => {
        const on = i === idx;
        btn.setAttribute('aria-selected', String(on));
        btn.classList.toggle('bg-[#111315]', on);
        btn.classList.toggle('text-white', on);
        btn.classList.toggle('border-[#111315]', on);
        btn.classList.toggle('bg-white', !on);
        btn.classList.toggle('text-[#111315]', !on);
        btn.classList.toggle('border-[#E3E1DA]', !on);
      });

      journeyPanels.forEach((panel, i) => {
        const on = i === idx;
        panel.classList.toggle('hidden', !on);
        if (on && !prefersReduced) {
          gsap.fromTo(
            panel,
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', overwrite: true }
          );
        }
      });

      if (journeyBar) {
        const pct = (idx + 1) / journeyBtns.length;
        if (prefersReduced) {
          journeyBar.style.transform = `scaleX(${pct})`;
        } else {
          gsap.to(journeyBar, { scaleX: pct, duration: 0.45, ease: 'power3.out' });
        }
      }
    };

    journeyBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => activateStage(i));
    });
    activateStage(0);
  }

  // 4. GSAP MatchMedia Motion Choreography (Desktop / Mobile / Reduced Motion)
  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 900px)',
      isMobile: '(max-width: 899px)',
      reduceMotion: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { isDesktop, reduceMotion } = context.conditions ?? {
        isDesktop: true,
        isMobile: false,
        reduceMotion: false,
      };

      if (reduceMotion) {
        gsap.set(root.querySelectorAll('[data-hero-enter], [data-hero-mascot], [data-reveal-item], [data-penguin-bubble]'), {
          clearProps: 'all',
          opacity: 1,
          y: 0,
          scale: 1,
        });
        return;
      }

      gsap.defaults({ ease: 'power3.out', duration: 0.72 });

      // Top ScrollTrigger Progress Hairline
      const hairline = root.querySelector<HTMLElement>('[data-pk-scroll-hairline]');
      if (hairline) {
        gsap.to(hairline, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.2,
          },
        });
      }

      // Hero Entrance Choreography
      const heroTl = gsap.timeline();
      const heroCopy = root.querySelectorAll('[data-hero-enter]');
      const heroMascot = root.querySelector<HTMLElement>('[data-hero-mascot]');
      const heroBubble = root.querySelector<HTMLElement>('[data-penguin-stage="hero"] [data-penguin-bubble]');
      const heroWave = root.querySelector<HTMLElement>('[data-penguin-stage="hero"] [data-penguin-wave]');

      if (heroCopy.length) {
        heroTl.from(heroCopy, { y: 26, opacity: 0, stagger: 0.08, duration: 0.72, ease: 'power4.out' }, 0.04);
      }
      if (heroMascot) {
        heroTl.from(heroMascot, { y: 30, scale: 0.94, opacity: 0, duration: 0.85, ease: 'back.out(1.4)' }, 0.1);
      }
      if (heroBubble) {
        heroTl.from(heroBubble, { y: 14, scale: 0.9, opacity: 0, duration: 0.55, ease: 'back.out(1.8)' }, 0.38);
      }
      if (heroWave) {
        heroTl
          .fromTo(
            heroWave,
            { autoAlpha: 0, y: 12, scale: 0.6, rotation: -12 },
            { autoAlpha: 1, y: -4, scale: 1.05, rotation: 5, duration: 0.35, ease: 'back.out(2.2)' },
            0.55
          )
          .to(heroWave, { autoAlpha: 0, y: -14, duration: 0.35, ease: 'power2.in' }, 2.1);
      }

      // Gentle Penguin Breathing Idle Float on Hero Mascot
      const heroBody = root.querySelector<HTMLElement>('[data-penguin-stage="hero"] [data-penguin-body]');
      if (heroBody) {
        gsap.to(heroBody, {
          y: -7,
          duration: 2.3,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        });
      }

      // Subtle Cursor-Following Look/Lean Physics on Hero Penguin (desktop fine pointer)
      const heroSection = root.querySelector<HTMLElement>('[data-hero-section]');
      if (isDesktop && heroSection && heroMascot && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const xTo = gsap.quickTo(heroMascot, 'x', { duration: 0.55, ease: 'power3.out' });
        const rotTo = gsap.quickTo(heroMascot, 'rotation', { duration: 0.65, ease: 'power3.out' });

        heroSection.addEventListener('pointermove', (e) => {
          const rect = heroSection.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
          xTo(nx * 14);
          rotTo(nx * 3.5);
        });
        heroSection.addEventListener('pointerleave', () => {
          xTo(0);
          rotTo(0);
        });
      }

      // Delivery Penguin Stride-In ScrollTrigger Parallax
      const deliveryStage = root.querySelector<HTMLElement>('[data-penguin-stage="delivery"] [data-penguin-body]');
      if (deliveryStage) {
        gsap.fromTo(
          deliveryStage,
          { x: isDesktop ? -28 : -10, rotation: -2 },
          {
            x: isDesktop ? 16 : 8,
            rotation: 1.5,
            ease: 'none',
            scrollTrigger: {
              trigger: deliveryStage.closest('section') || deliveryStage,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      }

      // Velocity-Aware Guarantee Marquee with Accessible Pause/Play Toggle
      const tickerTrack = root.querySelector<HTMLElement>('[data-gsap-ticker-track]');
      const tickerPauseBtn = root.querySelector<HTMLButtonElement>('[data-gsap-ticker-pause]');
      if (tickerTrack) {
        const tickerTween = gsap.to(tickerTrack, {
          xPercent: -50,
          duration: 28,
          ease: 'none',
          repeat: -1,
        });
        let userPaused = false;

        tickerPauseBtn?.addEventListener('click', () => {
          userPaused = !userPaused;
          if (userPaused) tickerTween.pause();
          else tickerTween.play();
          tickerPauseBtn.textContent = userPaused ? 'Play' : 'Pause';
          tickerPauseBtn.setAttribute('aria-label', userPaused ? 'Play guarantee ticker' : 'Pause guarantee ticker');
        });

        // Subtle scroll-velocity boost when user scrolls fast
        ScrollTrigger.create({
          onUpdate: (self) => {
            if (userPaused) return;
            const boost = Math.min(2.6, 1 + Math.abs(self.getVelocity()) / 900);
            gsap.to(tickerTween, { timeScale: boost, duration: 0.2, overwrite: true });
            gsap.to(tickerTween, { timeScale: 1, duration: 0.8, delay: 0.22, overwrite: 'auto' });
          },
        });
      }

      // Batched Section Content Reveals (IntersectionObserver-driven so instant jumps/hash links never leave elements hidden)
      const revealItems = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-item]'));
      if (revealItems.length && 'IntersectionObserver' in window) {
        const revealed = new WeakSet<HTMLElement>();
        const revealEl = (el: HTMLElement, delay = 0) => {
          if (revealed.has(el)) return;
          revealed.add(el);
          gsap.fromTo(
            el,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.48, delay, ease: 'power3.out', overwrite: true, clearProps: 'transform' }
          );
        };

        const io = new IntersectionObserver(
          (entries) => {
            let staggerIdx = 0;
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const target = entry.target as HTMLElement;
              io.unobserve(target);
              revealEl(target, Math.min(0.18, staggerIdx * 0.04));
              staggerIdx += 1;
            });
          },
          { rootMargin: '60px 0px -20px 0px', threshold: 0.01 }
        );

        revealItems.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.98) {
            revealed.add(el);
            gsap.set(el, { opacity: 1, y: 0 });
          } else {
            gsap.set(el, { opacity: 0, y: 18 });
            io.observe(el);
          }
        });
      }

      // Magnetic Hover Glide on Primary CTAs (desktop fine pointer)
      if (isDesktop && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        root.querySelectorAll<HTMLElement>('[data-pk-magnetic]').forEach((btn) => {
          const xTo = gsap.quickTo(btn, 'x', { duration: 0.3, ease: 'power3.out' });
          const yTo = gsap.quickTo(btn, 'y', { duration: 0.3, ease: 'power3.out' });

          btn.addEventListener('pointermove', (e) => {
            if (e.buttons > 0) return;
            const rect = btn.getBoundingClientRect();
            const dx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 8;
            const dy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 5;
            xTo(dx);
            yTo(dy);
          });
          btn.addEventListener('pointerleave', () => {
            xTo(0);
            yTo(0);
          });
          btn.addEventListener('pointerdown', () => {
            xTo(0);
            yTo(0);
          });
        });
      }
    }
  );

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPrintKarrDynamics, { once: true });
} else {
  initPrintKarrDynamics();
}
