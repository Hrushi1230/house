export const PLOT_WIDTH = 30; // ft (x: 0..30)
export const PLOT_DEPTH = 37; // ft (z: 0..37)
export const FRONT_PROJECTION = 4; // ft front slab extension (z: 37..41)
export const GRADE_Y = -1.5;
export const GROUND_SLAB_TOP = 10.5; // GH / Y0
export const UPPER_SLAB_TOP = 21.0; // Roof terrace datum
export const EYE_HEIGHT = 5.4;
export const LATITUDE_DEG = 21; // ~21° N (West-facing front = +Z, South = +X)
export const LATITUDE_RAD = (LATITUDE_DEG * Math.PI) / 180;

export const toWorldX = (x: number): number => x - 15;
export const toWorldZ = (z: number): number => z - 18.5;

export function ftin(v: number): string {
  const f = Math.floor(v + 1e-6);
  let i = Math.round((v - f) * 12);
  if (i === 12) return `${f + 1}'-0"`;
  return `${f}'-${i}"`;
}

export type FloorLevel = 0 | 1;
export type LayoutVariant = 'canonical' | 'enclosed_v1';

export interface RoomSpec {
  lv: FloorLevel;
  id: string;
  name: string;
  r: [number, number, number, number]; // [x0, x1, z0, z1]
  floor: string;
  ceil: string;
  size: string;
  areaSqFt: number;
  category: 'living' | 'bedroom' | 'wet' | 'service' | 'circulation' | 'outdoor';
  structuralNote?: string;
}

const rawCanonicalRooms: Array<[FloorLevel, string, string, [number, number, number, number], string, string, RoomSpec['category'], string?]> = [
  [0, 'g-patika', 'Patika', [0, 7, 0, 37], 'Cement tile', 'Plain', 'circulation', 'Full-length covered side verandah along north-west edge'],
  [0, 'g-bangla', 'Bangla', [7, 19, 9, 23], 'Polished tile 2 x 2 ft', 'False ceiling with niche', 'living', 'Central reception hall connecting patika, rooms, and stair'],
  [0, 'g-thakur', 'Thakur room', [7, 13, 0, 9], 'Polished tile', 'Plain', 'living', 'Quiet north-east prayer sanctum off the bangla'],
  [0, 'g-passage', 'Back passage', [13, 19, 0, 9], 'Tile', 'Plain', 'circulation', '4 ft rear exit & kitchen approach'],
  [0, 'g-kitchen', 'Kitchen', [19, 30, 0, 9], 'Tile', 'Plain with spots', 'service', 'Supports Bath 2 plumbing wet zone directly above'],
  [0, 'g-room-b', 'Room B', [19, 30, 9, 23], 'Wood plank', 'False ceiling with niche', 'bedroom', 'Middle ground bedroom with east window'],
  [0, 'g-room-a', 'Room A', [19, 30, 23, 37], 'Wood plank', 'False ceiling with niche', 'bedroom', 'Front road-facing bedroom with west chajja shade'],
  [0, 'g-bath', 'Bath + latrine', [14, 19, 30, 37], 'Anti-skid tile', 'Plain', 'wet', 'Primary vertical wet stack directly below Bath 1'],
  [0, 'g-stair', 'Stair room', [7, 14, 23, 37], 'Tile', 'Open to tower', 'circulation', '7 x 14 ft double-flight U-stair (16 steps/floor)'],
  [1, 'u-bangla', 'Bangla (hall)', [7, 19, 0, 23], 'Polished tile 2 x 2 ft', 'Profile lights', 'living', 'Expanded 2nd-floor hall with 6-seat dining & lounge'],
  [1, 'u-store', 'Store room', [0, 7, 0, 23], 'Tile', 'Profile lights', 'service', 'Over rear patika; deep storage shelving along north wall'],
  [1, 'u-bed-2', 'Bedroom 2', [19, 30, 9, 23], 'Wood plank', 'Profile lights', 'bedroom', 'Aligned directly over Ground Room B load-bearing walls'],
  [1, 'u-bed-1', 'Bedroom 1', [19, 30, 23, 37], 'Wood plank', 'Profile lights', 'bedroom', 'Master front suite with 6x7 ft sliding door to balcony'],
  [1, 'u-bath-2', 'Bath 2', [19, 26, 0, 9], 'Anti-skid tile', 'Profile light', 'wet', 'Attached bath stacked over Ground Kitchen wet wall'],
  [1, 'u-dress', 'Dress', [26, 30, 0, 9], 'Wood plank', 'Plain', 'service', 'Walk-in dressing closet adjacent to Bath 2'],
  [1, 'u-bath-1', 'Bath 1', [14, 19, 30, 37], 'Anti-skid tile', 'Plain', 'wet', 'Attached master bath stacked over Ground Bath'],
  [1, 'u-stair', 'Stair room', [7, 14, 23, 37], 'Tile', 'Open to tower', 'circulation', 'Continues 16 more steps to roof terrace (+18 ft tower)'],
  [1, 'u-sitout', 'Sit-out (open)', [0, 7, 23, 41], 'Outdoor tile', 'Open', 'outdoor', 'Open front-left terrace over porch & front patika'],
  [1, 'u-balcony', 'Balcony', [7, 30, 37, 41], 'Outdoor tile', 'Canopy', 'outdoor', 'Carried by existing 4 ft front cantilever slab + 3 beams'],
];

