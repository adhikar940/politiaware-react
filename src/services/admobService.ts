import { Capacitor } from '@capacitor/core';

export interface AdMobBannerConfig {
  adId: string;
  position: 'BOTTOM_CENTER' | 'TOP_CENTER';
  marginPx: number;
}

const DEFAULT_ANDROID_TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';

interface AdMobPluginLike {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  showBanner?: (options: Record<string, unknown>) => Promise<void>;
  hideBanner?: () => Promise<void>;
}

let admobInitialized = false;

export function isAdMobNativeEligible(): boolean {
  return Capacitor.isNativePlatform();
}

export function getAdMobBannerId(): string {
  return import.meta.env.VITE_ADMOB_BANNER_ID || DEFAULT_ANDROID_TEST_BANNER_ID;
}

export function getAdMobNativeId(): string {
  return import.meta.env.VITE_ADMOB_NATIVE_ID || DEFAULT_ANDROID_TEST_BANNER_ID;
}

function getRegisteredAdMobPlugin(): AdMobPluginLike | null {
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, AdMobPluginLike> }).Plugins;
  return plugins?.AdMob ?? null;
}

/**
 * Initializes and displays an adaptive AdMob banner on Android when the native
 * AdMob Capacitor plugin is registered. Safely no-ops on web or when plugin is absent.
 */
export async function showNativeAdMobBanner(
  marginBottomPx = 64
): Promise<boolean> {
  if (!isAdMobNativeEligible()) {
    return false;
  }

  const plugin = getRegisteredAdMobPlugin();
  if (!plugin) {
    return false;
  }

  try {
    if (!admobInitialized && plugin.initialize) {
      await plugin.initialize({ initializeForTesting: !import.meta.env.VITE_ADMOB_BANNER_ID });
      admobInitialized = true;
    }

    if (plugin.showBanner) {
      await plugin.showBanner({
        adId: getAdMobBannerId(),
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: marginBottomPx,
        isTesting: !import.meta.env.VITE_ADMOB_BANNER_ID,
      });
      return true;
    }
  } catch (err) {
    console.warn('[AdMob] Failed to show adaptive banner:', err);
  }

  return false;
}

export async function hideNativeAdMobBanner(): Promise<void> {
  if (!isAdMobNativeEligible()) return;
  const plugin = getRegisteredAdMobPlugin();
  try {
    if (plugin?.hideBanner) {
      await plugin.hideBanner();
    }
  } catch {
    // ignore
  }
}
