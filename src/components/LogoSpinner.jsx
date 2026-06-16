import React from 'react';

export default function LogoSpinner({
  size = 200,
  color = "#4CAF50",
  speed = 1.75,
  className = ""
}) {
  // An elegant continuous path representing a rounded pin/house shape 
  // with a pointed, crossing bottom section as described.
  const logoPath = "M 35 85 C 10 55 15 20 50 15 C 85 20 90 55 65 85 L 35 60 L 65 60 L 35 85";

  return (
    <div className={`flex items-center justify-center ${className}`} style={{ minHeight: size }}>
      <style>
        {`
          @keyframes trace-path {
            0% {
              stroke-dashoffset: 100;
            }
            100% {
              stroke-dashoffset: 0;
            }
          }
          .spinner-animated-path {
            stroke-dasharray: 18 82;
            animation: trace-path ${speed}s linear infinite;
          }
        `}
      </style>
      
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          <filter id="logo-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Faint Background Path */}
        <path
          d={logoPath}
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.15"
        />

        {/* Glowing Animated Path */}
        <path
          className="spinner-animated-path"
          d={logoPath}
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          filter="url(#logo-glow)"
        />
      </svg>
    </div>
  );
}