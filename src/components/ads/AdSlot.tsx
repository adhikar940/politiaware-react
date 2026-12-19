import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { AdSenseBanner } from './AdSenseBanner';
import { isAdSenseEligible } from '../../utils/loadAdSense';
import {
  isAdMobNativeEligible,
  showNativeAdMobBanner,
  hideNativeAdMobBanner,
} from '../../services/admobService';
import './AdSlot.css';

export type AdSlotVariant =
  | 'rectangle-300x250'
  | 'leaderboard-728x90'
  | 'inline-native'
  | 'mobile-adaptive-320x50';

export interface AdSlotProps {
  variant: AdSlotVariant;
  slotId?: string;
  className?: string;
}

/**
 * Unified platform-aware advertisement space:
 * - Web: renders Google AdSense when eligible, or a clean reserved AdSense placeholder container.
 * - Android (Capacitor): triggers AdMob adaptive banner / inline native ad card placement.
 */
export const AdSlot: React.FC<AdSlotProps> = ({ variant, slotId, className = '' }) => {
  const isNative = Capacitor.isNativePlatform();
  const webAdSenseReady = isAdSenseEligible();

  useEffect(() => {
    if (variant === 'mobile-adaptive-320x50' && isAdMobNativeEligible()) {
      showNativeAdMobBanner(64);
      return () => {
        hideNativeAdMobBanner();
      };
    }
    return undefined;
  }, [variant]);

  if (variant === 'rectangle-300x250') {
    return (
      <div className={`adhikar-ad-card adhikar-ad-rect ${className}`}>
        <div className="adhikar-ad-header">
          <span className="adhikar-ad-pill">Ad</span>
          <span className="adhikar-ad-provider">
            {isNative ? 'Google AdMob' : 'Google AdSense • 300×250'}
          </span>
        </div>
        {webAdSenseReady ? (
          <AdSenseBanner format="rectangle" slot={slotId} style={{ margin: 0 }} />
        ) : (
          <div className="adhikar-ad-placeholder rect">
            <span className="adhikar-ad-title">
              {isNative ? 'AdMob Medium Rectangle' : 'Google AdSense (300×250 Rectangle)'}
            </span>
            <span className="adhikar-ad-sub">
              {isNative ? 'Native Android Ad Unit Space' : 'Responsive Web Ad Placement'}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'inline-native') {
    return (
      <div className={`adhikar-ad-card adhikar-ad-native ${className}`}>
        <div className="adhikar-ad-header">
          <span className="adhikar-ad-pill">Ad</span>
          <span className="adhikar-ad-provider">
            {isNative ? 'AdMob Native / Inline Card' : 'AdSense In-Feed Card'}
          </span>
        </div>
        {webAdSenseReady ? (
          <AdSenseBanner format="fluid" slot={slotId} style={{ margin: '4px 0 0 0' }} />
        ) : (
          <div className="adhikar-ad-placeholder native">
            <span className="adhikar-ad-title">
              {isNative ? 'Ad • AdMob Native / Inline Card' : 'Sponsored • In-Feed Ad Slot'}
            </span>
            <span className="adhikar-ad-sub">Non-intrusive text-feed native advertisement space</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'mobile-adaptive-320x50') {
    return (
      <div className={`adhikar-ad-mobile-banner ${className}`}>
        <span className="adhikar-ad-pill">Ad</span>
        <span className="adhikar-ad-mobile-text">
          {isNative ? '320×50 AdMob Adaptive Banner' : '320×50 Mobile Adaptive Ad Slot'}
        </span>
      </div>
    );
  }

  // leaderboard-728x90
  return (
    <div className={`adhikar-ad-card adhikar-ad-leaderboard ${className}`}>
      <div className="adhikar-ad-header">
        <span className="adhikar-ad-pill">Sponsored</span>
        <span className="adhikar-ad-provider">
          {isNative ? 'AdMob Adaptive Banner' : 'Google AdSense Responsive / 728×90 Banner'}
        </span>
      </div>
      {webAdSenseReady ? (
        <AdSenseBanner format="horizontal" slot={slotId} style={{ margin: '4px 0 0 0' }} />
      ) : (
        <div className="adhikar-ad-placeholder leaderboard">
          <span className="adhikar-ad-title">
            {isNative
              ? 'AdMob Adaptive Banner (Android)'
              : 'Sponsored • Google AdSense Responsive / 728×90 Banner'}
          </span>
        </div>
      )}
    </div>
  );
};
