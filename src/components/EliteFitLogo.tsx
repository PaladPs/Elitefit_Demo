import React from 'react';

interface Props {
  compact?: boolean;
  stacked?: boolean;
  className?: string;
}

export const EliteFitLogo: React.FC<Props> = ({
  compact = false,
  stacked = false,
  className = '',
}) => {
  if (stacked) {
    return (
      <img
        src="/elitefit-logo.png"
        alt="ELITEFIT"
        className={`h-16 w-auto object-contain select-none ${className}`}
      />
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <img
        src="/elitefit-mark.png"
        alt="ELITEFIT"
        className={compact ? 'h-7 w-auto object-contain' : 'h-9 w-auto object-contain'}
      />
      <div className="leading-none">
        <div
          className={`tracking-wider ${compact ? 'text-lg' : 'text-2xl'}`}
        >
          <span className="font-normal text-[#5A504E]">ELITE</span>
          <span className="font-extrabold text-[#EF5B2B]">FIT</span>
        </div>
        {!compact && (
          <div className="text-[10px] font-medium tracking-widest text-[#5A504E]/70 uppercase mt-0.5">
            Member System
          </div>
        )}
      </div>
    </div>
  );
};
