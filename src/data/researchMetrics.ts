import {
  LATITUDE_RAD,
  ROOMS_CANONICAL,
  ROOMS_V1_VARIANT,
  SWITCH,
  SOCKET,
  type LayoutVariant,
} from './houseSpec';
import {
  PALETTES,
  STYLES_CATALOG,
  getStyleById,
  type PaletteSpec,
  type StyleSpec,
} from './stylesCatalog';

export interface SunMetrics {
  hour: number;
  season: -1 | 0 | 1; // -1 Winter, 0 Equinox, 1 Summer
  elevDeg: number;
  azimuthDeg: number; // Compass angle where 0=North, 90=East, 180=South, 270=West
  dir: [number, number, number]; // World vector matching Three.js scene (+Z=West, +X=South)
  westIncidenceCos: number; // Cosine of incidence on West-facing wall (+Z)
  clearSkyWm2: number; // Estimated beam irradiance on West facade (W/m^2)
}

export function computeSunMetrics(hour: number, season: -1 | 0 | 1): SunMetrics {
  const dec = (season * 23.44 * Math.PI) / 180;
  const H = ((hour - 12) * 15 * Math.PI) / 180;
  const east = -Math.cos(dec) * Math.sin(H);
  const north = Math.cos(LATITUDE_RAD) * Math.sin(dec) - Math.sin(LATITUDE_RAD) * Math.cos(dec) * Math.cos(H);
  const up = Math.sin(LATITUDE_RAD) * Math.sin(dec) + Math.cos(LATITUDE_RAD) * Math.cos(dec) * Math.cos(H);

  // Scene coordinates: world +Z = West (-east), world +X = South (-north)
  const wx = -north;
  const wy = up;
  const wz = -east;
  const len = Math.hypot(wx, wy, wz) || 1;
  const dir: [number, number, number] = [wx / len, wy / len, wz / len];

  const elevDeg = (Math.asin(Math.max(-1, Math.min(1, dir[1]))) * 180) / Math.PI;
  // Compass azimuth from North clockwise: east = sin(az)*cos(el), north = cos(az)*cos(el)
  let azimuthDeg = (Math.atan2(east, north) * 180) / Math.PI;
  if (azimuthDeg < 0) azimuthDeg += 360;

  const westIncidenceCos = elevDeg > 0 ? Math.max(0, dir[2]) : 0;
  // Simplified ASHRAE clear-sky beam model
  const airMass = elevDeg > 1 ? 1 / (Math.sin((elevDeg * Math.PI) / 180) + 0.15 * Math.pow(elevDeg + 3.885, -1.253)) : 38;
  const directNormal = elevDeg > 0 ? 1160 * Math.exp(-0.14 * airMass) : 0;
  const clearSkyWm2 = Math.round(directNormal * westIncidenceCos);

  return {
    hour,
    season,
    elevDeg: Number(elevDeg.toFixed(1)),
    azimuthDeg: Number(azimuthDeg.toFixed(1)),
    dir,
    westIncidenceCos: Number(westIncidenceCos.toFixed(3)),
    clearSkyWm2,
  };
}

