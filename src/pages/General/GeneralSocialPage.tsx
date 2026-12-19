import React from 'react';
import { IonButton, IonContent, IonPage } from '@ionic/react';
import { DOMAIN_META, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import { TopDomainBar, MobileBottomNav } from '../../components/TopDomainBar/TopDomainBar';
import { SocialFeed } from '../../components/SocialFeed/SocialFeed';
import { AdSlot } from '../../components/ads';
import '../DomainPages.css';

interface GeneralSocialPageProps {
  initialSection?: 'feed' | 'friends';
}

const GeneralSocialPage: React.FC<GeneralSocialPageProps> = ({ initialSection = 'feed' }) => {
  const {
    friends,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    setIsAuthModalOpen,
  } = useAdhikar();

  const acceptedFriends = friends.filter((f) => f.status === 'accepted');
  const incomingRequests = friends.filter((f) => f.status === 'pending_incoming');
  const suggestions = friends.filter(
    (f) => f.status === 'suggested' || f.status === 'pending_outgoing'
  );

  return (
    <IonPage id="main">
      <TopDomainBar
        pageSubtitle={
          initialSection === 'friends'
            ? 'Unified Friends & Connections'
            : 'General Text-Only Social Network'
        }
      />

      <IonContent fullscreen className="domain-page-content">
        <div className="domain-container">
          <div className="domain-main-grid">
            {/* Main Social Feed or Friends Panel */}
            <div className="domain-left-col">
              {initialSection === 'feed' ? (
                <SocialFeed tab="general" showFloatingPostButton />
              ) : (
                <div className="domain-card">
                  <div className="domain-card-header">
                    <h2>Unified Friends Graph</h2>
                    <span className="domain-tag">{acceptedFriends.length} Friends</span>
                  </div>
                  <p style={{ margin: '0 0 12px 0', fontSize: 13, color: '#475569' }}>
                    One friend list shared across Politiaware, Organ, Sports, and General. Each friend appears in the feeds of domains they have active.
                  </p>

                  {incomingRequests.length > 0 && (
                    <>
                      <h3 style={{ fontSize: 14, color: '#0f172a', margin: '10px 0 4px 0' }}>
                        Incoming Friend Requests ({incomingRequests.length})
                      </h3>
                      {incomingRequests.map((req) => (
                        <div key={req.id} className="friend-row">
                          <div className="friend-info">
                            <h4>{req.displayName}</h4>
                            <p>@{req.handle} • {req.location}</p>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <IonButton size="small" onClick={() => acceptFriendRequest(req.id)}>
                              Accept
                            </IonButton>
                            <IonButton
                              size="small"
                              fill="outline"
                              color="medium"
                              onClick={() => declineFriendRequest(req.id)}
                            >
                              Decline
                            </IonButton>
                          </div>
                        </div>
                      ))}
                    </>
                  )}

                  <h3 style={{ fontSize: 14, color: '#0f172a', margin: '14px 0 4px 0' }}>
                    Accepted Friends
                  </h3>
                  {acceptedFriends.map((friend) => (
                    <div key={friend.id} className="friend-row">
                      <div className="friend-info">
                        <h4>{friend.displayName}</h4>
                        <p>@{friend.handle} • {friend.location}</p>
                        <div className="friend-module-dots">
                          {(['politiaware', 'organ', 'sports', 'general'] as DomainKey[])
                            .filter((d) => friend.activeModules[d])
                            .map((d) => (
                              <span key={d} className="friend-module-pill">
                                {DOMAIN_META[d].shortLabel}
                              </span>
                            ))}
                        </div>
                      </div>
                      <IonButton
                        size="small"
                        fill="clear"
                        color="medium"
                        onClick={() => removeFriend(friend.id)}
                      >
                        Remove
                      </IonButton>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Friends Quick Panel + AdSense 300x250 */}
            <div className="domain-right-col">
              <div className="domain-card">
                <div className="domain-card-header">
                  <h3>People &amp; Friend Requests</h3>
                  <IonButton size="small" fill="clear" onClick={() => setIsAuthModalOpen(true)}>
                    Manage Modules
                  </IonButton>
                </div>

                {incomingRequests.map((req) => (
                  <div key={req.id} className="friend-row">
                    <div className="friend-info">
                      <h4>{req.displayName}</h4>
                      <p>@{req.handle} wants to connect</p>
                    </div>
                    <IonButton size="small" onClick={() => acceptFriendRequest(req.id)}>
                      Accept
                    </IonButton>
                  </div>
                ))}

                {suggestions.map((person) => (
                  <div key={person.id} className="friend-row">
                    <div className="friend-info">
                      <h4>{person.displayName}</h4>
                      <p>@{person.handle} • {person.location}</p>
                    </div>
                    <IonButton
                      size="small"
                      fill={person.status === 'pending_outgoing' ? 'outline' : 'solid'}
                      disabled={person.status === 'pending_outgoing'}
                      onClick={() => sendFriendRequest(person.id)}
                    >
                      {person.status === 'pending_outgoing' ? 'Sent' : 'Add Friend'}
                    </IonButton>
                  </div>
                ))}
              </div>

              <AdSlot variant="rectangle-300x250" />
            </div>
          </div>

          <div className="desktop-only">
            <AdSlot variant="leaderboard-728x90" />
          </div>
        </div>
      </IonContent>

      <MobileBottomNav />
    </IonPage>
  );
};

export default GeneralSocialPage;
