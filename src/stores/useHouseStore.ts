import { create } from 'zustand';
import type { LayoutVariant } from '@/data/houseSpec';
import { DEFAULT_VALUE_ENG, type ValueEngSpec } from '@/data/researchMetrics';
import { PALETTES, STYLES_CATALOG, getStyleById, type StyleSpec } from '@/data/stylesCatalog';

export type ExploreMode = 'scroll' | 'tour' | 'walk' | 'orbit' | 'plan1' | 'plan2';
export type CameraPreset = 'front' | 'corner' | 'low' | 'right' | 'left' | 'back' | 'top';

export interface ColorOverride {
  g?: number;
  wall?: number;
  groove?: number;
  plinth?: number;
  trim?: number;
  wood?: number;
  tower?: number;
  accent?: number;
  towerSolid?: boolean;
}

export interface SavedCandidate {
  id: string;
  label: string;
  styleId: number;
  paletteId: string | null;
  colorOverride?: ColorOverride;
  layoutVariant: LayoutVariant;
  savedAt: string;
}

export interface MeasurementResult {
  feet: number;
  ftIn: string;
  mm: number;
  from: [number, number, number];
  to: [number, number, number];
}

const SHORTLIST_STORAGE_KEY = 'house_30x37_shortlist_v1';

function saveShortlistToStorage(list: SavedCandidate[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export interface PathTraceState {
  active: boolean;
  samples: number;
  maxSamples: number;
  compiling: boolean;
  message: string;
}

interface HouseState {
  styleId: number;
  compareMode: boolean;
  compareStyleId: number;
  compareSplit: number; // 0..1 screen split
  activePaletteId: string | null;
  colorOverrides: Record<number, ColorOverride>;
  layoutVariant: LayoutVariant;

  mode: ExploreMode;
  sunHour: number;
  season: -1 | 0 | 1;
  sunTimelapse: boolean;
  showSunArc: boolean;
  explodeFactor: number; // 0..1
  fxOn: boolean;
  showStructuralStacks: boolean;
  layers: {
    size: boolean;
    furn: boolean;
    elec: boolean;
  };

  tourPaused: boolean;
  tourProgress: number;
  currentChapter: string;
  selectedRoomId: string | null;
  ratePerSqFtInr: number;

  shortlist: SavedCandidate[];
  shortlistHydrated: boolean;
  measureMode: boolean;
  lastMeasurement: MeasurementResult | null;
  measureClearNonce: number;
  sitePropsVisible: boolean;
  compoundWallVisible: boolean;
  valueEng: ValueEngSpec;
  designDrawerOpen: boolean;
  solarDrawerOpen: boolean;

  pathTrace: PathTraceState;
  cameraPresetRequest: { preset: CameraPreset; nonce: number } | null;
  teleportRequest: { x: number; z: number; lv: 0 | 1 | 2; nonce: number } | null;
  tourCommandRequest: {
    cmd: 'pause' | 'resume' | 'next' | 'chapter' | 'reset';
    chapterCap?: string;
    nonce: number;
  } | null;

  // Actions
  setStyleId: (id: number) => void;
  setCompareMode: (on: boolean) => void;
  setCompareStyleId: (id: number) => void;
  setCompareSplit: (split: number) => void;
  applyPalette: (paletteId: string) => void;
  applyStyleAndPalette: (id: number, paletteId?: string | null) => void;
  applyCustomChannels: (channels: ColorOverride) => void;
  setStyleColorChannel: (channel: 'wall' | 'g' | 'tower' | 'trim' | 'wood' | 'accent', hexInt: number) => void;
  resetStyleColors: () => void;
  setLayoutVariant: (v: LayoutVariant) => void;

  pinCurrentToShortlist: (customLabel?: string) => void;
  removeShortlistItem: (id: string) => void;
  loadShortlistItem: (id: string) => void;
  hydrateShortlist: () => void;

  setMeasureMode: (on: boolean) => void;
  setLastMeasurement: (m: MeasurementResult | null) => void;
  clearMeasurements: () => void;
  setSitePropsVisible: (on: boolean) => void;
  setCompoundWallVisible: (on: boolean) => void;
  setValueEng: (patch: Partial<ValueEngSpec>) => void;
  setDesignDrawerOpen: (open: boolean) => void;
  setSolarDrawerOpen: (open: boolean) => void;

  setMode: (mode: ExploreMode) => void;
  setSunHour: (hour: number) => void;
  setSeason: (season: -1 | 0 | 1) => void;
  setSunTimelapse: (on: boolean) => void;
  setShowSunArc: (on: boolean) => void;
  setExplodeFactor: (val: number) => void;
  setFxOn: (on: boolean) => void;
  setShowStructuralStacks: (on: boolean) => void;
  toggleLayer: (layer: 'size' | 'furn' | 'elec') => void;

  setTourMeta: (meta: Partial<{ tourPaused: boolean; tourProgress: number; currentChapter: string }>) => void;
  setSelectedRoomId: (id: string | null) => void;
  setRatePerSqFtInr: (rate: number) => void;
  setPathTrace: (pt: Partial<PathTraceState>) => void;

  requestCameraPreset: (preset: CameraPreset) => void;
  requestTeleport: (x: number, z: number, lv: 0 | 1 | 2) => void;
  requestTourCommand: (cmd: 'pause' | 'resume' | 'next' | 'chapter' | 'reset', chapterCap?: string) => void;
}

export function getEffectiveStyle(styleId: number, overrides: Record<number, ColorOverride>): StyleSpec {
  const base = getStyleById(styleId);
  const ov = overrides[styleId];
  if (!ov || base.original) return base;
  const trim = ov.trim ?? base.trim;
  return {
    ...base,
    g: ov.g ?? base.g,
    col: ov.g ?? base.col,
    wall: ov.wall ?? base.wall,
    groove: ov.groove ?? base.groove,
    plinth: ov.plinth ?? base.plinth,
    wood: ov.wood ?? base.wood,
    tower: ov.tower ?? base.tower,
    accent: ov.accent ?? base.accent,
    towerSolid: ov.towerSolid ?? base.towerSolid,
    trim,
    fascia: trim,
    soffit: trim,
    frame: trim,
    gframe: trim,
    gate: trim,
    chajja: trim,
  };
}

export const useHouseStore = create<HouseState>((set, get) => ({
  styleId: 9,
  compareMode: false,
  compareStyleId: 0,
  compareSplit: 0.5,
  activePaletteId: null,
  colorOverrides: {},
  layoutVariant: 'canonical',

  mode: 'orbit',
  sunHour: 15,
  season: 0,
  sunTimelapse: false,
  showSunArc: false,
  explodeFactor: 0,
  fxOn: true,
  showStructuralStacks: false,
  layers: {
    size: false,
    furn: false,
    elec: false,
  },

  tourPaused: false,
  tourProgress: 0,
  currentChapter: 'Your home',
  selectedRoomId: null,
  ratePerSqFtInr: 1950,

  shortlist: [],
  shortlistHydrated: false,
  measureMode: false,
  lastMeasurement: null,
  measureClearNonce: 0,
  sitePropsVisible: false,
  compoundWallVisible: true,
  valueEng: DEFAULT_VALUE_ENG,
  designDrawerOpen: true,
  solarDrawerOpen: true,

  pathTrace: {
    active: false,
    samples: 0,
    maxSamples: 400,
    compiling: false,
    message: '',
  },
  cameraPresetRequest: null,
  teleportRequest: null,
  tourCommandRequest: null,

  setStyleId: (id) =>
    set({
      styleId: STYLES_CATALOG.some((s) => s.id === id) ? id : 1,
      activePaletteId: null,
    }),
  setCompareMode: (compareMode) => set({ compareMode }),
  setCompareStyleId: (compareStyleId) => set({ compareStyleId }),
  setCompareSplit: (compareSplit) => set({ compareSplit: Math.max(0.08, Math.min(0.92, compareSplit)) }),

  applyPalette: (paletteId) => {
    const pal = PALETTES.find((p) => p.id === paletteId);
    const { styleId, colorOverrides } = get();
    if (!pal || styleId === 0) return;
    set({
      activePaletteId: paletteId,
      colorOverrides: {
        ...colorOverrides,
        [styleId]: {
          g: pal.g,
          wall: pal.wall,
          groove: pal.groove,
          plinth: pal.plinth,
          trim: pal.trim,
          wood: pal.wood,
          tower: pal.tower,
          accent: pal.accent,
          towerSolid: pal.towerSolid,
        },
      },
    });
  },

  applyStyleAndPalette: (id, paletteId) => {
    const validId = STYLES_CATALOG.some((s) => s.id === id) ? id : 9;
    const { colorOverrides } = get();
    if (!paletteId || validId === 0) {
      const nextOv = { ...colorOverrides };
      delete nextOv[validId];
      set({ styleId: validId, activePaletteId: null, colorOverrides: nextOv });
      return;
    }
    const pal = PALETTES.find((p) => p.id === paletteId);
    if (!pal) {
      set({ styleId: validId, activePaletteId: null });
      return;
    }
    set({
      styleId: validId,
      activePaletteId: pal.id,
      colorOverrides: {
        ...colorOverrides,
        [validId]: {
          g: pal.g,
          wall: pal.wall,
          groove: pal.groove,
          plinth: pal.plinth,
          trim: pal.trim,
          wood: pal.wood,
          tower: pal.tower,
          accent: pal.accent,
          towerSolid: pal.towerSolid,
        },
      },
    });
  },

  setStyleColorChannel: (channel, hexInt) => {
    const { styleId, colorOverrides } = get();
    if (styleId === 0) return;
    const prev = colorOverrides[styleId] ?? {};
    const next: ColorOverride = { ...prev, [channel]: hexInt };
    if (channel === 'tower') next.towerSolid = true;
    set({
      activePaletteId: null,
      colorOverrides: { ...colorOverrides, [styleId]: next },
    });
  },

  applyCustomChannels: (channels) => {
    const { styleId, colorOverrides } = get();
    if (styleId === 0) return;
    const prev = colorOverrides[styleId] ?? {};
    set({
      activePaletteId: null,
      colorOverrides: { ...colorOverrides, [styleId]: { ...prev, ...channels } },
    });
  },

  pinCurrentToShortlist: (customLabel) => {
    const { styleId, activePaletteId, colorOverrides, layoutVariant, shortlist } = get();
    const style = getStyleById(styleId);
    const slotNames = ['Option A', 'Option B', 'Option C', 'Option D'];
    const label = customLabel || `${slotNames[shortlist.length % slotNames.length]} · ${style.shortName}`;
    const entry: SavedCandidate = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      styleId,
      paletteId: activePaletteId,
      colorOverride: colorOverrides[styleId],
      layoutVariant,
      savedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    };
    const next = [entry, ...shortlist].slice(0, 4);
    saveShortlistToStorage(next);
    set({ shortlist: next });
  },

  removeShortlistItem: (id) => {
    const next = get().shortlist.filter((c) => c.id !== id);
    saveShortlistToStorage(next);
    set({ shortlist: next });
  },

  loadShortlistItem: (id) => {
    const item = get().shortlist.find((c) => c.id === id);
    if (!item) return;
    const { colorOverrides } = get();
    const nextOv = { ...colorOverrides };
    if (item.colorOverride) {
      nextOv[item.styleId] = item.colorOverride;
    } else {
      delete nextOv[item.styleId];
    }
    set({
      styleId: item.styleId,
      activePaletteId: item.paletteId,
      colorOverrides: nextOv,
      layoutVariant: item.layoutVariant,
    });
  },

  hydrateShortlist: () => {
    if (get().shortlistHydrated || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedCandidate[];
        if (Array.isArray(parsed)) {
          set({ shortlist: parsed.slice(0, 4), shortlistHydrated: true });
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    set({ shortlistHydrated: true });
  },

  setMeasureMode: (measureMode) =>
    set({ measureMode, ...(!measureMode ? { lastMeasurement: null } : {}) }),
  setLastMeasurement: (lastMeasurement) => set({ lastMeasurement }),
  clearMeasurements: () =>
    set((state) => ({ lastMeasurement: null, measureClearNonce: state.measureClearNonce + 1 })),
  setSitePropsVisible: (sitePropsVisible) => set({ sitePropsVisible }),
  setCompoundWallVisible: (compoundWallVisible) => set({ compoundWallVisible }),
  setValueEng: (patch) =>
    set((state) => ({ valueEng: { ...state.valueEng, ...patch } })),
  setDesignDrawerOpen: (open) =>
    set((state) => ({
      designDrawerOpen: open,
      ...(open && typeof window !== 'undefined' && window.innerWidth < 1024 ? { solarDrawerOpen: false } : {}),
      ...(open || state.solarDrawerOpen ? {} : {}),
    })),
  setSolarDrawerOpen: (open) =>
    set(() => ({
      solarDrawerOpen: open,
      ...(open && typeof window !== 'undefined' && window.innerWidth < 1024 ? { designDrawerOpen: false } : {}),
    })),

  resetStyleColors: () => {
    const { styleId, colorOverrides } = get();
    const copy = { ...colorOverrides };
    delete copy[styleId];
    set({ activePaletteId: null, colorOverrides: copy });
  },

  setLayoutVariant: (layoutVariant) => set({ layoutVariant }),
  setMode: (mode) => set({ mode }),
  setSunHour: (sunHour) => set({ sunHour }),
  setSeason: (season) => set({ season }),
  setSunTimelapse: (sunTimelapse) => set({ sunTimelapse }),
  setShowSunArc: (showSunArc) => set({ showSunArc }),
  setExplodeFactor: (explodeFactor) => set({ explodeFactor: Math.max(0, Math.min(1, explodeFactor)) }),
  setFxOn: (fxOn) => set({ fxOn }),
  setShowStructuralStacks: (showStructuralStacks) => set({ showStructuralStacks }),

  toggleLayer: (layer) =>
    set((state) => ({
      layers: { ...state.layers, [layer]: !state.layers[layer] },
    })),

  setTourMeta: (meta) => set((state) => ({ ...state, ...meta })),
  setSelectedRoomId: (selectedRoomId) => set({ selectedRoomId }),
  setRatePerSqFtInr: (ratePerSqFtInr) => set({ ratePerSqFtInr }),
  setPathTrace: (pt) => set((state) => ({ pathTrace: { ...state.pathTrace, ...pt } })),

  requestCameraPreset: (preset) =>
    set({ cameraPresetRequest: { preset, nonce: Date.now() + Math.random() } }),
  requestTeleport: (x, z, lv) =>
    set({
      mode: 'walk',
      teleportRequest: { x, z, lv, nonce: Date.now() + Math.random() },
    }),
  requestTourCommand: (cmd, chapterCap) =>
    set({
      tourCommandRequest: { cmd, chapterCap, nonce: Date.now() + Math.random() },
    }),
}));