export function formatHour(hour: number): string {
  const hh = Math.floor(hour);
  const mm = Math.round((hour - hh) * 60);
  const displayHour = ((hh + 11) % 12) + 1;
  return `${displayHour}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
}

export interface ShadingProfilePoint {
  hour: number;
  label: string;
  unshadedWm2: number;
  effectiveWm2: number;
  shadingPct: number;
}

export function computeStyleShadingAtHour(style: StyleSpec, sun: SunMetrics): {
  shadingPct: number;
  effectiveWestWm2: number;
  thermalRating: 'Excellent' | 'Strong' | 'Moderate' | 'Exposed';
} {
  if (sun.elevDeg <= 0 || sun.westIncidenceCos <= 0.01) {
    return { shadingPct: 100, effectiveWestWm2: 0, thermalRating: 'Excellent' };
  }
  const elRad = (Math.max(2, sun.elevDeg) * Math.PI) / 180;
  // Overhang depth effect (4.2 ft standard slab canopy vs deep pitched tile vs recessed brick/round box)
  let geometricBlock = 0;
  if (style.id === 13) {
    // Tropical Breeze-Block Atrium: dense geometric breeze-block wings + canopy
    const overhangShade = Math.min(0.55, (4.3 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.72 + 0.22 * overhangShade;
  } else if (style.id === 12) {
    // Monolith Sky Frame: 35-deg brise-soleil blades + deep L-frame
    const overhangShade = Math.min(0.65, (4.5 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.64 + 0.28 * overhangShade;
  } else if (style.id === 10) {
    // Parametric Kinetic Wave: cosine-wave vertical louvers at oblique angles
    const obliqueFactor = Math.abs(sun.dir[0]);
    const overhangShade = Math.min(0.55, (4.4 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.52 + 0.32 * obliqueFactor + 0.14 * overhangShade;
  } else if (style.id === 9) {
    // Kyoto Cantilever Pavilion: 5.5 ft deep wing + vertical bronze fins
    const overhangShade = Math.min(0.85, (5.5 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.44 + 0.44 * overhangShade;
  } else if (style.id === 11) {
    // Courtyard Double Colonnade: deep loggia columns + classical entablature
    const overhangShade = Math.min(0.75, (4.4 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.42 + 0.42 * overhangShade;
  } else if (style.id === 14) {
    // Ribbed Slate & Gold Pavilion: extended canopy + planter microclimate
    const overhangShade = Math.min(0.7, (4.8 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.36 + 0.44 * overhangShade;
  } else if (style.id === 6) {
    // Veil House terracotta jali blocks ~55-75% plus canopy shadow
    const overhangShade = Math.min(0.45, (4.4 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.68 + 0.24 * overhangShade;
  } else if (style.id === 8) {
    // Brick box deep 4.5 ft recess + solid side returns
    const overhangShade = Math.min(0.85, (4.5 * Math.tan(elRad)) / 8.2);
    geometricBlock = 0.5 + 0.42 * overhangShade;
  } else if (style.id === 4) {
    // Bangla terracotta deep pitched roof (4.3 ft proj dropping down 2.9 ft to y=9.25)
    const pitchedDropShade = Math.min(0.9, (4.3 * Math.tan(elRad) + 2.9) / 9.2);
    geometricBlock = 0.42 + 0.5 * pitchedDropShade;
  } else if (style.id === 2) {
    // Timber veil vertical fins: stronger when sun is oblique
    const obliqueFactor = Math.abs(sun.dir[0]);
    const overhangShade = Math.min(0.6, (4.2 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.45 + 0.35 * obliqueFactor + 0.16 * overhangShade;
  } else if (style.id === 7) {
    // Round window house solid box except r=4.25 ft oculus
    const overhangShade = Math.min(0.8, (4.5 * Math.tan(elRad)) / 8.5);
    geometricBlock = 0.56 + 0.32 * overhangShade;
  } else if (style.id === 3) {
    const overhangShade = Math.min(0.6, (4.0 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.26 + 0.46 * overhangShade;
  } else if (style.id === 1) {
    const overhangShade = Math.min(0.6, (4.2 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.22 + 0.45 * overhangShade;
  } else if (style.id === 5) {
    const overhangShade = Math.min(0.55, (4.0 * Math.tan(elRad)) / 9.2);
    geometricBlock = 0.18 + 0.4 * overhangShade;
  } else {
    geometricBlock = Math.min(0.42, (2.0 * Math.tan(elRad)) / 9.1);
  }

  const shadingPct = Math.round(Math.max(12, Math.min(96, geometricBlock * 100)));
  const effectiveWestWm2 = Math.round(sun.clearSkyWm2 * (1 - shadingPct / 100));
  const thermalRating =
    shadingPct >= 75 ? 'Excellent' : shadingPct >= 58 ? 'Strong' : shadingPct >= 40 ? 'Moderate' : 'Exposed';

  return { shadingPct, effectiveWestWm2, thermalRating };
}

export function computeDailySolarCurve(styleId: number, season: -1 | 0 | 1): ShadingProfilePoint[] {
  const style = getStyleById(styleId);
  const hours = [6, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19];
  return hours.map((hour) => {
    const sun = computeSunMetrics(hour, season);
    const res = computeStyleShadingAtHour(style, sun);
    return {
      hour,
      label: formatHour(hour),
      unshadedWm2: sun.clearSkyWm2,
      effectiveWm2: res.effectiveWestWm2,
      shadingPct: res.shadingPct,
    };
  });
}

export interface PriorityWeights {
  westHeat: number; // 0..10
  economy: number; // 0..10
  lowMaintenance: number; // 0..10
  privacy: number; // 0..10
  rainProtection: number; // 0..10
  heritageVsModern: number; // 0 = ultra-modern, 10 = heritage/regional
}

export interface RankedStyleRecommendation {
  style: StyleSpec;
  matchScore: number; // 0..100
  reasons: string[];
}

export function rankStylesByPriorities(weights: PriorityWeights): RankedStyleRecommendation[] {
  const proposed = STYLES_CATALOG.filter((s) => !s.original);
  const aestheticWeight = 6 + Math.abs(weights.heritageVsModern - 5) * 2.4;
  const daylightWeight = weights.privacy <= 5 ? 4 : 0;
  const totalWeight =
    weights.westHeat +
    weights.economy +
    weights.lowMaintenance +
    weights.privacy +
    weights.rainProtection +
    aestheticWeight +
    daylightWeight;

  const ranked = proposed.map((style) => {
    const sc = style.scores;
    const heritageAffinity = weights.heritageVsModern / 10; // 0..1
    const aestheticScore = sc.heritageCharacter * heritageAffinity + sc.modernMinimalism * (1 - heritageAffinity);

    const weightedSum =
      sc.westShading * weights.westHeat +
      sc.economy * weights.economy +
      sc.lowMaintenance * weights.lowMaintenance +
      sc.privacy * weights.privacy +
      sc.rainProtection * weights.rainProtection +
      aestheticScore * aestheticWeight +
      sc.daylight * daylightWeight;

    const matchScore = Math.round(weightedSum / Math.max(1, totalWeight));

    const reasons: string[] = [];
    if (sc.westShading >= 80 && weights.westHeat >= 6) {
      reasons.push(`Strong west-sun mitigation (${sc.westShading}/100) ideal for 2–5 pm facade load.`);
    }
    if (sc.rainProtection >= 80 && weights.rainProtection >= 6) {
      reasons.push(`Superior monsoon deflection (${sc.rainProtection}/100) for the 4 ft cantilever balcony.`);
    }
    if (sc.privacy >= 80 && weights.privacy >= 6) {
      reasons.push(`High road-facing privacy (${sc.privacy}/100) without blocking cross-breeze.`);
    }
    if (sc.economy >= 72 && weights.economy >= 6) {
      reasons.push(`Cost-disciplined facade delta (+₹${style.facadeAddonCostInrLakh}L est.) using standard masonry.`);
    }
    if (sc.lowMaintenance >= 80 && weights.lowMaintenance >= 6) {
      reasons.push(`Durable low-upkeep finish (${sc.lowMaintenance}/100) resistant to wet weathering.`);
    }
    if (reasons.length === 0) {
      reasons.push(style.climateStrategy);
    }

    return { style, matchScore, reasons };
  });

  return ranked.sort((a, b) => b.matchScore - a.matchScore);
}

export interface ParametricBOQ {
  plotFootprintSqFt: number;
  frontSlabProjectionSqFt: number;
  groundCoveredSqFt: number;
  upperEnclosedSqFt: number;
  upperOutdoorSqFt: number;
  roofTerraceSqFt: number;
  totalBuiltUpSqFt: number;
  groundRoomCount: number;
  upperRoomCount: number;
  mepCounts: {
    switchBoards: number;
    sockets: number;
    ceilingLightsEst: number;
    fans: number;
  };
  facadeAddonCostInrLakh: number;
  baseStructureEstInrLakh: number;
  totalProjectEstInrLakh: number;
}

export function computeParametricBOQ(
  styleId: number,
  layoutVariant: LayoutVariant,
  ratePerSqFtInr = 1950
): ParametricBOQ {
  const style = getStyleById(styleId);
  const rooms = layoutVariant === 'canonical' ? ROOMS_CANONICAL : ROOMS_V1_VARIANT;
  const gRooms = rooms.filter((r) => r.lv === 0);
  const uRooms = rooms.filter((r) => r.lv === 1);

  const groundCoveredSqFt = gRooms.reduce((acc, r) => acc + r.areaSqFt, 0);
  const upperEnclosedSqFt = uRooms
    .filter((r) => r.category !== 'outdoor')
    .reduce((acc, r) => acc + r.areaSqFt, 0);
  const upperOutdoorSqFt = uRooms
    .filter((r) => r.category === 'outdoor')
    .reduce((acc, r) => acc + r.areaSqFt, 0);
  const roofTerraceSqFt = 30 * 23 + 16 * 14 - 7 * 14; // Excludes stair tower footprint

  const baseStructureArea = style.original ? groundCoveredSqFt : upperEnclosedSqFt + 98 + upperOutdoorSqFt * 0.5;
  const baseStructureEstInrLakh = style.original
    ? 0
    : Number(((baseStructureArea * ratePerSqFtInr) / 100000).toFixed(2));
  const facadeAddonCostInrLakh = style.facadeAddonCostInrLakh;
  const totalProjectEstInrLakh = Number((baseStructureEstInrLakh + facadeAddonCostInrLakh).toFixed(2));

  return {
    plotFootprintSqFt: 30 * 37,
    frontSlabProjectionSqFt: 30 * 4,
    groundCoveredSqFt: Math.round(groundCoveredSqFt),
    upperEnclosedSqFt: Math.round(upperEnclosedSqFt),
    upperOutdoorSqFt: Math.round(upperOutdoorSqFt),
    roofTerraceSqFt: Math.round(roofTerraceSqFt),
    totalBuiltUpSqFt: style.original
      ? Math.round(groundCoveredSqFt)
      : Math.round(groundCoveredSqFt + upperEnclosedSqFt + 98 + upperOutdoorSqFt),
    groundRoomCount: gRooms.length,
    upperRoomCount: uRooms.length,
    mepCounts: {
      switchBoards: style.original ? SWITCH.filter((s) => s[0] === 0).length : SWITCH.length,
      sockets: style.original ? SOCKET.filter((s) => s[0] === 0).length : SOCKET.length,
      ceilingLightsEst: style.original ? 28 : 74,
      fans: style.original ? 4 : 8,
    },
    facadeAddonCostInrLakh,
    baseStructureEstInrLakh,
    totalProjectEstInrLakh,
  };
}

// =============================================================================
// Color Physics, Coating Resilience & Best-Fit Architectural Matching Engine
// =============================================================================

export interface ColorThermalMetrics {
  lrvWall: number; // 0..100 % Light Reflectance Value
  lrvGround: number;
  sri: number; // Estimated Solar Reflectance Index (0..105)
  peakWallTempC: number; // Estimated 4pm west wall surface temp (°C at 36°C ambient)
  contrastRatio: number; // Wall vs trim luminance separation
  contrastGrade: 'Razor Sharp' | 'Balanced' | 'Soft Subtle';
  dustResilience: number; // 0..100 monsoon/traffic stain durability near grade
  coolingKwhSavedPerYr: number; // Estimated annual AC electricity saved vs Baseline 0
  coolingInrSavedPerYr: number; // @ ~₹8.5/kWh residential tariff
}

function relativeLuminance(hex: number): number {
  const r8 = ((hex >> 16) & 255) / 255;
  const g8 = ((hex >> 8) & 255) / 255;
  const b8 = (hex & 255) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r8) + 0.7152 * lin(g8) + 0.0722 * lin(b8);
}

export function computeColorThermalMetrics(
  gHex: number,
  wallHex: number,
  trimHex: number,
  westShadingScore = 70
): ColorThermalMetrics {
  const lumWall = relativeLuminance(wallHex);
  const lumGround = relativeLuminance(gHex);
  const lumTrim = relativeLuminance(trimHex);

  const lrvWall = Math.round(lumWall * 100);
  const lrvGround = Math.round(lumGround * 100);

  // Weighted upper (72%) + lower (28%) solar reflectance index per ASTM E1980 range (20..95)
  const effectiveAlbedo = lumWall * 0.72 + lumGround * 0.28;
  const sri = Math.round(Math.max(20, Math.min(95, 18 + effectiveAlbedo * 82)));

  // Shade factor reduces incident intensity before wall absorption heats the mass
  const shadeAtten = 1 - Math.min(0.75, westShadingScore * 0.0068);
  const absorbedHeat = (1 - Math.min(0.88, 0.2 + effectiveAlbedo * 0.7)) * 31 * shadeAtten;
  const peakWallTempC = Number((35.5 + absorbedHeat).toFixed(1));

  // Contrast ratio between wall plaster and trim/frame
  const hi = Math.max(lumWall, lumTrim);
  const lo = Math.min(lumWall, lumTrim);
  const contrastRatio = Number(((hi + 0.05) / (lo + 0.05)).toFixed(1));
  const contrastGrade: ColorThermalMetrics['contrastGrade'] =
    contrastRatio >= 5.5 ? 'Razor Sharp' : contrastRatio >= 2.2 ? 'Balanced' : 'Soft Subtle';

  // Mid-to-darker ground tones (LRV 12..58%) resist tropical splashback & road dust best
  const idealDist = Math.abs(lrvGround - 36);
  const dustResilience = Math.round(Math.max(48, Math.min(97, 94 - idealDist * 0.78)));

  // Annual cooling electricity savings (West bedrooms + hall ~320 sq ft exposed wall + 85 sq ft glass)
  const originalTemp = 54.6;
  const tempDrop = Math.max(0, originalTemp - peakWallTempC);
  const coolingKwhSavedPerYr = Math.round(tempDrop * 82 + (westShadingScore - 32) * 14);
  const coolingInrSavedPerYr = Math.round(coolingKwhSavedPerYr * 8.5);

  return {
    lrvWall,
    lrvGround,
    sri,
    peakWallTempC,
    contrastRatio,
    contrastGrade,
    dustResilience,
    coolingKwhSavedPerYr,
    coolingInrSavedPerYr,
  };
}

export interface ColorFitAnalysis {
  palette: PaletteSpec;
  fitScore: number; // 0..100 combined architectural + 21°N color performance fit
  architecturalAffinity: number; // 0..100
  metrics: ColorThermalMetrics;
  verdict: 'Signature Pairing' | 'Strong Harmony' | 'Expressive Contrast' | 'Experimental';
  strengths: string[];
}

export function scorePaletteForStyle(style: StyleSpec, palette: PaletteSpec): ColorFitAnalysis {
  const idx = palette.bestForStyleIds.indexOf(style.id);
  const architecturalAffinity = idx === 0 ? 98 : idx === 1 ? 89 : idx >= 2 ? 82 : style.category === 'Minimal & Contemporary' && palette.mood === 'Warm Modern' ? 76 : 64;

  const metrics = computeColorThermalMetrics(palette.g, palette.wall, palette.trim, style.scores.westShading);

  // Open-glazing designs benefit extra from high SRI upper walls; shaded screens tolerate moody contrasts
  const thermalBonus = style.scores.westShading < 75 ? (metrics.sri - 55) * 0.25 : (metrics.sri - 48) * 0.12;
  const contrastBonus = metrics.contrastRatio >= 2.6 && metrics.contrastRatio <= 11 ? 7 : 3;
  const dustBonus = (metrics.dustResilience - 65) * 0.12;

  const fitScore = Math.round(
    Math.max(52, Math.min(99, architecturalAffinity * 0.78 + 10 + thermalBonus + contrastBonus + dustBonus))
  );

  const verdict: ColorFitAnalysis['verdict'] =
    fitScore >= 90 ? 'Signature Pairing' : fitScore >= 82 ? 'Strong Harmony' : fitScore >= 73 ? 'Expressive Contrast' : 'Experimental';

  const strengths: string[] = [];
  if (idx === 0) strengths.push(`Primary studio colorway engineered specifically for ${style.shortName}.`);
  if (metrics.sri >= 78) strengths.push(`High SRI (${metrics.sri}) bounces west solar gain (~${metrics.peakWallTempC}°C peak wall).`);
  if (metrics.contrastGrade === 'Razor Sharp') strengths.push(`${metrics.contrastRatio}:1 trim contrast sharpens depth in afternoon light.`);
  if (metrics.dustResilience >= 78) strengths.push(`Resilient lower tone (${metrics.dustResilience}/100) hides monsoon splash & road dust.`);
  if (strengths.length === 0) strengths.push(palette.rationale);

  return {
    palette,
    fitScore,
    architecturalAffinity,
    metrics,
    verdict,
    strengths,
  };
}

export function getBestFitPalettesForStyle(style: StyleSpec): ColorFitAnalysis[] {
  return PALETTES.map((palette) => scorePaletteForStyle(style, palette)).sort((a, b) => b.fitScore - a.fitScore);
}

export function evaluateActiveStyleColors(style: StyleSpec): {
  metrics: ColorThermalMetrics;
  nearestBestPalette: ColorFitAnalysis;
  activeFitScore: number;
  repaintsEveryYears: number;
  coatingSpec: string;
} {
  const metrics = computeColorThermalMetrics(style.g, style.wall, style.trim, style.scores.westShading);
  const ranked = getBestFitPalettesForStyle(style);
  const nearestBestPalette = ranked[0];

  const activeFitScore = Math.round(
    Math.max(
      50,
      Math.min(
        98,
        (style.original ? 58 : 78) +
          (metrics.sri >= 72 ? 9 : 3) +
          (metrics.contrastRatio >= 2.4 && metrics.contrastRatio <= 11 ? 7 : 2) +
          (metrics.dustResilience >= 74 ? 5 : 0)
      )
    )
  );

  const repaintsEveryYears = style.scores.lowMaintenance >= 85 && metrics.dustResilience >= 75 ? 9 : style.scores.lowMaintenance >= 75 ? 7 : 5;
  const coatingSpec =
    metrics.sri >= 80
      ? 'High-SRI elastomeric silicate topcoat + UV-stabilized metal PVDF'
      : 'Exterior silicone matte texture shield + poly-urethane timber/trim coat';

  return {
    metrics,
    nearestBestPalette,
    activeFitScore,
    repaintsEveryYears,
    coatingSpec,
  };
}

export interface JointDesignColorRecommendation extends RankedStyleRecommendation {
  bestPaletteFit: ColorFitAnalysis;
  jointScore: number;
}

export function rankDesignAndBestColor(weights: PriorityWeights): JointDesignColorRecommendation[] {
  return rankStylesByPriorities(weights)
    .map((item) => {
      const bestPaletteFit = getBestFitPalettesForStyle(item.style)[0];
      const thermalBonus = weights.westHeat >= 7 ? Math.round((bestPaletteFit.metrics.sri - 65) * 0.08) : 0;
      const upkeepBonus = weights.lowMaintenance >= 7 ? Math.round((bestPaletteFit.metrics.dustResilience - 70) * 0.08) : 0;
      const jointScore = Math.max(
        45,
        Math.min(99, Math.round(item.matchScore * 0.8 + bestPaletteFit.fitScore * 0.2 + thermalBonus + upkeepBonus))
      );
      return {
        ...item,
        bestPaletteFit,
        jointScore,
      };
    })
    .sort((a, b) => b.jointScore - a.jointScore);
}

export interface RoomMicroclimateCard {
  roomId: string;
  label: string;
  orientation: string;
  peakSolarAttenPct: number;
  coolerByDegC: number;
  daylightLuxEst: number;
  comfortVerdict: 'Cool Shielded' | 'Comfortable' | 'Warm Afternoon';
  note: string;
}

export function computeRoomMicroclimate(style: StyleSpec, season: -1 | 0 | 1): RoomMicroclimateCard[] {
  const peakSun = computeSunMetrics(16, season);
  const shading = computeStyleShadingAtHour(style, peakSun);
  const color = computeColorThermalMetrics(style.g, style.wall, style.trim, style.scores.westShading);
  const sriCoolBonus = Math.max(0, (color.sri - 48) * 0.055);
  const s = style.scores;

  const bedCool = Number((shading.shadingPct * 0.048 + sriCoolBonus * 0.6).toFixed(1));
  const bathCool = Number((shading.shadingPct * 0.032 + sriCoolBonus * 0.4).toFixed(1));
  const roomACool = Number(((shading.shadingPct * 0.035 + sriCoolBonus * 0.75) * (style.isNew ? 1.1 : 1)).toFixed(1));
  const balcCool = Number((shading.shadingPct * 0.058).toFixed(1));
  const sitCool = Number((shading.shadingPct * 0.05 + (style.id === 13 || style.id === 9 ? 0.6 : 0)).toFixed(1));

  const verdict = (cool: number): RoomMicroclimateCard['comfortVerdict'] =>
    cool >= 4.2 ? 'Cool Shielded' : cool >= 2.8 ? 'Comfortable' : 'Warm Afternoon';

  return [
    {
      roomId: 'u-bed-1',
      label: 'Bedroom 1 (Master Suite)',
      orientation: 'West Front · 2nd Floor',
      peakSolarAttenPct: shading.shadingPct,
      coolerByDegC: bedCool,
      daylightLuxEst: Math.round(180 + s.daylight * 3.1),
      comfortVerdict: verdict(bedCool),
      note: 'Protected by upper canopy / screen depth + reflective plaster SRI.',
    },
    {
      roomId: 'u-balcony',
      label: '4 ft Front Balcony Deck',
      orientation: 'West Cantilever · Outdoor',
      peakSolarAttenPct: Math.min(95, shading.shadingPct + 6),
      coolerByDegC: balcCool,
      daylightLuxEst: Math.round(450 + s.daylight * 4.5),
      comfortVerdict: verdict(balcCool),
      note: 'Usable from 4:30 pm onward where canopy overhang intercepts zenith rays.',
    },
    {
      roomId: 'u-sitout',
      label: 'Front Sit-Out Terrace',
      orientation: 'North-West · 2nd Floor',
      peakSolarAttenPct: Math.min(96, shading.shadingPct + (style.id === 13 || style.id === 9 ? 9 : 3)),
      coolerByDegC: sitCool,
      daylightLuxEst: Math.round(320 + s.daylight * 4.2),
      comfortVerdict: verdict(sitCool),
      note: 'Captures evening NW cross-breeze past stair tower & planters.',
    },
    {
      roomId: 'g-room-a',
      label: 'Ground Room A (Front)',
      orientation: 'West Front · Ground Floor',
      peakSolarAttenPct: Math.min(92, Math.round(shading.shadingPct * 0.78 + 16)),
      coolerByDegC: roomACool,
      daylightLuxEst: Math.round(150 + s.daylight * 2.2),
      comfortVerdict: verdict(roomACool),
      note: `Coordinated ground plinth & chajja keep facade surface ~${color.peakWallTempC}°C.`,
    },
    {
      roomId: 'u-bath-1',
      label: 'Bath 1 (West Shaft)',
      orientation: 'West High-Vent · 2nd Floor',
      peakSolarAttenPct: Math.min(92, shading.shadingPct + 4),
      coolerByDegC: bathCool,
      daylightLuxEst: Math.round(110 + s.daylight * 1.4),
      comfortVerdict: verdict(bathCool),
      note: 'Frosted upper ventilator + shaded overhang avoid heat buildup in wet zone.',
    },
  ];
}

export interface MissionPreset {
  id: string;
  label: string;
  subtitle: string;
  weights: PriorityWeights;
}

export const MISSION_PRESETS: MissionPreset[] = [
  {
    id: 'best-front',
    label: 'Best Curb Appeal',
    subtitle: 'Signature modern curb presence + balanced cooling & upkeep',
    weights: { westHeat: 5, economy: 2, lowMaintenance: 8, privacy: 3, rainProtection: 10, heritageVsModern: 0 },
  },
  {
    id: 'west-cooler',
    label: 'Beat West Heat',
    subtitle: 'Max 2–5 pm solar rejection + high-SRI cool plaster finishes',
    weights: { westHeat: 10, economy: 6, lowMaintenance: 7, privacy: 9, rainProtection: 8, heritageVsModern: 3 },
  },
  {
    id: 'monsoon-proof',
    label: 'Dust & Monsoon Proof',
    subtitle: 'Deep weather cover + easy-clean plinth & rain shedding',
    weights: { westHeat: 7, economy: 7, lowMaintenance: 10, privacy: 7, rainProtection: 8, heritageVsModern: 5 },
  },
  {
    id: 'grand-heritage',
    label: 'Grand Classic Estate',
    subtitle: 'Timeless columns, stone mouldings & shaded loggias',
    weights: { westHeat: 6, economy: 4, lowMaintenance: 10, privacy: 4, rainProtection: 6, heritageVsModern: 10 },
  },
  {
    id: 'smart-budget',
    label: 'Smart Budget Build',
    subtitle: 'High visual upgrade per ₹ spent with local contractor ease',
    weights: { westHeat: 5, economy: 10, lowMaintenance: 9, privacy: 5, rainProtection: 6, heritageVsModern: 1 },
  },
];

// =============================================================================
// Contractor Material Take-Off, Value Engineering, Cantilever Audit & Stages
// =============================================================================

export interface ValueEngSpec {
  masonry: 'aac' | 'red_brick';
  louverMaterial: 'wpc_alum' | 'natural_teak' | 'ms_powder';
  railing: 'glass_12mm' | 'ss_ms_bars';
  paintSystem: 'elastomeric_matte' | 'standard_acrylic';
}

export const DEFAULT_VALUE_ENG: ValueEngSpec = {
  masonry: 'aac',
  louverMaterial: 'wpc_alum',
  railing: 'glass_12mm',
  paintSystem: 'elastomeric_matte',
};

export interface ValueEngDelta {
  costDeltaInrLakh: number;
  frontLoadDeltaKgPerFt: number;
  repaintCycleYears: number;
  thermalDeltaPct: number;
  summary: string[];
}

export function computeValueEngDelta(ve: ValueEngSpec): ValueEngDelta {
  let costDelta = 0;
  let loadDelta = 0;
  let thermalDelta = 0;
  const summary: string[] = [];

  if (ve.masonry === 'red_brick') {
    costDelta += 0.65;
    loadDelta += 14;
    thermalDelta += 2;
    summary.push('Red Brick adds +0.65L material & +14 kg/ft dead weight vs AAC.');
  } else {
    summary.push('AAC Blocks keep upper dead weight light & boost wall thermal insulation.');
  }

  if (ve.louverMaterial === 'natural_teak') {
    costDelta += 0.58;
    loadDelta += 4;
    summary.push('Real Burma Teak adds +0.58L craft warmth (oil every 2 yrs).');
  } else if (ve.louverMaterial === 'ms_powder') {
    costDelta -= 0.42;
    loadDelta += 8;
    summary.push('Powder-coated MS louvers save ₹0.42L with rigid durability.');
  } else {
    summary.push('Alum-wood / WPC fins resist 21°N monsoon warp with zero repainting.');
  }

  if (ve.railing === 'ss_ms_bars') {
    costDelta -= 0.45;
    loadDelta -= 14;
    thermalDelta += 2;
    summary.push('MS/SS guardrails save ₹0.45L & cut edge load by 14 kg/ft.');
  } else {
    summary.push('12mm toughened glass delivers crisp modern transparency.');
  }

  const repaintCycleYears = ve.paintSystem === 'elastomeric_matte' ? 9 : 5;
  if (ve.paintSystem === 'standard_acrylic') {
    costDelta -= 0.28;
    thermalDelta -= 3;
    summary.push('Standard acrylic saves ₹0.28L upfront (~5 yr repaint cycle).');
  } else {
    summary.push('Silicone elastomeric cool coat stretches repaint cycle to ~9 yrs.');
  }

  return {
    costDeltaInrLakh: Number(costDelta.toFixed(2)),
    frontLoadDeltaKgPerFt: loadDelta,
    repaintCycleYears,
    thermalDeltaPct: thermalDelta,
    summary,
  };
}

export interface TakeOffLineItem {
  category: 'Structure' | 'Masonry' | 'Finishes' | 'MEP & Wet';
  item: string;
  spec: string;
  quantity: string;
  unitRateNote: string;
  estCostInrLakh: number;
}

export interface ContractorTakeOff {
  cementBags: number;
  tmtSteelKg: number;
  aacBlocksNos: number;
  sandCuFt: number;
  aggregateCuFt: number;
  flooringTilesSqFt: number;
  exteriorPaintLiters: number;
  primerPuttyKg: number;
  waterproofingLiters: number;
  items: TakeOffLineItem[];
  totalMaterialLaborInrLakh: number;
}

export function computeContractorTakeOff(
  style: StyleSpec,
  layoutVariant: LayoutVariant,
  ratePerSqFtInr = 1950,
  ve: ValueEngSpec = DEFAULT_VALUE_ENG
): ContractorTakeOff {
  const boq = computeParametricBOQ(style.id, layoutVariant, ratePerSqFtInr);
  const veDelta = computeValueEngDelta(ve);
  if (style.original) {
    return {
      cementBags: 0,
      tmtSteelKg: 0,
      aacBlocksNos: 0,
      sandCuFt: 0,
      aggregateCuFt: 0,
      flooringTilesSqFt: 0,
      exteriorPaintLiters: 18,
      primerPuttyKg: 35,
      waterproofingLiters: 0,
      items: [
        {
          category: 'Finishes',
          item: 'Ground Exterior Repaint & Primer (As-Built Refresh)',
          spec: 'Exterior elastomeric 2 coats + 1 coat alkaline primer',
          quantity: '18 Ltr + 35 kg Putty',
          unitRateNote: 'Surface refresh only',
          estCostInrLakh: 0.35,
        },
      ],
      totalMaterialLaborInrLakh: 0.35,
    };
  }

  // Area multipliers grounded in actual 30x37 ft 2nd floor + 18 ft stair tower geometry
  const builtArea = boq.upperEnclosedSqFt + 98; // encloses 7x14 tower slab
  const cementBags = Math.round(builtArea * 0.39);
  const tmtSteelKg = Math.round(builtArea * 3.9);
  const aacBlocksNos = Math.round(builtArea * 1.12); // 600x200x150/200mm blocks
  const sandCuFt = Math.round(builtArea * 1.85);
  const aggregateCuFt = Math.round(builtArea * 1.15);
  const flooringTilesSqFt = Math.round((boq.upperEnclosedSqFt + boq.upperOutdoorSqFt) * 1.08);
  const facadeWallArea = 2150 + (style.id === 14 || style.id === 11 || style.id === 4 ? 260 : 120);
  const exteriorPaintLiters = Math.round(facadeWallArea / 45); // ~45 sq ft / ltr for 2 coats
  const primerPuttyKg = Math.round(facadeWallArea / 14);
  const waterproofingLiters = Math.round((boq.roofTerraceSqFt + boq.upperOutdoorSqFt + 115) * 0.14);

  const items: TakeOffLineItem[] = [
    {
      category: 'Structure',
      item: 'Cement (OPC 53 Grade / PPC)',
      spec: 'IS 269/1489 bags for M25 roof slab, columns, stair & plaster',
      quantity: `${cementBags} Bags (50 kg)`,
      unitRateNote: '~₹390 / bag',
      estCostInrLakh: Number(((cementBags * 390) / 100000).toFixed(2)),
    },
    {
      category: 'Structure',
      item: 'TMT Reinforcement Steel (Fe-500D)',
      spec: '8/10/12/16mm bars for 14 column extensions, roof slab & canopy anchors',
      quantity: `${tmtSteelKg.toLocaleString('en-IN')} kg (${(tmtSteelKg / 1000).toFixed(2)} MT)`,
      unitRateNote: '~₹74 / kg incl. binding wire',
      estCostInrLakh: Number(((tmtSteelKg * 74) / 100000).toFixed(2)),
    },
    {
      category: 'Masonry',
      item: ve.masonry === 'red_brick' ? 'Kiln-Fired Clay Brick Masonry + Mortar' : 'AAC Blocks + M-Sand & 20mm Aggregate',
      spec:
        ve.masonry === 'red_brick'
          ? '9 in outer burnt-clay brick walls & 4.5 in partitions (heavier mass)'
          : '9 in lightweight AAC outer envelope & 4.5 in partitions + M-Sand/jelly',
      quantity:
        ve.masonry === 'red_brick'
          ? `${(aacBlocksNos * 7).toLocaleString('en-IN')} Bricks + ${Math.round(sandCuFt * 1.15)} cft Sand`
          : `${aacBlocksNos.toLocaleString('en-IN')} AAC Blocks + ${sandCuFt} cft Sand + ${aggregateCuFt} cft Agg.`,
      unitRateNote: ve.masonry === 'red_brick' ? '+₹0.65L vs AAC baseline' : 'Masonry material supply',
      estCostInrLakh: Number((((aacBlocksNos * 68 + sandCuFt * 62 + aggregateCuFt * 48) / 100000) + (ve.masonry === 'red_brick' ? 0.65 : 0)).toFixed(2)),
    },
    {
      category: 'MEP & Wet',
      item: 'Concealed Electrical + CPVC/UPVC Plumbing Stack',
      spec: `${boq.mepCounts.switchBoards} switchboards, ${boq.mepCounts.sockets} sockets, Bath 1/2 vertical alignment`,
      quantity: `${boq.mepCounts.ceilingLightsEst} light pts + 2 wet stacks`,
      unitRateNote: 'IS FRLS wire + Astral/Ashirvad pipe',
      estCostInrLakh: Number((builtArea * 210 / 100000).toFixed(2)),
    },
    {
      category: 'Finishes',
      item: 'Flooring, Anti-Skid Bath & Terrace Tiles',
      spec: '2x2 vitrified hall + wood-plank bedrooms + matte balcony anti-skid (8% wastage)',
      quantity: `${flooringTilesSqFt} sq ft`,
      unitRateNote: '₹85 / sq ft avg tile + adhesive',
      estCostInrLakh: Number(((flooringTilesSqFt * 85) / 100000).toFixed(2)),
    },
    {
      category: 'Finishes',
      item: 'Waterproofing + Exterior Weather-Shield Paint',
      spec:
        ve.paintSystem === 'standard_acrylic'
          ? 'SBR slab coating + Standard exterior acrylic emulsion (5 yr cycle)'
          : `SBR/crystalline slab & bath coating + ${evaluateActiveStyleColors(style).coatingSpec}`,
      quantity: `${waterproofingLiters} L WP + ${exteriorPaintLiters} L Paint + ${primerPuttyKg} kg Putty`,
      unitRateNote: ve.paintSystem === 'standard_acrylic' ? 'Economy 2-coat acrylic (-₹0.28L)' : '2 coats elastomeric cool coat',
      estCostInrLakh: Number(
        Math.max(
          0.18,
          (exteriorPaintLiters * 460 + primerPuttyKg * 45 + waterproofingLiters * 380) / 100000 +
            (ve.paintSystem === 'standard_acrylic' ? -0.28 : 0)
        ).toFixed(2)
      ),
    },
    {
      category: 'Finishes',
      item: `Signature Elevation Treatment (${style.shortName})`,
      spec: `${style.facadeAssemblies.map((a) => `${a.item} (${a.quantity})`).join(' · ')} [${ve.louverMaterial.toUpperCase()} / ${ve.railing.toUpperCase()}]`,
      quantity: style.costTier,
      unitRateNote: 'Fabrication, glazing, screens & eaves',
      estCostInrLakh: Number(
        Math.max(
          0.5,
          style.facadeAddonCostInrLakh +
            (ve.louverMaterial === 'natural_teak' ? 0.58 : ve.louverMaterial === 'ms_powder' ? -0.42 : 0) +
            (ve.railing === 'ss_ms_bars' ? -0.45 : 0)
        ).toFixed(2)
      ),
    },
  ];

  return {
    cementBags,
    tmtSteelKg,
    aacBlocksNos,
    sandCuFt,
    aggregateCuFt,
    flooringTilesSqFt,
    exteriorPaintLiters,
    primerPuttyKg,
    waterproofingLiters,
    items,
    totalMaterialLaborInrLakh: Number(Math.max(1, boq.totalProjectEstInrLakh + veDelta.costDeltaInrLakh).toFixed(2)),
  };
}

export interface CantileverSafetyAudit {
  styleId: number;
  estimatedFrontEdgeLoadKgPerFt: number;
  totalAddedFrontKg: number;
  loadTier: 'Low Load (Optimal)' | 'Moderate Load (Standard Beams OK)' | 'Heavy Edge Load (Check Beams)';
  deflectionRiskNote: string;
  contractorInstruction: string;
}

export function computeCantileverSafetyAudit(
  style: StyleSpec,
  ve: ValueEngSpec = DEFAULT_VALUE_ENG
): CantileverSafetyAudit {
  if (style.original) {
    return {
      styleId: 0,
      estimatedFrontEdgeLoadKgPerFt: 12,
      totalAddedFrontKg: 360,
      loadTier: 'Low Load (Optimal)',
      deflectionRiskNote: 'Existing 4 ft front cantilever currently carries zero 2nd-floor enclosure.',
      contractorInstruction: 'Inspect existing 3 cantilever beam soffits for hairline cracks before chiseling column starters.',
    };
  }

  // Approximate edge line-load on existing 30 ft x 4 ft slab extension (adjusted by Value-Eng swaps)
  const veDelta = computeValueEngDelta(ve);
  const heavyIds = new Set([3, 4, 7, 8, 11]);
  const modIds = new Set([2, 6, 12, 13, 14]);
  const basePerFt = heavyIds.has(style.id) ? 158 : modIds.has(style.id) ? 94 : 58;
  const perFt = Math.max(32, Math.round(basePerFt + veDelta.frontLoadDeltaKgPerFt));
  const totalKg = perFt * 30;

  if (perFt >= 135) {
    return {
      styleId: style.id,
      estimatedFrontEdgeLoadKgPerFt: perFt,
      totalAddedFrontKg: totalKg,
      loadTier: 'Heavy Edge Load (Check Beams)',
      deflectionRiskNote:
        style.id === 11
          ? 'Double colonnade & entablature place concentrated point loads along z = 40.9 ft.'
          : style.id === 4
          ? 'Pitched clay-tile canopy + solid posts transfer sustained front edge weight during wet monsoon.'
          : 'Masonry box / arched apron adds significant dead load on the 4 ft cantilevered slab edge.',
      contractorInstruction:
        'Execute using lightweight GRC/hollow AAC or steel subframes on the overhang; verify top negative rebar of existing 3 cantilever beams via scanner/chipping prior to erection.',
    };
  }

  if (perFt >= 82) {
    return {
      styleId: style.id,
      estimatedFrontEdgeLoadKgPerFt: perFt,
      totalAddedFrontKg: totalKg,
      loadTier: 'Moderate Load (Standard Beams OK)',
      deflectionRiskNote:
        'Screened pergola / breeze-block wings / fluted trims distribute moderate dead weight cleanly.',
      contractorInstruction:
        'Tie new vertical fins/screen stiffeners back to the main RCC roof ring beam (`y = 21 ft`) to relieve cantilever bending moment.',
    };
  }

  return {
    styleId: style.id,
    estimatedFrontEdgeLoadKgPerFt: perFt,
    totalAddedFrontKg: totalKg,
    loadTier: 'Low Load (Optimal)',
    deflectionRiskNote:
      'Frameless toughened glass & MS/WPC aluminum overhangs minimize bending stress on the 4 ft front slab.',
    contractorInstruction:
      'Safest structural choice for existing single-storey footings: bolt MS canopy brackets cleanly into column stubs (`x = 7.4, 14.3, 30.1`).',
  };
}

export interface ConstructionStage {
  stage: number;
  title: string;
  weeks: string;
  paymentSharePct: number;
  deliverables: string;
  qcChecklist: string;
}

export const CONSTRUCTION_STAGES: ConstructionStage[] = [
  {
    stage: 1,
    title: 'Slab Prep, Rebar Dowels & Column Stubs',
    weeks: 'Weeks 1–3',
    paymentSharePct: 16,
    deliverables: 'Expose starter reinforcement bars, chemical-anchor column dowels on load-bearing grid, cast 2nd-floor columns.',
    qcChecklist: 'Verify vertical plumb above Ground Bath/Kitchen wet stacks; wet-cure columns 10 days.',
  },
  {
    stage: 2,
    title: '2nd-Floor Masonry, Sills & Lintel Bands',
    weeks: 'Weeks 4–7',
    paymentSharePct: 18,
    deliverables: 'Raise 9 in outer AAC/brick walls & 4.5 in internal partitions, continuous RCC sill/lintel bands, 2nd stair flight.',
    qcChecklist: 'Confirm Bedroom 1 opening width, Bath 1/2 vertical stack core sleeves, and doorway heights.',
  },
  {
    stage: 3,
    title: 'Roof Slab, Parapet & 18 ft Stair Tower Cap',
    weeks: 'Weeks 8–11',
    paymentSharePct: 24,
    deliverables: 'Centered shuttering + Fe-500D slab binding, concealed slab fan/light drops, monolithic M25 pour + tower cap.',
    qcChecklist: 'Verify front 4 ft cantilever beam continuity and full 14-day curing pond on main terrace.',
  },
  {
    stage: 4,
    title: 'Concealed MEP Conduits, CPVC Wet Stacks & Plasters',
    weeks: 'Weeks 12–15',
    paymentSharePct: 16,
    deliverables: 'Wall chasing for switchboards/sockets, CPVC hot-cold plumbing lines into vertical ducts, internal + external plaster.',
    qcChecklist: 'Hydro-pressure test all CPVC lines at 8 kg/cm² for 24h before closing pipe shafts.',
  },
  {
    stage: 5,
    title: 'Facade Canopies, Screens, Glazing & Railings',
    weeks: 'Weeks 16–18',
    paymentSharePct: 14,
    deliverables: 'Erect signature elevation assembly (canopy wings, louvres, jali screens, UPVC/Alum sliding doors & glass/MS rails).',
    qcChecklist: 'Slope balcony & sit-out drainage ≥1:80 toward scupper outlets; silicone-seal all west window frames.',
  },
  {
    stage: 6,
    title: 'Roof Waterproofing, Tiling, Putty & Exterior Paint',
    weeks: 'Weeks 19–21',
    paymentSharePct: 12,
    deliverables: 'Elastomeric terrace waterproofing, 2x2 vitrified/wood-plank flooring, exterior primer + 2 coats selected palette.',
    qcChecklist: 'Match wet-film dry-film shade card against Studio colorway hex specs at 4 pm west light.',
  },
];

export function computeStageSchedule(totalEstInrLakh: number) {
  return CONSTRUCTION_STAGES.map((st) => ({
    ...st,
    trancheInrLakh: Number(((totalEstInrLakh * st.paymentSharePct) / 100).toFixed(2)),
  }));
}
