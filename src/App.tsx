import React, { Suspense, lazy, useEffect } from 'react';
import { IonApp, IonPage, IonRouterOutlet, IonSpinner, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route, Routes } from 'react-router-dom';
import SideMenu from './components/SideMenu/SideMenu';
import RightSocialSidebar from './components/RightSocialSidebar/RightSocialSidebar';
import Home from './pages/Home/Home';
import { AdhikarProvider } from './context/AdhikarContext';
import { syncLatestDatabaseFromR2 } from './services/sqliteService';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Theme variables */
import './theme/variables.css';
import { ForceUpdateModal } from './components/ForceUpdateModal';
import { useAppUpdate } from './customhooks/useAppUpdate';

// Lazy-loaded feature pages keep initial bundle fast across web and Android WebView
const OrganPage = lazy(() => import('./pages/Organ/OrganPage'));
const SportsPage = lazy(() => import('./pages/Sports/SportsPage'));
const GeneralSocialPage = lazy(() => import('./pages/General/GeneralSocialPage'));

setupIonicReact();

const RouteFallback: React.FC = () => (
  <IonPage>
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
      <IonSpinner name="crescent" />
    </div>
  </IonPage>
);

const withSuspense = (node: React.ReactNode) => (
  <Suspense fallback={<RouteFallback />}>{node}</Suspense>
);

const App: React.FC = () => {
  const { updateInfo, isOpen, dismissUpdate } = useAppUpdate();

  useEffect(() => {
    // Non-blocking background check and update from Cloudflare R2
    syncLatestDatabaseFromR2();
  }, []);

  return (
    <IonApp>
      <AdhikarProvider>
        <IonReactRouter>
          {/* Persistent Context-Aware Side Menu */}
          <SideMenu />
          <div className="adhikar-app-shell">
            <div className="adhikar-main-outlet">
              <IonRouterOutlet id="main">
                <Routes>
                  <Route path="/" element={<Navigate to="/home" replace />} />
                  <Route path="/home" element={<Home />} />
                  <Route path="/CMs" element={<Home />} />
                  <Route path="/Loksabha" element={<Home />} />
                  <Route path="/Governors" element={<Home />} />
                  <Route path="/Rajyasabha" element={<Home />} />
                  <Route path="/Assembly" element={<Home />} />
                  <Route path="/Council" element={<Home />} />
                  <Route path="/organ" element={withSuspense(<OrganPage />)} />
                  <Route path="/organ/awareness" element={withSuspense(<OrganPage />)} />
                  <Route path="/sports" element={withSuspense(<SportsPage />)} />
                  <Route
                    path="/general"
                    element={withSuspense(<GeneralSocialPage initialSection="feed" />)}
                  />
                  <Route
                    path="/friends"
                    element={withSuspense(<GeneralSocialPage initialSection="friends" />)}
                  />
                </Routes>
              </IonRouterOutlet>
            </div>
            {/* Persistent Right Sidebar common across every page */}
            <RightSocialSidebar />
          </div>
        </IonReactRouter>
      </AdhikarProvider>

      {/* Remote Config App Version Update Gate (Mandatory & Optional) */}
      <ForceUpdateModal
        updateInfo={updateInfo}
        isOpen={isOpen}
        onDismiss={dismissUpdate}
      />
    </IonApp>
  );
};

export default App;
