import React, { useEffect, useMemo, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { closeOutline } from 'ionicons/icons';
import { InteractiveBodySvg } from './InteractiveBodySvg';
import { OrganDetailContent } from './OrganDetailContent';
import {
  DONATION_TIMING_FILTERS,
  OrganProfileItem,
  OrganVideoItem,
  OrganViewMode,
  normalizeOrganSlug,
} from './organTypes';
import './OrganExplorer.css';

interface OrganAwarenessExplorerProps {
  organs: OrganProfileItem[];
  videos: OrganVideoItem[];
  onPledgeClick: (organ: OrganProfileItem) => void;
}

export const OrganAwarenessExplorer: React.FC<OrganAwarenessExplorerProps> = ({
  organs,
  videos,
  onPledgeClick,
}) => {
  const [timingFilter, setTimingFilter] = useState<string>('all');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>('heart');
  const [viewMode, setViewMode] = useState<OrganViewMode>('data');
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 960 : false
  );
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    if (mq.addEventListener) {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const organsBySlug = useMemo(() => {
    const map = new Map<string, OrganProfileItem>();
    for (const item of organs) {
      const normalized = normalizeOrganSlug(item.slug);
      map.set(normalized, { ...item, slug: normalized });
    }
    return map;
  }, [organs]);

  const filteredOrgans = useMemo(() => {
    if (timingFilter === 'all') return organs;
    return organs.filter((o) => o.donationTiming === timingFilter);
  }, [organs, timingFilter]);

  const selectedOrgan = useMemo(() => {
    return (
      organsBySlug.get(selectedSlug) ||
      filteredOrgans[0] ||
      organs[0] ||
      null
    );
  }, [organsBySlug, selectedSlug, filteredOrgans, organs]);

  const selectedOrganVideos = useMemo(() => {
    if (!selectedOrgan) return [];
    return videos.filter(
      (v) =>
        normalizeOrganSlug(v.organSlug || '') === selectedOrgan.slug ||
        String(v.organId) === String(selectedOrgan.id)
    );
  }, [videos, selectedOrgan]);

  const handleSelectOrgan = (rawSlug: string) => {
    const slug = normalizeOrganSlug(rawSlug);
    const target = organsBySlug.get(slug);
    setSelectedSlug(slug);
    setViewMode(target?.defaultViewMode === 'video' ? 'video' : 'data');

    if (Capacitor.isNativePlatform()) {
      Haptics.impact({ style: ImpactStyle.Light }).catch(() => {
        // Ignore haptics errors on unsupported devices
      });
    }

    if (isMobileViewport) {
      setIsMobileSheetOpen(true);
    }
  };

  return (
    <div className="domain-card organ-explorer-card">
      <div className="domain-card-header">
        <div>
          <h2>Organ Awareness — Interactive Human Body</h2>
          <p className="organ-explorer-subtitle">
            Explore organ function, national waitlist demand, donation timing, shortage deaths, and awareness videos.
          </p>
        </div>
        <span className="domain-tag">{filteredOrgans.length} Organs</span>
      </div>

      {/* Donation Timing Filter Chips */}
      <div className="domain-chip-row" role="group" aria-label="Filter by donation timing">
        {DONATION_TIMING_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`domain-filter-chip ${timingFilter === filter.id ? 'active' : ''}`}
            onClick={() => {
              setTimingFilter(filter.id);
              if (filter.id !== 'all') {
                const firstMatch = organs.find((o) => o.donationTiming === filter.id);
                if (firstMatch) {
                  setSelectedSlug(normalizeOrganSlug(firstMatch.slug));
                }
              }
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Quick-Select Organ Strip (Critical for Android touch precision) */}
      <div className="organ-quick-strip" role="group" aria-label="Quick select organ">
        {filteredOrgans.map((organ) => {
          const slug = normalizeOrganSlug(organ.slug);
          const isActive = selectedOrgan?.slug === slug;
          return (
            <button
              key={organ.id}
              type="button"
              className={`organ-quick-pill ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectOrgan(slug)}
            >
              {organ.name}
            </button>
          );
        })}
      </div>

      {/* Main Split: Interactive Body SVG + Desktop Detail/Video Panel */}
      <div className="organ-explorer-split">
        <InteractiveBodySvg
          organsBySlug={organsBySlug}
          selectedSlug={selectedOrgan?.slug || null}
          hoveredSlug={hoveredSlug}
          timingFilter={timingFilter}
          onHoverOrgan={setHoveredSlug}
          onSelectOrgan={handleSelectOrgan}
        />

        {!isMobileViewport && selectedOrgan && (
          <div className="organ-desktop-detail-col">
            <OrganDetailContent
              organ={selectedOrgan}
              videos={selectedOrganVideos}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onPledgeClick={onPledgeClick}
              isSheetOpen={true}
            />
          </div>
        )}

        {isMobileViewport && selectedOrgan && (
          <div className="organ-mobile-tap-hint">
            <IonButton
              expand="block"
              fill="outline"
              color="success"
              onClick={() => setIsMobileSheetOpen(true)}
            >
              View {selectedOrgan.name} Stats &amp; Video
            </IonButton>
          </div>
        )}
      </div>

      {/* Android / Mobile 3-Detent Bottom Sheet */}
      <IonModal
        isOpen={isMobileViewport && isMobileSheetOpen && Boolean(selectedOrgan)}
        onDidDismiss={() => setIsMobileSheetOpen(false)}
        breakpoints={[0, 0.55, 0.92]}
        initialBreakpoint={0.55}
        backdropBreakpoint={0.55}
        className="organ-mobile-sheet-modal"
      >
        <IonHeader>
          <IonToolbar>
            <IonTitle>{selectedOrgan?.name || 'Organ Awareness'}</IonTitle>
            <IonButton
              slot="end"
              fill="clear"
              aria-label="Close organ details"
              onClick={() => setIsMobileSheetOpen(false)}
            >
              <IonIcon icon={closeOutline} />
            </IonButton>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          {selectedOrgan && (
            <OrganDetailContent
              organ={selectedOrgan}
              videos={selectedOrganVideos}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onPledgeClick={onPledgeClick}
              isSheetOpen={isMobileSheetOpen}
            />
          )}
        </IonContent>
      </IonModal>
    </div>
  );
};

export default OrganAwarenessExplorer;
