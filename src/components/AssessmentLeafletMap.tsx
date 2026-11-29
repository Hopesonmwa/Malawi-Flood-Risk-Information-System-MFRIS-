import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ImageOverlay,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import {
  Eye,
  EyeOff,
  Globe2,
  Hand,
  Layers,
  Minus,
  Mountain,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  AERIAL_CONTOUR_LINES,
  SUSCEPTIBILITY_META,
} from '../data/likomaData';
import {
  BasemapMode,
  Settlement,
  SpatialZone,
  SusceptibilityLevel,
} from '../types/mfris';
import { MapLegend } from './MapLegend';

interface AssessmentLeafletMapProps {
  settlement: Settlement;
  selectedZone: SpatialZone | null;
  onSelectZone: (zone: SpatialZone | null) => void;
}

const AERIAL_BOUNDS: L.LatLngBoundsExpression = [
  [0, 0],
  [900, 1600],
];

interface MapSyncProps {
  basemapMode: BasemapMode;
  settlement: Settlement;
  panEnabled: boolean;
  resetSignal: number;
}

const AssessmentMapSync: React.FC<MapSyncProps> = ({
  basemapMode,
  settlement,
  panEnabled,
  resetSignal,
}) => {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (basemapMode === 'aerial') {
        map.fitBounds(AERIAL_BOUNDS, { padding: [16, 16], animate: false });
      } else {
        map.setView(
          [settlement.coordinates.lat, settlement.coordinates.lng],
          15,
          { animate: false }
        );
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [map, basemapMode, settlement.id, resetSignal]);

  useEffect(() => {
    if (panEnabled) {
      map.dragging.enable();
    } else {
      map.dragging.disable();
    }
  }, [map, panEnabled]);

  return null;
};

