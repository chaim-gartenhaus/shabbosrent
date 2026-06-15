import React from 'react';
export const LogoIcon = ({
  className = "w-8 h-8",
  color = "#10b981"
}) => {
  return <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* House Base */}
      <path d="M32 6L4 26V54C4 56.2 5.8 58 8 58H56C58.2 58 60 56.2 60 54V26L32 6Z" fill={color} stroke={color} strokeWidth="4" strokeLinejoin="round" />
      
      {/* Door/Entrance arch */}
      <path d="M24 58V38C24 35.8 25.8 34 28 34H36C38.2 34 40 35.8 40 38V58" fill="#ffffff" fillOpacity="0.9" />

      {/* Shabbat Candles (integrated into roof line) */}
      <path d="M26 18C26 18 26 14 28 14C30 14 30 18 30 18" fill="#f5e6d3" stroke="#f5e6d3" strokeWidth="2" />
      <path d="M34 18C34 18 34 14 36 14C38 14 38 18 38 18" fill="#f5e6d3" stroke="#f5e6d3" strokeWidth="2" />
      
      {/* Flames */}
      <path d="M28 8C27 10 29 13 28 14C27 13 26 10 28 8Z" fill="#fbbf24" />
      <path d="M36 8C35 10 37 13 36 14C35 13 34 10 36 8Z" fill="#fbbf24" />
    </svg>;
};
export const LogoFull = ({
  className = "h-8",
  iconClassName = "h-8 w-8",
  textColor = "text-slate-800"
}) => {
  return <div className={`flex items-center gap-2 ${className}`}>
      <LogoIcon className={iconClassName} />
      <div className="flex flex-col justify-center">
        <span className={`text-xl font-bold leading-none tracking-tight ${textColor}`}>
          שאבעס רנט
        </span>
        <span className="text-[0.65rem] text-slate-500 font-medium tracking-wide leading-none mt-0.5">פשוט להרוויח על הדרך!</span>
      </div>
    </div>;
};
export default LogoFull;