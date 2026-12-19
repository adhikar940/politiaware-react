import React, { useRef } from 'react';
import {
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonMenuToggle,
  IonBadge,
} from '@ionic/react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  homeOutline,
  ribbonOutline,
  businessOutline,
  libraryOutline,
  peopleOutline,
  layersOutline,
  heartOutline,
  trophyOutline,
  chatbubblesOutline,
  closeOutline,
  addOutline,
  settingsOutline,
} from 'ionicons/icons';
import { DOMAIN_META, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import './SideMenu.css';

interface AppPage {
  title: string;
  url: string;
  count?: number | string;
  customIcon?: string;
  icon?: string;
}

const POLITI_PAGES: AppPage[] = [
  { title: 'Home', url: '/home', icon: homeOutline },
  { title: 'Chief Ministers (CMs)', url: '/CMs', count: 31, customIcon: '/assets/images/cm.png' },
  { title: 'Governors', url: '/Governors', count: 37, icon: ribbonOutline },
  { title: 'Lok Sabha', url: '/Loksabha', count: 544, icon: businessOutline },
  { title: 'Rajya Sabha', url: '/Rajyasabha', count: 244, icon: libraryOutline },
  { title: 'Assembly (MLAs)', url: '/Assembly', count: '4,108', icon: peopleOutline },
  { title: 'Council (MLCs)', url: '/Council', count: 408, icon: layersOutline },
];

const ORGAN_PAGES: AppPage[] = [
  { title: 'Organ Body Explorer', url: '/organ', icon: heartOutline },
  { title: 'Organ Social Tab', url: '/organ?tab=social', icon: chatbubblesOutline },
];

const SPORTS_PAGES: AppPage[] = [
  { title: 'Olympic & Health Awareness', url: '/sports', icon: trophyOutline },
  { title: 'Sports Social Tab', url: '/sports?tab=social', icon: chatbubblesOutline },
];

const GENERAL_PAGES: AppPage[] = [
  { title: 'General Social Feed', url: '/general', icon: chatbubblesOutline },
  { title: 'Friends & Requests', url: '/friends', icon: peopleOutline },
];

const SideMenu: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const menuRef = useRef<HTMLIonMenuElement>(null);
  const {
    account,
    activeDomain,
    setActiveDomain,
    setSubTab,
    subscriptions,
    toggleSubscription,
    setIsAuthModalOpen,
  } = useAdhikar();

  const pagesByDomain: Record<DomainKey, AppPage[]> = {
    politiaware: POLITI_PAGES,
    organ: ORGAN_PAGES,
    sports: SPORTS_PAGES,
    general: GENERAL_PAGES,
  };

  const activePages = pagesByDomain[activeDomain] || POLITI_PAGES;

  return (
    <IonMenu
      contentId="main"
      type="overlay"
      ref={menuRef}
      className="adhikar-sidemenu"
    >
      <IonContent>
        {/* Brand Header */}
        <div className="sidemenu-brand-header">
          <div className="sidemenu-logo-box">
            <img
              src="/assets/images/adhikar_logo.png"
              alt="Adhikar Logo"
              className="sidemenu-logo-img"
            />
          </div>
          <div className="sidemenu-brand-text">
            <h2 className="brand-title">Adhikar</h2>
            <p className="brand-subtitle">Equal Power to All</p>
          </div>
        </div>

        {/* Politiaware Auto-Subscriptions (Constituency) */}
        {activeDomain === 'politiaware' && (
          <div className="sidemenu-subscriptions-box">
            <div className="sidemenu-section-label">Auto-Subscriptions (Constituency)</div>
            <div className="sidemenu-sub-chips">
              {subscriptions.map((sub) => (
                <button
                  key={sub.role}
                  type="button"
                  className={`sidemenu-sub-chip ${sub.subscribed ? 'active' : 'removed'}`}
                  title={
                    sub.subscribed
                      ? `${sub.role} (${sub.constituency}) — click to unsubscribe`
                      : `Re-subscribe to ${sub.role}`
                  }
                  onClick={() => toggleSubscription(sub.role)}
                >
                  <span>{sub.role}</span>
                  <IonIcon icon={sub.subscribed ? closeOutline : addOutline} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Domain-Specific Navigation List */}
        <IonList id="sidemenu-nav-list" lines="none">
          <div className="sidemenu-section-label">
            {activeDomain === 'politiaware'
              ? 'Directory'
              : `${DOMAIN_META[activeDomain].label} Navigation`}
          </div>

          {activePages.map((appPage, index) => {
            const targetPath = appPage.url.split('?')[0];
            const isSocialTarget = appPage.url.includes('tab=social');
            const isSelected =
              !isSocialTarget && location.pathname.toLowerCase() === targetPath.toLowerCase();

            return (
              <IonMenuToggle key={index} autoHide={false}>
                <IonItem
                  className={`sidemenu-item ${isSelected ? 'selected' : ''}`}
                  button
                  onClick={() => {
                    setSubTab(isSocialTarget ? 'social' : 'info');
                    navigate(targetPath);
                    menuRef.current?.close();
                  }}
                  lines="none"
                  detail={false}
                >
                  {appPage.customIcon ? (
                    <img
                      src={appPage.customIcon}
                      alt={appPage.title}
                      slot="start"
                      className="sidemenu-item-icon custom"
                    />
                  ) : (
                    <IonIcon
                      aria-hidden="true"
                      slot="start"
                      icon={appPage.icon}
                      className="sidemenu-item-icon"
                    />
                  )}
                  <IonLabel className="sidemenu-item-label">{appPage.title}</IonLabel>
                  {appPage.count && (
                    <IonBadge
                      slot="end"
                      className={`sidemenu-item-badge ${isSelected ? 'badge-active' : ''}`}
                    >
                      {appPage.count}
                    </IonBadge>
                  )}
                </IonItem>
              </IonMenuToggle>
            );
          })}

          <div className="sidemenu-section-label">Switch Domain</div>
          {(['politiaware', 'organ', 'sports', 'general'] as DomainKey[])
            .filter((d) => account?.modules?.[d] ?? true)
            .map((domainKey) => (
              <IonItem
                key={domainKey}
                className={`sidemenu-item ${activeDomain === domainKey ? 'selected' : ''}`}
                button
                lines="none"
                detail={false}
                onClick={() => {
                  setActiveDomain(domainKey);
                  navigate(DOMAIN_META[domainKey].route);
                  menuRef.current?.close();
                }}
              >
                <span
                  slot="start"
                  className="sidemenu-domain-dot"
                  style={{ backgroundColor: DOMAIN_META[domainKey].accent }}
                />
                <IonLabel className="sidemenu-item-label">
                  {DOMAIN_META[domainKey].label}
                </IonLabel>
              </IonItem>
            ))}

          <IonItem
            className="sidemenu-item"
            button
            lines="none"
            detail={false}
            onClick={() => {
              menuRef.current?.close();
              setIsAuthModalOpen(true);
            }}
          >
            <IonIcon slot="start" icon={settingsOutline} className="sidemenu-item-icon" />
            <IonLabel className="sidemenu-item-label">Account &amp; Modules</IonLabel>
          </IonItem>
        </IonList>

        {/* Footer Status Badge */}
        <div className="sidemenu-footer">
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span>Adhikar Unified Platform</span>
          </div>
          <p className="status-endpoint">
            {account ? `@${account.handle}` : 'Guest Preview'}
          </p>
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default SideMenu;
