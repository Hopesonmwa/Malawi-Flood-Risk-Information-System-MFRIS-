BEGIN;

CREATE TABLE IF NOT EXISTS assessment_runs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    boundary_id BIGINT REFERENCES administrative_boundaries(id),
    assessment_name VARCHAR(200) NOT NULL,
    hazard_type VARCHAR(50) NOT NULL,
    model_version VARCHAR(50) NOT NULL,
    assessment_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    assessment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completion_date TIMESTAMPTZ,
    model_weights JSONB NOT NULL DEFAULT '{}'::jsonb,
    methodology JSONB NOT NULL DEFAULT '{}'::jsonb,
    limitations TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT assessment_hazard_type_check
        CHECK (hazard_type IN (
            'rainfall_runoff',
            'lake_shore_inundation'
        )),

    CONSTRAINT assessment_status_check
        CHECK (assessment_status IN (
            'pending',
            'processing',
            'completed',
            'failed'
        )),

    CONSTRAINT assessment_dates_check
        CHECK (
            completion_date IS NULL
            OR completion_date >= assessment_date
        )
);

CREATE INDEX IF NOT EXISTS idx_assessment_runs_boundary
    ON assessment_runs(boundary_id);

CREATE INDEX IF NOT EXISTS idx_assessment_runs_hazard
    ON assessment_runs(hazard_type);

CREATE INDEX IF NOT EXISTS idx_assessment_runs_date
    ON assessment_runs(assessment_date);


CREATE TABLE IF NOT EXISTS susceptibility_zones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assessment_id BIGINT NOT NULL
        REFERENCES assessment_runs(id) ON DELETE CASCADE,
    zone_name VARCHAR(200),
    hazard_type VARCHAR(50) NOT NULL,
    susceptibility_score NUMERIC(8,6) NOT NULL,
    susceptibility_class VARCHAR(30) NOT NULL,
    geometry geometry(MultiPolygon, 4326) NOT NULL,
    area_km2 NUMERIC(12,4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT susceptibility_hazard_check
        CHECK (hazard_type IN (
            'rainfall_runoff',
            'lake_shore_inundation'
        )),

    CONSTRAINT susceptibility_score_check
        CHECK (susceptibility_score BETWEEN 0 AND 1),

    CONSTRAINT susceptibility_class_check
        CHECK (susceptibility_class IN (
            'very_low',
            'low',
            'moderate',
            'high',
            'very_high'
        )),

    CONSTRAINT susceptibility_area_check
        CHECK (area_km2 IS NULL OR area_km2 >= 0),

    CONSTRAINT susceptibility_geometry_check
        CHECK (NOT ST_IsEmpty(geometry))
);

CREATE INDEX IF NOT EXISTS idx_susceptibility_geometry
    ON susceptibility_zones USING GIST (geometry);

CREATE INDEX IF NOT EXISTS idx_susceptibility_assessment
    ON susceptibility_zones(assessment_id);

CREATE INDEX IF NOT EXISTS idx_susceptibility_class
    ON susceptibility_zones(susceptibility_class);


CREATE TABLE IF NOT EXISTS factor_scores (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assessment_id BIGINT NOT NULL
        REFERENCES assessment_runs(id) ON DELETE CASCADE,
    zone_id BIGINT REFERENCES susceptibility_zones(id) ON DELETE CASCADE,
    environmental_layer_id BIGINT
        REFERENCES environmental_layers(id),
    factor_name VARCHAR(150) NOT NULL,
    raw_value NUMERIC,
    standardized_score NUMERIC(8,6) NOT NULL,
    factor_weight NUMERIC(8,6) NOT NULL,
    weighted_contribution NUMERIC(12,8) NOT NULL,
    measurement_unit VARCHAR(50),
    processing_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT factor_standardized_score_check
        CHECK (standardized_score BETWEEN 0 AND 1),

    CONSTRAINT factor_weight_check
        CHECK (factor_weight BETWEEN 0 AND 1),

    CONSTRAINT factor_contribution_check
        CHECK (weighted_contribution >= 0)
);

CREATE INDEX IF NOT EXISTS idx_factor_scores_assessment
    ON factor_scores(assessment_id);

CREATE INDEX IF NOT EXISTS idx_factor_scores_zone
    ON factor_scores(zone_id);


CREATE TABLE IF NOT EXISTS exposure_assets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    boundary_id BIGINT REFERENCES administrative_boundaries(id),
    source_id BIGINT REFERENCES data_sources(id),
    asset_name VARCHAR(200),
    asset_type VARCHAR(60) NOT NULL,
    asset_status VARCHAR(30) NOT NULL DEFAULT 'unverified',
    population_count INTEGER,
    geometry geometry(Geometry, 4326) NOT NULL,
    properties JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT exposure_asset_type_check
        CHECK (asset_type IN (
            'building',
            'road',
            'health_facility',
            'school',
            'market',
            'port',
            'population_area',
            'other'
        )),

    CONSTRAINT exposure_asset_status_check
        CHECK (asset_status IN (
            'active',
            'inactive',
            'unverified'
        )),

    CONSTRAINT exposure_population_check
        CHECK (population_count IS NULL OR population_count >= 0),

    CONSTRAINT exposure_geometry_check
        CHECK (NOT ST_IsEmpty(geometry))
);

CREATE INDEX IF NOT EXISTS idx_exposure_geometry
    ON exposure_assets USING GIST (geometry);

CREATE INDEX IF NOT EXISTS idx_exposure_boundary
    ON exposure_assets(boundary_id);

CREATE INDEX IF NOT EXISTS idx_exposure_type
    ON exposure_assets(asset_type);


CREATE TABLE IF NOT EXISTS recommendations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assessment_id BIGINT NOT NULL
        REFERENCES assessment_runs(id) ON DELETE CASCADE,
    zone_id BIGINT REFERENCES susceptibility_zones(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(50) NOT NULL,
    priority VARCHAR(30) NOT NULL,
    recommendation_text TEXT NOT NULL,
    target_group VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT recommendation_type_check
        CHECK (recommendation_type IN (
            'preparedness',
            'evacuation',
            'land_use',
            'infrastructure',
            'monitoring',
            'other'
        )),

    CONSTRAINT recommendation_priority_check
        CHECK (priority IN (
            'low',
            'medium',
            'high',
            'urgent'
        ))
);

CREATE INDEX IF NOT EXISTS idx_recommendations_assessment
    ON recommendations(assessment_id);

CREATE INDEX IF NOT EXISTS idx_recommendations_zone
    ON recommendations(zone_id);

COMMIT;