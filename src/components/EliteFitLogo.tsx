import React from 'react';

interface Props {
  compact?: boolean;
  className?: string;
}

export const EliteFitLogo: React.FC<Props> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={compact ? 34 : 46}
        height={compact ? 30 : 40}
        viewBox="0 0 64 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6 28L26 8L34 16L20 30L34 44L26 52L6 32V28Z"
          fill="#E85349"
        />
        <path
          d="M26 24L42 8L50 16L36 30L50 44L42 52L26 36V24Z"
          fill="#8E9399"
        />
        <path
          d="M44 26L58 12V24L50 32L58 40V52L44 38V26Z"
          fill="#E85349"
        />
      </svg>
      <div className="leading-none">
        <div
          className={`font-extrabold tracking-wider ${
            compact ? 'text-lg' : 'text-2xl'
          }`}
        >
          <span className="text-slate-600">ELITE</span>
          <span className="text-[#E85349]">FIT</span>
        </div>
        {!compact && (
          <div className="text-[10px] font-medium tracking-widest text-slate-400 uppercase mt-0.5">
            Member System
          </div>
        )}
      </div>
    </div>
  );
};
