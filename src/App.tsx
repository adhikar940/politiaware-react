import React, { Suspense, lazy, useEffect } from 'react';
import { IonApp, IonRouterOutlet, IonSpinner, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';
import SideMenu from './components/SideMenu/SideMenu';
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
const CMs = lazy(() => import('./pages/CMs/CMs'));
const Loksabha = lazy(() => import('./pages/Loksabha/Loksabha'));
const Governors = lazy(() => import('./pages/Governors/Governors'));
const Rajyasabha = lazy(() => import('./pages/Rajyasabha/Rajyasabha'));
const Assembly = lazy(() => import('./pages/Assembly/Assembly'));
const Council = lazy(() => import('./pages/Council/Council'));
const OrganPage = lazy(() => import('./pages/Organ/OrganPage'));
const SportsPage = lazy(() => import('./pages/Sports/SportsPage'));
const GeneralSocialPage = lazy(() => import('./pages/General/GeneralSocialPage'));

setupIonicReact();

const RouteFallback: React.FC = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
    <IonSpinner name="crescent" />
  </div>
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
          <IonRouterOutlet id="main">
            <Suspense fallback={<RouteFallback />}>
              <Route path="/" element={<Navigate to="/home" replace />} />
              <Route path="/home" element={<Home />} />
              <Route path="/CMs" element={<CMs />} />
              <Route path="/Loksabha" element={<Loksabha />} />
              <Route path="/Governors" element={<Governors />} />
              <Route path="/Rajyasabha" element={<Rajyasabha />} />
              <Route path="/Assembly" element={<Assembly />} />
              <Route path="/Council" element={<Council />} />
              <Route path="/organ" element={<OrganPage />} />
              <Route path="/sports" element={<SportsPage />} />
              <Route path="/general" element={<GeneralSocialPage initialSection="feed" />} />
              <Route path="/friends" element={<GeneralSocialPage initialSection="friends" />} />
            </Suspense>
          </IonRouterOutlet>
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
