import React, { useEffect, useState } from 'react';
import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/react';
import {
  checkmarkCircleOutline,
  openOutline,
  callOutline,
} from 'ionicons/icons';
import { fetchGraphQL } from '../../services/graphqlService';
import { useAdhikar } from '../../context/AdhikarContext';
import { TopDomainBar, MobileBottomNav } from '../../components/TopDomainBar/TopDomainBar';
import { SocialFeed } from '../../components/SocialFeed/SocialFeed';
import { AdSlot } from '../../components/ads';
import '../DomainPages.css';

interface OrganProfileItem {
  id: string | number;
  slug: string;
  name: string;
  bodyRegion: string;
  shortSummary: string;
  waitingCount: number;
  donationTiming: string;
  preservationWindow: string;
}

interface OrganArticleItem {
  id: string | number;
  title: string;
  category: string;
  summary: string;
}

interface OrganNodalItem {
  id: string | number;
  name: string;
  level: string;
  officialPortalUrl: string;
  pledgeUrl: string;
  helpline: string;
}

const FALLBACK_ORGANS: OrganProfileItem[] = [
  {
    id: 1,
    slug: 'kidneys',
    name: 'Kidneys',
    bodyRegion: 'abdomen',
    shortSummary: 'One donor can save 2 lives; living or deceased donation possible.',
    waitingCount: 200000,
    donationTiming: 'living_and_deceased',
    preservationWindow: '24–36 hours',
  },
  {
    id: 2,
    slug: 'liver',
    name: 'Liver',
    bodyRegion: 'abdomen',
    shortSummary: 'Can regenerate; supports both living partial and deceased donation.',
    waitingCount: 80000,
    donationTiming: 'living_and_deceased',
    preservationWindow: '8–12 hours',
  },
  {
    id: 3,
    slug: 'heart',
    name: 'Heart',
    bodyRegion: 'chest',
    shortSummary: 'Critical life-saving transplant after brain-stem death certification.',
    waitingCount: 50000,
    donationTiming: 'deceased_only',
    preservationWindow: '4–6 hours',
  },
  {
    id: 4,
    slug: 'corneas',
    name: 'Eyes (Corneas)',
    bodyRegion: 'head',
    shortSummary: 'Restores sight to 2 people; can be donated even after cardiac death.',
    waitingCount: 100000,
    donationTiming: 'tissue_post_cardiac',
    preservationWindow: 'Up to 6 hours retrieval',
  },
];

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
    officialPortalUrl: 'https://notto.mohfw.gov.in/',
    pledgeUrl: 'https://notto.abdm.gov.in/',
    helpline: '1800-11-4770 (24x7 Toll-Free)',
  },
];

const BODY_REGIONS = [
  { id: 'all', label: 'All Regions' },
  { id: 'head', label: 'Head & Eyes' },
  { id: 'chest', label: 'Chest' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'systemic', label: 'Systemic / Tissue' },
];

const OrganPage: React.FC = () => {
  const { account, subTab, setSubTab, togglePledgedOrgan } = useAdhikar();
  const [regionFilter, setRegionFilter] = useState('all');
  const [organs, setOrgans] = useState<OrganProfileItem[]>(FALLBACK_ORGANS);
  const [articles, setArticles] = useState<OrganArticleItem[]>(FALLBACK_ARTICLES);
  const [nodalCenters, setNodalCenters] = useState<OrganNodalItem[]>(FALLBACK_NODAL);

  useEffect(() => {
    const ORGAN_QUERY = `
      query GetOrganAwareness {
        allOrganProfiles(limit: 20) {
          items {
            id
            slug
            name
            bodyRegion
            shortSummary
            waitingCount
            donationTiming
            preservationWindow
          }
        }
        allOrganAwarenessArticles(limit: 10) {
          items {
            id
            title
            category
            summary
          }
        }
        allOrganNodalCenters(limit: 10) {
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
        if (res?.allOrganProfiles?.items?.length) setOrgans(res.allOrganProfiles.items);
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

  const filteredOrgans =
    regionFilter === 'all'
      ? organs
      : organs.filter((o) => o.bodyRegion === regionFilter);

  const primaryPledgeUrl =
    nodalCenters[0]?.pledgeUrl || 'https://notto.abdm.gov.in/';

  const handleGovtPledgeRedirect = () => {
    fetchGraphQL(
      `
      mutation LogPledgeRedirect($sourceTab: String!, $targetUrl: String!) {
        createOrganPledgeRedirect(data: { sourceTab: $sourceTab, targetUrl: $targetUrl }) {
          id
        }
      }
      `,
      { sourceTab: 'organ', targetUrl: primaryPledgeUrl },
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
              <IonButton color="light" onClick={handleGovtPledgeRedirect}>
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

          <div className="domain-main-grid">
            {/* Left Info Column */}
            <div className={`domain-left-col ${subTab === 'social' ? 'desktop-only' : ''}`}>
              <div className="domain-card">
                <div className="domain-card-header">
                  <h2>Interactive Organ Explorer</h2>
                  <span className="domain-tag">{filteredOrgans.length} Organs</span>
                </div>

                <div className="domain-chip-row">
                  {BODY_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      className={`domain-filter-chip ${regionFilter === reg.id ? 'active' : ''}`}
                      onClick={() => setRegionFilter(reg.id)}
                    >
                      {reg.label}
                    </button>
                  ))}
                </div>

                <div className="organ-grid">
                  {filteredOrgans.map((organ) => (
                    <div key={organ.id} className="organ-item-card">
                      <h4>{organ.name}</h4>
                      <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>
                        {organ.shortSummary}
                      </p>
                      <div className="organ-stat-row">
                        <span>Waiting: {organ.waitingCount.toLocaleString()}+</span>
                        <span>Window: {organ.preservationWindow || 'Varies'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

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
