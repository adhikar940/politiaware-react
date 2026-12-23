import React, { useEffect, useState } from 'react';
import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/react';
import {
  checkmarkCircleOutline,
  openOutline,
  callOutline,
} from 'ionicons/icons';
import { useLocation } from 'react-router-dom';
import { fetchGraphQL } from '../../services/graphqlService';
import { useAdhikar } from '../../context/AdhikarContext';
import { TopDomainBar, MobileBottomNav } from '../../components/TopDomainBar/TopDomainBar';
import { SocialFeed } from '../../components/SocialFeed/SocialFeed';
import { DomainInfoNavBar } from '../../components/DomainInfoNavBar/DomainInfoNavBar';
import { AdSlot } from '../../components/ads';
import { OrganAwarenessExplorer } from '../../components/OrganExplorer/OrganAwarenessExplorer';
import {
  FALLBACK_ORGAN_PROFILES,
  FALLBACK_ORGAN_VIDEOS,
  OrganArticleItem,
  OrganNodalItem,
  OrganProfileItem,
  OrganVideoItem,
} from '../../components/OrganExplorer/organTypes';
import '../DomainPages.css';

const FALLBACK_ARTICLES: OrganArticleItem[] = [
  {
    id: 1,
    title: 'Myth vs Fact: Does pledging affect emergency medical care?',
    category: 'myth_fact',
    summary:
      'Fact: Treating doctors focus 100% on saving your life. Organ retrieval is only considered after independent brain-stem death certification and family consent.',
  },
  {
    id: 2,
    title: 'How the Official Government Organ Pledge Works (NOTTO / ABDM)',
    category: 'pledge_guide',
    summary:
      'Formal pledging happens strictly on the official Government of India NOTTO portal. Adhikar never collects Aadhaar or sensitive medical records.',
  },
];

const FALLBACK_NODAL: OrganNodalItem[] = [
  {
    id: 1,
    name: 'National Organ & Tissue Transplant Organisation (NOTTO)',
    level: 'NOTTO',
    officialPortalUrl: 'https://www.notto.mohfw.gov.in/',
    pledgeUrl: 'https://notto.abdm.gov.in/',
    helpline: '1800-11-4770 (24x7 Toll-Free)',
  },
];

