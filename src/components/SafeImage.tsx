import React, { useState, useEffect } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  fallbackLabel?: string;
}

export const DEFAULT_FALLBACK_IMAGE = '/src/assets/images/darcom_promo_hero_1796147106796.jpg';

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallbackSrc = DEFAULT_FALLBACK_IMAGE,
  fallbackLabel,
  alt = '',
  className = '',
  ...rest
}) => {
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(src || fallbackSrc);
  const [failedCompletely, setFailedCompletely] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setFailedCompletely(false);
  }, [src, fallbackSrc]);

  if (failedCompletely || !currentSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 to-sky-100 text-sky-700 p-3 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackLabel || 'DARCOM'}
      >
        <ImageOff className="w-6 h-6 text-sky-500 mb-1" />
        {(fallbackLabel || alt) && (
          <span className="text-[11px] font-bold text-sky-800 line-clamp-1">{fallbackLabel || alt}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailedCompletely(true);
        }
      }}
      {...rest}
    />
  );
};