export const ROOMS_CANONICAL: RoomSpec[] = rawCanonicalRooms.map(([lv, id, name, r, floor, ceil, category, structuralNote]) => {
  const w = Math.round(r[1] - r[0]);
  const d = Math.round(r[3] - r[2]);
  return {
    lv,
    id,
    name,
    r,
    floor,
    ceil,
    size: `${w} x ${d} ft`,
    areaSqFt: Number(((r[1] - r[0]) * (r[3] - r[2])).toFixed(1)),
    category,
    structuralNote,
  };
});

export const ROOMS_V1_VARIANT: RoomSpec[] = [
  ...ROOMS_CANONICAL.filter((r) => r.lv === 0),
  { lv: 1, id: 'u1-room3', name: 'Room 3 (over patika)', r: [0, 7, 23, 37], floor: 'Wood plank', ceil: 'Plain', size: '7 x 14 ft', areaSqFt: 98, category: 'bedroom', structuralNote: 'Earlier V1 layout with enclosed front room instead of open Sit-out' },
  { lv: 1, id: 'u1-lounge', name: 'Family lounge', r: [7, 19, 9, 27], floor: 'Polished tile 2 x 2 ft', ceil: 'Profile lights', size: '12 x 18 ft', areaSqFt: 216, category: 'living' },
  { lv: 1, id: 'u1-sideterr', name: 'Side terrace', r: [0, 7, 0, 23], floor: 'Outdoor tile', ceil: 'Open', size: '7 x 23 ft', areaSqFt: 161, category: 'outdoor' },
  ...ROOMS_CANONICAL.filter((r) => r.lv === 1 && ['u-bed-2', 'u-bed-1', 'u-bath-2', 'u-dress', 'u-bath-1', 'u-stair', 'u-balcony'].includes(r.id)),
];

