import React, { useState, useRef } from 'react';
import { Language } from '../types/marketplace';

interface AdminSlideUnlockProps {
  language: Language;
  onUnlockTrigger: () => void;
}

export const AdminSlideUnlock: React.FC<AdminSlideUnlockProps> = ({
  language,
  onUnlockTrigger,
}) => {
  const isRtl = language === 'ar';
  const [slideValue, setSlideValue] = useState(0);
  const triggeredRef = useRef(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setSlideValue(val);
    if (val >= 88 && !triggeredRef.current) {
      triggeredRef.current = true;
      onUnlockTrigger();
      setTimeout(() => {
        setSlideValue(0);
        triggeredRef.current = false;
      }, 250);
    }
  };

  const handleRelease = () => {
    if (slideValue < 88) {
      setSlideValue(0);
    }
    triggeredRef.current = false;
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative w-32 h-6 rounded-full bg-sky-900/35 border border-sky-300/25 overflow-hidden select-none flex items-center opacity-70 hover:opacity-95 transition-opacity"
    >
      {/* Subtle blended fill */}
      <div
        className="absolute top-0 bottom-0 start-0 bg-sky-800/50 pointer-events-none transition-[width] duration-75"
        style={{ width: `${Math.max(18, slideValue)}%` }}
      />

      {/* Discreet minimal handle (blends into sky footer) */}
      <div
        className="absolute top-0.5 w-5 h-5 rounded-full bg-sky-700 border border-sky-400/40 flex items-center justify-center pointer-events-none transition-colors"
        style={{
          [isRtl ? 'right' : 'left']: `calc(2px + ${(slideValue / 100) * 104}px)`,
        }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-sky-200/80" />
      </div>

      {/* Interactive Range Input Overlay */}
      <input
        type="range"
        min={0}
        max={100}
        value={slideValue}
        onChange={handleChange}
        onPointerUp={handleRelease}
        onMouseUp={handleRelease}
        onTouchEnd={handleRelease}
        aria-label="v2.6"
        className="absolute inset-0 w-full h-full opacity-0 cursor-default z-10 m-0"
      />
    </div>
  );
};
