import React, { useEffect, useMemo, useState } from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import {
  alertCircleOutline,
  hourglassOutline,
  openOutline,
  playCircleOutline,
  pulseOutline,
  statsChartOutline,
  timeOutline,
  videocamOutline,
} from 'ionicons/icons';
import {
  OrganProfileItem,
  OrganVideoItem,
  OrganViewMode,
  extractYouTubeVideoId,
  formatDurationSec,
  getDonationTimingMeta,
  getLanguageLabel,
} from './organTypes';

interface OrganDetailContentProps {
  organ: OrganProfileItem;
  videos: OrganVideoItem[];
  viewMode: OrganViewMode;
  onViewModeChange: (mode: OrganViewMode) => void;
  onPledgeClick: (organ: OrganProfileItem) => void;
  isSheetOpen?: boolean;
}

export const OrganDetailContent: React.FC<OrganDetailContentProps> = ({
  organ,
  videos,
  viewMode,
  onViewModeChange,
  onPledgeClick,
  isSheetOpen = true,
}) => {
  const [selectedVideoId, setSelectedVideoId] = useState<string | number | null>(null);
  const [isIframeMounted, setIsIframeMounted] = useState(false);

  const timingMeta = getDonationTimingMeta(organ.donationTiming);

  // Build available videos list from OrganVideo table + fallback to OrganProfile.youtubeUrl
  const availableVideos = useMemo<OrganVideoItem[]>(() => {
    if (videos.length > 0) return videos;
    if (organ.youtubeUrl) {
      return [
        {
          id: `profile-${organ.slug}`,
          organId: organ.id,
          organSlug: organ.slug,
          language: 'en',
          title: organ.videoTitle || `${organ.name} Donation Awareness Video`,
          youtubeUrl: organ.youtubeUrl,
          thumbnailUrl: organ.posterImageUrl,
          durationSec: organ.videoDurationSec,
          isPrimary: true,
        },
      ];
    }
    return [];
  }, [videos, organ]);

  // Reset player & language selection when organ changes or modal closes
  useEffect(() => {
    const primary = availableVideos.find((v) => v.isPrimary) || availableVideos[0];
    setSelectedVideoId(primary ? primary.id : null);
    setIsIframeMounted(false);
  }, [organ.slug, availableVideos]);

  useEffect(() => {
    if (!isSheetOpen || viewMode !== 'video') {
      setIsIframeMounted(false);
    }
  }, [isSheetOpen, viewMode]);

  const activeVideo =
    availableVideos.find((v) => v.id === selectedVideoId) || availableVideos[0] || null;
  const embedVideoId = extractYouTubeVideoId(activeVideo?.youtubeUrl);
  const durationLabel = formatDurationSec(activeVideo?.durationSec ?? organ.videoDurationSec);

  return (
    <div className="organ-detail-card">
      {/* Header */}
      <div className="organ-detail-header">
        <div>
          <h3 className="organ-detail-title">{organ.name}</h3>
          <div className="organ-detail-badges">
            <span className={`organ-timing-pill ${timingMeta.badgeClass}`}>
              {timingMeta.label}
            </span>
            {organ.preservationWindow && (
              <span className="organ-window-pill">
                <IonIcon icon={timeOutline} />
                {organ.preservationWindow}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher: Info & Stats | Watch Video */}
      <div className="organ-mode-switch" role="tablist" aria-label="Organ display mode">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'data'}
          className={`organ-mode-btn ${viewMode === 'data' ? 'active' : ''}`}
          onClick={() => onViewModeChange('data')}
        >
          <IonIcon icon={statsChartOutline} />
          <span>Info &amp; Stats</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'video'}
          className={`organ-mode-btn ${viewMode === 'video' ? 'active' : ''}`}
          onClick={() => onViewModeChange('video')}
        >
          <IonIcon icon={videocamOutline} />
          <span>Watch Video</span>
        </button>
      </div>

      {viewMode === 'data' ? (
        <div className="organ-info-sections">
          {/* Facts #2 & #4: Waiting vs Dying KPI Cards */}
          <div className="organ-kpi-grid">
            <div className="organ-kpi-card waiting">
              <div className="organ-kpi-label">
                <IonIcon icon={hourglassOutline} />
                <span>People Waiting</span>
              </div>
              <div className="organ-kpi-value">
                {organ.waitingCount.toLocaleString()}+
              </div>
              <p className="organ-kpi-note">
                {organ.waitingNote || 'Estimated transplant waitlist'}
              </p>
            </div>

            <div className="organ-kpi-card dying">
              <div className="organ-kpi-label">
                <IonIcon icon={alertCircleOutline} />
                <span>Dying / Year (Unavailable)</span>
              </div>
              <div className="organ-kpi-value">
                {organ.annualDeathsUnavailable > 0
                  ? `${organ.annualDeathsUnavailable.toLocaleString()}+`
                  : 'Vision Loss'}
              </div>
              <p className="organ-kpi-note">
                {organ.deathStatNote || 'Annual loss due to organ shortage'}
              </p>
            </div>
          </div>

          {/* Fact #1: What is the use of that organ */}
          <div className="organ-fact-block">
            <h4>
              <IonIcon icon={pulseOutline} />
              What This Organ Does
            </h4>
            <p>{organ.organFunction || organ.shortSummary}</p>
          </div>

          {/* Fact #3: When it can be donated */}
          <div className="organ-fact-block">
            <h4>
              <IonIcon icon={timeOutline} />
              When It Can Be Donated
            </h4>
            <p>{organ.whenCanDonate}</p>
          </div>

          {/* Quick Video Preview Strip */}
          {activeVideo && (
            <button
              type="button"
              className="organ-video-preview-strip"
              onClick={() => onViewModeChange('video')}
            >
              <div className="organ-video-thumb-icon">
                <IonIcon icon={playCircleOutline} />
              </div>
              <div className="organ-video-preview-copy">
                <strong>{activeVideo.title}</strong>
                <span>
                  Watch awareness video
                  {durationLabel ? ` • ${durationLabel}` : ''}
                </span>
              </div>
            </button>
          )}

          {/* Source & Transplants Footnote */}
          <div className="organ-stats-footnote">
            {organ.transplantsPerYear ? (
              <span>
                Approx. {organ.transplantsPerYear.toLocaleString()} transplants/yr •{' '}
              </span>
            ) : null}
            <span>
              Source: {organ.statsSource || 'NOTTO / MOHFW awareness estimates'}
              {organ.statsUpdatedYear ? ` (${organ.statsUpdatedYear})` : ''}
            </span>
          </div>
        </div>
      ) : (
        <div className="organ-video-panel">
          {availableVideos.length > 1 && (
            <div className="organ-video-lang-row">
              {availableVideos.map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  className={`organ-lang-chip ${
                    activeVideo?.id === vid.id ? 'active' : ''
                  }`}
                  onClick={() => {
                    setSelectedVideoId(vid.id);
                    setIsIframeMounted(false);
                  }}
                >
                  {getLanguageLabel(vid.language)}
                </button>
              ))}
            </div>
          )}

          {activeVideo ? (
            embedVideoId ? (
              <div className="organ-video-embed-wrap">
                {isIframeMounted ? (
                  <iframe
                    key={`${organ.slug}-${embedVideoId}`}
                    className="organ-video-iframe"
                    src={`https://www.youtube-nocookie.com/embed/${embedVideoId}?autoplay=1&playsinline=1&rel=0`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    className="organ-video-poster-btn"
                    onClick={() => setIsIframeMounted(true)}
                  >
                    <img
                      src={
                        activeVideo.thumbnailUrl ||
                        `https://img.youtube.com/vi/${embedVideoId}/hqdefault.jpg`
                      }
                      alt={activeVideo.title}
                      className="organ-video-poster-img"
                    />
                    <div className="organ-video-poster-overlay">
                      <IonIcon icon={playCircleOutline} />
                      <span>Tap to Play Video</span>
                    </div>
                  </button>
                )}
                <div className="organ-video-meta-row">
                  <strong>{activeVideo.title}</strong>
                  <a
                    href={activeVideo.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="organ-youtube-fallback-link"
                  >
                    Open on YouTube <IonIcon icon={openOutline} />
                  </a>
                </div>
              </div>
            ) : (
              <div className="organ-video-external-card">
                <div className="organ-video-external-icon">
                  <IonIcon icon={playCircleOutline} />
                </div>
                <h4>{activeVideo.title}</h4>
                <p>
                  Watch curated {organ.name.toLowerCase()} donation awareness videos
                  {durationLabel ? ` (~${durationLabel})` : ''} directly on YouTube.
                </p>
                <IonButton
                  expand="block"
                  color="danger"
                  href={activeVideo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IonIcon slot="start" icon={playCircleOutline} />
                  Watch on YouTube
                </IonButton>
              </div>
            )
          ) : (
            <div className="organ-video-external-card">
              <p>No video is currently configured for {organ.name}.</p>
            </div>
          )}
        </div>
      )}

      {/* Sticky Pledge Call-To-Action */}
      <div className="organ-detail-cta">
        <IonButton
          expand="block"
          color="success"
          onClick={() => onPledgeClick(organ)}
        >
          Pledge Organ Donation (Official NOTTO Portal)
          <IonIcon slot="end" icon={openOutline} />
        </IonButton>
      </div>
    </div>
  );
};

export default OrganDetailContent;
