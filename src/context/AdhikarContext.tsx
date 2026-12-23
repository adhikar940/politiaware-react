import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchGraphQL } from '../services/graphqlService';

export type DomainKey = 'politiaware' | 'organ' | 'sports' | 'general';
export type SubTabKey = 'info' | 'social';
export type PolitiawareTier = 'citizen' | 'adhikar' | 'ex_adhikar';
export type RepresentativeRole = 'MP' | 'MLA' | 'Ward Member' | 'Sarpanch';
export type PresenceStatus = 'active' | 'away' | 'offline';

export interface DomainModulesState {
  politiaware: boolean;
  organ: boolean;
  sports: boolean;
  general: boolean;
}

export interface MemberAccount {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  politiTier: PolitiawareTier;
  politiVerified: boolean;
  hasPledgedOrgan: boolean;
  stateName: string;
  districtName: string;
  modules: DomainModulesState;
  sportInterests: string[];
  createdAt: string;
}

export interface ConstituencySubscription {
  role: RepresentativeRole;
  representativeName: string;
  constituency: string;
  subscribed: boolean;
}

export type FriendStatus = 'accepted' | 'pending_incoming' | 'pending_outgoing' | 'suggested';

export interface FriendMember {
  id: string;
  handle: string;
  displayName: string;
  politiTier: PolitiawareTier;
  politiVerified: boolean;
  hasPledgedOrgan: boolean;
  activeModules: DomainModulesState;
  status: FriendStatus;
  location: string;
  isOnline?: boolean;
}

export interface ChatMessage {
  id: string;
  peerId: string;
  senderId: string;
  content: string;
  createdAt: string;
}

