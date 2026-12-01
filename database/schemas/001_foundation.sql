CREATE TABLE IF NOT EXISTS administrative_boundaries (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    boundary_name VARCHAR(200) NOT NULL,
    boundary_type VARCHAR(50) NOT NULL,
    parent_id BIGINT REFERENCES administrative_boundaries(id),
    source_id BIGINT,
    area_km2 NUMERIC(12,4),
    geometry geometry(MultiPolygon, 4326) NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT administrative_boundary_type_check
        CHECK (boundary_type IN (
            'district',
            'island',
            'traditional_authority',
            'sub_traditional_authority',
            'village'
        )),
    CONSTRAINT administrative_boundary_area_check
        CHECK (area_km2 IS NULL OR area_km2 >= 0),
    CONSTRAINT administrative_boundary_geometry_check
        CHECK (NOT ST_IsEmpty(geometry))
);

CREATE INDEX IF NOT EXISTS idx_admin_boundaries_geometry
    ON administrative_boundaries USING GIST (geometry);

CREATE INDEX IF NOT EXISTS idx_admin_boundaries_parent
    ON administrative_boundaries(parent_id);


CREATE TABLE IF NOT EXISTS locations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    location_name VARCHAR(200) NOT NULL,
    location_type VARCHAR(60) NOT NULL,
    boundary_id BIGINT REFERENCES administrative_boundaries(id),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    geometry geometry(Point, 4326),
    source_name VARCHAR(200),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT location_latitude_check
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT location_longitude_check
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    CONSTRAINT location_type_check
        CHECK (location_type IN (
            'village',
            'market',
            'health_facility',
            'school',
            'port',
            'administrative_centre',
            'settlement',
            'other'
        ))
);

CREATE INDEX IF NOT EXISTS idx_locations_geometry
    ON locations USING GIST (geometry);

CREATE INDEX IF NOT EXISTS idx_locations_name
    ON locations (LOWER(location_name));


CREATE TABLE IF NOT EXISTS data_sources (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dataset_name VARCHAR(250) NOT NULL,
    provider VARCHAR(200),
    source_url TEXT,
    publication_date DATE,
    acquisition_date DATE,
    licence TEXT,
    description TEXT,
    original_filename VARCHAR(255),
    file_path TEXT,
    checksum_sha256 VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS environmental_layers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    layer_name VARCHAR(200) NOT NULL,
    factor_type VARCHAR(60) NOT NULL,
    source_id BIGINT REFERENCES data_sources(id),
    file_path TEXT NOT NULL,
    original_crs VARCHAR(50),
    resolution_description VARCHAR(100),
    measurement_unit VARCHAR(50),
    observation_start DATE,
    observation_end DATE,
    processing_status VARCHAR(30) NOT NULL DEFAULT 'registered',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT environmental_factor_type_check
        CHECK (factor_type IN (
            'elevation',
            'slope',
            'rainfall',
            'soil',
            'land_cover',
            'hydrology',
            'shoreline',
            'population',
            'other'
        )),
    CONSTRAINT environmental_processing_status_check
        CHECK (processing_status IN (
            'registered',
            'processing',
            'processed',
            'validated',
            'failed'
        )),
    CONSTRAINT environmental_observation_dates_check
        CHECK (
            observation_start IS NULL
            OR observation_end IS NULL
            OR observation_start <= observation_end
        )
);

CREATE INDEX IF NOT EXISTS idx_environmental_layers_factor
    ON environmental_layers(factor_type);

CREATE INDEX IF NOT EXISTS idx_environmental_layers_metadata
    ON environmental_layers USING GIN(metadata);
