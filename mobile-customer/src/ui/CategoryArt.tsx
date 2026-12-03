import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

// Bespoke offline vector art replacing external Stitch image placeholders (crisp at 3x DPR, zero broken URLs)
export function LoginHeroIllustration() {
  return (
    <Svg width="100%" height="156" viewBox="0 0 340 156" preserveAspectRatio="xMidYMid slice">
      <Rect x="0" y="0" width="340" height="156" fill="#FFFDF6" />
      {/* Subtle geometric studio grid */}
      <Path d="M0 38 H340 M0 78 H340 M0 118 H340" stroke="#F1EFE9" strokeWidth="1" />
      <Path d="M68 0 V156 M136 0 V156 M204 0 V156 M272 0 V156" stroke="#F1EFE9" strokeWidth="1" />
      {/* Warm yellow studio halo */}
      <Circle cx="170" cy="78" r="56" fill="#FFF4CC" />
      {/* Stacked crisp printed documents */}
      <Rect x="82" y="42" width="66" height="82" rx="10" fill="#FFFFFF" stroke="#E8EBF0" strokeWidth="2" />
      <Rect x="94" y="56" width="38" height="6" rx="3" fill="#1C1C1C" />
      <Rect x="94" y="69" width="42" height="4" rx="2" fill="#D8DCE3" />
      <Rect x="94" y="79" width="34" height="4" rx="2" fill="#D8DCE3" />
      <Rect x="94" y="92" width="42" height="18" rx="4" fill="#E8F5E9" />
      <Path d="M106 101 L112 106 L124 96" stroke="#0C831F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Color photo sheet overlay */}
      <Rect x="166" y="34" width="88" height="88" rx="12" fill="#1C1C1C" />
      <Rect x="176" y="44" width="30" height="30" rx="6" fill="#F8CB46" />
      <Rect x="214" y="44" width="30" height="30" rx="6" fill="#0C831F" />
      <Rect x="176" y="82" width="68" height="10" rx="5" fill="#2E3238" />
      <Rect x="176" y="98" width="46" height="8" rx="4" fill="#F8CB46" />
      {/* Speed line */}
      <Path d="M44 128 H296" stroke="#0C831F" strokeWidth="2.5" strokeDasharray="8 6" strokeLinecap="round" />
      <Circle cx="44" cy="128" r="5" fill="#0C831F" />
      <Circle cx="296" cy="128" r="6" fill="#F8CB46" stroke="#1C1C1C" strokeWidth="2" />
    </Svg>
  );
}