export type FurnitureItem = [FloorLevel, string, number, number, number, number];
export const FURN: FurnitureItem[] = [
  [0, 'Sofa', 16, 18.8, 17.8, 22.6],
  [0, 'Table', 11.4, 13.2, 17.5, 20.5],
  [0, 'TV unit', 7.3, 8.3, 11, 16],
  [0, 'Mandir', 8.2, 11.8, 0.4, 2.6],
  [0, 'Counter', 19.8, 29.7, 0.4, 2.4],
  [0, 'Counter', 28, 29.7, 2.4, 8.7],
  [0, 'Fridge', 19.4, 21.7, 6.6, 8.6],
  [0, 'Bed', 23.3, 29.6, 15.6, 20.8],
  [0, 'Wardrobe', 23.4, 28.6, 9.4, 11.4],
  [0, 'Bed', 23.3, 29.6, 27.4, 32.6],
  [0, 'Wardrobe', 23.4, 28.6, 23.4, 25.4],
  [0, 'WC', 17.4, 18.8, 30.4, 32.3],
  [0, 'Basin', 15.3, 17.7, 35.2, 36.8],
  [0, 'Shower', 14.2, 15.8, 31.3, 33.3],
  [0, 'Bench', 0.4, 1.8, 26, 32],
  [0, 'Shoe rack', 5.7, 6.7, 8, 12],
  [1, 'Sofa', 16, 18.8, 18, 22.8],
  [1, 'Table', 11.4, 13.2, 17.5, 20.5],
  [1, 'Sideboard', 7.3, 8.2, 13, 18.4],
  [1, 'Dining table', 10, 16, 3, 6.4],
  [1, 'Bed', 23.3, 29.6, 14.9, 20.1],
  [1, 'Wardrobe', 20.5, 25.7, 21.2, 22.7],
  [1, 'Bed', 23.3, 29.6, 27.4, 32.6],
  [1, 'Wardrobe', 23.4, 28.6, 23.4, 25.4],
  [1, 'Closet', 26.4, 29.8, 0.4, 8.6],
  [1, 'WC', 23.7, 25.1, 0.5, 2.4],
  [1, 'Basin', 20.2, 22.6, 0.5, 2.1],
  [1, 'Shower', 19.7, 21.9, 5.8, 8.6],
  [1, 'WC', 17.4, 18.8, 30.4, 32.3],
  [1, 'Basin', 15.3, 17.7, 35.2, 36.8],
  [1, 'Shower', 14.2, 15.8, 31.3, 33.3],
  [1, 'Shelves', 0.4, 1.8, 1, 21],
  [1, 'Bench', 5.6, 6.7, 14, 17.6],
  [1, 'Chair', 0.8, 2.6, 26.5, 28.3],
  [1, 'Chair', 0.8, 2.6, 33.1, 34.9],
  [1, 'Chairs', 26.7, 29.8, 38.4, 40],
];

export type ElectricalMarker = [FloorLevel, number, number, 'x' | 'z'];
export const SWITCH: ElectricalMarker[] = [
  [0, 7.36, 20.7, 'z'],
  [0, 6.64, 15.3, 'z'],
  [0, 11.7, 9.3, 'x'],
  [0, 19.3, 6.7, 'z'],
  [0, 19.3, 13.4, 'z'],
  [0, 19.3, 27.4, 'z'],
  [0, 17.9, 29.7, 'x'],
  [0, 11, 22.7, 'x'],
  [0, 13.3, 6, 'z'],
  [1, 7.26, 11.7, 'z'],
  [1, 6.74, 7.3, 'z'],
  [1, 19.26, 13.4, 'z'],
  [1, 19.26, 27.4, 'z'],
  [1, 19.26, 32.4, 'z'],
  [1, 26.3, 9.26, 'x'],
  [1, 11, 22.7, 'x'],
  [1, 21.3, 36.55, 'x'],
];

export const SOCKET: ElectricalMarker[] = [
  [0, 7.36, 13.5, 'z'],
  [0, 18.7, 17.2, 'z'],
  [0, 24, 0.47, 'x'],
  [0, 29.55, 5, 'z'],
  [0, 19.3, 7.6, 'z'],
  [0, 29.55, 14.7, 'z'],
  [0, 29.55, 21.7, 'z'],
  [0, 29.55, 26.5, 'z'],
  [0, 29.55, 33.5, 'z'],
  [0, 16.5, 36.55, 'x'],
  [1, 7.26, 15.5, 'z'],
  [1, 18.74, 17.4, 'z'],
  [1, 13, 0.47, 'x'],
  [1, 29.55, 14, 'z'],
  [1, 29.55, 21, 'z'],
  [1, 29.55, 26.5, 'z'],
  [1, 29.55, 33.5, 'z'],
  [1, 21.4, 0.47, 'x'],
  [1, 16.5, 36.55, 'x'],
  [1, 6.55, 12, 'z'],
];