export interface SocialCommentItem {
  id: string;
  postId: string;
  authorHandle: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface SocialPostItem {
  id: string;
  tab: DomainKey;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorTier: PolitiawareTier;
  authorVerified: boolean;
  authorPledgedOrgan?: boolean;
  content: string;
  likes: number;
  likedByMe: boolean;
  createdAt: string;
  comments: SocialCommentItem[];
}

export interface RegisterAccountInput {
  handle: string;
  displayName: string;
  bio?: string;
  politiTier?: PolitiawareTier;
  stateName?: string;
  districtName?: string;
}

interface PersistedState {
  account: MemberAccount | null;
  subscriptions: ConstituencySubscription[];
  friends: FriendMember[];
  posts: SocialPostItem[];
  presenceStatus?: PresenceStatus;
  chatMessages?: ChatMessage[];
}

const STORAGE_KEY = 'adhikar_unified_state_v1';

export const DOMAIN_META: Record<
  DomainKey,
  { label: string; shortLabel: string; route: string; description: string; accent: string }
> = {
  politiaware: {
    label: 'Politiaware',
    shortLabel: 'Politi',
    route: '/home',
    description: 'Civic intelligence, elected representatives, and constituency social updates',
    accent: '#00bfa5',
  },
  organ: {
    label: 'Organ',
    shortLabel: 'Organ',
    route: '/organ',
    description: 'Organ donation awareness, NOTTO/SOTTO directory, official pledge portal & social tab',
    accent: '#10b981',
  },
  sports: {
    label: 'Sports',
    shortLabel: 'Sports',
    route: '/sports',
    description: 'Olympic awareness, physical & mental health benefits, grassroots schemes & social tab',
    accent: '#f59e0b',
  },
  general: {
    label: 'General',
    shortLabel: 'General',
    route: '/general',
    description: 'General text-only social network across your unified Adhikar friend graph',
    accent: '#6366f1',
  },
};

const DEFAULT_SUBSCRIPTIONS: ConstituencySubscription[] = [
  { role: 'MP', representativeName: 'Lok Sabha Constituency MP', constituency: 'Your Parliamentary Seat', subscribed: true },
  { role: 'MLA', representativeName: 'State Assembly MLA', constituency: 'Your Assembly Seat', subscribed: true },
  { role: 'Ward Member', representativeName: 'Municipal Ward Member', constituency: 'Ward 4', subscribed: true },
  { role: 'Sarpanch', representativeName: 'Gram Panchayat Sarpanch', constituency: 'Local Panchayat', subscribed: true },
];

const DEFAULT_FRIENDS: FriendMember[] = [
  {
    id: 'rep-1',
    handle: 'adhikar_ward4',
    displayName: 'Adhikar Representative',
    politiTier: 'adhikar',
    politiVerified: true,
    hasPledgedOrgan: true,
    activeModules: { politiaware: true, organ: true, sports: true, general: true },
    status: 'accepted',
    location: 'Hyderabad, Telangana',
    isOnline: true,
  },
  {
    id: 'friend-1',
    handle: 'amit_citizen',
    displayName: 'Amit Kumar',
    politiTier: 'citizen',
    politiVerified: false,
    hasPledgedOrgan: true,
    activeModules: { politiaware: true, organ: true, sports: true, general: true },
    status: 'accepted',
    location: 'Pune, Maharashtra',
    isOnline: true,
  },
  {
    id: 'friend-2',
    handle: 'priya_sports',
    displayName: 'Priya Nair',
    politiTier: 'citizen',
    politiVerified: false,
    hasPledgedOrgan: false,
    activeModules: { politiaware: true, organ: false, sports: true, general: true },
    status: 'accepted',
    location: 'Kochi, Kerala',
    isOnline: true,
  },
  {
    id: 'req-1',
    handle: 'rajesh_civic',
    displayName: 'Rajesh Sharma',
    politiTier: 'ex_adhikar',
    politiVerified: true,
    hasPledgedOrgan: true,
    activeModules: { politiaware: true, organ: true, sports: false, general: true },
    status: 'pending_incoming',
    location: 'Jaipur, Rajasthan',
    isOnline: true,
  },
  {
    id: 'sug-1',
    handle: 'meera_organ_ngo',
    displayName: 'Meera Deshmukh',
    politiTier: 'citizen',
    politiVerified: false,
    hasPledgedOrgan: true,
    activeModules: { politiaware: false, organ: true, sports: true, general: true },
    status: 'suggested',
    location: 'Nagpur, Maharashtra',
    isOnline: false,
  },
];

const DEFAULT_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    peerId: 'friend-1',
    senderId: 'friend-1',
    content: 'Hi! Did you check the Ward 4 update?',
    createdAt: 'Just now',
  },
];

const DEFAULT_POSTS: SocialPostItem[] = [
  {
    id: 'post-politi-1',
    tab: 'politiaware',
    authorId: 'rep-1',
    authorHandle: 'adhikar_ward4',
    authorName: 'Adhikar (Sitting Rep)',
    authorTier: 'adhikar',
    authorVerified: true,
    content:
      'Completed the development review for Ward 4 infrastructure. Water pipeline sanction and community school library funds approved today.',
    likes: 184,
    likedByMe: false,
    createdAt: '2h ago',
    comments: [
      {
        id: 'c-1',
        postId: 'post-politi-1',
        authorHandle: 'amit_citizen',
        authorName: 'Amit Kumar',
        content: 'Appreciate the transparent ward-level update! Looking forward to the timeline.',
        createdAt: '1h ago',
      },
    ],
  },
  {
    id: 'post-politi-2',
    tab: 'politiaware',
    authorId: 'friend-1',
    authorHandle: 'amit_citizen',
    authorName: 'Amit Kumar',
    authorTier: 'citizen',
    authorVerified: false,
    content:
      'Tracking parliamentary attendance and OBC/SC/ST representation ratios across Lok Sabha and State Assemblies directly on Adhikar.',
    likes: 24,
    likedByMe: false,
    createdAt: '5h ago',
    comments: [],
  },
  {
    id: 'post-organ-1',
    tab: 'organ',
    authorId: 'friend-1',
    authorHandle: 'amit_citizen',
    authorName: 'Amit Kumar',
    authorTier: 'citizen',
    authorVerified: false,
    authorPledgedOrgan: true,
    content:
      'I just completed my organ donation pledge via the official NOTTO government portal and shared the decision with my family. One pledge can save up to 8 lives.',
    likes: 92,
    likedByMe: false,
    createdAt: '3h ago',
    comments: [],
  },
  {
    id: 'post-sports-1',
    tab: 'sports',
    authorId: 'friend-2',
    authorHandle: 'priya_sports',
    authorName: 'Priya Nair',
    authorTier: 'citizen',
    authorVerified: false,
    content:
      'Morning 5km community run at the district stadium today! If India wants stronger Olympic representation in athletics and swimming, daily grassroots participation starts locally.',
    likes: 61,
    likedByMe: false,
    createdAt: '4h ago',
    comments: [],
  },
  {
    id: 'post-general-1',
    tab: 'general',
    authorId: 'friend-1',
    authorHandle: 'amit_citizen',
    authorName: 'Amit Kumar',
    authorTier: 'citizen',
    authorVerified: false,
    content:
      'New weekend community cleanup & youth sports meetup registered with our Ward friends. Text-only updates keep the feed fast even on low bandwidth.',
    likes: 37,
    likedByMe: false,
    createdAt: '6h ago',
    comments: [],
  },
];

