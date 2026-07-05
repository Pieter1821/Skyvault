-- SkyVault initial schema (mirrors Alembic 001_initial)
-- Run in Supabase SQL Editor if you prefer SQL over Alembic.

CREATE TABLE IF NOT EXISTS airports (
    icao VARCHAR(4) PRIMARY KEY,
    name VARCHAR(128),
    lat DOUBLE PRECISION,
    lon DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS aircraft (
    icao24 VARCHAR(6) PRIMARY KEY,
    callsign_last VARCHAR(8),
    origin_country VARCHAR(64),
    category INTEGER
);

CREATE TABLE IF NOT EXISTS user_settings (
    id SERIAL PRIMARY KEY,
    home_lat DOUBLE PRECISION NOT NULL,
    home_lon DOUBLE PRECISION NOT NULL,
    bbox_lamin DOUBLE PRECISION NOT NULL,
    bbox_lomin DOUBLE PRECISION NOT NULL,
    bbox_lamax DOUBLE PRECISION NOT NULL,
    bbox_lomax DOUBLE PRECISION NOT NULL,
    poll_interval_sec INTEGER NOT NULL DEFAULT 30
);

CREATE TABLE IF NOT EXISTS ingestion_jobs (
    id SERIAL PRIMARY KEY,
    job_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    message VARCHAR(512),
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS api_credit_ledger (
    id BIGSERIAL PRIMARY KEY,
    bucket VARCHAR(32) NOT NULL,
    credits_used INTEGER NOT NULL,
    endpoint VARCHAR(128) NOT NULL,
    remaining INTEGER,
    at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS flights (
    id UUID PRIMARY KEY,
    icao24 VARCHAR(6) NOT NULL REFERENCES aircraft(icao24),
    callsign VARCHAR(8),
    dep_icao VARCHAR(4) REFERENCES airports(icao),
    arr_icao VARCHAR(4) REFERENCES airports(icao),
    first_seen TIMESTAMPTZ NOT NULL,
    last_seen TIMESTAMPTZ NOT NULL,
    flight_date DATE NOT NULL,
    metadata JSONB
);

CREATE INDEX IF NOT EXISTS ix_flights_flight_date_icao24 ON flights (flight_date, icao24);

CREATE TABLE IF NOT EXISTS position_snapshots (
    id BIGSERIAL PRIMARY KEY,
    icao24 VARCHAR(6) NOT NULL REFERENCES aircraft(icao24),
    observed_at TIMESTAMPTZ NOT NULL,
    lat DOUBLE PRECISION,
    lon DOUBLE PRECISION,
    baro_altitude_m DOUBLE PRECISION,
    velocity_m_s DOUBLE PRECISION,
    true_track_deg DOUBLE PRECISION,
    on_ground BOOLEAN NOT NULL DEFAULT FALSE,
    squawk VARCHAR(4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_position_snapshots_observed_at_icao24 ON position_snapshots (observed_at, icao24);
CREATE INDEX IF NOT EXISTS ix_position_snapshots_icao24_observed_at ON position_snapshots (icao24, observed_at);