export interface ChapterCard {
  title: string;
  size: string;
  bullets: string[];
  level: 'Exterior' | 'Ground' | '2nd Floor' | 'Roof';
}

export const CHAPTER_CARDS: Record<string, ChapterCard> = {
  'Your home': {
    title: 'Your home',
    size: '30 x 37 ft · two floors + roof terrace',
    bullets: [
      'Front elevation faces West (+Z) at ~21° N latitude',
      'Scroll the wheel or scrub chapters to walk through every zone',
      'Toggle Structural Strata, Solar Study, Sizes, Furniture & MEP layers',
    ],
    level: 'Exterior',
  },
  'Entry porch': {
    title: 'Entry porch',
    size: '7 x 4 ft covered',
    bullets: ['Wrought gate into the patika corridor', 'Wall lantern & recessed meter box on front pier', 'Anchored by left-corner porch column (0.4–1.9 ft)'],
    level: 'Exterior',
  },
  'The patika': {
    title: 'Patika',
    size: '7 x 37 ft',
    bullets: ['Floor: slip-resistant cement tile', 'Built-in timber bench and shoe rack', 'Main 4 ft entrance door into the bangla at mid-span'],
    level: 'Ground',
  },
  'Main door to the bangla': {
    title: 'Main door',
    size: '4 ft wide · 7 ft height',
    bullets: ['Primary threshold from patika into central bangla', 'Master switch board placed immediately inside on left (4 ft high)'],
    level: 'Ground',
  },
  'The bangla': {
    title: 'Bangla (ground floor)',
    size: '12 x 14 ft + passage',
    bullets: [
      'Floor: 2 x 2 ft polished vitrified tile',
      'Ceiling: recessed false ceiling with warm cove & perimeter spots',
      'Fluted oak TV accent wall with backlight & floating console',
      'Sofa wall with triptych art frames & brass picture light',
    ],
    level: 'Ground',
  },
  'Thakur room': {
    title: 'Thakur room',
    size: '6 x 9 ft',
    bullets: ['North-east quiet sanctum with marble mandir', 'Brass oil diyas & back wall wooden arch frame'],
    level: 'Ground',
  },
  'Back door passage': {
    title: 'Back door passage',
    size: '6 x 9 ft',
    bullets: ['4 ft double-leaf rear service door', 'Direct connection between bangla and kitchen'],
    level: 'Ground',
  },
  'Kitchen': {
    title: 'Kitchen',
    size: '11 x 9 ft',
    bullets: [
      'L-shaped granite counter on north and east walls',
      'Hob & chimney stack on rear wall, fridge alcove by entry',
      '3 dedicated appliance sockets; aligned below Bath 2 wet zone',
    ],
    level: 'Ground',
  },
  'Room B': {
    title: 'Room B',
    size: '11 x 14 ft',
    bullets: ['Bed head aligned along east wall, built-in wardrobe on north wall', 'Wood-plank finish & perimeter false ceiling with cove glow'],
    level: 'Ground',
  },
  'Room A': {
    title: 'Room A',
    size: '11 x 14 ft',
    bullets: ['Front road-facing bedroom with west chajja window shade', 'Wood-plank finish & cross-ventilated east/west orientation'],
    level: 'Ground',
  },
  'Bath and latrine': {
    title: 'Bath + latrine',
    size: '5 x 7 ft',
    bullets: ['WC on east, vanity basin on front wall, glazed shower enclosure', 'Primary plumbing shaft stacking directly beneath Bath 1 upstairs'],
    level: 'Ground',
  },
  'The stair room': {
    title: 'Stair room',
    size: '7 x 14 ft',
    bullets: ['Starts inside the bangla through 3 ft doorway', 'Two flights per floor, 16 steps (0.656 ft rise × 0.875 ft tread)', 'Glass central spine partition rising cleanly to roof tower'],
    level: 'Ground',
  },
  'Second floor': {
    title: 'Second floor',
    size: '30 x 37 ft + 4 ft front balcony',
    bullets: ['2 private bedroom suites with attached baths', 'Expanded bangla + dining hall, 7x23 ft store, sit-out & 30 ft balcony'],
    level: '2nd Floor',
  },
  'Second floor: what goes where': {
    title: 'Second floor layout',
    size: 'Cutaway architectural plan view',
    bullets: ['Bedrooms stacked on east (right), bangla center, store on west-north (left)', '4 ft cantilevered balcony & open sit-out face road (west)', 'Toggle Sizes, Furniture & Electrical markers below'],
    level: '2nd Floor',
  },
  'Second floor bangla': {
    title: 'Bangla (second floor)',
    size: '12 x 23 ft',
    bullets: ['Polished 2x2 ft tile with continuous ceiling profile-light loop', '6-seat dining table with linear pendant at rear, lounge at front', 'Open family gathering zone without TV clutter'],
    level: '2nd Floor',
  },
  'Bedroom 2': {
    title: 'Bedroom 2',
    size: '11 x 14 ft',
    bullets: ['Padded headboard & oak paneling along east wall', 'Dual ceiling profile lights, hanging bedside pendants, under-bed cove', 'Direct access to attached Bath 2 + 4x9 ft walk-in Dress'],
    level: '2nd Floor',
  },
  'Bath 2 (attached)': {
    title: 'Bath 2',
    size: '7 x 9 ft + 4 x 9 ft dress',
    bullets: ['WC & vanity on rear wall, glass shower enclosure', 'Stacks above Ground Kitchen for consolidated vertical plumbing', 'Dedicated 4x9 ft walk-in wardrobe closet adjacent'],
    level: '2nd Floor',
  },
  'Bedroom 1': {
    title: 'Bedroom 1',
    size: '11 x 14 ft',
    bullets: ['Front master suite opening onto 30 ft balcony via 6x7 ft sliding glass door', 'Private attached Bath 1 stacked over Ground Bath', 'Dual profile lights, bedside pendants & under-bed LED accent'],
    level: '2nd Floor',
  },
  'Bath 1 (attached)': {
    title: 'Bath 1',
    size: '5 x 7 ft',
    bullets: ['Mirrors Ground Bath + Latrine layout for zero-offset drainage stack', 'Anti-skid tile & glazed shower partition'],
    level: '2nd Floor',
  },
  'Balcony, 30 ft': {
    title: 'Front balcony',
    size: '30 x 4 ft (on existing slab)',
    bullets: ['Supported by existing 4 ft slab projection & 3 structural drop beams', '3 ft 7 in toughened glass or steel balustrade depending on style', 'Canopy overhead acts as west-sun shield with recessed downlights'],
    level: '2nd Floor',
  },
  'Sit-out': {
    title: 'Sit-out',
    size: '7 x 18 ft open terrace',
    bullets: ['Sits over front patika and entry porch', 'Joins seamlessly with front balcony & opens directly from stair landing'],
    level: '2nd Floor',
  },
  'Store room': {
    title: 'Store room',
    size: '7 x 23 ft',
    bullets: ['Directly above rear patika with full-wall industrial steel shelving', '2 ceiling profile lights & dedicated utility socket'],
    level: '2nd Floor',
  },
  'Up to the roof': {
    title: 'Stair to the roof',
    size: '16 steps to +21 ft terrace',
    bullets: ['Enclosed within 7x14 ft stair tower rising 18 ft above 2nd floor', 'Houses tall vertical architectural light slit / jali / arch aperture'],
    level: 'Roof',
  },
  'Roof terrace': {
    title: 'Roof terrace',
    size: '30 x 23 ft + 16 x 14 ft',
    bullets: ['3 ft parapet perimeter around accessible terrace', 'Overhead water tank (east-rear), 3 tilted solar PV panels', 'Built-in timber & masonry seating deck facing evening breeze'],
    level: 'Roof',
  },
  'Home sweet home': {
    title: 'Architectural synthesis',
    size: '30 x 37 ft · Ready for contractor execution',
    bullets: ['All 8 facade concepts preserve exact Ground-to-2nd structural load paths', 'Export 1:60 A3 drawing sheets or 1:100 3D-print STL parts anytime'],
    level: 'Exterior',
  },
};

