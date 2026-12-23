import React, { useEffect, useState } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import { fetchGraphQL } from '../../services/graphqlService';
import { useAdhikar } from '../../context/AdhikarContext';
import { TopDomainBar, MobileBottomNav } from '../../components/TopDomainBar/TopDomainBar';
import { SocialFeed } from '../../components/SocialFeed/SocialFeed';
import { DomainInfoNavBar } from '../../components/DomainInfoNavBar/DomainInfoNavBar';
import { AdSlot } from '../../components/ads';
import '../DomainPages.css';

interface DisciplineItem {
  id: string | number;
  name: string;
  slug: string;
  isOlympic: boolean;
  summary: string;
  healthBenefits: string;
  grassrootsPathway: string;
}

interface OlympicStatItem {
  id: string | number;
  year: number;
  gamesName: string;
  indianParticipantsCount: number;
  medalsWon: number;
  awarenessNote: string;
}

interface SchemeCenterItem {
  id: string | number;
  name: string;
  schemeType: string;
  officialUrl: string;
  description: string;
}

const FALLBACK_DISCIPLINES: DisciplineItem[] = [
  {
    id: 1,
    name: 'Athletics (Track & Field)',
    slug: 'athletics',
    isOlympic: true,
    summary: 'Foundation Olympic sport with high medal potential and zero-equipment entry.',
    healthBenefits: 'Boosts cardiovascular endurance, bone density, and mental resilience.',
    grassrootsPathway: 'District School Games → Khelo India Youth Games → SAI Athletics Centers.',
  },
  {
    id: 2,
    name: 'Badminton',
    slug: 'badminton',
    isOlympic: true,
    summary: 'Fast-reflex racket sport with strong grassroots coaching infrastructure.',
    healthBenefits: 'Improves agility, hand-eye coordination, and metabolic health.',
    grassrootsPathway: 'District Badminton Association → State Ranking → SAI Gopichand/National Centers.',
  },
  {
    id: 3,
    name: 'Wrestling & Kabaddi',
    slug: 'wrestling',
    isOlympic: true,
    summary: 'Deep rural roots across India with strong Olympic medal pedigree.',
    healthBenefits: 'Builds core strength, balance, flexibility, and youth discipline.',
    grassrootsPathway: 'Local Akhada / District Trials → Khelo India State Centers.',
  },
  {
    id: 4,
    name: 'Swimming',
    slug: 'swimming',
    isOlympic: true,
    summary: 'Under-represented Olympic medal-rich sport (35+ medal events per Games).',
    healthBenefits: 'Low-impact full-body fitness reducing joint stress and diabetes risk.',
    grassrootsPathway: 'Municipal Pools → SFI Age-Group Nationals → TOPS Junior.',
  },
];

const FALLBACK_STATS: OlympicStatItem[] = [
  {
    id: 1,
    year: 2024,
    gamesName: 'Paris Summer Olympics',
    indianParticipantsCount: 117,
    medalsWon: 6,
    awarenessNote: '1.4B population represented by 117 athletes; grassroots diversification is key.',
  },
  {
    id: 2,
    year: 2020,
    gamesName: 'Tokyo Summer Olympics',
    indianParticipantsCount: 124,
    medalsWon: 7,
    awarenessNote: 'Historic athletics gold highlighted the impact of district-to-TOPS talent pathways.',
  },
];

const FALLBACK_SCHEMES: SchemeCenterItem[] = [
  {
    id: 1,
    name: 'Khelo India State Centres of Excellence (KISCE)',
    schemeType: 'Khelo India',
    officialUrl: 'https://kheloindia.gov.in/',
    description: 'Supports state sports hostels, coaching, sports science, and talent identification.',
  },
  {
    id: 2,
    name: 'Target Olympic Podium Scheme (TOPS)',
    schemeType: 'SAI / MYAS',
    officialUrl: 'https://sportsauthorityofindia.nic.in/',
    description: 'Customized training, equipment, and international exposure for elite & junior prospects.',
  },
];

