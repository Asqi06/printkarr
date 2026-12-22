import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone: () => void;
  /** Keep looping indefinitely when previewing with ?splash=loop */
  loopForever?: boolean;
}

/**
 * Blinkit-inspired modern minimal launch splash:
 * A swimming-goggled, sneaker-wearing PrintKarr penguin with a sidebag full of
 * printouts & stationery rides a cobalt scooter seamlessly from an Indian night
 * city into a bright Indian day city, then smoothly reveals the Home screen.
 */
export function SplashScreen({ onDone, loopForever = false }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  const dismissNow = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onDone, 360);
  };

  useEffect(() => {
    if (loopForever) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdMs = reduced ? 650 : 3200;
    const exitTimer = window.setTimeout(() => setExiting(true), holdMs);
    const doneTimer = window.setTimeout(onDone, holdMs + 370);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [loopForever, onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PrintKarr loading"
      onClick={loopForever ? undefined : dismissNow}
      className={`pk-splash-overlay ${exiting ? 'pk-splash-overlay--exit' : ''}`}
      style={{
        position: 'fixed',
        inset: 0,
        left: '50%',
        transform: exiting ? 'translateX(-50%) scale(1.035) translateY(-10px)' : 'translateX(-50%)',
        width: '100%',
        maxWidth: 'var(--pk-max-width)',
        zIndex: 100,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0C1436',
        userSelect: 'none',
        cursor: loopForever ? 'default' : 'pointer',
      }}
    >
      {/* ============================================================
          STACKED COMPOSITED SKY LAYERS (Night -> Golden Dawn -> Day)
          Strictly opacity-animated on GPU compositor.
         ============================================================ */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #09102E 0%, #14225E 56%, #1D3587 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pk-splash-layer-dawn"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #2B246D 0%, #C25E44 52%, #FDCC14 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pk-splash-layer-day"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #DCE8FF 0%, #EFF4FF 48%, #FAF8FF 100%)',
        }}
      />

      {/* ============================================================
          TOP MINIMAL BRAND LOCKUP (Night White + Day Ink Crossfade)
         ============================================================ */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          padding: 'calc(38px + env(safe-area-inset-top, 0px)) 24px 0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        {/* Minimal Folded-Corner Print Mark */}
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: '#0037B0',
            border: '2px solid rgba(255,255,255,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px rgba(0, 38, 130, 0.34)',
            marginBottom: 14,
          }}
        >
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M5 4.5C5 3.67 5.67 3 6.5 3H17L23 9V23.5C23 24.33 22.33 25 21.5 25H6.5C5.67 25 5 24.33 5 23.5V4.5Z" fill="#FFFFFF" />
            <path d="M17 3L23 9H18.5C17.67 9 17 8.33 17 7.5V3Z" fill="#FDCC14" />
            <rect x="8.5" y="13" width="11" height="2.4" rx="1.2" fill="#0037B0" />
            <rect x="8.5" y="17.8" width="7.5" height="2.4" rx="1.2" fill="#1D4ED8" opacity="0.65" />
          </svg>
        </div>

        {/* Stacked Wordmark for silky Night -> Day contrast flip */}
        <div style={{ position: 'relative', width: '100%', minHeight: 62 }}>
          {/* Night / Dawn bright white text */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 34,
                lineHeight: '38px',
                letterSpacing: '-0.5px',
                color: '#FFFFFF',
              }}
            >
              PrintKarr
            </span>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 500,
                color: 'rgba(255, 255, 255, 0.86)',
                letterSpacing: '0.1px',
              }}
            >
              Night &amp; day doorstep prints · Vapi &amp; Daman
            </span>
          </div>

          {/* Day dark ink overlay (crossfades cleanly with day sky) */}
          <div
            aria-hidden="true"
            className="pk-splash-layer-day"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 34,
                lineHeight: '38px',
                letterSpacing: '-0.5px',
                color: '#1A1B23',
              }}
            >
              PrintKarr
            </span>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                fontWeight: 600,
                color: '#0037B0',
                letterSpacing: '0.1px',
              }}
            >
              Night &amp; day doorstep prints · Vapi &amp; Daman
            </span>
          </div>
        </div>
      </header>

      {/* ============================================================
          MAIN PANORAMIC INDIAN CITY + PENGUIN SCOOTER STAGE
         ============================================================ */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          zIndex: 5,
          width: '100%',
          height: 360,
          overflow: 'hidden',
          marginTop: 'auto',
          marginBottom: 0,
          flexShrink: 0,
        }}
      >
        <svg
          viewBox="0 0 360 330"
          preserveAspectRatio="xMidYMax slice"
          style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="pk-headlight" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#FDCC14" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="pk-lamp-glow" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#FDCC14" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FDCC14" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="pk-goggle-lens" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>

          {/* ---- CELESTIAL LAYER: Stars & Crescent Moon (Night) ---- */}
          <g className="pk-splash-night-el">
            <circle cx="44" cy="46" r="1.8" fill="#FFFFFF" className="pk-splash-star" />
            <circle cx="96" cy="28" r="1.4" fill="#FFF7D6" className="pk-splash-star" style={{ animationDelay: '0.4s' }} />
            <circle cx="158" cy="52" r="1.6" fill="#FFFFFF" className="pk-splash-star" style={{ animationDelay: '0.8s' }} />
            <circle cx="218" cy="30" r="1.5" fill="#FFF7D6" className="pk-splash-star" style={{ animationDelay: '0.2s' }} />
            <circle cx="318" cy="44" r="1.8" fill="#FFFFFF" className="pk-splash-star" style={{ animationDelay: '1.1s' }} />
            <circle cx="272" cy="68" r="1.3" fill="#FFFFFF" className="pk-splash-star" style={{ animationDelay: '0.6s' }} />
          </g>

          {/* Crescent Moon arcing down as morning approaches */}
          <g className="pk-splash-moon">
            <circle cx="286" cy="54" r="18" fill="#FFF7D6" />
            <circle cx="294" cy="48" r="15" fill="#111C4E" />
          </g>

          {/* Warm Highlighter Sun + Minimal Day Clouds rising into morning */}
          <g className="pk-splash-sun">
            <circle cx="286" cy="58" r="24" fill="#FDCC14" opacity="0.24" />
            <circle cx="286" cy="58" r="16" fill="#FDCC14" />
          </g>
          <g className="pk-splash-layer-day">
            <g className="pk-splash-skyline-far" style={{ animationDuration: '12s' }}>
              {[0, 360].map((ox) => (
                <g key={ox} transform={`translate(${ox}, 0)`} fill="#FFFFFF" opacity="0.9">
                  <rect x="34" y="54" width="52" height="16" rx="8" />
                  <circle cx="52" cy="52" r="11" />
                  <circle cx="68" cy="54" r="8" />
                  <rect x="196" y="34" width="44" height="13" rx="6.5" />
                  <circle cx="212" cy="33" r="9" />
                </g>
              ))}
            </g>
          </g>

          {/* ---- FAR PARALLAX INDIAN SKYLINE (Seamless 2x 360px loop) ---- */}
          <g className="pk-splash-skyline-far">
            {[0, 360].map((ox) => (
              <g key={ox} transform={`translate(${ox}, 0)`}>
                {/* Night silhouettes + warm glowing windows */}
                <g fill="#1B2A6B">
                  {/* Apartment block with rooftop water tank (classic Indian city) */}
                  <rect x="8" y="138" width="44" height="114" rx="3" />
                  <rect x="20" y="128" width="16" height="10" rx="2" />
                  <rect x="23" y="124" width="10" height="4" rx="1" />

                  {/* Heritage Indian dome + spire silhouette */}
                  <rect x="64" y="164" width="56" height="88" rx="3" />
                  <path d="M74 164 Q92 132 110 164 Z" />
                  <rect x="90.5" y="136" width="3" height="10" rx="1.5" />
                  <rect x="68" y="152" width="8" height="12" rx="2" />
                  <rect x="108" y="152" width="8" height="12" rx="2" />

                  {/* Tall modern Vapi/city tower */}
                  <rect x="132" y="114" width="46" height="138" rx="4" />
                  <rect x="148" y="102" width="14" height="12" rx="2" />

                  {/* Temple shikhar / stepped silhouette */}
                  <rect x="192" y="166" width="48" height="86" rx="2" />
                  <polygon points="216,136 198,166 234,166" />
                  <circle cx="216" cy="133" r="3" />

                  {/* Commercial mid-rise + water tower */}
                  <rect x="252" y="132" width="52" height="120" rx="3" />
                  <rect x="314" y="154" width="38" height="98" rx="3" />
                </g>

                {/* Day sky-tinted silhouettes crossfade over night buildings */}
                <g className="pk-splash-layer-day" fill="#B9CBF5">
                  <rect x="8" y="138" width="44" height="114" rx="3" />
                  <rect x="20" y="128" width="16" height="10" rx="2" />
                  <rect x="23" y="124" width="10" height="4" rx="1" />
                  <rect x="64" y="164" width="56" height="88" rx="3" />
                  <path d="M74 164 Q92 132 110 164 Z" />
                  <rect x="90.5" y="136" width="3" height="10" rx="1.5" />
                  <rect x="68" y="152" width="8" height="12" rx="2" />
                  <rect x="108" y="152" width="8" height="12" rx="2" />
                  <rect x="132" y="114" width="46" height="138" rx="4" />
                  <rect x="148" y="102" width="14" height="12" rx="2" />
                  <rect x="192" y="166" width="48" height="86" rx="2" />
                  <polygon points="216,136 198,166 234,166" />
                  <circle cx="216" cy="133" r="3" />
                  <rect x="252" y="132" width="52" height="120" rx="3" />
                  <rect x="314" y="154" width="38" height="98" rx="3" />
                </g>

                {/* Lit amber windows visible at Night */}
                <g className="pk-splash-night-el" fill="#FDCC14" opacity="0.88">
                  <rect x="16" y="150" width="7" height="9" rx="1.5" />
                  <rect x="31" y="150" width="7" height="9" rx="1.5" />
                  <rect x="16" y="168" width="7" height="9" rx="1.5" />
                  <rect x="141" y="126" width="8" height="10" rx="1.5" />
                  <rect x="157" y="126" width="8" height="10" rx="1.5" />
                  <rect x="141" y="144" width="8" height="10" rx="1.5" />
                  <rect x="157" y="162" width="8" height="10" rx="1.5" />
                  <rect x="262" y="146" width="8" height="9" rx="1.5" />
                  <rect x="278" y="146" width="8" height="9" rx="1.5" />
                  <rect x="262" y="164" width="8" height="9" rx="1.5" />
                  <rect x="324" y="166" width="7" height="9" rx="1.5" />
                </g>
              </g>
            ))}
          </g>

          {/* ---- MID PARALLAX INDIAN STREET SCENE (Shops, Trees, Lamps) ---- */}
          <g className="pk-splash-skyline-mid">
            {[0, 360].map((ox) => (
              <g key={ox} transform={`translate(${ox}, 0)`}>
                {/* Minimal Indian shopfront with striped awning */}
                <rect x="22" y="198" width="74" height="54" rx="5" fill="#233787" />
                <rect x="22" y="198" width="74" height="54" rx="5" fill="#FFFFFF" className="pk-splash-layer-day" />
                <rect x="22" y="198" width="74" height="54" rx="5" fill="none" stroke="#C4C5D7" strokeWidth="1.2" className="pk-splash-layer-day" />
                {/* Striped PrintKarr / Kirana awning */}
                <path d="M18 198 H100 L96 211 H22 Z" fill="#0037B0" />
                <rect x="32" y="198" width="12" height="13" fill="#FDCC14" />
                <rect x="56" y="198" width="12" height="13" fill="#FDCC14" />
                <rect x="80" y="198" width="12" height="13" fill="#FDCC14" />
                {/* Warm shop window */}
                <rect x="32" y="218" width="32" height="22" rx="3" fill="#FFF7D6" opacity="0.92" />
                <rect x="70" y="218" width="18" height="34" rx="2" fill="#1D4ED8" opacity="0.45" />

                {/* Neem / Street Tree 1 */}
                <rect x="131" y="218" width="6" height="34" rx="2" fill="#475569" />
                <circle cx="134" cy="204" r="20" fill="#15803D" />
                <circle cx="144" cy="210" r="14" fill="#16A34A" />

                {/* Iconic Indian curved Street Lamp 1 */}
                <path d="M188 252 V176 Q188 168 198 168 H206" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="206" cy="170" rx="5" ry="2.5" fill="#FDCC14" />
                <polygon points="200,172 212,172 232,252 180,252" fill="url(#pk-lamp-glow)" className="pk-splash-night-el" />

                {/* Second Cozy Bakery / Stationery Kiosk */}
                <rect x="232" y="206" width="62" height="46" rx="5" fill="#1E2F76" />
                <rect x="232" y="206" width="62" height="46" rx="5" fill="#F3F2FE" className="pk-splash-layer-day" />
                <rect x="232" y="206" width="62" height="46" rx="5" fill="none" stroke="#C4C5D7" strokeWidth="1.2" className="pk-splash-layer-day" />
                <rect x="229" y="202" width="68" height="10" rx="3" fill="#FDCC14" />
                <rect x="242" y="220" width="42" height="18" rx="3" fill="#FFF7D6" opacity="0.88" />

                {/* Palm / Tree 2 */}
                <rect x="326" y="214" width="6" height="38" rx="2" fill="#475569" />
                <circle cx="329" cy="198" r="18" fill="#15803D" />
                <circle cx="318" cy="206" r="12" fill="#16A34A" />
              </g>
            ))}
          </g>

          {/* ---- ASPHALT ROAD & FAST LOOPING LANE MARKERS ---- */}
          <rect x="0" y="250" width="360" height="80" fill="#1A1B23" />
          <rect x="0" y="250" width="360" height="5" fill="#334155" />
          <g className="pk-splash-road-track">
            {[0, 360].map((ox) => (
              <g key={ox} transform={`translate(${ox}, 0)`} fill="#FFFFFF" opacity="0.72">
                <rect x="14" y="284" width="38" height="4.5" rx="2.25" />
                <rect x="86" y="284" width="38" height="4.5" rx="2.25" />
                <rect x="158" y="284" width="38" height="4.5" rx="2.25" />
                <rect x="230" y="284" width="38" height="4.5" rx="2.25" />
                <rect x="302" y="284" width="38" height="4.5" rx="2.25" />
              </g>
            ))}
          </g>

          {/* Crisp wind speed lines */}
          <g stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55">
            <line x1="250" y1="184" x2="294" y2="184" className="pk-splash-speed-1" />
            <line x1="276" y1="214" x2="312" y2="214" className="pk-splash-speed-2" />
          </g>

          {/* Ground shadow beneath scooter */}
          <ellipse cx="176" cy="283" rx="68" ry="8" fill="#090D1A" opacity="0.52" />

          {/* ============================================================
              HERO CHARACTER: PENGUIN IN SWIMMING GOGGLES & SNEAKERS
              WITH PRINTOUT + STATIONERY SIDEBAG ON COBALT SCOOTER
             ============================================================ */}
          <g transform="translate(86, 132)">
            {/* Exhaust / speed puffs behind rear wheel */}
            <circle cx="20" cy="134" r="6" fill="#E2E8F0" className="pk-splash-puff-1" />
            <circle cx="14" cy="130" r="4.5" fill="#FFF7D6" className="pk-splash-puff-2" />

            {/* Entire scooter + penguin bounces subtly on suspension */}
            <g className="pk-splash-scooter-rig">
              {/* Warm Headlight Cone (shines during Night, fades in Day!) */}
              <polygon
                points="158,86 276,58 276,138 158,104"
                fill="url(#pk-headlight)"
                className="pk-splash-night-el"
              />

              {/* ---- REAR WHEEL (Spinning) ---- */}
              <g transform="translate(42, 134)">
                <g className="pk-splash-wheel">
                  <circle cx="0" cy="0" r="18" fill="#11131B" stroke="#475569" strokeWidth="3" />
                  <circle cx="0" cy="0" r="9.5" fill="#F8FAFC" />
                  <line x1="-8" y1="0" x2="8" y2="0" stroke="#0037B0" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="0" y1="-8" x2="0" y2="8" stroke="#0037B0" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="3" fill="#FDCC14" />
                </g>
              </g>

              {/* ---- FRONT WHEEL (Spinning) ---- */}
              <g transform="translate(148, 134)">
                <g className="pk-splash-wheel">
                  <circle cx="0" cy="0" r="18" fill="#11131B" stroke="#475569" strokeWidth="3" />
                  <circle cx="0" cy="0" r="9.5" fill="#F8FAFC" />
                  <line x1="-8" y1="0" x2="8" y2="0" stroke="#0037B0" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="0" y1="-8" x2="0" y2="8" stroke="#0037B0" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="3" fill="#FDCC14" />
                </g>
              </g>

              {/* ---- SCOOTER CHASSIS (Modern Cobalt + Highlighter Yellow) ---- */}
              {/* Rear curved body fender */}
              <path
                d="M22 128 C20 100 38 92 66 94 L94 114 L126 114 L136 82 L152 82 L144 128 Z"
                fill="#0037B0"
              />
              {/* Sleek white side accent stripe */}
              <path d="M30 112 C42 104 62 104 80 114" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
              {/* Front leg shield */}
              <path d="M128 126 L138 74 C140 66 150 66 153 74 L162 114 L138 126 Z" fill="#1D4ED8" />
              {/* Front yellow mudguard */}
              <path d="M134 118 Q152 108 168 124 L158 126 Q148 118 136 124 Z" fill="#FDCC14" />
              {/* Seat */}
              <path d="M46 93 Q72 86 95 94 L90 103 L48 101 Z" fill="#1A1B23" />
              {/* Tail light */}
              <rect x="20" y="106" width="5" height="10" rx="2.5" fill="#EF4444" />
              {/* Handlebar stem & headlight pod */}
              <rect x="134" y="64" width="12" height="14" rx="5" fill="#0037B0" />
              <ellipse cx="154" cy="74" rx="6" ry="7.5" fill="#FDCC14" stroke="#FFFFFF" strokeWidth="1.5" />
              {/* Handlebar grip */}
              <path d="M122 68 L142 68" stroke="#1A1B23" strokeWidth="5.5" strokeLinecap="round" />
              {/* Footboard */}
              <rect x="88" y="122" width="44" height="6" rx="3" fill="#0F172A" />

              {/* ---- PENGUIN'S SNEAKERS / SHOES ON FOOTBOARD ---- */}
              {/* Back shoe */}
              <g transform="translate(95, 111)">
                <path d="M0 9 C0 3 6 0 13 1 L22 5 C24 6 24 11 21 11 H2 C0 11 0 10 0 9 Z" fill="#0037B0" />
                <rect x="0" y="9.5" width="23" height="3.2" rx="1.6" fill="#FFFFFF" />
                <line x1="9" y1="3" x2="14" y2="5.5" stroke="#FDCC14" strokeWidth="1.6" strokeLinecap="round" />
              </g>
              {/* Front shoe (clearly prominent!) */}
              <g transform="translate(103, 113)">
                <path d="M0 9 C0 3 7 0 14 1 L24 5.5 C26.5 6.5 26 11 23 11 H2 C0 11 0 10 0 9 Z" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1" />
                <rect x="0" y="9.5" width="25" height="3.5" rx="1.75" fill="#FFFFFF" />
                <path d="M19 6 L24 8.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="9" y1="2.8" x2="14.5" y2="5.2" stroke="#FDCC14" strokeWidth="1.8" strokeLinecap="round" />
              </g>

              {/* ---- PENGUIN BODY ---- */}
              {/* Cute rounded charcoal penguin torso */}
              <path
                d="M72 95 C64 78 66 52 80 42 C96 32 114 44 116 66 C118 86 108 104 94 106 C82 107 75 102 72 95 Z"
                fill="#1A1B23"
              />
              {/* Crisp white penguin belly */}
              <path
                d="M90 54 C104 54 112 66 112 82 C112 94 104 103 94 103 C86 103 83 94 84 80 C84 65 86 54 90 54 Z"
                fill="#FFFFFF"
              />
              {/* Back flipper holding handlebar */}
              <path
                d="M104 62 Q118 64 128 67"
                fill="none"
                stroke="#1A1B23"
                strokeWidth="9"
                strokeLinecap="round"
              />

              {/* ---- PENGUIN HEAD ---- */}
              <circle cx="98" cy="36" r="22" fill="#1A1B23" />
              {/* White cheek patch */}
              <path d="M98 22 C112 22 120 31 119 42 C117 50 108 55 98 54 C94 48 94 30 98 22 Z" fill="#FFFFFF" />
              {/* Happy orange penguin beak */}
              <path d="M116 36 L131 40.5 L116 45.5 Q113 41 116 36 Z" fill="#F97316" />
              <path d="M117 40.5 L126 41" stroke="#EA580C" strokeWidth="1.2" strokeLinecap="round" />
              {/* Little rosy cheek dot */}
              <circle cx="110" cy="45" r="2.6" fill="#FDA4AF" opacity="0.85" />

              {/* ---- SWIMMING GOGGLES (Signature Detail!) ---- */}
              {/* Elastic goggle strap wrapping around head */}
              <path d="M76 34 Q86 35 97 34" stroke="#FDCC14" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              <rect x="75" y="31" width="6" height="6" rx="2" fill="#0037B0" />
              {/* Goggle bridge & dual rounded swimming goggle frames */}
              <rect x="95" y="25" width="15" height="13" rx="6.5" fill="url(#pk-goggle-lens)" stroke="#0037B0" strokeWidth="2.6" />
              <rect x="109" y="25.5" width="12" height="12" rx="6" fill="url(#pk-goggle-lens)" stroke="#0037B0" strokeWidth="2.6" />
              {/* Glossy white lens reflection */}
              <line x1="99" y1="33" x2="104" y2="28" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
              <line x1="113" y1="33" x2="117" y2="28.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
              {/* Cute bright eye pupils visible right behind swimming goggles */}
              <circle cx="104.5" cy="31.5" r="2" fill="#0F172A" />
              <circle cx="116" cy="31.5" r="1.8" fill="#0F172A" />

              {/* ---- CROSSBODY STRAP & SIDEBAG WITH PRINTOUTS & STATIONERY ---- */}
              {/* Yellow diagonal messenger strap across penguin chest */}
              <path d="M98 54 L66 86" stroke="#FDCC14" strokeWidth="5" strokeLinecap="round" />

              {/* Sidebag bobbing gently with printouts & stationery sticking out! */}
              <g className="pk-splash-bag">
                {/* Peeking Printout A4 Sheets */}
                <g transform="translate(46, 56) rotate(-14)">
                  <rect x="0" y="0" width="20" height="26" rx="2" fill="#FFFFFF" stroke="#C4C5D7" strokeWidth="1.2" />
                  <line x1="4" y1="6" x2="15" y2="6" stroke="#0037B0" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="4" y1="11" x2="16" y2="11" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="4" y1="16" x2="12" y2="16" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
                </g>
                {/* Second printout sheet / spiral notebook edge */}
                <g transform="translate(56, 58) rotate(8)">
                  <rect x="0" y="0" width="18" height="24" rx="2" fill="#F3F2FE" stroke="#0037B0" strokeWidth="1.2" />
                  <line x1="4" y1="6" x2="13" y2="6" stroke="#1D4ED8" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="4" y1="11" x2="14" y2="11" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
                </g>
                {/* Yellow pencil + Cobalt pen + Ruler sticking out of sidebag */}
                <g transform="translate(40, 62) rotate(-26)">
                  {/* Yellow wooden pencil */}
                  <rect x="0" y="4" width="4.5" height="20" rx="1" fill="#FDCC14" stroke="#B45309" strokeWidth="0.6" />
                  <polygon points="0,4 4.5,4 2.25,0" fill="#FDE68A" />
                  <polygon points="1.4,1.6 3.1,1.6 2.25,0" fill="#1A1B23" />
                </g>
                <g transform="translate(71, 61) rotate(22)">
                  {/* Red/Coral Highlighter Pen */}
                  <rect x="0" y="2" width="4.5" height="19" rx="2" fill="#EF4444" />
                  <rect x="0" y="2" width="4.5" height="5" rx="1.5" fill="#1A1B23" />
                </g>
                <g transform="translate(65, 57) rotate(14)">
                  {/* Crisp Mint Ruler */}
                  <rect x="0" y="0" width="5" height="22" rx="1" fill="#34D399" />
                  <line x1="0" y1="5" x2="2.5" y2="5" stroke="#065F46" strokeWidth="0.9" />
                  <line x1="0" y1="9" x2="2.5" y2="9" stroke="#065F46" strokeWidth="0.9" />
                  <line x1="0" y1="13" x2="2.5" y2="13" stroke="#065F46" strokeWidth="0.9" />
                </g>

                {/* Sidebag Body (Cobalt Canvas Messenger Bag with Yellow Buckle) */}
                <rect x="44" y="75" width="34" height="26" rx="7" fill="#0037B0" stroke="#FFFFFF" strokeWidth="1.5" />
                {/* Bag flap accent */}
                <path d="M44 82 Q61 90 78 82" fill="none" stroke="#FDCC14" strokeWidth="2.4" strokeLinecap="round" />
                {/* Mini folded-corner PrintKarr tag on sidebag */}
                <rect x="57" y="84" width="8" height="10" rx="1.5" fill="#FFFFFF" />
                <path d="M61 84 L65 84 L65 88 Z" fill="#FDCC14" />
              </g>

              {/* Front flipper resting confidently on handlebar */}
              <path
                d="M92 67 Q108 70 123 68"
                fill="none"
                stroke="#1A1B23"
                strokeWidth="9"
                strokeLinecap="round"
              />
            </g>
          </g>
        </svg>
      </div>

      {/* ============================================================
          BOTTOM LOADING BAR + SUBTLE SKIP AFFORDANCE
         ============================================================ */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '6px 28px calc(32px + env(safe-area-inset-bottom, 0px))',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          background: '#1A1B23',
          marginTop: -1,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 210,
            height: 5,
            borderRadius: 9999,
            background: 'rgba(255, 255, 255, 0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            className="pk-splash-progress-fill"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 9999,
              background: '#FDCC14',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: 210 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255, 255, 255, 0.78)' }}>
            Rolling out fresh prints…
          </span>
          {!loopForever && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissNow();
              }}
              style={{
                border: 0,
                background: 'transparent',
                color: '#FDCC14',
                fontSize: 12,
                fontWeight: 600,
                padding: '2px 0',
              }}
            >
              Skip
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