export interface TeleportSpot {
  label: string;
  x: number;
  z: number;
  lv: 0 | 1 | 2;
}

export const GO_SPOTS: TeleportSpot[] = [
  { label: 'Outside, front road', x: 4.5, z: 56, lv: 0 },
  { label: 'Porch and gate', x: 5.4, z: 41, lv: 0 },
  { label: 'Patika', x: 3.5, z: 20, lv: 0 },
  { label: 'Bangla (ground)', x: 13, z: 16, lv: 0 },
  { label: 'Stair room (ground)', x: 8.9, z: 24, lv: 0 },
  { label: 'Kitchen', x: 23, z: 5, lv: 0 },
  { label: 'Room B', x: 22, z: 15, lv: 0 },
  { label: 'Room A', x: 22, z: 30, lv: 0 },
  { label: 'Second floor bangla', x: 11, z: 15, lv: 1 },
  { label: 'Bedroom 2', x: 22, z: 16, lv: 1 },
  { label: 'Bedroom 1', x: 22, z: 30, lv: 1 },
  { label: 'Store room', x: 4, z: 12, lv: 1 },
  { label: 'Balcony', x: 25, z: 39.3, lv: 1 },
  { label: 'Roof terrace', x: 12.4, z: 18, lv: 2 },
];

export interface StructuralStackInfo {
  id: string;
  title: string;
  zone: string;
  coords: string;
  description: string;
  type: 'plumbing' | 'structural' | 'circulation';
}

