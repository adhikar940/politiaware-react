export type DonationTimingType =
  | 'living_and_deceased'
  | 'deceased_only'
  | 'tissue_post_cardiac';

export type OrganViewMode = 'data' | 'video';

export interface OrganProfileItem {
  id: string | number;
  slug: string;
  name: string;
  bodyRegion: string;
  displayOrder?: number;
  shortSummary: string;
  organFunction: string;
  waitingCount: number;
  waitingNote?: string;
  annualDeathsUnavailable: number;
  deathStatNote?: string;
  transplantsPerYear?: number | null;
  statsSource?: string;
  statsUpdatedYear?: number | null;
  donationTiming: DonationTimingType | string;
  whenCanDonate: string;
  preservationWindow: string;
  youtubeUrl?: string;
  videoTitle?: string;
  videoDurationSec?: number | null;
  posterImageUrl?: string;
  defaultViewMode?: OrganViewMode | string;
}

export interface OrganVideoItem {
  id: string | number;
  organId: string | number;
  organSlug?: string;
  language: string;
  title: string;
  youtubeUrl: string;
  thumbnailUrl?: string;
  durationSec?: number | null;
  isPrimary?: boolean;
}

export interface OrganArticleItem {
  id: string | number;
  title: string;
  category: string;
  summary: string;
  body?: string;
  youtubeUrl?: string;
}

export interface OrganNodalItem {
  id: string | number;
  name: string;
  level: string;
  officialPortalUrl: string;
  pledgeUrl: string;
  helpline: string;
}

export const DONATION_TIMING_FILTERS = [
  { id: 'all', label: 'All Organs' },
  { id: 'living_and_deceased', label: 'Living & Deceased' },
  { id: 'deceased_only', label: 'Deceased Only' },
  { id: 'tissue_post_cardiac', label: 'Tissue (Post-Cardiac)' },
] as const;

export function getDonationTimingMeta(timing: string): {
  label: string;
  badgeClass: string;
} {
  switch (timing) {
    case 'living_and_deceased':
      return { label: 'Living & Deceased', badgeClass: 'timing-living' };
    case 'tissue_post_cardiac':
      return { label: 'Tissue (Post-Cardiac)', badgeClass: 'timing-tissue' };
    case 'deceased_only':
    default:
      return { label: 'Deceased Only', badgeClass: 'timing-deceased' };
  }
}

export function normalizeOrganSlug(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (clean === 'kidneys') return 'kidney';
  if (clean === 'lungs') return 'lung';
  if (clean === 'corneas' || clean === 'eyes') return 'cornea';
  if (clean === 'small-intestine' || clean === 'small_intestine') return 'intestine';
  return clean;
}

