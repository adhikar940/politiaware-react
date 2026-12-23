import React from 'react';
import { IonIcon } from '@ionic/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DOMAIN_NAV_PAGES } from '../../config/domainNav';
import { DOMAIN_META, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import './DomainInfoNavBar.css';

export interface DomainInfoNavBarProps {
  /** Overrides activeDomain from context when rendered on a specific domain page. */
  domain?: DomainKey;
}

/**
 * Horizontal navigation tab strip shown directly beneath the "Info" tab.
 * Mirrors the exact items, counts, and actions shown in the left SideMenu
 * for that specific domain (single source of truth via DOMAIN_NAV_PAGES).
 */
export const DomainInfoNavBar: React.FC<DomainInfoNavBarProps> = ({ domain }) => {
  const { activeDomain, subTab, setSubTab } = useAdhikar();
  const navigate = useNavigate();
  const location = useLocation();

  if (subTab !== 'info') {
    return null;
  }

  const targetDomain = domain ?? activeDomain;
  const pages = DOMAIN_NAV_PAGES[targetDomain] || DOMAIN_NAV_PAGES.politiaware;
  const meta = DOMAIN_META[targetDomain];

  return (
    <nav
      className="domain-info-navbar"
      aria-label={`${meta.label} section navigation`}
      data-testid={`domain-info-navbar-${targetDomain}`}
    >
      <div className="domain-info-navbar-track">
        {pages.map((page) => {
          const targetPath = page.url.split('?')[0];
          const isSocialTarget = page.url.includes('tab=social');
          const lowerPath = location.pathname.toLowerCase();
          const isSelected =
            !isSocialTarget &&
            (lowerPath === targetPath.toLowerCase() ||
              (targetPath === '/organ/awareness' && lowerPath === '/organ'));

          return (
            <button
              key={`${targetDomain}-${page.url}`}
              type="button"
              className={`domain-info-tab-btn ${isSelected ? 'active' : ''}`}
              style={
                isSelected
                  ? {
                      backgroundColor: meta.accent,
                      borderColor: meta.accent,
                    }
                  : undefined
              }
              aria-current={isSelected ? 'page' : undefined}
              onClick={() => {
                setSubTab(isSocialTarget ? 'social' : 'info');
                navigate(targetPath);
              }}
            >
              {page.customIcon ? (
                <img
                  src={page.customIcon}
                  alt=""
                  aria-hidden="true"
                  className="domain-info-tab-custom-icon"
                />
              ) : (
                page.icon && (
                  <IonIcon
                    icon={page.icon}
                    aria-hidden="true"
                    className="domain-info-tab-icon"
                  />
                )
              )}
              <span className="domain-info-tab-label">{page.title}</span>
              {page.count !== undefined && (
                <span className={`domain-info-tab-count ${isSelected ? 'active' : ''}`}>
                  {page.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default DomainInfoNavBar;
