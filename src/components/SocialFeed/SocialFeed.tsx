import React, { useRef, useState } from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import {
  chatbubbleOutline,
  heart,
  heartOutline,
  checkmarkCircle,
  addOutline,
  sendOutline,
} from 'ionicons/icons';
import { DOMAIN_META, DomainKey, useAdhikar } from '../../context/AdhikarContext';
import { AdSlot } from '../ads';
import './SocialFeed.css';

interface SocialFeedProps {
  tab: DomainKey;
  compact?: boolean;
  showFloatingPostButton?: boolean;
}

export const SocialFeed: React.FC<SocialFeedProps> = ({
  tab,
  compact = false,
  showFloatingPostButton = false,
}) => {
  const {
    account,
    getVisiblePostsForTab,
    createTextPost,
    toggleLikePost,
    addTextComment,
    setDomainModule,
  } = useAdhikar();

  const [draft, setDraft] = useState('');
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const isTabActive = account?.modules?.[tab] ?? true;
  const visiblePosts = getVisiblePostsForTab(tab);
  const meta = DOMAIN_META[tab];

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    createTextPost(tab, draft);
    setDraft('');
  };

  const handleCommentSubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = commentDrafts[postId] || '';
    if (!text.trim()) return;
    addTextComment(postId, text);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  if (!isTabActive) {
    return (
      <div className="social-feed-disabled-card">
        <h4>{meta.label} Social Tab is Deactivated</h4>
        <p>
          You turned off the {meta.label} domain for your account. Your main account and other domains remain active.
        </p>
        <IonButton size="small" onClick={() => setDomainModule(tab, true)}>
          Re-activate {meta.label}
        </IonButton>
      </div>
    );
  }

  return (
    <div className={`social-feed-wrap ${compact ? 'compact' : ''}`}>
      <div className="social-feed-header">
        <div>
          <h3 className="social-feed-title">{meta.label} Social Feed (Text-Only)</h3>
          <p className="social-feed-subtitle">
            Fast, text-only updates shared with accepted friends active in {meta.label}.
          </p>
        </div>
        <span className="social-feed-pill">{visiblePosts.length} updates</span>
      </div>

      {/* Text-only Composer */}
      <form className="social-composer-card" onSubmit={handlePublish}>
        <textarea
          ref={composerRef}
          className="social-composer-input"
          rows={compact ? 2 : 3}
          maxLength={2000}
          placeholder={`Write a text-only update for ${meta.label}...`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="social-composer-footer">
          <span className="social-char-count">{draft.length}/2000 • Text only</span>
          <IonButton
            type="submit"
            size="small"
            disabled={!draft.trim()}
            className="social-post-btn"
          >
            <IonIcon slot="start" icon={sendOutline} />
            Post
          </IonButton>
        </div>
      </form>

      {/* Feed List with inline AdMob/AdSense Native Ad Card */}
      <div className="social-posts-list">
        {visiblePosts.length === 0 ? (
          <div className="social-empty-state">
            No posts yet in {meta.label}. Share the first text update above!
          </div>
        ) : (
          visiblePosts.map((post, idx) => {
            const showInlineAdAfter = idx === 0;
            const isCommentsOpen = openCommentsFor === post.id;

            return (
              <React.Fragment key={post.id}>
                <article className="social-post-card">
                  <div className="social-post-meta">
                    <div className="social-post-avatar">
                      {post.authorName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="social-post-author-block">
                      <div className="social-post-author-row">
                        <span className="social-post-author">{post.authorName}</span>
                        {post.authorVerified && (
                          <span className="social-verified-badge" title="Verified by Adhikar team">
                            <IonIcon icon={checkmarkCircle} />
                            {post.authorTier === 'ex_adhikar' ? 'Ex-Adhikar' : 'Adhikar'}
                          </span>
                        )}
                        {post.authorPledgedOrgan && (
                          <span className="social-pledge-badge">Pledged</span>
                        )}
                      </div>
                      <span className="social-post-time">
                        @{post.authorHandle} • {post.createdAt}
                      </span>
                    </div>
                  </div>

                  <p className="social-post-content">{post.content}</p>

                  <div className="social-post-actions">
                    <button
                      type="button"
                      className={`social-action-btn ${post.likedByMe ? 'liked' : ''}`}
                      onClick={() => toggleLikePost(post.id)}
                    >
                      <IonIcon icon={post.likedByMe ? heart : heartOutline} />
                      <span>Like {post.likes}</span>
                    </button>

                    <button
                      type="button"
                      className="social-action-btn"
                      onClick={() =>
                        setOpenCommentsFor(isCommentsOpen ? null : post.id)
                      }
                    >
                      <IonIcon icon={chatbubbleOutline} />
                      <span>Reply {post.comments.length}</span>
                    </button>
                  </div>

                  {isCommentsOpen && (
                    <div className="social-comments-box">
                      {post.comments.map((c) => (
                        <div key={c.id} className="social-comment-item">
                          <span className="social-comment-author">{c.authorName}</span>
                          <span className="social-comment-text">{c.content}</span>
                        </div>
                      ))}
                      <form
                        className="social-comment-form"
                        onSubmit={(e) => handleCommentSubmit(post.id, e)}
                      >
                        <input
                          type="text"
                          maxLength={1000}
                          placeholder="Write a text reply..."
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                        />
                        <button type="submit">Reply</button>
                      </form>
                    </div>
                  )}
                </article>

                {showInlineAdAfter && (
                  <AdSlot variant="inline-native" className="social-inline-ad" />
                )}
              </React.Fragment>
            );
          })
        )}
      </div>

      {showFloatingPostButton && (
        <button
          type="button"
          className="social-fab-post mobile-only"
          onClick={() => {
            composerRef.current?.focus();
            composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
        >
          <IonIcon icon={addOutline} />
          <span>Post</span>
        </button>
      )}
    </div>
  );
};
