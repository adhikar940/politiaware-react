import React, { Suspense, lazy, useEffect, useState } from 'react';
import { IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react';
import { arrowForwardOutline, closeOutline, addOutline } from 'ionicons/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchGraphQL } from '../../services/graphqlService';
import { AdSlot } from '../../components/ads';
import { TopDomainBar, MobileBottomNav } from '../../components/TopDomainBar/TopDomainBar';
import { SocialFeed } from '../../components/SocialFeed/SocialFeed';
import { DomainInfoNavBar } from '../../components/DomainInfoNavBar/DomainInfoNavBar';
import { useAdhikar } from '../../context/AdhikarContext';
import './Home.css';

const CMs = lazy(() => import('../CMs/CMs'));
const Governors = lazy(() => import('../Governors/Governors'));
const Loksabha = lazy(() => import('../Loksabha/Loksabha'));
const Rajyasabha = lazy(() => import('../Rajyasabha/Rajyasabha'));
const Assembly = lazy(() => import('../Assembly/Assembly'));
const Council = lazy(() => import('../Council/Council'));

type PolitiawareSection =
  | 'home'
  | 'cms'
  | 'governors'
  | 'loksabha'
  | 'rajyasabha'
  | 'assembly'
  | 'council';

function resolvePolitiawareSection(pathname: string): PolitiawareSection {
  const lower = pathname.toLowerCase();
  if (lower.startsWith('/cms')) return 'cms';
  if (lower.startsWith('/governors')) return 'governors';
  if (lower.startsWith('/loksabha')) return 'loksabha';
  if (lower.startsWith('/rajyasabha')) return 'rajyasabha';
  if (lower.startsWith('/assembly')) return 'assembly';
  if (lower.startsWith('/council')) return 'council';
  return 'home';
}

interface EntityCount {
  id: string;
  title: string;
  badge: string;
  count: number | string;
  url: string;
  colorClass: string;
  description: string;
}

const DEFAULT_METRICS: EntityCount[] = [
  {
    id: 'cms',
    title: 'Chief Ministers',
    badge: 'CM',
    count: 31,
    url: '/CMs',
    colorClass: 'badge-cm',
    description: 'State Executive Heads',
  },
  {
    id: 'governors',
    title: 'Governors',
    badge: 'GV',
    count: 37,
    url: '/Governors',
    colorClass: 'badge-gv',
    description: 'Constitutional Heads',
  },
  {
    id: 'loksabha',
    title: 'Lok Sabha',
    badge: 'LS',
    count: 544,
    url: '/Loksabha',
    colorClass: 'badge-ls',
    description: 'House of the People',
  },
  {
    id: 'rajyasabha',
    title: 'Rajya Sabha',
    badge: 'RS',
    count: 244,
    url: '/Rajyasabha',
    colorClass: 'badge-rs',
    description: 'Council of States',
  },
  {
    id: 'assembly',
    title: 'Assembly (MLAs)',
    badge: 'MLA',
    count: '4,108',
    url: '/Assembly',
    colorClass: 'badge-mla',
    description: 'State Legislators',
  },
  {
    id: 'council',
    title: 'Council (MLCs)',
    badge: 'MLC',
    count: 408,
    url: '/Council',
    colorClass: 'badge-mlc',
    description: 'Upper House Members',
  },
];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const activeSection = resolvePolitiawareSection(location.pathname);
  const { account, subTab, setSubTab, subscriptions, toggleSubscription, setActiveDomain } =
    useAdhikar();
  const [metrics, setMetrics] = useState<EntityCount[]>(DEFAULT_METRICS);

  // Dynamically fetch live counts from Politiaware GraphQL backend
  useEffect(() => {
    const COUNT_QUERY = `
      query GetPortalSummary {
        allCms(limit: 1) { total }
        allGovernors(limit: 1) { total }
        allLokSabhaMPs(limit: 1) { total }
        allRajyasabhaMPs(limit: 1) { total }
        allMLAs(limit: 1) { total }
        allMLCs(limit: 1) { total }
      }
    `;

    fetchGraphQL(COUNT_QUERY, undefined, 'politi')
      .then((res) => {
        if (res) {
          setMetrics([
            { ...DEFAULT_METRICS[0], count: res.allCms?.total ?? 31 },
            { ...DEFAULT_METRICS[1], count: res.allGovernors?.total ?? 37 },
            { ...DEFAULT_METRICS[2], count: res.allLokSabhaMPs?.total ?? 544 },
            { ...DEFAULT_METRICS[3], count: res.allRajyasabhaMPs?.total ?? 244 },
            { ...DEFAULT_METRICS[4], count: (res.allMLAs?.total ?? 4108).toLocaleString() },
            { ...DEFAULT_METRICS[5], count: res.allMLCs?.total ?? 408 },
          ]);
        }
      })
      .catch(() => {
        // Fallback to verified baseline data
      });
  }, []);

  const showOrganCard = account?.modules?.organ ?? true;
  const showSportsCard = account?.modules?.sports ?? true;

  const renderEmbeddedSection = () => {
    switch (activeSection) {
      case 'cms':
        return <CMs embedded />;
      case 'governors':
        return <Governors embedded />;
      case 'loksabha':
        return <Loksabha embedded />;
      case 'rajyasabha':
        return <Rajyasabha embedded />;
      case 'assembly':
        return <Assembly embedded />;
      case 'council':
        return <Council embedded />;
      default:
        return null;
    }
  };

  return (
    <IonPage id="main-content">
      <TopDomainBar />

      <IonContent fullscreen className="home-page-content">
        <div className="home-container home-unified-container">
          {/* Sub-tabs Row */}
          <div className="home-subtabs-row">
            <div className="home-subtabs">
              <button
                type="button"
                className={`home-subtab-btn ${subTab === 'info' ? 'active' : ''}`}
                onClick={() => setSubTab('info')}
              >
                Info &amp; Analytics
              </button>
              <button
                type="button"
                className={`home-subtab-btn ${subTab === 'social' ? 'active' : ''}`}
                onClick={() => setSubTab('social')}
              >
                Social Network (Text-Only)
              </button>
            </div>

            <div className="home-autosub-inline">
              <span className="home-autosub-label">Auto-Subscriptions:</span>
              {subscriptions.map((sub) => (
                <button
                  key={sub.role}
                  type="button"
                  className={`home-sub-chip ${sub.subscribed ? 'active' : 'removed'}`}
                  onClick={() => toggleSubscription(sub.role)}
                  title={sub.subscribed ? 'Remove subscription' : 'Re-subscribe'}
                >
                  <span>{sub.role}</span>
                  <IonIcon icon={sub.subscribed ? closeOutline : addOutline} />
                </button>
              ))}
            </div>
          </div>

          {/* Domain left-menu items shown as tabs directly beneath Info */}
          <DomainInfoNavBar domain="politiaware" />

          {activeSection !== 'home' ? (
            subTab === 'info' ? (
              <Suspense
                fallback={
                  <div className="home-embedded-loading">
                    <IonSpinner name="crescent" />
                  </div>
                }
              >
                {renderEmbeddedSection()}
              </Suspense>
            ) : (
              <div className="home-social-col">
                <SocialFeed tab="politiaware" showFloatingPostButton />
                <AdSlot variant="rectangle-300x250" />
              </div>
            )
          ) : (
            <>
              {/* Unified Desktop 2-Column Split (Info & Analytics Left | Social Feed + 300x250 Ad Right) */}
              <div className="home-split-grid">
            {/* Left Info & Analytics Column */}
            <div className={`home-info-col ${subTab === 'social' ? 'desktop-only-col' : ''}`}>
              {/* Hero Section */}
              <div className="home-hero-card">
                <div className="home-hero-badge">
                  <span>🇮🇳</span>
                  <span>Politiaware • Civic Representation Portal</span>
                </div>
                <h1 className="home-hero-title">Indian Governance &amp; Parliamentary Intelligence</h1>
                <p className="home-hero-desc">
                  Real-time institutional mapping, OBC/SC/ST &amp; coalition representation analytics, and constituency updates across Union, State, and Local bodies.
                </p>
              </div>

              {/* Institutional KPI Metric Cards Grid */}
              <div className="home-metrics-grid">
                {metrics.map((item) => (
                  <div
                    key={item.id}
                    className="metric-kpi-card"
                    onClick={() => navigate(item.url)}
                  >
                    <div className="metric-card-top">
                      <div className={`metric-icon-badge ${item.colorClass}`}>
                        {item.badge}
                      </div>
                      <IonIcon icon={arrowForwardOutline} className="metric-arrow" />
                    </div>
                    <div>
                      <div className="metric-number">{item.count}</div>
                      <div className="metric-label">{item.title}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Representation Chart */}
              <div className="home-chart-card">
                <div className="home-card-header">
                  <h3 className="home-card-title">
                    <span className="card-title-dot"></span>
                    <span>Elected Representation by Political Coalition</span>
                  </h3>
                  <span className="home-card-tag">Aggregate Overview</span>
                </div>

                <div className="home-dual-charts">
                  <div className="home-pie-box">
                    <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="38" stroke="#f1f5f9" strokeWidth="16" fill="none"></circle>
                      <circle cx="50" cy="50" r="38" stroke="#f97316" strokeWidth="16" strokeDasharray="105 238" strokeDashoffset="0" fill="none"></circle>
                      <circle cx="50" cy="50" r="38" stroke="#2563eb" strokeWidth="16" strokeDasharray="62 238" strokeDashoffset="-105" fill="none"></circle>
                      <circle cx="50" cy="50" r="38" stroke="#10b981" strokeWidth="16" strokeDasharray="71 238" strokeDashoffset="-167" fill="none"></circle>
                    </svg>
                    <div className="home-pie-center">
                      <span className="home-pie-number">5.3k+</span>
                      <span className="home-pie-sub">Leaders</span>
                    </div>
                  </div>

                  <div className="home-bar-list">
                    <div className="home-bar-item">
                      <div className="home-bar-info">
                        <span>Bharatiya Janata Party (BJP &amp; Allies)</span>
                        <span>2,340 (44.2%)</span>
                      </div>
                      <div className="home-bar-track">
                        <div className="home-bar-fill" style={{ width: '44.2%', backgroundColor: '#f97316' }}></div>
                      </div>
                    </div>

                    <div className="home-bar-item">
                      <div className="home-bar-info">
                        <span>Indian National Congress (INC &amp; Allies)</span>
                        <span>1,380 (26.0%)</span>
                      </div>
                      <div className="home-bar-track">
                        <div className="home-bar-fill" style={{ width: '26%', backgroundColor: '#2563eb' }}></div>
                      </div>
                    </div>

                    <div className="home-bar-item">
                      <div className="home-bar-info">
                        <span>Regional Parties &amp; Independents</span>
                        <span>1,592 (29.8%)</span>
                      </div>
                      <div className="home-bar-track">
                        <div className="home-bar-fill" style={{ width: '29.8%', backgroundColor: '#10b981' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Jump Directory */}
              <div className="home-directory-section">
                <div className="home-card-header">
                  <h3 className="home-card-title">
                    <span className="card-title-dot" style={{ backgroundColor: '#10b981' }}></span>
                    <span>Institutional Explorers Directory</span>
                  </h3>
                  <span className="home-card-tag">Direct Access</span>
                </div>

                <div className="home-dir-grid">
                  {metrics.map((item) => (
                    <div key={item.id} className="home-dir-item" onClick={() => navigate(item.url)}>
                      <div>
                        <div className="home-dir-item-title">{item.title}</div>
                        <div className="home-dir-item-subtitle">{item.description}</div>
                      </div>
                      <IonIcon icon={arrowForwardOutline} className="metric-arrow" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Politiaware Social Feed + 300x250 Google AdSense / AdMob Card */}
            <div className={`home-social-col ${subTab === 'info' ? 'desktop-only-col' : ''}`}>
              <SocialFeed tab="politiaware" compact showFloatingPostButton />
              <AdSlot variant="rectangle-300x250" />
            </div>
          </div>

          {/* Cross-Domain Quick Switch Cards (Organ & Sports) */}
          {(showOrganCard || showSportsCard) && (
            <div className="home-cross-domain-strip">
              {showOrganCard && (
                <div
                  className="home-domain-teaser organ"
                  onClick={() => {
                    setActiveDomain('organ');
                    navigate('/organ');
                  }}
                >
                  <div>
                    <strong>Organ: Body Explorer &amp; Govt Pledge CTA</strong>
                    <span>NOTTO/SOTTO helplines, organ facts &amp; text social feed</span>
                  </div>
                  <IonIcon icon={arrowForwardOutline} />
                </div>
              )}
              {showSportsCard && (
                <div
                  className="home-domain-teaser sports"
                  onClick={() => {
                    setActiveDomain('sports');
                    navigate('/sports');
                  }}
                >
                  <div>
                    <strong>Sports: Olympic Stats &amp; Grassroots Schemes</strong>
                    <span>Health benefits, Khelo India pathways &amp; sports feed</span>
                  </div>
                  <IonIcon icon={arrowForwardOutline} />
                </div>
              )}
            </div>
          )}

          {/* Bottom 728x90 Responsive Google AdSense Leaderboard (Web) */}
          <div className="desktop-only">
            <AdSlot variant="leaderboard-728x90" />
          </div>
            </>
          )}
        </div>
      </IonContent>

      <MobileBottomNav />
    </IonPage>
  );
};

export default Home;