function createContourLabelIcon(elevationM: number): L.DivIcon {
  return L.divIcon({
    className: 'mfris-contour-label',
    html: `<span style="
      background:rgba(255,255,255,0.88);
      color:#263445;
      border:1px solid rgba(107,174,214,0.65);
      border-radius:4px;
      padding:1px 5px;
      font-family:'IBM Plex Mono',monospace;
      font-size:10px;
      font-weight:600;
      white-space:nowrap;
      transform:translate(-50%,-50%);
      display:inline-block;
    ">${elevationM} m</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const AssessmentLeafletMap: React.FC<AssessmentLeafletMapProps> = ({
  settlement,
  selectedZone,
  onSelectZone,
}) => {
  const [basemapMode, setBasemapMode] = useState<BasemapMode>('aerial');
  const [polygonOpacity, setPolygonOpacity] = useState<number>(45);
  const [showBoundaries, setShowBoundaries] = useState<boolean>(true);
  const [showContours, setShowContours] = useState<boolean>(false);
  const [panEnabled, setPanEnabled] = useState<boolean>(true);
  const [legendFilter, setLegendFilter] = useState<SusceptibilityLevel | null>(
    null
  );
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [aerialError, setAerialError] = useState<boolean>(false);
  const mapRef = useRef<L.Map | null>(null);

  const handleToggleFilter = (level: SusceptibilityLevel) => {
    setLegendFilter((prev) => (prev === level ? null : level));
  };

  const handleZoomIn = () => mapRef.current?.zoomIn(0.4);
  const handleZoomOut = () => mapRef.current?.zoomOut(0.4);
  const handleReset = () => {
    setLegendFilter(null);
    setResetSignal((prev) => prev + 1);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Clean Map Controls Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#DCEEFF]/60 text-[#263445] rounded-lg text-xs font-semibold whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-[#2878B5]" aria-hidden="true" />
            <span>
              {settlement.name} Spatial Units ({settlement.zones.length} Zones)
            </span>
          </div>

          <div
            role="group"
            aria-label="Map basemap"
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
              High-Res Aerial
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
              Leaflet OSM
            </button>
          </div>
        </div>

        {/* Opacity & Overlay Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F5F7FA] border border-slate-200 rounded-lg">
            <SlidersHorizontal
              className="w-3.5 h-3.5 text-[#2878B5] shrink-0"
              aria-hidden="true"
            />
            <label
              htmlFor="polygon-opacity-slider"
              className="text-xs font-medium text-[#263445] whitespace-nowrap"
            >
              Opacity
            </label>
            <input
              id="polygon-opacity-slider"
              type="range"
              min={0}
              max={90}
              step={5}
              value={polygonOpacity}
              onChange={(e) => setPolygonOpacity(Number(e.target.value))}
              className="w-20 accent-[#2878B5] cursor-pointer"
            />
            <span className="font-mono-tabular text-xs font-semibold text-[#263445] w-8 text-right">
              {polygonOpacity}%
            </span>
            <div className="hidden sm:inline-flex items-center gap-1 pl-1.5 border-l border-slate-200">
              {[25, 45, 75].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPolygonOpacity(preset)}
                  className={`px-1.5 py-0.5 text-[11px] font-mono-tabular font-medium rounded transition-colors ${
                    polygonOpacity === preset
                      ? 'bg-[#2878B5] text-white'
                      : 'text-[#718096] hover:bg-slate-200/70'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBoundaries((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              showBoundaries
                ? 'bg-[#DCEEFF]/70 border-[#6BAED6] text-[#263445]'
                : 'bg-white border-slate-200 text-[#718096] hover:text-[#263445]'
            }`}
          >
            {showBoundaries ? (
              <Eye className="w-3.5 h-3.5 text-[#2878B5]" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Boundaries
          </button>

          {basemapMode === 'aerial' && (
            <button
              type="button"
              onClick={() => setShowContours((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                showContours
                  ? 'bg-[#DCEEFF]/70 border-[#6BAED6] text-[#263445]'
                  : 'bg-white border-slate-200 text-[#718096] hover:text-[#263445]'
              }`}
            >
              <Mountain
                className="w-3.5 h-3.5 text-[#2878B5]"
                aria-hidden="true"
              />
              Contours
            </button>
          )}
        </div>
      </div>

      {/* Map Canvas Container */}
      <div className="relative h-[480px] sm:h-[560px] w-full bg-[#0e3a57]">
        {/* Zone Inspector Floating Card */}
        {selectedZone && (
          <div className="absolute top-3.5 left-3.5 z-[400] w-[264px] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-md p-3.5">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <p className="font-mono-tabular text-[11px] font-semibold text-[#2878B5]">
                  {selectedZone.code}
                </p>
                <h3 className="font-display text-sm font-bold text-[#263445] leading-snug">
                  {selectedZone.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectZone(null)}
                aria-label="Close zone details"
                className="p-1 text-[#718096] hover:text-[#263445] hover:bg-slate-100 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="mt-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#718096]">Classification:</dt>
                <dd>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-semibold ${
                      SUSCEPTIBILITY_META[selectedZone.classification].badgeBg
                    } ${
                      SUSCEPTIBILITY_META[selectedZone.classification].badgeText
                    } ${
                      SUSCEPTIBILITY_META[selectedZone.classification]
                        .badgeBorder
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-xs"
                      style={{
                        backgroundColor:
                          SUSCEPTIBILITY_META[selectedZone.classification]
                            .fillHex,
                      }}
                      aria-hidden="true"
                    />
                    {selectedZone.classification}
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#718096]">Susceptibility Score:</dt>
                <dd className="font-mono-tabular font-bold text-[#263445]">
                  {selectedZone.score.toFixed(2)} / 1.00
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#718096]">Zone Area:</dt>
                <dd className="font-mono-tabular font-medium text-[#263445]">
                  {selectedZone.areaKm2.toFixed(2)} km²
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#718096]">Elevation / Slope:</dt>
                <dd className="font-mono-tabular font-medium text-[#263445]">
                  {selectedZone.elevationM} m · {selectedZone.slopeDeg.toFixed(1)}°
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#718096]">Drainage Offset:</dt>
                <dd className="font-mono-tabular font-medium text-[#263445]">
                  {selectedZone.drainageDistanceM} m
                </dd>
              </div>

              <div className="pt-1.5 border-t border-slate-100">
                <dt className="text-[#718096] mb-0.5">Primary Driver:</dt>
                <dd className="text-[#263445] font-medium leading-snug">
                  {selectedZone.dominantFactor}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Top-Right Map Zoom & Pan Controls */}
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
            onClick={() => setPanEnabled((prev) => !prev)}
            aria-label="Toggle map panning"
            title={panEnabled ? 'Pan enabled (click to lock)' : 'Pan locked (click to enable)'}
            className={`w-9 h-9 flex items-center justify-center border-b border-slate-200 transition-colors ${
              panEnabled
                ? 'bg-[#DCEEFF] text-[#2878B5]'
                : 'text-[#718096] hover:bg-slate-100'
            }`}
          >
            <Hand className="w-4 h-4" />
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

        {/* Bottom-Left Interactive Susceptibility Legend */}
        <div className="absolute bottom-3.5 left-3.5 z-[400]">
          <MapLegend
            activeFilter={legendFilter}
            onToggleFilter={handleToggleFilter}
          />
        </div>

        {/* Map Instance */}
        {basemapMode === 'aerial' ? (
          aerialError ? (
            <div className="h-full w-full flex flex-col items-center justify-center text-white px-6 text-center">
              <p className="text-sm font-medium mb-2">
                Aerial imagery could not be loaded.
              </p>
              <button
                type="button"
                onClick={() => setBasemapMode('geographic')}
                className="px-4 py-2 text-xs font-semibold bg-[#2878B5] rounded-lg"
              >
                Switch to Leaflet OSM Map
              </button>
            </div>
          ) : (
            <MapContainer
              key={`assessment-aerial-${settlement.id}`}
              crs={L.CRS.Simple}
              center={[450, 800]}
              zoom={-0.3}
              minZoom={-1}
              maxZoom={2.5}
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
              <AssessmentMapSync
                basemapMode="aerial"
                settlement={settlement}
                panEnabled={panEnabled}
                resetSignal={resetSignal}
              />
              <ImageOverlay
                url="/assets/aistudio/pic_closeAerial_fe791282.png"
                bounds={AERIAL_BOUNDS}
                eventHandlers={{
                  error: () => setAerialError(true),
                }}
              />

              {/* Spatial Susceptibility Polygons */}
              {settlement.zones.map((zone) => {
                const meta = SUSCEPTIBILITY_META[zone.classification];
                const isSelected = selectedZone?.id === zone.id;
                const isFilteredOut =
                  legendFilter !== null && legendFilter !== zone.classification;
                const baseOpacity = polygonOpacity / 100;
                const effectiveFillOpacity = isFilteredOut
                  ? Math.min(0.08, baseOpacity)
                  : isSelected
                  ? Math.min(0.85, baseOpacity + 0.18)
                  : baseOpacity;

                return (
                  <Polygon
                    key={zone.id}
                    positions={zone.aerialPolygon}
                    pathOptions={{
                      fillColor: meta.fillHex,
                      fillOpacity: effectiveFillOpacity,
                      color: isSelected
                        ? '#FFFFFF'
                        : showBoundaries
                        ? 'rgba(255, 255, 255, 0.72)'
                        : 'transparent',
                      weight: isSelected ? 2.5 : showBoundaries ? 1.25 : 0,
                      opacity: isFilteredOut ? 0.25 : 0.95,
                    }}
                    eventHandlers={{
                      click: () => onSelectZone(zone),
                    }}
                  >
                    <Tooltip sticky className="mfris-settlement-tooltip">
                      <span>
                        {zone.code}: {zone.name} · {zone.classification} (
                        {zone.score.toFixed(2)})
                      </span>
                    </Tooltip>
                  </Polygon>
                );
              })}

              {/* Optional Elevation Contours Overlay */}
              {showContours &&
                AERIAL_CONTOUR_LINES.map((contour) => (
                  <React.Fragment key={contour.elevationM}>
                    <Polyline
                      positions={contour.points}
                      pathOptions={{
                        color: '#DCEEFF',
                        weight: 1.5,
                        dashArray: '5 4',
                        opacity: 0.9,
                      }}
                    />
                    <Marker
                      position={contour.points[2]}
                      icon={createContourLabelIcon(contour.elevationM)}
                      interactive={false}
                    />
                  </React.Fragment>
                ))}
            </MapContainer>
          )
        ) : (
          <MapContainer
            key={`assessment-geo-${settlement.id}`}
            center={[settlement.coordinates.lat, settlement.coordinates.lng]}
            zoom={15}
            minZoom={12}
            maxZoom={18}
            zoomControl={false}
            ref={mapRef}
            className="h-full w-full"
          >
            <AssessmentMapSync
              basemapMode="geographic"
              settlement={settlement}
              panEnabled={panEnabled}
              resetSignal={resetSignal}
            />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {settlement.zones.map((zone) => {
              const meta = SUSCEPTIBILITY_META[zone.classification];
              const isSelected = selectedZone?.id === zone.id;
              const isFilteredOut =
                legendFilter !== null && legendFilter !== zone.classification;
              const baseOpacity = polygonOpacity / 100;

              return (
                <Polygon
                  key={zone.id}
                  positions={zone.geoPolygon}
                  pathOptions={{
                    fillColor: meta.fillHex,
                    fillOpacity: isFilteredOut
                      ? Math.min(0.1, baseOpacity)
                      : isSelected
                      ? Math.min(0.85, baseOpacity + 0.18)
                      : baseOpacity,
                    color: isSelected
                      ? '#263445'
                      : showBoundaries
                      ? meta.strokeHex
                      : 'transparent',
                    weight: isSelected ? 2.5 : showBoundaries ? 1.5 : 0,
                  }}
                  eventHandlers={{
                    click: () => onSelectZone(zone),
                  }}
                >
                  <Tooltip sticky className="mfris-settlement-tooltip">
                    <span>
                      {zone.code}: {zone.name} · {zone.classification} (
                      {zone.score.toFixed(2)})
                    </span>
                  </Tooltip>
                </Polygon>
              );
            })}
          </MapContainer>
        )}
      </div>
    </div>
  );
};
