export type SusceptibilityLevel =
  | 'Very Low'
  | 'Low'
  | 'Moderate'
  | 'High'
  | 'Very High';

export type IslandName = 'Likoma Island' | 'Chizumulu Island';

export type AppPage = 'search' | 'assessment' | 'history';

export type BasemapMode = 'aerial' | 'geographic';

export interface SpatialZone {
  id: string;
  code: string;
  name: string;
  classification: SusceptibilityLevel;
  score: number; // 0.00 - 1.00
  areaKm2: number;
  elevationM: number;
  slopeDeg: number;
  drainageDistanceM: number;
  dominantFactor: string;
  /** Polygon vertices in CRS.Simple [y, x] space (0..900, 0..1600) */
  aerialPolygon: [number, number][];
  /** Polygon vertices in WGS84 [lat, lng] space for real geographic Leaflet basemap */
  geoPolygon: [number, number][];
}

export interface ContributingFactor {
  id: string;
  name: string;
  value: string;
  weightPct: number;
  impact: 'Low' | 'Moderate' | 'High' | 'Critical';
  description: string;
}

export interface SafetyRecommendation {
  id: string;
  priority: 'Immediate' | 'Short-Term' | 'Long-Term';
  title: string;
  detail: string;
}

export interface Settlement {
  id: string;
  name: string;
  island: IslandName;
  coordinates: {
    lat: number;
    lng: number;
    label: string;
  };
  /** Position on overview aerial image in CRS.Simple [y, x] */
  overviewPos: [number, number];
  populationEstimate: number;
  overallScore: number; // 0 - 100
  overallSusceptibility: SusceptibilityLevel;
  lastAssessed: string;
  summary: string;
  zones: SpatialZone[];
  contributingFactors: ContributingFactor[];
  recommendations: SafetyRecommendation[];
}

export interface AssessmentRecord {
  id: string;
  settlementId: string;
  areaName: string;
  island: IslandName;
  assessmentDate: string;
  overallSusceptibility: SusceptibilityLevel;
  score: number;
  zonesAssessed: number;
  notes: string;
}
