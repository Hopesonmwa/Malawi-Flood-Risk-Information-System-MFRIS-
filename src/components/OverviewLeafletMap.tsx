import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ImageOverlay,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import {
  ArrowRight,
  Compass,
  Globe2,
  Layers,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { BasemapMode, Settlement } from '../types/mfris';

interface OverviewLeafletMapProps {
  settlements: Settlement[];
  selectedSettlement: Settlement;
  onSelectSettlement: (settlement: Settlement) => void;
  onAssessSettlement: (settlement: Settlement) => void;
}

const AERIAL_BOUNDS: L.LatLngBoundsExpression = [
  [0, 0],
  [900, 1600],
];
const SEARCH_ZOOM_PERCENT = 75;
const AERIAL_MIN_ZOOM = -1;
const AERIAL_MAX_ZOOM = 3;
const GEOGRAPHIC_MIN_ZOOM = 10;
const GEOGRAPHIC_MAX_ZOOM = 17;

function getSearchZoom(minZoom: number, maxZoom: number): number {
  return minZoom + ((maxZoom - minZoom) * SEARCH_ZOOM_PERCENT) / 100;
}

interface MapControllerProps {
  basemapMode: BasemapMode;
  selectedSettlement: Settlement;
  resetSignal: number;
}

const OverviewMapController: React.FC<MapControllerProps> = ({
  basemapMode,
  selectedSettlement,
  resetSignal,
}) => {
  const map = useMap();
  const previousSelectedId = useRef(selectedSettlement.id);
  const previousBasemapMode = useRef(basemapMode);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (basemapMode === 'aerial') {
        map.fitBounds(AERIAL_BOUNDS, { padding: [12, 12], animate: false });
      } else {
        map.setView([-12.05, 34.68], 12, { animate: false });
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [map, basemapMode, resetSignal]);

  useEffect(() => {
    const selectionChanged =
      previousSelectedId.current !== selectedSettlement.id;
    const basemapChanged = previousBasemapMode.current !== basemapMode;

    previousSelectedId.current = selectedSettlement.id;
    previousBasemapMode.current = basemapMode;

    if (!selectionChanged && !basemapChanged) return;

    const timer = setTimeout(() => {
      if (basemapMode === 'geographic') {
        map.setView(
          [selectedSettlement.coordinates.lat, selectedSettlement.coordinates.lng],
          getSearchZoom(GEOGRAPHIC_MIN_ZOOM, GEOGRAPHIC_MAX_ZOOM),
          { animate: true }
        );
      } else {
        map.setView(
          selectedSettlement.overviewPos,
          getSearchZoom(AERIAL_MIN_ZOOM, AERIAL_MAX_ZOOM),
          { animate: true }
        );
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [map, basemapMode, selectedSettlement]);

  return null;
};

function createSettlementLabelIcon(name: string, isSelected: boolean): L.DivIcon {
  const bg = isSelected ? '#2878B5' : 'rgba(24, 34, 48, 0.88)';
  const border = isSelected
    ? '2px solid #FFFFFF'
    : '1px solid rgba(255, 255, 255, 0.35)';
  const shadow = isSelected
    ? '0 6px 16px rgba(40, 120, 181, 0.45)'
    : '0 2px 8px rgba(15, 23, 42, 0.35)';

  return L.divIcon({
    className: 'mfris-custom-div-icon',
    html: `<div style="
      display:inline-flex;
      align-items:center;
      gap:6px;
      background:${bg};
      color:#FFFFFF;
      border:${border};
      box-shadow:${shadow};
      padding:4px 10px;
      border-radius:6px;
      font-family:'Public Sans',sans-serif;
      font-size:12px;
      font-weight:600;
      white-space:nowrap;
      transform:translate(-50%,-50%);
      cursor:pointer;
      transition:all 150ms ease;
    ">${name}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createIslandBadgeIcon(name: string): L.DivIcon {
  return L.divIcon({
    className: 'mfris-island-div-icon',
    html: `<div style="
      display:inline-flex;
      align-items:center;
      gap:6px;
      background:rgba(255,255,255,0.94);
      color:#263445;
      border:1px solid rgba(203,213,225,0.9);
      box-shadow:0 4px 12px rgba(15,23,42,0.18);
      padding:4px 10px;
      border-radius:8px;
      font-family:'Plus Jakarta Sans',sans-serif;
      font-size:12px;
      font-weight:700;
      white-space:nowrap;
      transform:translate(-50%,-50%);
      pointer-events:none;
    "><span style="width:7px;height:7px;border-radius:9999px;background:#2878B5;display:inline-block;"></span>${name}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const OverviewLeafletMap: React.FC<OverviewLeafletMapProps> = ({
  settlements,
  selectedSettlement,
  onSelectSettlement,
  onAssessSettlement,
}) => {
  const [basemapMode, setBasemapMode] = useState<BasemapMode>('aerial');
  const [resetSignal, setResetSignal] = useState(0);
  const [aerialError, setAerialError] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  const chizumuluBadge = useMemo(
    () => createIslandBadgeIcon('Chizumulu Island'),
    []
  );
  const likomaBadge = useMemo(() => createIslandBadgeIcon('Likoma Island'), []);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn(0.5);
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut(0.5);
  };

  const handleReset = () => {
    setResetSignal((prev) => prev + 1);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Card Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MapIcon className="w-4.5 h-4.5 text-[#2878B5]" aria-hidden="true" />
          <h2 className="font-display text-sm sm:text-base font-semibold text-[#263445]">
            Likoma District · Lake Malawi
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Basemap mode"
            className="inline-flex items-center p-0.5 bg-[#F5F7FA] border border-slate-200 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setBasemapMode('aerial')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                basemapMode === 'aerial'
                  ? 'bg-white text-[#2878B5] shadow-xs'
                  : 'text-[#718096] hover:text-[#263445]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              Aerial Imagery
            </button>
            <button
              type="button"
              onClick={() => setBasemapMode('geographic')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                basemapMode === 'geographic'
                  ? 'bg-white text-[#2878B5] shadow-xs'
                  : 'text-[#718096] hover:text-[#263445]'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
              Leaflet Map
            </button>
          </div>

          <span className="hidden sm:inline-block font-mono-tabular text-xs text-[#718096]">
            {selectedSettlement.coordinates.label}
          </span>
        </div>
      </div>

      {/* Interactive Leaflet Viewport */}
      <div className="relative h-[400px] sm:h-[460px] w-full bg-[#0e3a57]">
        {/* Top-left subtle info chips */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 z-[400] flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 bg-white/92 backdrop-blur-sm text-[#263445] border border-slate-200/80 rounded-lg px-2.5 py-1 text-xs font-medium shadow-xs">
            <Compass className="w-3.5 h-3.5 text-[#2878B5]" aria-hidden="true" />
            {basemapMode === 'aerial'
              ? 'High-Res Aerial Basemap'
              : 'OpenStreetMap Geographic View'}
          </span>
        </div>

        {/* Top-right Zoom & Reset Controls */}
        <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-9 h-9 flex items-center justify-center text-[#263445] hover:bg-[#DCEEFF]/70 border-b border-slate-200 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-9 h-9 flex items-center justify-center text-[#263445] hover:bg-[#DCEEFF]/70 border-b border-slate-200 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset map view"
            title="Reset map view"
            className="w-9 h-9 flex items-center justify-center text-[#263445] hover:bg-[#DCEEFF]/70 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {basemapMode === 'aerial' ? (
          aerialError ? (
            <div className="h-full w-full flex flex-col items-center justify-center bg-[#0e3a57] text-white px-6 text-center">
              <p className="text-sm font-medium mb-2">
                Aerial satellite preview unavailable.
              </p>
              <button
                type="button"
                onClick={() => setBasemapMode('geographic')}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#2878B5] rounded-lg"
              >
                Switch to Geographic Leaflet Map
              </button>
            </div>
          ) : (
            <MapContainer
              key="overview-aerial"
              crs={L.CRS.Simple}
              center={[450, 800]}
              zoom={-0.3}
              minZoom={AERIAL_MIN_ZOOM}
              maxZoom={AERIAL_MAX_ZOOM}
              zoomSnap={0.25}
              zoomControl={false}
              attributionControl={false}
              maxBounds={[
                [-120, -160],
                [1020, 1760],
              ]}
              ref={mapRef}
              className="h-full w-full"
            >
              <OverviewMapController
                basemapMode="aerial"
                selectedSettlement={selectedSettlement}
                resetSignal={resetSignal}
              />
              <ImageOverlay
                url="/assets/aistudio/pic_2_9aa46e07.png"
                bounds={AERIAL_BOUNDS}
                eventHandlers={{
                  error: () => setAerialError(true),
                }}
              />
              {/* Island Badges */}
              <Marker position={[455, 415]} icon={chizumuluBadge} interactive={false} />
              <Marker position={[575, 1020]} icon={likomaBadge} interactive={false} />

              {/* Interactive Settlement Markers */}
              {settlements.map((s) => {
                const isSelected = s.id === selectedSettlement.id;
                return (
                  <Marker
                    key={s.id}
                    position={s.overviewPos}
                    icon={createSettlementLabelIcon(s.name, isSelected)}
                    eventHandlers={{
                      click: () => onSelectSettlement(s),
                    }}
                  >
                    <Tooltip
                      direction="top"
                      offset={[0, -16]}
                      className="mfris-settlement-tooltip"
                    >
                      <span>
                        {s.name} · {s.island} (Score: {s.overallScore}/100)
                      </span>
                    </Tooltip>
                  </Marker>
                );
              })}
            </MapContainer>
          )
        ) : (
          <MapContainer
            key="overview-geographic"
            center={[-12.05, 34.68]}
            zoom={12}
            minZoom={GEOGRAPHIC_MIN_ZOOM}
            maxZoom={GEOGRAPHIC_MAX_ZOOM}
            zoomControl={false}
            ref={mapRef}
            className="h-full w-full"
          >
            <OverviewMapController
              basemapMode="geographic"
              selectedSettlement={selectedSettlement}
              resetSignal={resetSignal}
            />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {settlements.map((s) => {
              const isSelected = s.id === selectedSettlement.id;
              return (
                <Marker
                  key={s.id}
                  position={[s.coordinates.lat, s.coordinates.lng]}
                  icon={createSettlementLabelIcon(s.name, isSelected)}
                  eventHandlers={{
                    click: () => onSelectSettlement(s),
                  }}
                >
                  <Tooltip
                    direction="top"
                    offset={[0, -16]}
                    className="mfris-settlement-tooltip"
                  >
                    <span>
                      {s.name} · {s.island} ({s.overallSusceptibility})
                    </span>
                  </Tooltip>
                </Marker>
              );
            })}
          </MapContainer>
        )}

        {/* Bottom Floating Summary & CTA Bar */}
        <div className="absolute bottom-3.5 inset-x-3.5 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-4 py-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#263445]">
              <span>{selectedSettlement.name}</span>
              <span className="text-[#718096]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#2878B5] font-medium">
                {selectedSettlement.island}
              </span>
              <span className="text-[#718096]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-xs font-normal text-[#718096]">
                {selectedSettlement.coordinates.label}
              </span>
            </div>
            <p className="text-xs text-[#718096] mt-0.5 truncate">
              Tap settlements on the map or search above to inspect spatial flood susceptibility zones.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAssessSettlement(selectedSettlement)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#2878B5] hover:bg-[#1f6296] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878B5]"
          >
            <span>Assess {selectedSettlement.name}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