export function CategoryArtwork({ kind }: { kind: 'documents' | 'passport' | 'mixed' | 'id_card' }) {
  if (kind === 'documents') {
    return (
      <Svg width="100%" height="92" viewBox="0 0 180 92" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="180" height="92" fill="#F2F7F4" />
        <Rect x="54" y="14" width="62" height="72" rx="8" fill="#E2ECE6" />
        <Rect x="64" y="10" width="62" height="72" rx="8" fill="#FFFFFF" stroke="#D8E5DD" strokeWidth="1.5" />
        <Rect x="74" y="24" width="34" height="5" rx="2.5" fill="#1C1C1C" />
        <Rect x="74" y="35" width="42" height="4" rx="2" fill="#C9D3CE" />
        <Rect x="74" y="44" width="36" height="4" rx="2" fill="#C9D3CE" />
        <Rect x="74" y="56" width="42" height="14" rx="4" fill="#E8F5E9" />
        <Circle cx="126" cy="22" r="10" fill="#0C831F" />
        <Path d="M122 22 L125 25 L131 19" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    );
  }

  if (kind === 'passport') {
    return (
      <Svg width="100%" height="92" viewBox="0 0 180 92" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="180" height="92" fill="#FFF9E6" />
        {[0, 1, 2].map((col) =>
          [0, 1].map((row) => (
            <React.Fragment key={`${col}-${row}`}>
              <Rect
                x={38 + col * 36}
                y={12 + row * 36}
                width="30"
                height="30"
                rx="5"
                fill="#FFFFFF"
                stroke="#F0D88A"
                strokeWidth="1.5"
              />
              <Circle cx={53 + col * 36} cy={23 + row * 36} r="5" fill="#1C1C1C" />
              <Path
                d={`M${45 + col * 36} ${37 + row * 36} C${45 + col * 36} ${31 + row * 36}, ${61 + col * 36} ${31 + row * 36}, ${61 + col * 36} ${37 + row * 36}`}
                fill="#F8CB46"
              />
            </React.Fragment>
          ))
        )}
      </Svg>
    );
  }

  if (kind === 'mixed') {
    return (
      <Svg width="100%" height="92" viewBox="0 0 180 92" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="180" height="92" fill="#F3F5FA" />
        {/* B&W sheet */}
        <Rect x="34" y="14" width="54" height="66" rx="8" fill="#FFFFFF" stroke="#D8DCE3" strokeWidth="1.5" />
        <Rect x="43" y="26" width="32" height="5" rx="2.5" fill="#1C1C1C" />
        <Rect x="43" y="37" width="36" height="4" rx="2" fill="#B8BDC4" />
        <Rect x="43" y="46" width="28" height="4" rx="2" fill="#B8BDC4" />
        <Rect x="43" y="58" width="24" height="10" rx="4" fill="#EFF2F7" />
        {/* Color sheet */}
        <Rect x="94" y="14" width="54" height="66" rx="8" fill="#1C1C1C" />
        <Rect x="103" y="24" width="36" height="22" rx="5" fill="#F8CB46" />
        <Circle cx="115" cy="35" r="5" fill="#0C831F" />
        <Rect x="103" y="52" width="36" height="5" rx="2.5" fill="#FFFFFF" />
        <Rect x="103" y="62" width="24" height="5" rx="2.5" fill="#0C831F" />
      </Svg>
    );
  }

  return (
    <Svg width="100%" height="92" viewBox="0 0 180 92" preserveAspectRatio="xMidYMid slice">
      <Rect x="0" y="0" width="180" height="92" fill="#EFF4F0" />
      <Rect x="34" y="16" width="112" height="62" rx="10" fill="#FFFFFF" stroke="#CFE2D4" strokeWidth="1.5" />
      <Rect x="44" y="26" width="26" height="30" rx="5" fill="#E8F5E9" />
      <Circle cx="57" cy="36" r="5" fill="#0C831F" />
      <Rect x="78" y="28" width="56" height="6" rx="3" fill="#1C1C1C" />
      <Rect x="78" y="40" width="44" height="4" rx="2" fill="#CBD5CE" />
      <Rect x="78" y="49" width="34" height="4" rx="2" fill="#CBD5CE" />
      <Line x1="44" y1="65" x2="136" y2="65" stroke="#F8CB46" strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

export function NeighborhoodMapArtwork() {
  return (
    <Svg width="100%" height="210" viewBox="0 0 360 210" preserveAspectRatio="xMidYMid slice">
      <Rect x="0" y="0" width="360" height="210" fill="#EDF2F8" />
      {/* Subtle park blocks */}
      <Rect x="18" y="22" width="66" height="48" rx="10" fill="#E0F0E4" />
      <Rect x="256" y="124" width="84" height="62" rx="10" fill="#E0F0E4" />
      {/* Roads */}
      <Path d="M0 48 H360 M0 112 H360 M0 168 H360" stroke="#D9E1EC" strokeWidth="10" />
      <Path d="M96 0 V210 M214 0 V210 M310 0 V210" stroke="#D9E1EC" strokeWidth="10" />
      <Path d="M0 48 H360 M0 112 H360 M96 0 V210 M214 0 V210" stroke="#FFFFFF" strokeWidth="3" />
      {/* Live Route Path */}
      <Path
        d="M 86 58 L 96 112 L 214 112 L 214 156 L 282 156"
        stroke="#0C831F"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="9 6"
        fill="none"
      />
      {/* Hub Pin */}
      <Circle cx="86" cy="58" r="13" fill="#1C1C1C" opacity={0.14} />
      <Circle cx="86" cy="58" r="7" fill="#1C1C1C" />
      {/* Moving Rider Dot */}
      <Circle cx="182" cy="112" r="14" fill="#F8CB46" opacity={0.35} />
      <Circle cx="182" cy="112" r="8" fill="#F8CB46" stroke="#1C1C1C" strokeWidth="2.2" />
      {/* Home Pin */}
      <Circle cx="282" cy="156" r="13" fill="#0C831F" opacity={0.2} />
      <Circle cx="282" cy="156" r="7" fill="#0C831F" />
    </Svg>
  );
}
