export interface BouquetDefinition {
  id: string;
  numeral: string;
  chapterTag: string;
  headlineLines: [string, string, string]; // 3rd line renders in italic accent
  shortLine: string;
  price: string;
  watermarkWord: string;
  imagePath: string;
  speciesList: string;
  sentFor: string;
  cardReads: string;
  bouquetStyleName: string;
  palette: {
    bgTop: string;
    bgBottom: string;
    isDark: boolean;
    accent: string;
    ribbon: string;
    ribbonEdge: string;
    petalIndices: number[]; // indices into /assets/petal-*.png
    petalTint: string;
    waxSeal: string;
  };
}

export const BOUQUETS: BouquetDefinition[] = [
  {
    id: 'confession',
    numeral: '01',
    chapterTag: 'THE CONFESSION',
    headlineLines: ['SAY IT', 'BEFORE THE', 'petals fall.'],
    shortLine: 'Some things are braver said in scarlet.',
    price: '€86',
    watermarkWord: 'Ranunculus',
    imagePath: '/assets/bouquet-1.png',
    speciesList: 'Scarlet ranunculus · red anemone · smilax vine',
    sentFor: 'First times, last chances',
    cardReads: '“I should have said it sooner.”',
    bouquetStyleName: 'Ivory Linen Wrap & Crimson Organza Bow',
    palette: {
      bgTop: '#162328',
      bgBottom: '#0e171a',
      isDark: true,
      accent: '#d97a73',
      ribbon: '#b53a3d',
      ribbonEdge: '#e6a89e',
      petalIndices: [0, 1, 6, 7],
      petalTint: '#ffffff',
      waxSeal: '#9e2a2b',
    },
  },
  {
    id: 'apology',
    numeral: '02',
    chapterTag: 'THE APOLOGY',
    headlineLines: ['SOFTER', 'THAN', 'sorry.'],
    shortLine: 'When words arrive late, let these go first.',
    price: '€78',
    watermarkWord: 'Dahlia',
    imagePath: '/assets/bouquet-2.png',
    speciesList: 'Café au lait dahlia · blush lisianthus · dusty miller',
    sentFor: 'Mended plans, mended hearts',
    cardReads: '“Let me make it up to you.”',
    bouquetStyleName: 'Pale Blush Frosted Wrap & Satin Ribbon Bow',
    palette: {
      bgTop: '#f3ebe2',
      bgBottom: '#e5d9cc',
      isDark: false,
      accent: '#9a6864',
      ribbon: '#cf9b9c',
      ribbonEdge: '#f1dcd9',
      petalIndices: [2, 3, 5, 6],
      petalTint: '#ffffff',
      waxSeal: '#b57b78',
    },
  },
  {
    id: 'return',
    numeral: '03',
    chapterTag: 'THE QUIET RETURN',
    headlineLines: ['AFTER', 'THE', 'rain clears.'],
    shortLine: 'Paper-white blooms turned toward whichever lamp you leave lit.',
    price: '€82',
    watermarkWord: 'Anemone',
    imagePath: '/assets/bouquet-3.png',
    speciesList: 'French white anemone · sky delphinium · silver eucalyptus',
    sentFor: 'Quiet mornings, gentle peace',
    cardReads: '“I saved the window seat for you.”',
    bouquetStyleName: 'Dusty-Blue Cotton Paper & Slate Satin Bow',
    palette: {
      bgTop: '#e7eef3',
      bgBottom: '#d3e0ea',
      isDark: false,
      accent: '#496a88',
      ribbon: '#7c99b4',
      ribbonEdge: '#dde7f0',
      petalIndices: [5, 6, 7],
      petalTint: '#eef4fa',
      waxSeal: '#46617a',
    },
  },
  {
    id: 'devotion',
    numeral: '04',
    chapterTag: 'THE MIDNIGHT NOTE',
    headlineLines: ['KEPT', 'UNDER', 'velvet light.'],
    shortLine: 'Steeped in claret peonies, hellebore, and dusk.',
    price: '€94',
    watermarkWord: 'Peony',
    imagePath: '/assets/bouquet-4.png',
    speciesList: 'Burgundy peony · dusty hellebore · dark scabiosa',
    sentFor: 'Anniversaries, unspoken devotion',
    cardReads: '“Every season still leads back to you.”',
    bouquetStyleName: 'Charcoal Mulberry Wrap & Wine Velvet Bow',
    palette: {
      bgTop: '#211519',
      bgBottom: '#120b0e',
      isDark: true,
      accent: '#d47c8e',
      ribbon: '#8a233b',
      ribbonEdge: '#dfb597',
      petalIndices: [4, 1, 6, 7],
      petalTint: '#ffffff',
      waxSeal: '#75182d',
    },
  },
  {
    id: 'gratitude',
    numeral: '05',
    chapterTag: 'THE GOLDEN HOUR',
    headlineLines: ['WARM', 'AS THREE', 'o’clock sun.'],
    shortLine: 'Honeyed dahlias and wild chamomile gathered before dusk.',
    price: '€74',
    watermarkWord: 'Mimosa',
    imagePath: '/assets/bouquet-5.png',
    speciesList: 'Honey dahlia · wild chamomile · mimosa · olive bough',
    sentFor: 'Thank-yous, sunlit tables',
    cardReads: '“For the kindness you give without counting.”',
    bouquetStyleName: 'Ribbed Kraft Linen & Ochre Silk Ribbon Bow',
    palette: {
      bgTop: '#f5ede0',
      bgBottom: '#e5d4ba',
      isDark: false,
      accent: '#b46f24',
      ribbon: '#d49033',
      ribbonEdge: '#f5dfb3',
      petalIndices: [3, 5, 6, 7],
      petalTint: '#ffeed2',
      waxSeal: '#a8601d',
    },
  },
  {
    id: 'keepsake',
    numeral: '06',
    chapterTag: 'THE FINAL LETTER',
    headlineLines: ['POISED', 'MID-FLIGHT', 'until dawn.'],
    shortLine: 'Cascading white orchids and calla curves that outlast the week.',
    price: '€108',
    watermarkWord: 'Orchid',
    imagePath: '/assets/bouquet-6.png',
    speciesList: 'White phalaenopsis · calla lily · star jasmine · fern',
    sentFor: 'Milestones, forever keepsakes',
    cardReads: '“Read this slowly; the room remembers.”',
    bouquetStyleName: 'Smoked Kozo Paper & Champagne Ivory Bow',
    palette: {
      bgTop: '#181920',
      bgBottom: '#0d0e13',
      isDark: true,
      accent: '#e3ccb2',
      ribbon: '#ebe0d2',
      ribbonEdge: '#d4b27d',
      petalIndices: [5, 3, 6, 7],
      petalTint: '#ffffff',
      waxSeal: '#b89558',
    },
  },
];

export interface StageMetadata {
  index: number;
  kind: 'prelude' | 'ranunculus' | 'dive' | 'bouquet' | 'finale-compose' | 'finale-sealed';
  label: string;
  bouquet?: BouquetDefinition;
}

// 0: Swirling petals + "envoi."
// 1: Coalesced Scarlet Ranunculus ready to dive
// 2: Camera Dive through Ranunculus heart
// 3..8: Six Bouquets (01..06)
// 9: Finale Step 1 (Write a bouquet)
// 10: Finale Step 2 (Wax-sealed & ribbon-tied)
export const STAGES: StageMetadata[] = [
  { index: 0, kind: 'prelude', label: 'Swirl' },
  { index: 1, kind: 'ranunculus', label: 'Rose' },
  { index: 2, kind: 'dive', label: 'Dive' },
  ...BOUQUETS.map((b, i) => ({
    index: i + 3,
    kind: 'bouquet' as const,
    label: `N° ${b.numeral}`,
    bouquet: b,
  })),
  { index: 9, kind: 'finale-compose', label: 'Write' },
  { index: 10, kind: 'finale-sealed', label: 'Envoi' },
];