export const STRUCTURAL_STACKS: StructuralStackInfo[] = [
  {
    id: 'stack-bath1',
    title: 'Primary Wet Core (Front)',
    zone: 'Bath 1 -> Ground Bath + Latrine',
    coords: 'x: 14–19 ft · z: 30–37 ft',
    description: '100% aligned soil, waste & water risers; zero horizontal slab core-cutting required.',
    type: 'plumbing',
  },
  {
    id: 'stack-bath2',
    title: 'Secondary Wet Core (Rear East)',
    zone: 'Bath 2 -> Ground Kitchen',
    coords: 'x: 19–26 ft · z: 0–9 ft',
    description: '2nd-floor Bath 2 drains down the north-east external utility shaft (x=30.4, z=36.4 / rear wet wall) aligned with Kitchen plumbing.',
    type: 'plumbing',
  },
  {
    id: 'stack-stair',
    title: 'Vertical Stair & Tower Spine',
    zone: 'Ground -> 2nd -> Roof (+28.5 ft)',
    coords: 'x: 7–14 ft · z: 23–37 ft',
    description: 'Continuous 7x14 ft double-flight core acts as structural shear spine and houses the primary front elevation tower.',
    type: 'circulation',
  },
  {
    id: 'stack-cantilever',
    title: '4 ft Front Cantilever & Drop Beams',
    zone: 'Existing Slab Projection',
    coords: 'z: 37–41 ft (Beams at x=7–8.6, 17.7–19, 29.3–30.6)',
    description: 'Three primary cantilever beams carry the 30x4 ft front balcony; facade screens & parapets load directly onto beam lines.',
    type: 'structural',
  },
];

export interface OpeningScheduleRow {
  code: string;
  location: string;
  sizeFtIn: string;
  sillFtIn: string;
  lintelFtIn: string;
  qty: string;
  spec: string;
}

