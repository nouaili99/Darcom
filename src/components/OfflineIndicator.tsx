import React, { useEffect, useState } from 'react';
import { Language } from '../types/marketplace';
import { WifiOff } from 'lucide-react';

interface OfflineIndicatorProps {
  language: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[65] flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xl border border-amber-400/50 animate-fade-in">
      <WifiOff className="w-4 h-4 flex-shrink-0" />
      <span>
        {language === 'ar'
          ? 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة'
          : 'Mode hors ligne — Données en cache'}
      </span>
    </div>
  );
};