function createDefaultDemoAccount(): MemberAccount {
  return {
    id: 'guest-demo',
    handle: 'citizen_adhikar',
    displayName: 'Citizen Member',
    bio: 'Unified Adhikar member across Politiaware, Organ, Sports & General.',
    politiTier: 'citizen',
    politiVerified: false,
    hasPledgedOrgan: false,
    stateName: 'Telangana',
    districtName: 'Hyderabad',
    modules: {
      politiaware: true,
      organ: true,
      sports: true,
      general: true,
    },
    sportInterests: ['athletics', 'badminton'],
    createdAt: new Date().toISOString(),
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        account: parsed.account ?? createDefaultDemoAccount(),
        subscriptions: parsed.subscriptions?.length ? parsed.subscriptions : DEFAULT_SUBSCRIPTIONS,
        friends: parsed.friends?.length ? parsed.friends : DEFAULT_FRIENDS,
        posts: parsed.posts?.length ? parsed.posts : DEFAULT_POSTS,
        presenceStatus: parsed.presenceStatus ?? 'active',
        chatMessages: parsed.chatMessages?.length ? parsed.chatMessages : DEFAULT_CHAT_MESSAGES,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    account: createDefaultDemoAccount(),
    subscriptions: DEFAULT_SUBSCRIPTIONS,
    friends: DEFAULT_FRIENDS,
    posts: DEFAULT_POSTS,
    presenceStatus: 'active',
    chatMessages: DEFAULT_CHAT_MESSAGES,
  };
}

export interface AdhikarContextValue {
  account: MemberAccount | null;
  activeDomain: DomainKey;
  subTab: SubTabKey;
  subscriptions: ConstituencySubscription[];
  friends: FriendMember[];
  posts: SocialPostItem[];
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  presenceStatus: PresenceStatus;
  setPresenceStatus: (status: PresenceStatus) => void;
  cyclePresenceStatus: () => void;
  isRightSidebarOpen: boolean;
  setIsRightSidebarOpen: (open: boolean) => void;
  chatMessages: ChatMessage[];
  activeChatPeerId: string | null;
  isChatMinimized: boolean;
  isChatVisible: boolean;
  unreadChatCount: number;
  openChatWithFriend: (peerId: string) => void;
  toggleChatMinimized: () => void;
  closeChatWindow: () => void;
  sendChatMessage: (peerId: string, content: string) => void;
  setActiveDomain: (domain: DomainKey) => void;
  setSubTab: (tab: SubTabKey) => void;
  createUnifiedAccount: (input: RegisterAccountInput) => MemberAccount;
  signOutAccount: () => void;
  toggleDomainModule: (domain: DomainKey) => void;
  setDomainModule: (domain: DomainKey, active: boolean) => void;
  togglePledgedOrgan: () => void;
  toggleSportInterest: (slug: string) => void;
  toggleSubscription: (role: RepresentativeRole) => void;
  createTextPost: (tab: DomainKey, content: string) => void;
  toggleLikePost: (postId: string) => void;
  addTextComment: (postId: string, content: string) => void;
  sendFriendRequest: (memberId: string) => void;
  acceptFriendRequest: (memberId: string) => void;
  declineFriendRequest: (memberId: string) => void;
  removeFriend: (memberId: string) => void;
  getVisiblePostsForTab: (tab: DomainKey) => SocialPostItem[];
}

