export const TITLE = 'The Cartographer of Mauritius';
export const DESCRIPTION =
  'A game about living on Mauritius in September 1598. Walk the shore of Grand Port, draw the animals and plants you meet, and fill the map.';

/** The sections named in the bar under the first picture, in page order. */
export const SECTIONS: { id: string; name: string }[] = [
  { id: 'story', name: 'Story' },
  { id: 'map', name: 'Map' },
  { id: 'teaser', name: 'Teaser' },
  { id: 'animals', name: 'Animals' },
  { id: 'pictures', name: 'Pictures' },
  { id: 'truth', name: 'Truth' },
];

/**
 * The public place to follow the game (a Steam page, for example).
 * While this is empty, the page only says that the game is in the making. Put a full
 * https:// address here and a "Follow the game" link appears.
 */
export const FOLLOW_LINK = '';

/** Returns the address if it can be shown as a link, or null (empty, not https, or not an address). */
export function toFollowHref(link: string): string | null {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export interface Picture {
  file: string;
  alt: string;
  width: number;
  height: number;
}

export interface Animal extends Picture {
  name: string;
  livesToday: boolean;
}

export const ANIMALS: Animal[] = [
  { name: 'The dodo', file: 'ink-dodo', alt: 'Pen drawing from the game: dodo', width: 899, height: 882, livesToday: false },
  { name: 'The red rail', file: 'ink-mauritius-red-rail', alt: 'Pen drawing from the game: Mauritius red rail', width: 480, height: 399, livesToday: false },
  { name: 'The giant tortoise', file: 'ink-domed-mauritius-giant-tortoise', alt: 'Pen drawing from the game: domed Mauritius giant tortoise', width: 480, height: 282, livesToday: false },
  { name: 'Telfair’s skink', file: 'ink-telfairs-skink', alt: 'Pen drawing from the game: Telfair’s skink', width: 480, height: 262, livesToday: true },
  { name: 'The day gecko', file: 'ink-ornate-day-gecko', alt: 'Pen drawing from the game: ornate day gecko', width: 348, height: 480, livesToday: true },
  { name: 'The kestrel', file: 'ink-mauritius-kestrel', alt: 'Pen drawing from the game: Mauritius kestrel', width: 294, height: 480, livesToday: true },
  { name: 'The grey white-eye', file: 'ink-mauritius-grey-white-eye', alt: 'Pen drawing from the game: Mauritius grey white-eye', width: 480, height: 416, livesToday: true },
  { name: 'The flying fox', file: 'ink-mauritian-flying-fox', alt: 'Pen drawing from the game: Mauritian flying fox', width: 480, height: 468, livesToday: true },
];

export interface GalleryPicture extends Picture {
  caption: string;
  /** Flex value: share of the row beside its neighbours. */
  flex: string;
  position: string;
}

export const GALLERY: GalleryPicture[] = [
  { file: 'tortoise', alt: 'A giant tortoise walking over the leaves of the forest floor', caption: 'The giant tortoise takes its time.', flex: '2 1 520px', width: 1400, height: 788, position: '20% 70%' },
  { file: 'gecko', alt: 'A green day gecko on a fan palm leaf', caption: 'A day gecko on a palm leaf.', flex: '1 1 300px', width: 900, height: 919, position: '50% 55%' },
  { file: 'red-rail', alt: 'A red rail between a tree and a fallen trunk on the forest floor', caption: 'The red rail, by a fallen trunk.', flex: '1 1 300px', width: 1100, height: 619, position: '46% 60%' },
  { file: 'waterfall', alt: 'A waterfall coming down a high cliff of dark rock into a pool', caption: 'Sweet water, off the high rocks.', flex: '2 1 520px', width: 1400, height: 788, position: '50% 50%' },
  { file: 'captain', alt: 'The captain on the shore, looking out at his five ships', caption: 'The captain keeps an eye on his ships.', flex: '1 1 420px', width: 1200, height: 675, position: '40% 40%' },
  { file: 'rain', alt: 'The camp in the rain, with the cook at his fire', caption: 'Rain over the camp.', flex: '1 1 420px', width: 1200, height: 675, position: '55% 50%' },
];

export interface Source {
  label: string;
  url: string;
}

const JOURNAL_URL = 'https://distantreader.org/stacks/earlyprint/txt/A08052.txt';
const JOURNAL: Source = { label: 'journal of the voyage, London 1601', url: JOURNAL_URL };
const SAME_JOURNAL: Source = { label: 'the same journal', url: JOURNAL_URL };
const WIKIPEDIA_VOYAGE: Source = { label: 'Wikipedia, in Dutch', url: 'https://nl.wikipedia.org/wiki/Wybrand_van_Warwijck' };

export const TRUE_THINGS: { text: string; sources: Source[] }[] = [
  {
    text: 'Five Dutch ships under Wybrand van Warwijck lay at this shore in September 1598.',
    sources: [{ label: 'Huygens Institute', url: 'https://resources.huygens.knaw.nl/das/detailVoyage/91064' }, WIKIPEDIA_VOYAGE],
  },
  {
    text: 'They came with stinking water and many sick men. Tents and huts were put up on land, and the sick recovered quickly.',
    sources: [JOURNAL],
  },
  { text: 'Parties walked inland for days to look for people. They found nobody.', sources: [SAME_JOURNAL] },
  { text: 'The birds did not fear people, and could be taken by hand.', sources: [SAME_JOURNAL, WIKIPEDIA_VOYAGE] },
  { text: 'The sailors fixed a board to a tree with the arms of Holland, Zeeland and Amsterdam.', sources: [SAME_JOURNAL] },
  {
    text: 'Heyndrick Jolinck, a helmsman of the fleet, drew the harbour that year.',
    sources: [{ label: 'Atlas of Mutual Heritage', url: 'https://www.atlasofmutualheritage.nl/en/id/5878' }],
  },
  {
    text: 'The last widely accepted sighting of a dodo was in 1662, only 64 years later.',
    sources: [{ label: 'Wikipedia, Dodo', url: 'https://en.wikipedia.org/wiki/Dodo' }],
  },
  {
    text: 'The shape of the land comes from measured heights of Grand Port.',
    sources: [
      {
        label: 'Copernicus',
        url: 'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
      },
    ],
  },
];

export const INVENTED_THINGS: string[] = [
  'The desertion in this story is invented.',
  'You, the apprentice, are invented, and so is every word that people say.',
  'The stone cairns, and your climbs up the mountain, are invented. We found no word of them in the old accounts.',
  'The waterfall in the picture, and the ravine around it, are invented.',
  'The voices of the animals are stand-ins or guesses. None is a recording of the real animal.',
  'The painted map was made with AI image generation over the real heights, and then edited.',
];

export interface Sound {
  title: string;
  author: string;
  url: string;
  licence?: Source;
}

const CC_BY_3: Source = { label: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' };
const CC_BY_4: Source = { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };

/** Sounds of the game whose licence asks for a credit wherever credits are shown. */
export const GAME_SOUNDS: Required<Sound>[] = [
  { title: 'Stream Sounds', author: 'kurt', url: 'https://opengameart.org/content/stream-sounds', licence: CC_BY_3 },
  { title: 'Nature Sounds Pack', author: 'Antoinemax', url: 'https://opengameart.org/content/nature-sounds-pack', licence: CC_BY_4 },
  {
    title: 'Gallirallus australis (New Zealand Weka) evening vocalisation on Heaphy Track',
    author: 'Michal Klajban',
    url: 'https://commons.wikimedia.org/wiki/File:Gallirallus_australis_(New_Zealand_Weka)_evening_vocalisation_on_Heaphy_Track,_New_Zealand.wav',
    licence: CC_BY_4,
  },
  { title: 'Ring-Necked Parakeets, Brockwell Park', author: 'philipmill6', url: 'https://archive.org/details/aporee_49277_56163', licence: CC_BY_3 },
  { title: 'Mont-Saint-Guibert, Belgique - Rain in forest', author: 'Vincent Duseigne', url: 'https://archive.org/details/aporee_32271_37080', licence: CC_BY_3 },
  { title: 'Thousands of Bats in the Leopards Hill Caves', author: 'colin.frank', url: 'https://archive.org/details/aporee_68744_79741', licence: CC_BY_3 },
];

/** Every recording heard in the teaser besides the music. All are CC0 or public domain. */
export const TEASER_SOUNDS: Sound[] = [
  { title: 'surf', author: 'randommind', url: 'https://opengameart.org/content/sea-and-river-wave-sounds' },
  { title: 'steps on sand', author: 'peludo', url: 'https://opengameart.org/content/water-splash-and-sand-footsteps' },
  { title: 'wind in the leaves', author: 'john grzinich', url: 'https://archive.org/details/aporee_37592_43037' },
  { title: 'a bulbul of Réunion', author: 'Jean Thevenet', url: 'https://archive.org/details/aporee_47992_54565' },
  { title: 'white-eyes of Réunion', author: 'Jean Thevenet', url: 'https://archive.org/details/aporee_42468_48434' },
  { title: 'a dove, slowed down for the dodo', author: 'mary905', url: 'https://commons.wikimedia.org/wiki/File:Dove_cooing.ogg' },
];