export function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function formatDurationSec(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getLanguageLabel(lang: string): string {
  switch (lang.toLowerCase()) {
    case 'en':
      return 'English';
    case 'hi':
      return 'Hindi';
    case 'ta':
      return 'Tamil';
    case 'te':
      return 'Telugu';
    case 'kn':
      return 'Kannada';
    case 'ml':
      return 'Malayalam';
    default:
      return lang.toUpperCase();
  }
}

export const FALLBACK_ORGAN_PROFILES: OrganProfileItem[] = [
  {
    id: 1,
    slug: 'heart',
    name: 'Heart',
    bodyRegion: 'chest',
    displayOrder: 1,
    shortSummary: 'Pumps oxygenated blood throughout the body to keep every vital organ and tissue alive.',
    organFunction:
      'The heart circulates oxygen-rich blood and nutrients to the brain, kidneys, liver, and muscles while sending deoxygenated blood to the lungs. End-stage heart failure cannot be sustained long-term without a transplant or mechanical support.',
    waitingCount: 1800,
    waitingNote: 'Approximate active NOTTO registry waitlist; broader clinical need is much higher.',
    annualDeathsUnavailable: 50000,
    deathStatNote:
      'Broad public health estimate of annual end-stage heart failure deaths where donor hearts are unavailable.',
    transplantsPerYear: 250,
    statsSource: 'NOTTO / MOHFW & Indian public health estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'deceased_only',
    whenCanDonate:
      'Can only be donated after certified brain-stem death in an ICU with ventilator support and family consent. One donor heart saves a recipient with end-stage heart failure.',
    preservationWindow: '4–6 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+heart+organ+donation+awareness+India',
    videoTitle: 'Understanding Heart Donation & Brain-Stem Death',
    videoDurationSec: 150,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 2,
    slug: 'kidney',
    name: 'Kidneys',
    bodyRegion: 'abdomen',
    displayOrder: 2,
    shortSummary: 'Filter waste products, toxins, and excess fluid from blood while regulating blood pressure.',
    organFunction:
      'Humans normally have two kidneys that remove metabolic waste as urine, balance minerals like sodium and potassium, help regulate blood pressure, and support red blood cell production. One healthy kidney can sustain normal life.',
    waitingCount: 70000,
    waitingNote: 'Approximate active NOTTO registry waitlist; estimated new end-stage kidney demand is 1.75–2 lakh/yr.',
    annualDeathsUnavailable: 150000,
    deathStatNote:
      'Estimated annual deaths in India among end-stage renal disease patients unable to access transplants or sustained dialysis.',
    transplantsPerYear: 13500,
    statsSource: 'NOTTO / MOHFW & Indian nephrology public estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'living_and_deceased',
    whenCanDonate:
      'Can be donated while living (an eligible adult donor donates one healthy kidney and lives normally with the other) and after certified brain-stem death (both kidneys can save two lives).',
    preservationWindow: '24–36 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+kidney+donation+awareness+India',
    videoTitle: 'Living & Deceased Kidney Donation Explained',
    videoDurationSec: 180,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 3,
    slug: 'liver',
    name: 'Liver',
    bodyRegion: 'abdomen',
    displayOrder: 3,
    shortSummary: 'Detoxifies blood, produces bile for digestion, synthesizes clotting proteins, and stores energy.',
    organFunction:
      'The liver performs over 500 metabolic functions, including filtering toxins, processing nutrients, producing blood-clotting factors, and fighting infections. Uniquely, healthy liver tissue can regenerate to full functional size.',
    waitingCount: 21000,
    waitingNote: 'Approximate active NOTTO registry waitlist; wider annual need is estimated at 50,000–1,00,000.',
    annualDeathsUnavailable: 50000,
    deathStatNote: 'Estimated annual deaths from end-stage liver failure due to acute shortage of donor livers.',
    transplantsPerYear: 4500,
    statsSource: 'NOTTO / MOHFW & Indian public health estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'living_and_deceased',
    whenCanDonate:
      'Can be donated while living (a portion of a healthy liver is transplanted and regenerates in both donor and recipient) or after certified brain-stem death (can sometimes be split for two recipients).',
    preservationWindow: '8–12 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+liver+donation+awareness+India',
    videoTitle: 'How Liver Regeneration Makes Living & Cadaveric Donation Possible',
    videoDurationSec: 165,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 4,
    slug: 'lung',
    name: 'Lungs',
    bodyRegion: 'chest',
    displayOrder: 4,
    shortSummary: 'Bring oxygen into the bloodstream and expel carbon dioxide with every breath.',
    organFunction:
      'The pair of lungs transfers inhaled oxygen across microscopic alveoli into the blood and removes carbon dioxide waste. Severe chronic lung diseases can make breathing impossible without a single or double lung transplant.',
    waitingCount: 950,
    waitingNote: 'Approximate active NOTTO registry waitlist for lung transplants.',
    annualDeathsUnavailable: 15000,
    deathStatNote: 'Estimated annual deaths from end-stage respiratory failure lacking timely donor lungs.',
    transplantsPerYear: 200,
    statsSource: 'NOTTO / MOHFW & Indian public health estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'deceased_only',
    whenCanDonate:
      'Donated primarily after certified brain-stem death in an ICU. Either one lung or both lungs can be transplanted depending on recipient needs and donor lung health.',
    preservationWindow: '4–6 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+lung+donation+awareness+India',
    videoTitle: 'Lung Donation: Giving the Gift of Breath',
    videoDurationSec: 140,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 5,
    slug: 'cornea',
    name: 'Corneas (Eyes)',
    bodyRegion: 'head',
    displayOrder: 5,
    shortSummary: 'The clear front window of the eye that focuses light so a person can see.',
    organFunction:
      'The cornea is the transparent dome covering the front of the eye that refracts light onto the retina. Scarring, infection, or injury causes corneal blindness, which can often be cured completely by corneal transplantation.',
    waitingCount: 100000,
    waitingNote: 'Estimated annual requirement across Indian eye banks to address treatable corneal blindness.',
    annualDeathsUnavailable: 0,
    deathStatNote:
      'Corneal unavailability does not directly cause death, but leaves over 1 lakh people blind each year awaiting sight restoration.',
    transplantsPerYear: 30000,
    statsSource: 'NPCBVI / Eye Bank Association of India & NOTTO awareness estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'tissue_post_cardiac',
    whenCanDonate:
      'Can be donated after natural cardiac death (at home or hospital) within 6 hours of passing, as well as after brain-stem death. Almost anyone of any age can donate corneas to restore sight to two people.',
    preservationWindow: 'Retrieve within 6 hours; preserved up to 14 days',
    youtubeUrl: 'https://www.youtube.com/results?search_query=eye+cornea+donation+awareness+India+NOTTO',
    videoTitle: 'Eye & Cornea Donation: Restoring Sight After Death',
    videoDurationSec: 135,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 6,
    slug: 'pancreas',
    name: 'Pancreas',
    bodyRegion: 'abdomen',
    displayOrder: 6,
    shortSummary: 'Produces insulin to regulate blood sugar and enzymes that digest food.',
    organFunction:
      'The pancreas releases insulin and glucagon to keep blood glucose stable and secretes digestive enzymes into the small intestine. Patients with severe Type 1 diabetes and kidney failure benefit from pancreas or combined kidney-pancreas transplants.',
    waitingCount: 400,
    waitingNote: 'Approximate active registry demand (often combined with kidney waitlist).',
    annualDeathsUnavailable: 5000,
    deathStatNote: 'Estimated annual deaths from severe brittle diabetes and end-organ complications lacking transplant access.',
    transplantsPerYear: 40,
    statsSource: 'NOTTO / Indian transplant registry public estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'deceased_only',
    whenCanDonate:
      'Donated after certified brain-stem death, frequently alongside a kidney for patients with severe insulin-dependent diabetes and renal failure.',
    preservationWindow: '12–18 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=pancreas+organ+donation+awareness+India',
    videoTitle: 'Pancreas Donation & Combined Kidney-Pancreas Transplants',
    videoDurationSec: 120,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 7,
    slug: 'intestine',
    name: 'Small Intestine',
    bodyRegion: 'abdomen',
    displayOrder: 7,
    shortSummary: 'Absorbs water, vitamins, minerals, and nutrients from digested food into the body.',
    organFunction:
      'The small intestine is responsible for over 90% of nutrient absorption. Patients with irreversible intestinal failure who can no longer survive on intravenous nutrition require an intestinal transplant.',
    waitingCount: 150,
    waitingNote: 'Specialized active waitlist for irreversible intestinal failure.',
    annualDeathsUnavailable: 1000,
    deathStatNote: 'Estimated annual deaths from intestinal failure and total parenteral nutrition complications.',
    transplantsPerYear: 15,
    statsSource: 'NOTTO / Indian transplant clinical estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'deceased_only',
    whenCanDonate:
      'Primarily donated after certified brain-stem death in specialized transplant centers (rarely as a living segment donation in select cases).',
    preservationWindow: '6–10 hours',
    youtubeUrl: 'https://www.youtube.com/results?search_query=small+intestine+organ+donation+awareness',
    videoTitle: 'Intestinal Donation: Saving Lives from Intestinal Failure',
    videoDurationSec: 115,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
  {
    id: 8,
    slug: 'skin',
    name: 'Skin Tissue',
    bodyRegion: 'systemic',
    displayOrder: 8,
    shortSummary: 'Protects the body against infection and fluid loss; vital for severe burn survivors.',
    organFunction:
      'Donated skin acts as a biological dressing for patients with major burns and trauma, preventing life-threatening infections, reducing severe pain, and allowing the patient’s own skin to heal safely.',
    waitingCount: 10000,
    waitingNote: 'Estimated annual severe burn cases in India needing cadaveric skin grafts from skin banks.',
    annualDeathsUnavailable: 20000,
    deathStatNote: 'Estimated annual burn-related deaths where infection control via biological skin grafts could improve survival.',
    transplantsPerYear: 1200,
    statsSource: 'National Skin Bank / NOTTO awareness estimates',
    statsUpdatedYear: 2025,
    donationTiming: 'tissue_post_cardiac',
    whenCanDonate:
      'Can be donated after cardiac death (usually within 6 hours) or brain-stem death. Only a very thin outer layer (~0.3 mm) from the back/thighs is retrieved, with no disfigurement.',
    preservationWindow: 'Retrieve within 6 hours; banked up to 5 years',
    youtubeUrl: 'https://www.youtube.com/results?search_query=skin+donation+awareness+India+NOTTO',
    videoTitle: 'Skin Donation: Healing Severe Burn Survivors',
    videoDurationSec: 130,
    posterImageUrl: '',
    defaultViewMode: 'data',
  },
];

export const FALLBACK_ORGAN_VIDEOS: OrganVideoItem[] = [
  {
    id: 1,
    organId: 1,
    organSlug: 'heart',
    language: 'en',
    title: 'Heart Donation & Brain-Stem Death Awareness (English)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+heart+organ+donation+awareness+English',
    durationSec: 150,
    isPrimary: true,
  },
  {
    id: 2,
    organId: 1,
    organSlug: 'heart',
    language: 'hi',
    title: 'हृदय दान और ब्रेन-स्टेम डेथ जागरूकता (Hindi)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+heart+donation+awareness+Hindi',
    durationSec: 160,
    isPrimary: false,
  },
  {
    id: 3,
    organId: 2,
    organSlug: 'kidney',
    language: 'en',
    title: 'Living & Deceased Kidney Donation Explained (English)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+kidney+donation+awareness+English',
    durationSec: 180,
    isPrimary: true,
  },
  {
    id: 4,
    organId: 2,
    organSlug: 'kidney',
    language: 'hi',
    title: 'किडनी दान: जीवित और मरणोपरांत प्रक्रिया (Hindi)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=NOTTO+kidney+donation+awareness+Hindi',
    durationSec: 185,
    isPrimary: false,
  },
];
