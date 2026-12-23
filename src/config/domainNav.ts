import {
  homeOutline,
  ribbonOutline,
  businessOutline,
  libraryOutline,
  peopleOutline,
  layersOutline,
  heartOutline,
  trophyOutline,
  chatbubblesOutline,
} from 'ionicons/icons';
import { DomainKey } from '../context/AdhikarContext';

export interface DomainNavPage {
  title: string;
  url: string;
  count?: number | string;
  customIcon?: string;
  icon?: string;
}

export const POLITI_PAGES: DomainNavPage[] = [
  { title: 'Home', url: '/home', icon: homeOutline },
  { title: 'Chief Ministers (CMs)', url: '/CMs', count: 31, customIcon: '/assets/images/cm.png' },
  { title: 'Governors', url: '/Governors', count: 37, icon: ribbonOutline },
  { title: 'Lok Sabha', url: '/Loksabha', count: 544, icon: businessOutline },
  { title: 'Rajya Sabha', url: '/Rajyasabha', count: 244, icon: libraryOutline },
  { title: 'Assembly (MLAs)', url: '/Assembly', count: '4,108', icon: peopleOutline },
  { title: 'Council (MLCs)', url: '/Council', count: 408, icon: layersOutline },
];

export const ORGAN_PAGES: DomainNavPage[] = [
  { title: 'Organ Awareness', url: '/organ/awareness', count: 8, icon: heartOutline },
  { title: 'Organ Social Tab', url: '/organ?tab=social', icon: chatbubblesOutline },
];

export const SPORTS_PAGES: DomainNavPage[] = [
  { title: 'Olympic & Health Awareness', url: '/sports', icon: trophyOutline },
  { title: 'Sports Social Tab', url: '/sports?tab=social', icon: chatbubblesOutline },
];

export const GENERAL_PAGES: DomainNavPage[] = [
  { title: 'General Social Feed', url: '/general', icon: chatbubblesOutline },
  { title: 'Friends & Requests', url: '/friends', icon: peopleOutline },
];

export const DOMAIN_NAV_PAGES: Record<DomainKey, DomainNavPage[]> = {
  politiaware: POLITI_PAGES,
  organ: ORGAN_PAGES,
  sports: SPORTS_PAGES,
  general: GENERAL_PAGES,
};