const AdhikarContext = createContext<AdhikarContextValue | undefined>(undefined);

export const AdhikarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [account, setAccount] = useState<MemberAccount | null>(initial.account);
  const [subscriptions, setSubscriptions] = useState<ConstituencySubscription[]>(initial.subscriptions);
  const [friends, setFriends] = useState<FriendMember[]>(initial.friends);
  const [posts, setPosts] = useState<SocialPostItem[]>(initial.posts);
  const [activeDomain, setActiveDomainState] = useState<DomainKey>('politiaware');
  const [subTab, setSubTab] = useState<SubTabKey>('info');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [presenceStatus, setPresenceStatus] = useState<PresenceStatus>(
    initial.presenceStatus ?? 'active'
  );
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    initial.chatMessages ?? DEFAULT_CHAT_MESSAGES
  );
  const [activeChatPeerId, setActiveChatPeerId] = useState<string | null>(() => {
    const firstAccepted =
      initial.friends.find((f) => f.status === 'accepted' && f.id === 'friend-1') ||
      initial.friends.find((f) => f.status === 'accepted');
    return firstAccepted?.id ?? null;
  });
  // 1-on-1 chat window is always minimized by default
  const [isChatMinimized, setIsChatMinimized] = useState(true);
  const [isChatVisible, setIsChatVisible] = useState(true);
  const [unreadChatCount, setUnreadChatCount] = useState(1);

  // Persist account, modules, subscriptions, friends, posts, presence & chat locally
  useEffect(() => {
    try {
      const payload: PersistedState = {
        account,
        subscriptions,
        friends,
        posts,
        presenceStatus,
        chatMessages,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [account, subscriptions, friends, posts, presenceStatus, chatMessages]);

  // Best-effort sync of remote social feed when backend /graphql/social/ is reachable
  useEffect(() => {
    const QUERY = `
      query SyncSocialPosts {
        allTextPosts(limit: 20) {
          items {
            id
            tab
            content
            isActive
            createdAt
          }
        }
      }
    `;
    fetchGraphQL(QUERY, undefined, 'social')
      .then((res) => {
        const items = res?.allTextPosts?.items;
        if (!Array.isArray(items) || items.length === 0) return;
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const merged = [...prev];
          for (const item of items) {
            const remoteId = `remote-${item.id}`;
            if (!existingIds.has(remoteId) && item.content) {
              const normalizedTab = (['politiaware', 'organ', 'sports', 'general'].includes(
                String(item.tab).toLowerCase()
              )
                ? String(item.tab).toLowerCase()
                : 'general') as DomainKey;
              merged.unshift({
                id: remoteId,
                tab: normalizedTab,
                authorId: 'remote',
                authorHandle: 'adhikar_member',
                authorName: 'Adhikar Member',
                authorTier: 'citizen',
                authorVerified: false,
                content: item.content,
                likes: 0,
                likedByMe: false,
                createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recently',
                comments: [],
              });
            }
          }
          return merged;
        });
      })
      .catch(() => {
        // Silent fallback to local seeded/persisted social posts
      });
  }, []);

  const setActiveDomain = useCallback(
    (domain: DomainKey) => {
      setActiveDomainState(domain);
      if (domain === 'general') {
        setSubTab('social');
      }
    },
    []
  );

  /**
   * Account creation automatically creates and activates all 4 domains
   * (Politiaware, Organ, Sports, General) and enables default local subscriptions.
   */
  const createUnifiedAccount = useCallback((input: RegisterAccountInput): MemberAccount => {
    const cleanHandle = input.handle.trim().replace(/^@/, '').toLowerCase() || 'citizen_user';
    const tier: PolitiawareTier = input.politiTier || 'citizen';
    const newAccount: MemberAccount = {
      id: `user-${Date.now()}`,
      handle: cleanHandle,
      displayName: input.displayName.trim() || cleanHandle,
      bio: input.bio?.trim() || '',
      politiTier: tier,
      politiVerified: false, // Adhikar / Ex-Adhikar verification happens manually by Adhikar team
      hasPledgedOrgan: false,
      stateName: input.stateName?.trim() || 'Telangana',
      districtName: input.districtName?.trim() || 'Hyderabad',
      modules: {
        politiaware: true,
        organ: true,
        sports: true,
        general: true,
      },
      sportInterests: ['athletics'],
      createdAt: new Date().toISOString(),
    };

    setAccount(newAccount);
    setSubscriptions(DEFAULT_SUBSCRIPTIONS.map((s) => ({ ...s, subscribed: true })));
    setIsAuthModalOpen(false);
    return newAccount;
  }, []);

  const signOutAccount = useCallback(() => {
    setAccount(null);
  }, []);

  const setDomainModule = useCallback(
    (domain: DomainKey, active: boolean) => {
      setAccount((prev) => {
        const base = prev ?? createDefaultDemoAccount();
        const updatedModules = { ...base.modules, [domain]: active };
        if (!active && activeDomain === domain) {
          const fallback = (['politiaware', 'organ', 'sports', 'general'] as DomainKey[]).find(
            (d) => d !== domain && updatedModules[d]
          );
          if (fallback) {
            setActiveDomainState(fallback);
          }
        }
        return { ...base, modules: updatedModules };
      });
    },
    [activeDomain]
  );

  const toggleDomainModule = useCallback(
    (domain: DomainKey) => {
      const current = account?.modules?.[domain] ?? true;
      setDomainModule(domain, !current);
    },
    [account, setDomainModule]
  );

  const togglePledgedOrgan = useCallback(() => {
    setAccount((prev) => {
      if (!prev) return prev;
      return { ...prev, hasPledgedOrgan: !prev.hasPledgedOrgan };
    });
  }, []);

  const toggleSportInterest = useCallback((slug: string) => {
    setAccount((prev) => {
      if (!prev) return prev;
      const exists = prev.sportInterests.includes(slug);
      return {
        ...prev,
        sportInterests: exists
          ? prev.sportInterests.filter((s) => s !== slug)
          : [...prev.sportInterests, slug],
      };
    });
  }, []);

  const toggleSubscription = useCallback((role: RepresentativeRole) => {
    setSubscriptions((prev) =>
      prev.map((sub) => (sub.role === role ? { ...sub, subscribed: !sub.subscribed } : sub))
    );
  }, []);

  const createTextPost = useCallback(
    (tab: DomainKey, content: string) => {
      const trimmed = content.trim().slice(0, 2000);
      if (!trimmed) return;
      const author = account ?? createDefaultDemoAccount();
      const newPost: SocialPostItem = {
        id: `post-${Date.now()}`,
        tab,
        authorId: author.id,
        authorHandle: author.handle,
        authorName: author.displayName,
        authorTier: author.politiTier,
        authorVerified: author.politiVerified,
        authorPledgedOrgan: author.hasPledgedOrgan,
        content: trimmed,
        likes: 0,
        likedByMe: false,
        createdAt: 'Just now',
        comments: [],
      };
      setPosts((prev) => [newPost, ...prev]);
    },
    [account]
  );

  const toggleLikePost = useCallback((postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.likedByMe;
        return {
          ...post,
          likedByMe: nextLiked,
          likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  }, []);

  const addTextComment = useCallback(
    (postId: string, content: string) => {
      const trimmed = content.trim().slice(0, 1000);
      if (!trimmed) return;
      const author = account ?? createDefaultDemoAccount();
      const newComment: SocialCommentItem = {
        id: `comment-${Date.now()}`,
        postId,
        authorHandle: author.handle,
        authorName: author.displayName,
        content: trimmed,
        createdAt: 'Just now',
      };
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, comments: [...post.comments, newComment] } : post
        )
      );
    },
    [account]
  );

  const sendFriendRequest = useCallback((memberId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === memberId ? { ...f, status: 'pending_outgoing' } : f))
    );
  }, []);

  const acceptFriendRequest = useCallback((memberId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === memberId ? { ...f, status: 'accepted' } : f))
    );
  }, []);

  const declineFriendRequest = useCallback((memberId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === memberId ? { ...f, status: 'suggested' } : f))
    );
  }, []);

  const removeFriend = useCallback((memberId: string) => {
    setFriends((prev) =>
      prev.map((f) => (f.id === memberId ? { ...f, status: 'suggested' } : f))
    );
  }, []);

  const cyclePresenceStatus = useCallback(() => {
    setPresenceStatus((prev) => {
      if (prev === 'active') return 'away';
      if (prev === 'away') return 'offline';
      return 'active';
    });
  }, []);

  const openChatWithFriend = useCallback((peerId: string) => {
    setActiveChatPeerId(peerId);
    setIsChatVisible(true);
    setIsChatMinimized(false);
    setUnreadChatCount(0);
  }, []);

  const toggleChatMinimized = useCallback(() => {
    setIsChatMinimized((prev) => {
      const next = !prev;
      if (!next) {
        setUnreadChatCount(0);
      }
      return next;
    });
  }, []);

  const closeChatWindow = useCallback(() => {
    setIsChatVisible(false);
    setIsChatMinimized(true);
  }, []);

  const sendChatMessage = useCallback(
    (peerId: string, content: string) => {
      const trimmed = content.trim().slice(0, 1000);
      if (!trimmed) return;
      const senderId = account?.id ?? 'guest-demo';
      const newMessage: ChatMessage = {
        id: `chat-${Date.now()}`,
        peerId,
        senderId,
        content: trimmed,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, newMessage]);
      setUnreadChatCount(0);
    },
    [account]
  );

  const getVisiblePostsForTab = useCallback(
    (tab: DomainKey): SocialPostItem[] => {
      if (account && !account.modules[tab]) {
        return [];
      }
      const acceptedHandles = new Set(
        friends
          .filter((f) => f.status === 'accepted' && f.activeModules[tab])
          .map((f) => f.handle)
      );
      if (account) {
        acceptedHandles.add(account.handle);
      }
      return posts.filter(
        (post) => post.tab === tab && (acceptedHandles.has(post.authorHandle) || post.authorId === 'remote')
      );
    },
    [account, friends, posts]
  );

  const value: AdhikarContextValue = {
    account,
    activeDomain,
    subTab,
    subscriptions,
    friends,
    posts,
    isAuthModalOpen,
    setIsAuthModalOpen,
    presenceStatus,
    setPresenceStatus,
    cyclePresenceStatus,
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
    setActiveDomain,
    setSubTab,
    createUnifiedAccount,
    signOutAccount,
    toggleDomainModule,
    setDomainModule,
    togglePledgedOrgan,
    toggleSportInterest,
    toggleSubscription,
    createTextPost,
    toggleLikePost,
    addTextComment,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    getVisiblePostsForTab,
  };

  return <AdhikarContext.Provider value={value}>{children}</AdhikarContext.Provider>;
};

export const useAdhikar = (): AdhikarContextValue => {
  const ctx = useContext(AdhikarContext);
  if (!ctx) {
    throw new Error('useAdhikar must be used within an AdhikarProvider');
  }
  return ctx;
};
