/**
 * Platform seam for the future Capacitor (Android/iOS) build. The web build uses browser APIs;
 * a native build detects window.Capacitor and can swap in @capacitor/local-notifications,
 * @capacitor/share and @capacitor/filesystem here, with no UI changes.
 */
import type { DueReminder } from './logic';

declare global {
  interface Window {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  }
}

export const isNative = (): boolean => !!window.Capacitor?.isNativePlatform?.();

export type InstallPlatform = 'ios' | 'android' | 'desktop';
export function installPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const notificationsSupported = (): boolean => 'Notification' in window && 'serviceWorker' in navigator;

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return notificationsSupported() ? Notification.permission : 'unsupported';
}

/** Only ever called from a user tap. Never prompts on load. */
export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.requestPermission();
}

export async function showNotification(r: Pick<DueReminder, 'title' | 'body' | 'key'>): Promise<boolean> {
  if (notificationPermission() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(r.title, { body: r.body, tag: r.key, icon: './icons/icon-192.png', badge: './icons/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}

/** Save a text file to the device (backup export). */
export function downloadText(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function vibrate(ms = 12): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* unsupported */
  }
}
