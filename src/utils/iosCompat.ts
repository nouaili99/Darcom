export function isIOSDevice(): boolean {
  if (typeof window === 'undefined' || !window.navigator) return false;
  const ua = window.navigator.userAgent || '';
  const platform = window.navigator.platform || '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (platform === 'MacIntel' && (window.navigator.maxTouchPoints || 0) > 1)
  );
}

export function isIOSInAppBrowser(): boolean {
  if (!isIOSDevice()) return false;
  const ua = window.navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|BytedanceWebview|Line\//i.test(ua);
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

/**
 * Safari/iOS-safe clipboard copy helper.
 * Falls back cleanly to a hidden textarea + execCommand('copy') when
 * navigator.clipboard is unavailable (e.g., iOS In-App Browsers / WebViews).
 */
export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text || typeof document === 'undefined') return false;

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback for iOS WebKit
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.fontSize = '16px';
    document.body.appendChild(textarea);

    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
