// src/components/common/DevItIllustration.jsx
// Clean Light-Mode Developer & IT Engineering Team SVG Illustration for 404 & Error Pages

import React from 'react';

export default function DevItIllustration({ code = '404' }) {
  return (
    <svg
      viewBox="0 0 480 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[420px] h-auto mx-auto select-none"
      role="img"
      aria-label={`Developer and IT Team troubleshooting ${code} error`}
    >
      {/* Soft Light Backdrop Aura */}
      <ellipse cx="240" cy="248" rx="196" ry="16" fill="#E2E8F0" fillOpacity="0.65" />
      <circle cx="110" cy="112" r="76" fill="#FFF7ED" />
      <circle cx="352" cy="126" r="68" fill="#FFF7ED" />
      <circle cx="246" cy="96" r="62" fill="#F1F5F9" />

      {/* Floating Subtle Grid Dots */}
      <circle cx="58" cy="58" r="3" fill="#CBD5E1" />
      <circle cx="74" cy="58" r="3" fill="#CBD5E1" />
      <circle cx="58" cy="74" r="3" fill="#CBD5E1" />
      <circle cx="412" cy="64" r="3" fill="#FED7AA" />
      <circle cx="428" cy="64" r="3" fill="#FED7AA" />
      <circle cx="428" cy="80" r="3" fill="#FED7AA" />

      {/* IT Server Rack on Right */}
      <rect x="334" y="66" width="84" height="170" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="344" y="80" width="64" height="26" rx="6" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="356" cy="93" r="4" fill="#EA580C" />
      <rect x="366" y="90" width="32" height="6" rx="3" fill="#CBD5E1" />

      <rect x="344" y="114" width="64" height="26" rx="6" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="356" cy="127" r="4" fill="#F97316" />
      <rect x="366" y="124" width="26" height="6" rx="3" fill="#CBD5E1" />

      <rect x="344" y="148" width="64" height="26" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      <circle cx="356" cy="161" r="4" fill="#64748B" />
      <rect x="366" y="158" width="34" height="6" rx="3" fill="#94A3B8" />

      <rect x="344" y="182" width="64" height="38" rx="6" fill="#F1F5F9" stroke="#E2E8F0" strokeWidth="1.5" />
      <path d="M356 196H396M356 206H384" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />

      {/* Broken / Re-routing Network Cable from Server to Main Monitor */}
      <path
        d="M334 162 C304 162, 304 196, 274 196"
        stroke="#EA580C"
        strokeWidth="2.5"
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <circle cx="304" cy="179" r="9" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2" />
      <path d="M300.5 175.5L307.5 182.5M307.5 175.5L300.5 182.5" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />

      {/* Center Workstation Desk & Main Code Monitor */}
      <rect x="132" y="48" width="176" height="122" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      {/* Monitor Top Chrome Bar */}
      <rect x="132" y="48" width="176" height="24" rx="14" fill="#F8FAFC" />
      <path d="M132 72H308" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="148" cy="60" r="3.5" fill="#EA580C" />
      <circle cx="160" cy="60" r="3.5" fill="#F97316" />
      <circle cx="172" cy="60" r="3.5" fill="#EA580C" />
      <rect x="186" y="55" width="90" height="10" rx="5" fill="#E2E8F0" />

      {/* Monitor Screen Content: Error Code + Terminal Lines */}
      <rect x="146" y="84" width="148" height="72" rx="8" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="158" y="94" width="68" height="28" rx="6" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="1.5" />
      <text
        x="192"
        y="113"
        textAnchor="middle"
        fill="#EA580C"
        fontSize="16"
        fontWeight="800"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {code}
      </text>
      <path d="M236 100H280M236 112H268" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
      <path d="M158 134H224M158 144H258" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="276" cy="140" r="6" fill="#FB923C" fillOpacity="0.2" stroke="#FB923C" strokeWidth="1.5" />

      {/* Monitor Stand */}
      <path d="M210 170H230L234 192H206L210 170Z" fill="#E2E8F0" />
      <rect x="186" y="192" width="68" height="6" rx="3" fill="#CBD5E1" />

      {/* Desk Surface */}
      <rect x="52" y="236" width="376" height="10" rx="5" fill="#CBD5E1" />

      {/* Developer Character (Left) with Laptop */}
      {/* Chair */}
      <rect x="64" y="168" width="44" height="58" rx="10" fill="#FFEDD5" stroke="#FED7AA" strokeWidth="1.5" />
      {/* Body */}
      <path d="M72 236C72 204 82 188 102 188C122 188 132 204 132 236H72Z" fill="#EA580C" />
      {/* Head */}
      <circle cx="102" cy="160" r="18" fill="#FED7AA" stroke="#F97316" strokeWidth="1.5" />
      {/* Hair */}
      <path d="M84 157C84 145 93 139 103 139C113 139 121 146 120 156C113 151 94 150 84 157Z" fill="#1E293B" />
      {/* Glasses */}
      <rect x="91" y="156" width="9" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x="104" y="156" width="9" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.6" stroke="#0F172A" strokeWidth="1.5" />
      <path d="M100 159H104" stroke="#0F172A" strokeWidth="1.5" />
      {/* Laptop */}
      <path d="M114 212H160L154 236H108L114 212Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
      <rect x="106" y="232" width="56" height="4" rx="2" fill="#64748B" />
      <path d="M126 221L122 224L126 227M138 221L142 224L138 227M134 220L130 228" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* IT Support Engineer (Right-Center) Inspecting Cable/System */}
      {/* Body */}
      <path d="M254 236C254 204 264 190 284 190C304 190 314 204 314 236H254Z" fill="#FB923C" />
      {/* Vest Accent */}
      <path d="M270 194H298V236H270V194Z" fill="#0284C7" fillOpacity="0.5" />
      {/* Head */}
      <circle cx="284" cy="162" r="17" fill="#FED7AA" stroke="#FB923C" strokeWidth="1.5" />
      {/* Hair / Cap */}
      <path d="M267 159C268 147 276 142 285 142C294 142 301 148 301 158C293 153 275 153 267 159Z" fill="#0F172A" />
      {/* Diagnostic Tablet in Hand */}
      <rect x="240" y="206" width="32" height="24" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.8" />
      <path d="M246 214H266M246 220H258" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />

      {/* Floating Code & Wrench Badges */}
      <g>
        <rect x="70" y="90" width="44" height="26" rx="8" fill="#FFFFFF" stroke="#FED7AA" strokeWidth="1.5" />
        <path d="M84 99L78 103L84 107M100 99L106 103L100 107M94 98L90 108" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g>
        <rect x="316" y="42" width="38" height="26" rx="8" fill="#FFFFFF" stroke="#FED7AA" strokeWidth="1.5" />
        <circle cx="335" cy="55" r="6" stroke="#FB923C" strokeWidth="2" />
        <path d="M335 47V49M335 61V63M327 55H329M341 55H343" stroke="#FB923C" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