const OrganPage: React.FC = () => {
  const location = useLocation();
  const { account, subTab, setSubTab, togglePledgedOrgan } = useAdhikar();
  const [organs, setOrgans] = useState<OrganProfileItem[]>(FALLBACK_ORGAN_PROFILES);
  const [videos, setVideos] = useState<OrganVideoItem[]>(FALLBACK_ORGAN_VIDEOS);
  const [articles, setArticles] = useState<OrganArticleItem[]>(FALLBACK_ARTICLES);
  const [nodalCenters, setNodalCenters] = useState<OrganNodalItem[]>(FALLBACK_NODAL);

  useEffect(() => {
    if (location.pathname.toLowerCase() === '/organ/awareness' && subTab !== 'info') {
      setSubTab('info');
    }
  }, [location.pathname, subTab, setSubTab]);

  useEffect(() => {
    const ORGAN_QUERY = `
      query GetOrganAwareness {
        allOrganProfiles(
          filters: { isActive: { exact: true } }
          orderBy: ["display_order"]
          limit: 20
        ) {
          items {
            id
            slug
            name
            bodyRegion
            displayOrder
            shortSummary
            organFunction
            waitingCount
            waitingNote
            annualDeathsUnavailable
            deathStatNote
            transplantsPerYear
            statsSource
            statsUpdatedYear
            donationTiming
            whenCanDonate
            preservationWindow
            youtubeUrl
            videoTitle
            videoDurationSec
            posterImageUrl
            defaultViewMode
          }
        }
        allOrganVideos(
          filters: { isActive: { exact: true } }
          limit: 50
        ) {
          items {
            id
            organ {
              id
              slug
            }
            language
            title
            youtubeUrl
            thumbnailUrl
            durationSec
            isPrimary
          }
        }
        allOrganAwarenessArticles(
          filters: { isPublished: { exact: true } }
          limit: 10
        ) {
          items {
            id
            title
            category
            summary
            body
            youtubeUrl
          }
        }
        allOrganNodalCenters(
          filters: { isActive: { exact: true } }
          limit: 10
        ) {
          items {
            id
            name
            level
            officialPortalUrl
            pledgeUrl
            helpline
          }
        }
      }
    `;

    fetchGraphQL(ORGAN_QUERY, undefined, 'organ')
      .then((res) => {
        if (res?.allOrganProfiles?.items?.length) {
          setOrgans(res.allOrganProfiles.items);
        }
        if (res?.allOrganVideos?.items?.length) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mappedVideos: OrganVideoItem[] = res.allOrganVideos.items.map((v: any) => ({
            id: v.id,
            organId: v.organ?.id ?? '',
            organSlug: v.organ?.slug ?? '',
            language: v.language,
            title: v.title,
            youtubeUrl: v.youtubeUrl,
            thumbnailUrl: v.thumbnailUrl,
            durationSec: v.durationSec,
            isPrimary: v.isPrimary,
          }));
          setVideos(mappedVideos);
        }
        if (res?.allOrganAwarenessArticles?.items?.length) {
          setArticles(res.allOrganAwarenessArticles.items);
        }
        if (res?.allOrganNodalCenters?.items?.length) {
          setNodalCenters(res.allOrganNodalCenters.items);
        }
      })
      .catch(() => {
        // Fallback to baseline awareness data
      });
  }, []);

  const primaryPledgeUrl =
    nodalCenters[0]?.pledgeUrl || 'https://notto.abdm.gov.in/';

  const handleGovtPledgeRedirect = (selectedOrgan?: OrganProfileItem) => {
    const sourceTab = selectedOrgan
      ? `organ_awareness:${selectedOrgan.slug}`.slice(0, 32)
      : 'organ';

    fetchGraphQL(
      `
      mutation LogPledgeRedirect($sourceTab: String!, $targetUrl: String!) {
        createOrganPledgeRedirect(data: { sourceTab: $sourceTab, targetUrl: $targetUrl }) {
          id
        }
      }
      `,
      { sourceTab, targetUrl: primaryPledgeUrl },
      'organ'
    ).catch(() => {
      // Best-effort analytics log
    });

    window.open(primaryPledgeUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <IonPage id="main">
      <TopDomainBar pageSubtitle="Organ Donation Awareness & Pledge Portal" />

      <IonContent fullscreen className="domain-page-content">
        <div className="domain-container">
          {/* Official Govt Pledge Hero Banner (Strictly isolated from ad slots) */}
          <div className="organ-pledge-banner">
            <div>
              <h1>Give Life Beyond Life — Pledge Organ Donation</h1>
              <p>
                Explore organ donation facts, myth-busters, and NOTTO/SOTTO helplines. Formal registration takes place directly on the official Government of India portal—Adhikar never stores medical or Aadhaar data.
              </p>
            </div>
            <div className="organ-pledge-actions">
              <IonButton color="light" onClick={() => handleGovtPledgeRedirect()}>
                <IonIcon slot="end" icon={openOutline} />
                Pledge on Official Govt Portal
              </IonButton>
              <IonButton
                fill="outline"
                color="light"
                onClick={togglePledgedOrgan}
              >
                <IonIcon slot="start" icon={checkmarkCircleOutline} />
                {account?.hasPledgedOrgan ? 'Badge Active: I Have Pledged' : 'Mark "I Have Pledged"'}
              </IonButton>
            </div>
          </div>

          {/* Mobile / Responsive Sub-tabs */}
          <div className="domain-subtabs-row">
            <div className="domain-subtabs">
              <button
                type="button"
                className={`domain-subtab-btn ${subTab === 'info' ? 'active' : ''}`}
                onClick={() => setSubTab('info')}
              >
                Info &amp; Awareness
              </button>
              <button
                type="button"
                className={`domain-subtab-btn ${subTab === 'social' ? 'active' : ''}`}
                onClick={() => setSubTab('social')}
              >
                Organ Social Feed (Text-Only)
              </button>
            </div>
            <span className="domain-tag">NOTTO Helpline: 1800-11-4770</span>
          </div>

          {/* Domain left-menu items shown as tabs directly beneath Info */}
          <DomainInfoNavBar domain="organ" />

          <div className="domain-main-grid">
            {/* Left Info Column */}
            <div className={`domain-left-col ${subTab === 'social' ? 'desktop-only' : ''}`}>
              <OrganAwarenessExplorer
                organs={organs}
                videos={videos}
                onPledgeClick={handleGovtPledgeRedirect}
              />

              <div className="domain-card">
                <div className="domain-card-header">
                  <h3>Myth vs Fact &amp; Pledge Guide</h3>
                  <span className="domain-tag">Verified Info</span>
                </div>
                {articles.map((art) => (
                  <div key={art.id} style={{ padding: '10px 0', borderTop: '1px solid #f1f5f9' }}>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: 14, color: '#0f172a' }}>
                      {art.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>{art.summary}</p>
                  </div>
                ))}
              </div>

              <div className="domain-card">
                <div className="domain-card-header">
                  <h3>Official NOTTO / ROTTO / SOTTO Helplines</h3>
                </div>
                {nodalCenters.map((center) => (
                  <div key={center.id} style={{ padding: '8px 0' }}>
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>{center.name}</strong>
                    <div style={{ fontSize: 12, color: '#0f766e', marginTop: 4 }}>
                      <IonIcon icon={callOutline} /> {center.helpline}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Organ Social Feed + Dedicated 300x250 Ad Slot */}
            <div className={`domain-right-col ${subTab === 'info' ? 'desktop-only' : ''}`}>
              <SocialFeed tab="organ" compact showFloatingPostButton />
              <AdSlot variant="rectangle-300x250" />
            </div>
          </div>

          {/* Bottom Leaderboard Banner (Web) */}
          <div className="desktop-only">
            <AdSlot variant="leaderboard-728x90" />
          </div>
        </div>
      </IonContent>

      <MobileBottomNav />
    </IonPage>
  );
};

export default OrganPage;
