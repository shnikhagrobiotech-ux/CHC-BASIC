import React from "react";

export function IllustrationLayeredCards() {
  return (
    <svg viewBox="0 0 180 96" className="w-full max-w-[164px] h-auto" aria-hidden="true">
      <rect
        x="18"
        y="12"
        width="116"
        height="68"
        rx="10"
        transform="rotate(-4 76 46)"
        fill="#ECEFF4"
        stroke="rgba(17,24,39,0.12)"
        strokeWidth="1.2"
      />
      <rect
        x="38"
        y="16"
        width="124"
        height="70"
        rx="10"
        fill="#11141C"
        stroke="rgba(17,24,39,0.18)"
        strokeWidth="1.2"
      />
      <rect x="50" y="34" width="22" height="15" rx="3" fill="#CBD5E1" />
      <rect x="50" y="62" width="52" height="4" rx="2" fill="rgba(238,240,245,0.45)" />
      <circle cx="138" cy="34" r="8" fill="#0968D5" opacity="0.85" />
    </svg>
  );
}

export function IllustrationRepaymentChart() {
  return (
    <svg viewBox="0 0 160 88" className="w-full max-w-[152px] h-auto" aria-hidden="true">
      {[
        { x: 14, h: 26, fill: "#CBD5E1" },
        { x: 38, h: 36, fill: "#CBD5E1" },
        { x: 62, h: 48, fill: "#94A3B8" },
        { x: 86, h: 40, fill: "#CBD5E1" },
        { x: 110, h: 60, fill: "#0968D5" },
      ].map((b) => (
        <rect key={b.x} x={b.x} y={76 - b.h} width="16" height={b.h} rx="4" fill={b.fill} />
      ))}
      <path
        d="M 18 46 L 46 34 L 70 22 L 94 28 L 118 12"
        fill="none"
        stroke="#111827"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="118" cy="12" r="3.5" fill="#0968D5" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}

export function IllustrationScoreDial() {
  return (
    <svg viewBox="0 0 140 84" className="w-full max-w-[128px] h-auto" aria-hidden="true">
      <path
        d="M 18 70 A 52 52 0 0 1 122 70"
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M 18 70 A 52 52 0 0 1 114 44"
        fill="none"
        stroke="#0968D5"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle cx="114" cy="44" r="4" fill="#111827" />
      <text x="70" y="62" textAnchor="middle" fill="#111827" fontSize="18" fontWeight="500">
        300–900
      </text>
    </svg>
  );
}

export function IllustrationCreditDocument() {
  return (
    <svg viewBox="0 0 120 84" className="w-28 h-auto" aria-hidden="true">
      <rect
        x="20"
        y="8"
        width="68"
        height="70"
        rx="8"
        fill="#FFFFFF"
        stroke="rgba(17,24,39,0.14)"
        strokeWidth="1.2"
      />
      <rect x="31" y="21" width="32" height="5" rx="2.5" fill="#0968D5" />
      <rect x="31" y="34" width="46" height="4" rx="2" fill="#CBD5E1" />
      <rect x="31" y="45" width="38" height="4" rx="2" fill="#CBD5E1" />
      <rect x="31" y="56" width="28" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="88" cy="58" r="13" fill="#16A34A" />
      <path
        d="M 82 58 L 86.5 62.5 L 94.5 53.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IllustrationPropertyHome() {
  return (
    <svg viewBox="0 0 120 84" className="w-28 h-auto" aria-hidden="true">
      <path
        d="M 22 44 L 60 14 L 98 44"
        fill="none"
        stroke="#111827"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="30"
        y="40"
        width="60"
        height="34"
        rx="5"
        fill="#F5F7FA"
        stroke="rgba(17,24,39,0.14)"
        strokeWidth="1.2"
      />
      <rect x="52" y="52" width="16" height="22" rx="2" fill="#0968D5" />
    </svg>
  );
}

export function IllustrationBusinessFinance() {
  return (
    <svg viewBox="0 0 120 84" className="w-28 h-auto" aria-hidden="true">
      <rect
        x="16"
        y="24"
        width="88"
        height="50"
        rx="8"
        fill="#FFFFFF"
        stroke="rgba(17,24,39,0.12)"
        strokeWidth="1.2"
      />
      <rect x="28" y="48" width="12" height="18" rx="2" fill="#CBD5E1" />
      <rect x="46" y="39" width="12" height="27" rx="2" fill="#94A3B8" />
      <rect x="64" y="32" width="12" height="34" rx="2" fill="#64748B" />
      <rect x="82" y="28" width="12" height="38" rx="2" fill="#0968D5" />
    </svg>
  );
}

export function IllustrationInvestmentCurve() {
  return (
    <svg viewBox="0 0 120 84" className="w-28 h-auto" aria-hidden="true">
      <path
        d="M 14 68 C 36 66, 46 48, 66 44 C 82 41, 90 22, 108 16 L 108 72 L 14 72 Z"
        fill="rgba(9, 104, 213, 0.08)"
      />
      <path
        d="M 14 68 C 36 66, 46 48, 66 44 C 82 41, 90 22, 108 16"
        fill="none"
        stroke="#0968D5"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="108" cy="16" r="4" fill="#111827" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}
