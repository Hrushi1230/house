'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BottomStudioBar } from '@/components/studio/BottomStudioBar';
import { CompareSliderOverlay } from '@/components/studio/CompareSliderOverlay';
import { HouseCanvas, type HouseCanvasHandle } from '@/components/studio/HouseCanvas';
import { PathTracerOverlay } from '@/components/studio/PathTracerOverlay';
import { SolarAndIntelligenceHud } from '@/components/studio/SolarAndIntelligenceHud';
import { StudioSidebar } from '@/components/studio/StudioSidebar';
import { WalkTouchHud } from '@/components/studio/WalkTouchHud';
import { STYLES_CATALOG } from '@/data/stylesCatalog';
import { useHouseStore, type ColorOverride } from '@/stores/useHouseStore';

export default function StudioPage() {
  const canvasRef = useRef<HouseCanvasHandle | null>(null);
  const pathTraceActive = useHouseStore((s) => s.pathTrace.active);
  const [contactSheet, setContactSheet] = useState<{ dataUrl: string; styleName: string } | null>(null);
  const [videoRecording, setVideoRecording] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const store = useHouseStore.getState();
    store.hydrateShortlist();

    if (window.innerWidth < 1024) {
      store.setDesignDrawerOpen(false);
      store.setSolarDrawerOpen(false);
    }

    const rawStyle = sp.get('style');
    const rawPalette = sp.get('palette');
    if (rawStyle !== null) {
      const id = Number(rawStyle);
      if (Number.isInteger(id) && STYLES_CATALOG.some((s) => s.id === id)) {
        if (rawPalette !== null) {
          store.applyStyleAndPalette(id, rawPalette);
        } else {
          store.setStyleId(id);
        }
      }
    } else if (rawPalette !== null) {
      store.applyPalette(rawPalette);
    }

    const customKeys = ['wall', 'g', 'tower', 'trim', 'wood', 'accent'] as const;
    const hexOv: ColorOverride = {};
    let hasCustom = false;
    for (const k of customKeys) {
      const hv = sp.get(k);
      if (hv && /^[0-9a-fA-F]{6}$/.test(hv)) {
        hexOv[k] = parseInt(hv, 16);
        hasCustom = true;
      }
    }
    if (hasCustom) {
      if (hexOv.tower !== undefined) hexOv.towerSolid = true;
      store.applyCustomChannels(hexOv);
    }

    const rawLayout = sp.get('layout');
    if (rawLayout === 'canonical' || rawLayout === 'enclosed_v1') {
      store.setLayoutVariant(rawLayout);
    }
    const rawHour = sp.get('hour');
    if (rawHour !== null) {
      const hr = Number(rawHour);
      if (!Number.isNaN(hr) && hr >= 6 && hr <= 21) {
        store.setSunHour(hr);
      }
    }
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b0d10]">
      <HouseCanvas ref={canvasRef} />
      <CompareSliderOverlay />

      {!pathTraceActive && (
        <>
          <StudioSidebar />
          <SolarAndIntelligenceHud />
          <BottomStudioBar
            onStartPhotoRender={() => {
              canvasRef.current?.getEngine()?.startPhotoRender();
            }}
            onDownloadSnapshot={() => {
              canvasRef.current?.getEngine()?.downloadSnapshot();
            }}
            onOpenContactSheet={() => {
              const eng = canvasRef.current?.getEngine();
              if (!eng) return;
              const board = eng.generateFourHourContactSheet();
              setContactSheet(board);
            }}
            onToggleVideoRecord={() => {
              const eng = canvasRef.current?.getEngine();
              if (!eng) return;
              if (videoRecording) {
                eng.stopTurntableVideo();
                return;
              }
              const ok = eng.startTurntableVideo(
                10,
                (p) => setVideoProgress(p),
                () => {
                  setVideoRecording(false);
                  setVideoProgress(0);
                },
                (msg) => {
                  window.alert(msg);
                  setVideoRecording(false);
                }
              );
              if (ok) setVideoRecording(true);
            }}
            videoRecording={videoRecording}
            videoProgress={videoProgress}
          />
          <WalkTouchHud canvasRef={canvasRef} />
        </>
      )}

      {/* 4-Hour Sun & Blue-Hour Twilight Study Contact Sheet Lightbox */}
      {contactSheet && (
        <div
          data-ui-scroll-guard
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
        >
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/15 bg-[#12161f] p-3.5 shadow-2xl sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
                  21°N All-Day Solar &amp; Blue-Hour Presentation Board
                </div>
                <h2 className="text-lg font-semibold text-white">{contactSheet.styleName}</h2>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={contactSheet.dataUrl}
                  download={`house_${contactSheet.styleName.toLowerCase().replace(/\s+/g, '_')}_4hr_board.png`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#c9a45c] px-4 py-1.5 text-xs font-semibold text-[#0b0d10] hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download 4-Hr Board (.png)
                </a>
                <button
                  type="button"
                  onClick={() => setContactSheet(null)}
                  className="rounded-lg border border-white/15 p-1.5 text-[#9da6b3] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <img
              src={contactSheet.dataUrl}
              alt={`${contactSheet.styleName} 4-hour solar contact sheet`}
              className="w-full rounded-xl border border-white/10"
            />
          </div>
        </div>
      )}

      <PathTracerOverlay
        onSave={() => canvasRef.current?.getEngine()?.savePhotoRender()}
        onStop={() => {
          const eng = canvasRef.current?.getEngine();
          if (eng) eng.stopPhotoRender();
          else useHouseStore.getState().setPathTrace({ active: false, message: '' });
        }}
      />
    </main>
  );
}
