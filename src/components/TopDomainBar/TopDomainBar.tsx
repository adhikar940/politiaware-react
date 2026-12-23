import React, { useEffect, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonToolbar,
} from '@ionic/react';
import {
  menuOutline,
  personCircleOutline,
  compassOutline,
  chatbubblesOutline,
  peopleOutline,
  gridOutline,
} from 'ionicons/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { DOMAIN_META, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import { AccountModulesModal } from './AccountModulesModal';
import { AdSlot } from '../ads';
import './TopDomainBar.css';

const SLOGAN_ROTATION = [
  'Equal Power to All',
  'सभी को समान अधिकार',
  'అందరికీ సమాన అధికారం',
  'அனைவருக்கும் சம அதிகாரம்',
  'सर्वांना समान अधिकार',
  'সকলকে সমান অধিকার',
];

const DOMAIN_ORDER: DomainKey[] = ['politiaware', 'organ', 'sports', 'general'];

function inferDomainFromPath(pathname: string): DomainKey | null {
  const lower = pathname.toLowerCase();
  if (lower.startsWith('/organ')) return 'organ';
  if (lower.startsWith('/sports')) return 'sports';
  if (lower.startsWith('/general') || lower.startsWith('/friends')) return 'general';
  if (
    lower.startsWith('/home') ||
    lower.startsWith('/cms') ||
    lower.startsWith('/governors') ||
    lower.startsWith('/loksabha') ||
    lower.startsWith('/rajyasabha') ||
    lower.startsWith('/assembly') ||
    lower.startsWith('/council')
  ) {
    return 'politiaware';
  }
  return null;
}

export const TopDomainBar: React.FC<{ pageSubtitle?: string }> = ({ pageSubtitle }) => {
  const {
    account,
    activeDomain,
    setActiveDomain,
    setSubTab,
    isAuthModalOpen,
    setIsAuthModalOpen,
    friends,
    setIsRightSidebarOpen,
  } = useAdhikar();
  const pendingRequestsCount = friends.filter((f) => f.status === 'pending_incoming').length;
  const navigate = useNavigate();
  const location = useLocation();
  const [sloganIdx, setSloganIdx] = useState(0);

  useEffect(() => {
    const inferred = inferDomainFromPath(location.pathname);
    if (inferred && inferred !== activeDomain) {
      setActiveDomain(inferred);
    }
  }, [location.pathname, activeDomain, setActiveDomain]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSloganIdx((i) => (i + 1) % SLOGAN_ROTATION.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const visibleDomains = DOMAIN_ORDER.filter(
    (d) => account?.modules?.[d] ?? true
  );

  const handleSelectDomain = (domain: DomainKey) => {
    setActiveDomain(domain);
    if (domain === 'general') {
      setSubTab('social');
    }
    navigate(DOMAIN_META[domain].route);
  };

  return (
    <>
      <IonHeader className="adhikar-top-header">
        <IonToolbar className="adhikar-top-toolbar">
          <IonButtons slot="start">
            <IonButton
              aria-label="Open navigation menu"
              onClick={() => document.querySelector('ion-menu')?.open()}
            >
              <IonIcon icon={menuOutline} />
            </IonButton>
          </IonButtons>

          <div className="adhikar-brand-wrap" onClick={() => handleSelectDomain('politiaware')}>
            <img
              src="/assets/images/adhikar_logo.png"
              alt="Adhikar Logo"
              className="adhikar-brand-logo"
            />
            <div className="adhikar-brand-copy">
              <span className="adhikar-brand-name">Adhikar</span>
              <span className="adhikar-brand-slogan" key={sloganIdx}>
                {pageSubtitle || SLOGAN_ROTATION[sloganIdx]}
              </span>
            </div>
          </div>

          {/* Desktop Center Domain Tabs */}
          <div className="adhikar-domain-tabs desktop-only" role="tablist" aria-label="Platform Domains">
            {visibleDomains.map((domain) => {
              const meta = DOMAIN_META[domain];
              const isActive = activeDomain === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`adhikar-domain-tab ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectDomain(domain)}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <IonButtons slot="end">
            <button
              type="button"
              className="adhikar-friends-drawer-btn"
              aria-label="Open friends and activity panel"
              onClick={() => setIsRightSidebarOpen(true)}
            >
              <IonIcon icon={peopleOutline} />
              {pendingRequestsCount > 0 && (
                <span className="adhikar-friends-drawer-badge">{pendingRequestsCount}</span>
              )}
            </button>
            <button
              type="button"
              className="adhikar-account-pill"
              onClick={() => setIsAuthModalOpen(true)}
            >
              <IonIcon icon={personCircleOutline} />
              <span className="account-pill-label">
                {account ? 'Account & Modules' : 'Sign In / Join'}
              </span>
            </button>
          </IonButtons>
        </IonToolbar>

        {/* Mobile/Tablet Domain Switcher Bar */}
        <div className="adhikar-mobile-domain-strip mobile-only" role="tablist" aria-label="Mobile Domain Tabs">
          {visibleDomains.map((domain) => {
            const meta = DOMAIN_META[domain];
            const isActive = activeDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`adhikar-mobile-pill ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectDomain(domain)}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </IonHeader>

      <AccountModulesModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </>
  );
};

/**
 * Mobile/Android bottom bar with safe 320x50 AdMob adaptive banner space directly above it.
 */
export const MobileBottomNav: React.FC = () => {
  const { activeDomain, subTab, setSubTab, setIsAuthModalOpen } = useAdhikar();
  const navigate = useNavigate();
  const location = useLocation();

  const isFriends = location.pathname.toLowerCase().startsWith('/friends');

  return (
    <div className="adhikar-mobile-bottom-dock mobile-only">
      <div className="adhikar-mobile-ad-wrap">
        <AdSlot variant="mobile-adaptive-320x50" />
      </div>
      <nav className="adhikar-mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${!isFriends && subTab === 'info' ? 'active' : ''}`}
          onClick={() => {
            setSubTab('info');
            navigate(DOMAIN_META[activeDomain].route);
          }}
        >
          <IonIcon icon={compassOutline} />
          <span>Explore</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${!isFriends && subTab === 'social' ? 'active' : ''}`}
          onClick={() => {
            setSubTab('social');
            navigate(DOMAIN_META[activeDomain].route);
          }}
        >
          <IonIcon icon={chatbubblesOutline} />
          <span>Social</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${isFriends ? 'active' : ''}`}
          onClick={() => navigate('/friends')}
        >
          <IonIcon icon={peopleOutline} />
          <span>Friends</span>
        </button>

        <button
          type="button"
          className="mobile-nav-btn"
          onClick={() => setIsAuthModalOpen(true)}
        >
          <IonIcon icon={gridOutline} />
          <span>Modules</span>
        </button>
      </nav>
    </div>
  );
};