const SportsPage: React.FC = () => {
  const { account, subTab, setSubTab, toggleSportInterest } = useAdhikar();
  const [disciplines, setDisciplines] = useState<DisciplineItem[]>(FALLBACK_DISCIPLINES);
  const [stats, setStats] = useState<OlympicStatItem[]>(FALLBACK_STATS);
  const [schemes, setSchemes] = useState<SchemeCenterItem[]>(FALLBACK_SCHEMES);

  useEffect(() => {
    const SPORTS_QUERY = `
      query GetSportsAwareness {
        allSportDisciplines(limit: 20) {
          items {
            id
            name
            slug
            isOlympic
            summary
            healthBenefits
            grassrootsPathway
          }
        }
        allOlympicAwarenessStats(limit: 10) {
          items {
            id
            year
            gamesName
            indianParticipantsCount
            medalsWon
            awarenessNote
          }
        }
        allSportsSchemeCenters(limit: 10) {
          items {
            id
            name
            schemeType
            officialUrl
            description
          }
        }
      }
    `;

    fetchGraphQL(SPORTS_QUERY, undefined, 'sports')
      .then((res) => {
        if (res?.allSportDisciplines?.items?.length) setDisciplines(res.allSportDisciplines.items);
        if (res?.allOlympicAwarenessStats?.items?.length) setStats(res.allOlympicAwarenessStats.items);
        if (res?.allSportsSchemeCenters?.items?.length) setSchemes(res.allSportsSchemeCenters.items);
      })
      .catch(() => {
        // Fallback to baseline awareness data
      });
  }, []);

  const interests = account?.sportInterests ?? [];

  return (
    <IonPage id="main">
      <TopDomainBar pageSubtitle="Olympic Culture, Health Benefits & Grassroots Sports" />

      <IonContent fullscreen className="domain-page-content">
        <div className="domain-container">
          <div className="sports-hero-banner">
            <h1>Sports Culture, Olympic Awareness &amp; Everyday Health</h1>
            <p>
              Track India&apos;s Olympic participation gaps, discover Khelo India &amp; SAI pathways in your district, and connect with local friends for daily runs and games.
            </p>
          </div>

          <div className="domain-subtabs-row">
            <div className="domain-subtabs">
              <button
                type="button"
                className={`domain-subtab-btn ${subTab === 'info' ? 'active' : ''}`}
                onClick={() => setSubTab('info')}
              >
                Info &amp; Pathways
              </button>
              <button
                type="button"
                className={`domain-subtab-btn ${subTab === 'social' ? 'active' : ''}`}
                onClick={() => setSubTab('social')}
              >
                Sports Social Feed (Text-Only)
              </button>
            </div>
            <span className="domain-tag">{interests.length} Selected Disciplines</span>
          </div>

          {/* Domain left-menu items shown as tabs directly beneath Info */}
          <DomainInfoNavBar domain="sports" />

          <div className="domain-main-grid">
            <div className={`domain-left-col ${subTab === 'social' ? 'desktop-only' : ''}`}>
              <div className="domain-card">
                <div className="domain-card-header">
                  <h2>India Olympic Awareness Snapshot</h2>
                  <span className="domain-tag">Performance Gap</span>
                </div>
                <div className="sports-kpi-strip">
                  <div className="sports-kpi-box">
                    <div className="sports-kpi-num">{stats[0]?.indianParticipantsCount ?? 117}</div>
                    <div className="sports-kpi-label">{stats[0]?.gamesName || 'Paris 2024'} Athletes</div>
                  </div>
                  <div className="sports-kpi-box">
                    <div className="sports-kpi-num">{stats[0]?.medalsWon ?? 6}</div>
                    <div className="sports-kpi-label">Medals Won</div>
                  </div>
                  <div className="sports-kpi-box">
                    <div className="sports-kpi-num">30+</div>
                    <div className="sports-kpi-label">Olympic Disciplines</div>
                  </div>
                </div>
                {stats.map((s) => (
                  <p key={s.id} style={{ margin: '6px 0', fontSize: 13, color: '#475569' }}>
                    <strong>{s.year} {s.gamesName}:</strong> {s.awarenessNote}
                  </p>
                ))}
              </div>

              <div className="domain-card">
                <div className="domain-card-header">
                  <h3>Olympic Disciplines &amp; Health Benefits</h3>
                  <span className="domain-tag">Tap to follow</span>
                </div>
                <div className="organ-grid">
                  {disciplines.map((d) => {
                    const selected = interests.includes(d.slug);
                    return (
                      <div key={d.id} className="organ-item-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <h4>{d.name}</h4>
                          <button
                            type="button"
                            className={`domain-filter-chip ${selected ? 'active' : ''}`}
                            onClick={() => toggleSportInterest(d.slug)}
                          >
                            {selected ? 'Following' : '+ Follow'}
                          </button>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                          <strong>Health:</strong> {d.healthBenefits}
                        </p>
                        <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                          <strong>Pathway:</strong> {d.grassrootsPathway}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="domain-card">
                <div className="domain-card-header">
                  <h3>Grassroots Schemes &amp; Academies</h3>
                </div>
                {schemes.map((sc) => (
                  <div key={sc.id} style={{ padding: '10px 0', borderTop: '1px solid #f1f5f9' }}>
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>{sc.name}</strong>
                    <p style={{ margin: '4px 0 0 0', fontSize: 13, color: '#475569' }}>
                      {sc.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className={`domain-right-col ${subTab === 'info' ? 'desktop-only' : ''}`}>
              <SocialFeed tab="sports" compact showFloatingPostButton />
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

export default SportsPage;
