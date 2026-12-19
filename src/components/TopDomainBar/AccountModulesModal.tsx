import React, { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/react';
import {
  closeOutline,
  checkmarkCircleOutline,
  personAddOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import {
  DOMAIN_META,
  DomainKey,
  PolitiawareTier,
  useAdhikar,
} from '../../context/AdhikarContext';
import './TopDomainBar.css';

interface AccountModulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DOMAIN_ORDER: DomainKey[] = ['politiaware', 'organ', 'sports', 'general'];

export const AccountModulesModal: React.FC<AccountModulesModalProps> = ({ isOpen, onClose }) => {
  const {
    account,
    createUnifiedAccount,
    signOutAccount,
    setDomainModule,
    setActiveDomain,
  } = useAdhikar();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [politiTier, setPolitiTier] = useState<PolitiawareTier>('citizen');
  const [stateName, setStateName] = useState('Telangana');
  const [districtName, setDistrictName] = useState('Hyderabad');
  const [bio, setBio] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handle.trim() && !displayName.trim()) return;
    createUnifiedAccount({
      handle: handle || displayName.toLowerCase().replace(/\s+/g, '_'),
      displayName: displayName || handle,
      politiTier,
      stateName,
      districtName,
      bio,
    });
    setShowCreateForm(false);
    setHandle('');
    setDisplayName('');
    setBio('');
  };

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose} className="adhikar-account-modal">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Account &amp; Modules</IonTitle>
          <IonButton slot="end" fill="clear" onClick={onClose} aria-label="Close modal">
            <IonIcon icon={closeOutline} />
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {account ? (
          <div className="account-card">
            <div className="account-profile-row">
              <div className="account-avatar-lg">
                {account.displayName.slice(0, 2).toUpperCase()}
              </div>
              <div className="account-profile-info">
                <h3>{account.displayName}</h3>
                <p>@{account.handle} • {account.districtName}, {account.stateName}</p>
                <div className="account-badges">
                  <span className="tier-badge">
                    <IonIcon icon={shieldCheckmarkOutline} />
                    {account.politiTier === 'adhikar'
                      ? 'Adhikar (Sitting Rep)'
                      : account.politiTier === 'ex_adhikar'
                      ? 'Ex-Adhikar (Former Rep)'
                      : 'Citizen Account'}
                  </span>
                  {account.hasPledgedOrgan && (
                    <span className="pledge-badge">
                      <IonIcon icon={checkmarkCircleOutline} /> I Have Pledged
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="account-action-strip">
              <IonButton
                size="small"
                fill="outline"
                onClick={() => setShowCreateForm((v) => !v)}
              >
                <IonIcon slot="start" icon={personAddOutline} />
                {showCreateForm ? 'Hide New Account Form' : 'Create New Account'}
              </IonButton>
              <IonButton size="small" fill="clear" color="medium" onClick={signOutAccount}>
                Sign Out
              </IonButton>
            </div>
          </div>
        ) : (
          <div className="account-card">
            <h3>Create Your Unified Adhikar Account</h3>
            <p className="account-helper-text">
              Creating one account automatically creates and activates all 4 domains (Politiaware, Organ, Sports, General). You can deactivate any domain anytime.
            </p>
          </div>
        )}

        {(showCreateForm || !account) && (
          <form className="register-form-card" onSubmit={handleRegister}>
            <h4>New Account Registration (Auto-activates all 4 domains)</h4>
            <IonItem>
              <IonLabel position="stacked">Full Name</IonLabel>
              <IonInput
                value={displayName}
                placeholder="e.g. Kiran Kumar"
                onIonInput={(e) => setDisplayName(String(e.detail.value ?? ''))}
                required
              />
            </IonItem>
            <IonItem>
              <IonLabel position="stacked">Handle</IonLabel>
              <IonInput
                value={handle}
                placeholder="e.g. kiran_civic"
                onIonInput={(e) => setHandle(String(e.detail.value ?? ''))}
                required
              />
            </IonItem>
            <IonItem>
              <IonLabel position="stacked">Politiaware Account Tier</IonLabel>
              <IonSelect
                value={politiTier}
                onIonChange={(e) => setPolitiTier(e.detail.value as PolitiawareTier)}
              >
                <IonSelectOption value="citizen">Citizen (Open Voluntary)</IonSelectOption>
                <IonSelectOption value="adhikar">Adhikar (Sitting MP/MLA/MLC/Sarpanch — Team Verified)</IonSelectOption>
                <IonSelectOption value="ex_adhikar">Ex-Adhikar (Former Representative — Team Verified)</IonSelectOption>
              </IonSelect>
            </IonItem>
            <IonItem>
              <IonLabel position="stacked">State</IonLabel>
              <IonInput
                value={stateName}
                onIonInput={(e) => setStateName(String(e.detail.value ?? ''))}
              />
            </IonItem>
            <IonItem>
              <IonLabel position="stacked">District</IonLabel>
              <IonInput
                value={districtName}
                onIonInput={(e) => setDistrictName(String(e.detail.value ?? ''))}
              />
            </IonItem>
            <IonItem>
              <IonLabel position="stacked">Purpose / Bio (Optional)</IonLabel>
              <IonInput
                value={bio}
                placeholder="e.g. Civic awareness, organ pledge & youth sports"
                onIonInput={(e) => setBio(String(e.detail.value ?? ''))}
              />
            </IonItem>
            <IonButton expand="block" type="submit" className="ion-margin-top">
              Create Account &amp; Activate All 4 Domains
            </IonButton>
          </form>
        )}

        <div className="modules-switch-card">
          <div className="modules-switch-header">
            <h4>Domain Switches</h4>
            <span>1 Account • Toggle any domain anytime</span>
          </div>

          {DOMAIN_ORDER.map((domainKey) => {
            const meta = DOMAIN_META[domainKey];
            const isChecked = account?.modules?.[domainKey] ?? true;
            return (
              <div key={domainKey} className="module-toggle-row">
                <div
                  className="module-toggle-info"
                  onClick={() => {
                    if (isChecked) {
                      setActiveDomain(domainKey);
                      onClose();
                    }
                  }}
                >
                  <span
                    className="module-dot"
                    style={{ backgroundColor: meta.accent }}
                  />
                  <div>
                    <div className="module-title">
                      {meta.label}: {isChecked ? 'ON' : 'OFF'}
                    </div>
                    <div className="module-desc">{meta.description}</div>
                  </div>
                </div>
                <IonToggle
                  checked={isChecked}
                  aria-label={`Toggle ${meta.label} domain`}
                  onIonChange={(e) => setDomainModule(domainKey, e.detail.checked)}
                />
              </div>
            );
          })}
        </div>
      </IonContent>
    </IonModal>
  );
};
