import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 52, showText = false }) => {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-md"
      >
        <circle cx="100" cy="100" r="98" fill="#090d16" stroke="#1d283a" strokeWidth="2" />
        
        {/* Outer Gear Arc in vibrant royal blue */}
        <g stroke="#1d6df7" strokeWidth="10" strokeLinecap="round" strokeDasharray="16 12">
          <path d="M 120 18 A 86 86 0 1 1 50 162" />
        </g>

        {/* Dual Engine Pistons at V-angle */}
        <g stroke="#2563eb" strokeWidth="3" fill="#1e293b">
          {/* Left Piston */}
          <path d="M 68 82 L 80 50 L 94 56 L 82 88 Z" rx="2" />
          <path d="M 77 43 L 97 51" stroke="#60a5fa" strokeWidth="4" />
          <line x1="75" y1="58" x2="87" y2="63" stroke="#93c5fd" strokeWidth="2" />
          
          {/* Right Piston */}
          <path d="M 132 82 L 120 50 L 106 56 L 118 88 Z" rx="2" />
          <path d="M 123 43 L 103 51" stroke="#60a5fa" strokeWidth="4" />
          <line x1="125" y1="58" x2="113" y2="63" stroke="#93c5fd" strokeWidth="2" />
        </g>

        {/* Stylized Car Front Silhouette */}
        <path
          d="M 68 118 C 70 98, 80 92, 100 92 C 120 92, 130 98, 132 118 L 136 138 C 136 142, 132 144, 126 144 L 74 144 C 68 144, 64 142, 64 138 Z"
          fill="#1d6df7"
        />
        {/* Windshield */}
        <path
          d="M 74 116 C 76 102, 84 98, 100 98 C 116 98, 124 102, 126 116 Z"
          fill="#090d16"
        />
        {/* Grille and Headlights */}
        <rect x="78" y="124" width="44" height="12" rx="3" fill="#090d16" />
        <ellipse cx="72" cy="128" rx="4" ry="2.5" fill="#93c5fd" />
        <ellipse cx="128" cy="128" rx="4" ry="2.5" fill="#93c5fd" />

        {/* Hand with Wrench & Flames inside small gear */}
        <circle cx="65" cy="138" r="28" fill="#090d16" stroke="#1d6df7" strokeWidth="6" strokeDasharray="8 6" />
        {/* Flame & Wrench silhouette */}
        <path
          d="M 48 152 C 50 144, 56 138, 62 134 L 74 122 C 77 119, 81 123, 78 126 L 68 136 C 72 138, 74 142, 70 148 C 66 153, 54 154, 48 152 Z"
          fill="#2563eb"
        />
        {/* Wrench head */}
        <path
          d="M 72 120 L 78 114 C 82 110, 88 114, 85 119 L 80 124 Z"
          fill="#ffffff"
        />

        {/* White Serif Letter 'R' on Left */}
        <text
          x="32"
          y="108"
          fill="#ffffff"
          fontFamily="Times New Roman, Georgia, serif"
          fontSize="68"
          fontWeight="bold"
        >
          R
        </text>

        {/* White Serif Letter 'J' on Right */}
        <text
          x="116"
          y="144"
          fill="#ffffff"
          fontFamily="Times New Roman, Georgia, serif"
          fontSize="68"
          fontWeight="bold"
        >
          J
        </text>

        {/* Arc Text "REPUESTOS JARAMILLO E.I.R.L." */}
        <path
          id="textArc"
          d="M 52 165 C 75 190, 125 190, 158 162"
          fill="none"
        />
        <text fill="#ffffff" fontSize="10.5" fontWeight="800" letterSpacing="1.2">
          <textPath href="#textArc" startOffset="50%" textAnchor="middle">
            REPUESTOS JARAMILLO E.I.R.L.
          </textPath>
        </text>
      </svg>

      {showText && (
        <div className="flex flex-col">
          <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Repuestos Automotrices
          </div>
          <div className="text-lg font-black tracking-tight text-white leading-tight flex items-center gap-1.5">
            <span>JARAMILLO</span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-600 text-white font-bold tracking-normal">
              E.I.R.L.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
