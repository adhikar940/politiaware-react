import React, { useMemo, useState } from 'react';
import { IonIcon } from '@ionic/react';
import {
  chatbubbleEllipsesOutline,
  chevronUpOutline,
  closeOutline,
  removeOutline,
  sendOutline,
} from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import {
  DOMAIN_META,
  DomainKey,
  FriendMember,
  PresenceStatus,
  useAdhikar,
} from '../../context/AdhikarContext';
import { AdSlot } from '../ads';
import './RightSocialSidebar.css';

const DOMAIN_ORDER: DomainKey[] = ['politiaware', 'organ', 'sports', 'general'];

const PRESENCE_LABEL: Record<PresenceStatus, string> = {
  active: 'Active',
  away: 'Away',
  offline: 'Offline',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const RightSocialSidebar: React.FC = () => {
  const navigate = useNavigate();
  const {
    account,
    friends,
    presenceStatus,
    cyclePresenceStatus,
    setDomainModule,
    acceptFriendRequest,
    declineFriendRequest,
    isRightSidebarOpen,
    setIsRightSidebarOpen,
    chatMessages,
    activeChatPeerId,
    isChatMinimized,
    isChatVisible,
    unreadChatCount,
    openChatWithFriend,
    toggleChatMinimized,
    closeChatWindow,
    sendChatMessage,
  } = useAdhikar();

  const [draftMessage, setDraftMessage] = useState('');

  const acceptedFriends = useMemo(
    () => friends.filter((f) => f.status === 'accepted'),
    [friends]
  );

  const incomingRequests = useMemo(
    () => friends.filter((f) => f.status === 'pending_incoming'),
    [friends]
  );

  const onlineFriends = useMemo(
    () => acceptedFriends.filter((f) => f.isOnline !== false),
    [acceptedFriends]
  );

  const activeDomains = useMemo(
    () => DOMAIN_ORDER.filter((d) => account?.modules?.[d] ?? true),
    [account]
  );

  const deactivatedDomains = useMemo(
    () => DOMAIN_ORDER.filter((d) => !(account?.modules?.[d] ?? true)),
    [account]
  );

  const activeCountsByDomain = useMemo(() => {
    const counts: Record<DomainKey, number> = {
      politiaware: 0,
      organ: 0,
      sports: 0,
      general: 0,
    };
    for (const friend of onlineFriends) {
      for (const domain of DOMAIN_ORDER) {
        if (friend.activeModules[domain]) {
          counts[domain] += 1;
        }
      }
    }
    return counts;
  }, [onlineFriends]);

  const activePeer: FriendMember | null = useMemo(() => {
    if (!activeChatPeerId) return acceptedFriends[0] ?? null;
    return friends.find((f) => f.id === activeChatPeerId) ?? acceptedFriends[0] ?? null;
  }, [activeChatPeerId, acceptedFriends, friends]);

  const threadMessages = useMemo(() => {
    if (!activePeer) return [];
    return chatMessages.filter((m) => m.peerId === activePeer.id);
  }, [chatMessages, activePeer]);

  const currentUserId = account?.id ?? 'guest-demo';
  const displayName = account?.displayName || 'Citizen Member';
  const handle = account?.handle || 'guest_preview';

  const handleReactivateHidden = () => {
    for (const domain of deactivatedDomains) {
      setDomainModule(domain, true);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !draftMessage.trim()) return;
    sendChatMessage(activePeer.id, draftMessage);
    setDraftMessage('');
  };

  const handleViewAllFriends = () => {
    setIsRightSidebarOpen(false);
    navigate('/friends');
  };

  return (
    <>
      {isRightSidebarOpen && (
        <div
          className="right-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setIsRightSidebarOpen(false)}
        />
      )}

      <aside
        className={`adhikar-right-sidebar ${isRightSidebarOpen ? 'drawer-open' : ''}`}
        aria-label="Friends, Activity and Chat"
      >
        {/* Mobile/Tablet drawer close bar */}
        <div className="right-sidebar-mobile-header">
          <span className="right-sidebar-mobile-title">Friends &amp; Activity</span>
          <button
            type="button"
            className="right-sidebar-close-btn"
            aria-label="Close friends panel"
            onClick={() => setIsRightSidebarOpen(false)}
          >
            <IonIcon icon={closeOutline} />
          </button>
        </div>

        <div className="right-sidebar-scroll">
          {/* SECTION 1 — Logged-in User Active Status */}
          <section className="rs-user-card" aria-label="Logged-in user status">
            <div className="rs-user-avatar-wrap">
              <div className="rs-user-avatar">{getInitials(displayName)}</div>
              <span
                className={`rs-presence-dot presence-${presenceStatus}`}
                aria-hidden="true"
              />
            </div>
            <div className="rs-user-meta">
              <div className="rs-user-name">{displayName}</div>
              <div className="rs-user-handle">@{handle}</div>
            </div>
            <button
              type="button"
              className={`rs-status-pill presence-${presenceStatus}`}
              onClick={cyclePresenceStatus}
              aria-label={`Change active status, currently ${PRESENCE_LABEL[presenceStatus]}`}
              title="Click to cycle Active / Away / Offline"
            >
              {PRESENCE_LABEL[presenceStatus]}
            </button>
          </section>

          {/* SECTION 2 — Total Friends & Domain Active Counts */}
          <section className="rs-section" aria-label="Friends and domain activity counts">
            <div className="rs-section-header">
              <span className="rs-section-title">Friends &amp; Activity</span>
              <button
                type="button"
                className="rs-link-btn"
                onClick={handleViewAllFriends}
              >
                View All
              </button>
            </div>

            <div className="rs-total-friends-card">
              <span className="rs-total-label">Total Friends</span>
              <span className="rs-total-count" data-testid="total-friends-count">
                {acceptedFriends.length}
              </span>
            </div>

            {activeDomains.length > 0 && (
              <div
                className={`rs-domain-grid ${activeDomains.length === 1 ? 'single-col' : ''}`}
              >
                {activeDomains.map((domain) => {
                  const meta = DOMAIN_META[domain];
                  return (
                    <div
                      key={domain}
                      className="rs-domain-card"
                      data-testid={`domain-active-card-${domain}`}
                    >
                      <div className="rs-domain-name-row">
                        <span
                          className="rs-domain-dot"
                          style={{ backgroundColor: meta.accent }}
                          aria-hidden="true"
                        />
                        <span className="rs-domain-name">{meta.label}</span>
                      </div>
                      <div
                        className="rs-domain-count"
                        data-testid={`domain-active-count-${domain}`}
                      >
                        {activeCountsByDomain[domain]} active
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {deactivatedDomains.length > 0 && (
              <div className="rs-hidden-modules-bar" data-testid="hidden-modules-bar">
                <span className="rs-hidden-modules-text">
                  Hidden: {deactivatedDomains.map((d) => DOMAIN_META[d].label).join(', ')}
                </span>
                <button
                  type="button"
                  className="rs-activate-btn"
                  onClick={handleReactivateHidden}
                >
                  Activate
                </button>
              </div>
            )}
          </section>

          {/* SECTION 3 — Friend Requests */}
          <section className="rs-section" aria-label="Friend requests">
            <div className="rs-section-header">
              <span className="rs-section-title">Friend Requests</span>
              {incomingRequests.length > 0 && (
                <span className="rs-badge-count" data-testid="friend-requests-badge">
                  {incomingRequests.length}
                </span>
              )}
            </div>

            {incomingRequests.length === 0 ? (
              <p className="rs-empty-note">No pending requests</p>
            ) : (
              <div className="rs-request-list">
                {incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rs-request-row"
                    data-testid={`friend-request-${req.id}`}
                  >
                    <div className="rs-avatar-sm">{getInitials(req.displayName)}</div>
                    <div className="rs-request-info">
                      <div className="rs-person-name">{req.displayName}</div>
                      <div className="rs-person-loc">{req.location}</div>
                    </div>
                    <div className="rs-request-actions">
                      <button
                        type="button"
                        className="rs-btn-accept"
                        onClick={() => acceptFriendRequest(req.id)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="rs-btn-decline"
                        onClick={() => declineFriendRequest(req.id)}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 4 — Active Friends */}
          <section className="rs-section" aria-label="Active friends">
            <div className="rs-section-header">
              <span className="rs-section-title">Active Friends</span>
            </div>

            {onlineFriends.length === 0 ? (
              <p className="rs-empty-note">No friends active right now</p>
            ) : (
              <div className="rs-active-friends-list">
                {onlineFriends.map((friend) => (
                  <div key={friend.id} className="rs-active-friend-row">
                    <div className="rs-friend-avatar-wrap">
                      <div className="rs-avatar-sm">{getInitials(friend.displayName)}</div>
                      <span className="rs-online-dot-sm" aria-hidden="true" />
                    </div>
                    <span className="rs-person-name">{friend.displayName}</span>
                    <button
                      type="button"
                      className="rs-chat-icon-btn"
                      aria-label={`Chat with ${friend.displayName}`}
                      onClick={() => openChatWithFriend(friend.id)}
                    >
                      <IonIcon icon={chatbubbleEllipsesOutline} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 5 — Persistent Sponsored Ad Space (reuses shared AdSlot) */}
          <section className="rs-section rs-ad-section" aria-label="Advertisement">
            <AdSlot variant="rectangle-300x250" className="rs-ad-slot" />
          </section>
        </div>

        {/* SECTION 6 — Docked 1-on-1 Chat Window (Minimized by Default) */}
        {isChatVisible && activePeer && (
          <div
            className={`rs-chat-dock ${isChatMinimized ? 'minimized' : 'expanded'}`}
            data-testid="one-on-one-chat-dock"
          >
            <div
              className="rs-chat-header"
              role="button"
              tabIndex={0}
              aria-expanded={!isChatMinimized}
              aria-label={
                isChatMinimized
                  ? `Expand 1-on-1 chat with ${activePeer.displayName}`
                  : `Minimize 1-on-1 chat with ${activePeer.displayName}`
              }
              onClick={toggleChatMinimized}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleChatMinimized();
                }
              }}
            >
              <div className="rs-chat-peer">
                <div className="rs-chat-avatar-wrap">
                  <div className="rs-chat-avatar">{getInitials(activePeer.displayName)}</div>
                  <span className="rs-chat-online-dot" aria-hidden="true" />
                </div>
                <div className="rs-chat-peer-copy">
                  <span className="rs-chat-peer-name">{activePeer.displayName}</span>
                  {!isChatMinimized && <span className="rs-chat-peer-status">Online</span>}
                </div>
              </div>

              <div className="rs-chat-controls">
                {isChatMinimized && unreadChatCount > 0 && (
                  <span className="rs-chat-unread" data-testid="chat-unread-badge">
                    {unreadChatCount}
                  </span>
                )}
                <button
                  type="button"
                  className="rs-chat-header-btn"
                  aria-label={isChatMinimized ? 'Expand chat' : 'Minimize chat'}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleChatMinimized();
                  }}
                >
                  <IonIcon icon={isChatMinimized ? chevronUpOutline : removeOutline} />
                </button>
                {!isChatMinimized && (
                  <button
                    type="button"
                    className="rs-chat-header-btn"
                    aria-label="Close chat"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeChatWindow();
                    }}
                  >
                    <IonIcon icon={closeOutline} />
                  </button>
                )}
              </div>
            </div>

            {!isChatMinimized && (
              <>
                <div className="rs-chat-body" data-testid="chat-messages-list">
                  {threadMessages.length === 0 ? (
                    <div className="rs-chat-empty">
                      Start a 1-on-1 conversation with {activePeer.displayName}.
                    </div>
                  ) : (
                    threadMessages.map((msg) => {
                      const isMine = msg.senderId === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`rs-chat-bubble ${isMine ? 'mine' : 'theirs'}`}
                        >
                          {msg.content}
                        </div>
                      );
                    })
                  )}
                </div>

                <form className="rs-chat-input-row" onSubmit={handleSendChat}>
                  <input
                    type="text"
                    className="rs-chat-input"
                    placeholder="Type a message..."
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    aria-label="Type a message"
                  />
                  <button
                    type="submit"
                    className="rs-chat-send-btn"
                    aria-label="Send message"
                    disabled={!draftMessage.trim()}
                  >
                    <IonIcon icon={sendOutline} />
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
};

export default RightSocialSidebar;
