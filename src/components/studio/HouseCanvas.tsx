'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { HouseEngine } from '@/engine/HouseEngine';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

export interface HouseCanvasHandle {
  getEngine: () => HouseEngine | null;
}

interface HouseCanvasProps {
  heroPreview?: boolean;
  className?: string;
}

export const HouseCanvas = forwardRef<HouseCanvasHandle, HouseCanvasProps>(function HouseCanvas(
  { heroPreview = false, className = '' },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HouseEngine | null>(null);
  const prevStyleIdRef = useRef<number | null>(null);

  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const compareMode = useHouseStore((s) => s.compareMode);
  const compareStyleId = useHouseStore((s) => s.compareStyleId);
  const compareSplit = useHouseStore((s) => s.compareSplit);
  const layoutVariant = useHouseStore((s) => s.layoutVariant);
  const mode = useHouseStore((s) => s.mode);
  const sunHour = useHouseStore((s) => s.sunHour);
  const season = useHouseStore((s) => s.season);
  const sunTimelapse = useHouseStore((s) => s.sunTimelapse);
  const showSunArc = useHouseStore((s) => s.showSunArc);
  const explodeFactor = useHouseStore((s) => s.explodeFactor);
  const fxOn = useHouseStore((s) => s.fxOn);
  const showStructuralStacks = useHouseStore((s) => s.showStructuralStacks);
  const layers = useHouseStore((s) => s.layers);
  const measureMode = useHouseStore((s) => s.measureMode);
  const measureClearNonce = useHouseStore((s) => s.measureClearNonce);
  const sitePropsVisible = useHouseStore((s) => s.sitePropsVisible);
  const compoundWallVisible = useHouseStore((s) => s.compoundWallVisible);
  const cameraPresetRequest = useHouseStore((s) => s.cameraPresetRequest);
  const teleportRequest = useHouseStore((s) => s.teleportRequest);
  const tourCommandRequest = useHouseStore((s) => s.tourCommandRequest);

  useImperativeHandle(ref, () => ({
    getEngine: () => engineRef.current,
  }));

  // Mount WebGL engine once
  useEffect(() => {
    const container = containerRef.current;
    const labelsHost = labelsRef.current;
    if (!container || !labelsHost) return;

    const st = useHouseStore.getState();
    const initialStyle = getEffectiveStyle(st.styleId, st.colorOverrides);

    const engine = new HouseEngine(container, labelsHost, initialStyle, {
      onChapterChange: (cap) => {
        useHouseStore.getState().setTourMeta({ currentChapter: cap });
      },
      onTourProgress: (progress, ended) => {
        const cur = useHouseStore.getState();
        if (Math.abs(cur.tourProgress - progress) > 0.005 || (ended && !cur.tourPaused)) {
          cur.setTourMeta({
            tourProgress: progress,
            ...(ended ? { tourPaused: true } : {}),
          });
        }
      },
      onSunTimelapseTick: (hour) => {
        useHouseStore.setState({ sunHour: Number(hour.toFixed(2)) });
      },
      onPathTraceProgress: (status) => {
        useHouseStore.getState().setPathTrace(status);
      },
      onMeasurement: (m) => {
        useHouseStore.getState().setLastMeasurement(m);
      },
    });

    if (heroPreview) {
      engine.setMode('orbit');
      engine.controls.autoRotate = true;
      engine.controls.autoRotateSpeed = 0.7;
      engine.controls.enableZoom = false;
      engine.animateCameraPreset('corner');
      engine.showSunArc = false;
      engine.applySolar(false);
    }

    engineRef.current = engine;
    prevStyleIdRef.current = st.styleId;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [heroPreview]);

  // Sync style, colors, and layout variant
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const eff = getEffectiveStyle(styleId, colorOverrides);
    const animateReveal = prevStyleIdRef.current !== null && prevStyleIdRef.current !== styleId;
    prevStyleIdRef.current = styleId;
    engine.rebuildPrimaryStyle(eff, layoutVariant, animateReveal);
    if (compareMode) {
      engine.setCompareStyle(true, getEffectiveStyle(compareStyleId, colorOverrides));
    }
  }, [styleId, colorOverrides, layoutVariant, compareMode, compareStyleId]);

  // Sync compare mode
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!compareMode || heroPreview) {
      engine.setCompareStyle(false, null);
    } else {
      engine.setCompareStyle(true, getEffectiveStyle(compareStyleId, colorOverrides));
    }
  }, [compareMode, compareStyleId, colorOverrides, heroPreview]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.compareSplit = compareSplit;
  }, [compareSplit]);

  // Sync mode
  useEffect(() => {
    if (!engineRef.current || heroPreview) return;
    engineRef.current.setMode(mode);
  }, [mode, heroPreview]);

  // Sync solar & timelapse
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.sunHour = sunHour;
    engine.season = season;
    engine.showSunArc = heroPreview ? false : showSunArc;
    engine.sunTimelapse = sunTimelapse;
    engine.applySolar(!sunTimelapse);
  }, [sunHour, season, showSunArc, sunTimelapse, heroPreview]);

  // Sync exploded view
  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setExplodeFactor(explodeFactor);
    }
  }, [explodeFactor, heroPreview]);

  // Sync FX & Structural stacks
  useEffect(() => {
    if (engineRef.current) engineRef.current.fxOn = fxOn;
  }, [fxOn]);

  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setStructuralStacksVisible(showStructuralStacks);
    }
  }, [showStructuralStacks, heroPreview]);

  // Sync cutaway contractor layers
  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setLayers(layers);
    }
  }, [layers, heroPreview]);

  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setMeasureMode(measureMode);
    }
  }, [measureMode, heroPreview]);

  useEffect(() => {
    if (engineRef.current && !heroPreview && measureClearNonce > 0) {
      engineRef.current.clearMeasurements();
    }
  }, [measureClearNonce, heroPreview]);

  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setSitePropsVisible(sitePropsVisible);
    }
  }, [sitePropsVisible, heroPreview]);

  useEffect(() => {
    if (engineRef.current && !heroPreview) {
      engineRef.current.setCompoundWallVisible(compoundWallVisible);
    }
  }, [compoundWallVisible, heroPreview]);

  // Sync imperative requests
  useEffect(() => {
    if (engineRef.current && cameraPresetRequest && !heroPreview) {
      engineRef.current.animateCameraPreset(cameraPresetRequest.preset);
    }
  }, [cameraPresetRequest, heroPreview]);

  useEffect(() => {
    if (engineRef.current && teleportRequest && !heroPreview) {
      engineRef.current.setMode('walk');
      engineRef.current.walk.teleport(teleportRequest.x, teleportRequest.z, teleportRequest.lv);
    }
  }, [teleportRequest, heroPreview]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !tourCommandRequest || heroPreview) return;
    if (tourCommandRequest.cmd === 'pause') {
      engine.tour.paused = true;
      useHouseStore.getState().setTourMeta({ tourPaused: true });
    } else if (tourCommandRequest.cmd === 'resume') {
      if (engine.tour.tourTime >= engine.tour.tourTotal) engine.tour.tourTime = 0;
      engine.tour.paused = false;
      useHouseStore.getState().setTourMeta({ tourPaused: false });
    } else if (tourCommandRequest.cmd === 'next') {
      engine.tour.jumpToNextChapter();
    } else if (tourCommandRequest.cmd === 'chapter' && tourCommandRequest.chapterCap) {
      engine.tour.jumpToChapter(tourCommandRequest.chapterCap);
    } else if (tourCommandRequest.cmd === 'reset') {
      engine.tour.tourTime = 0;
      engine.tour.scrollTarget = 0;
      engine.tour.paused = false;
      useHouseStore.getState().setTourMeta({ tourPaused: false, tourProgress: 0 });
    }
  }, [tourCommandRequest, heroPreview]);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
});