export const DOOR_WINDOW_SCHEDULE: OpeningScheduleRow[] = [
  {
    code: 'D1',
    location: 'Main Entry (Patika -> Bangla) & Ground Stair',
    sizeFtIn: '4\'-0" × 7\'-0"',
    sillFtIn: '0\'-0"',
    lintelFtIn: '7\'-0"',
    qty: '2 Nos (G)',
    spec: 'Seasoned teak double-leaf paneled door + SS brass hinges + mortise lock',
  },
  {
    code: 'D2',
    location: 'Bedrooms A/B, Kitchen, Thakur, Store & 2nd Hall',
    sizeFtIn: '3\'-0" × 7\'-0"',
    sillFtIn: '0\'-0"',
    lintelFtIn: '7\'-0"',
    qty: '8 Nos (G+2F)',
    spec: '32mm solid core flush door with Burma teak veneer laminate + WPC chowkhat',
  },
  {
    code: 'D3',
    location: 'Bath 1, Bath 2 & Ground Bath + Latrine',
    sizeFtIn: '2\'-6" × 7\'-0"',
    sillFtIn: '0\'-0"',
    lintelFtIn: '7\'-0"',
    qty: '4 Nos (G+2F)',
    spec: 'Waterproof FRP / WPC heavy frame + granite threshold stone',
  },
  {
    code: 'D4',
    location: '2nd Floor Master Bedroom 1 -> Balcony Slider',
    sizeFtIn: '6\'-0" to 9\'-0" × 7\'-2"',
    sillFtIn: '0\'-0"',
    lintelFtIn: '7\'-2" / 9\'-2"',
    qty: '1 Bay (2F)',
    spec: '3-track heavy UPVC/Alum sliding glass (8mm clear toughened + SS mosquito mesh)',
  },
  {
    code: 'W1',
    location: 'Rooms A/B, Bangla, Bedroom 2, Kitchen, Store',
    sizeFtIn: '5\'-0" × 4\'-6"',
    sillFtIn: '2\'-6"',
    lintelFtIn: '7\'-0"',
    qty: '11 Nos (G+2F)',
    spec: '3-track powder-coated sliding/casement window + 12mm MS safety grill',
  },
  {
    code: 'W2',
    location: 'Stair Tower Front Elevation Aperture',
    sizeFtIn: '1\'-3" to 4\'-0" × 12\'-0"',
    sillFtIn: '2\'-3" (2F)',
    lintelFtIn: '15\'-6" (2F)',
    qty: '1 Tower Bay',
    spec: 'Fixed structural DGU tempered glass curtain framing aligned with facade style',
  },
  {
    code: 'V1',
    location: 'Bath 1, Bath 2 & Ground Bath Ventilators',
    sizeFtIn: '2\'-0" × 2\'-3"',
    sillFtIn: '6\'-6"',
    lintelFtIn: '8\'-9"',
    qty: '3 Nos (G+2F)',
    spec: 'Frosted pinhead glass louvers + 6 in exhaust fan cutout',
  },
];

export interface UtilityPitSpec {
  id: string;
  label: string;
  coords: [number, number]; // [x, z] in plot ft
  sizeLabel: string;
  capacityOrDepth: string;
  spec: string;
}

export const SUBSURFACE_UTILITIES: UtilityPitSpec[] = [
  {
    id: 'rwh-pit',
    label: 'Rainwater Harvesting Recharge Pit',
    coords: [2.0, 43.2],
    sizeLabel: '4\'-0" dia circular pit',
    capacityOrDepth: '10 ft deep bore + gravel filter',
    spec: 'Collects 1,100 sq ft roof rainwater downspouts via 4 in UPVC sand/pebble chamber before recharge.',
  },
  {
    id: 'ug-sump',
    label: 'Underground Potable Water Sump',
    coords: [3.5, 19.0],
    sizeLabel: '5\'-0" × 7\'-0" RCC sump',
    capacityOrDepth: '4,000 Ltr capacity (below Patika)',
    spec: 'Waterproofed M25 RCC tank with cast-iron inspection manhole & suction line to 1,000L roof OHT.',
  },
  {
    id: 'septic-chamber',
    label: 'Primary Waste & Gully Inspection Chamber',
    coords: [16.5, 40.5],
    sizeLabel: '2\'-6" × 2\'-6" trap',
    capacityOrDepth: '3.5 ft invert depth',
    spec: 'Connects vertical Bath 1 wet riser + front balcony scupper drain cleanly to road storm sewer.',
  },
];
