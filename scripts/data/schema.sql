CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE municipality (
  code TEXT PRIMARY KEY,
  parent_code TEXT REFERENCES municipality (code),
  prefecture_ja TEXT NOT NULL,
  prefecture_en TEXT NOT NULL,
  name_ja TEXT NOT NULL,
  name_en TEXT NOT NULL,
  surveyed_on TEXT
) WITHOUT ROWID;

CREATE TABLE source (
  id TEXT PRIMARY KEY,
  name_ja TEXT NOT NULL,
  name_en TEXT NOT NULL,
  terms TEXT NOT NULL,
  attribution TEXT
) WITHOUT ROWID;

CREATE TABLE place (
  id INTEGER PRIMARY KEY,
  registry_id TEXT,
  name_ja TEXT NOT NULL,
  name_reading TEXT,
  name_en TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('shrine', 'temple', 'venue')),
  municipality_code TEXT NOT NULL REFERENCES municipality (code),
  address_ja TEXT,
  town_ja TEXT,
  town_en TEXT,
  lat REAL,
  lon REAL,
  position_precision TEXT NOT NULL
    CHECK (position_precision IN ('point', 'venue', 'nearby', 'town', 'town_group', 'unknown')),
  position_source TEXT CHECK (position_source IN ('wikidata', 'geolonia')),
  wikidata_id TEXT,
  CHECK ((lat IS NULL) = (lon IS NULL)),
  CHECK ((lat IS NULL) = (position_precision = 'unknown'))
);

CREATE TABLE event (
  id INTEGER PRIMARY KEY,
  place_id INTEGER NOT NULL REFERENCES place (id),
  name_ja TEXT NOT NULL,
  name_reading TEXT,
  name_en TEXT,
  title_ja TEXT,
  title_en TEXT,
  highlight_ja TEXT,
  type TEXT NOT NULL CHECK (type IN ('matsuri', 'fireworks')),
  has_fireworks INTEGER NOT NULL CHECK (has_fireworks IN (0, 1)),
  category TEXT NOT NULL CHECK (category IN ('shrine', 'temple', 'community', 'city', 'fireworks')),
  scale TEXT NOT NULL CHECK (scale IN ('neighbourhood', 'regional', 'national')),
  motif TEXT NOT NULL CHECK (motif IN (
    'mikoshi', 'danjiri', 'futon_daiko', 'lion_dance', 'bon_dance', 'sea_procession', 'fire', 'lantern', 'tanabata',
    'summer_night', 'kagura', 'ebisu', 'setsubun', 'fireworks', 'general')),
  tier INTEGER NOT NULL DEFAULT 0 CHECK (tier BETWEEN 0 AND 3),
  official_url TEXT,
  wikidata_id TEXT,
  slug_ja TEXT NOT NULL,
  slug_en TEXT NOT NULL,
  festival_kind TEXT NOT NULL,
  texts_sha256 TEXT,
  CHECK (type <> 'fireworks' OR has_fireworks = 1)
);

CREATE TABLE old_address (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  slug TEXT NOT NULL
);

CREATE TABLE event_text (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  lang TEXT NOT NULL CHECK (lang IN ('ja', 'en')),
  history_subject TEXT CHECK (history_subject IN ('festival', 'place')),
  content BLOB NOT NULL,
  content_sha256 TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('own', 'adapted', 'copied')),
  source_name TEXT,
  source_url TEXT,
  source_revision TEXT,
  licence TEXT NOT NULL,
  licence_url TEXT,
  UNIQUE (event_id, lang),
  CHECK (origin = 'own' OR (source_name IS NOT NULL AND source_url IS NOT NULL AND licence_url IS NOT NULL))
);

CREATE TABLE place_text (
  id INTEGER PRIMARY KEY,
  place_id INTEGER NOT NULL REFERENCES place (id),
  lang TEXT NOT NULL CHECK (lang IN ('ja', 'en')),
  content BLOB NOT NULL,
  content_sha256 TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin = 'own'),
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_revision TEXT,
  licence TEXT NOT NULL,
  UNIQUE (place_id, lang)
);

CREATE TABLE kind_text (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('ja', 'en')),
  content BLOB NOT NULL,
  content_sha256 TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin = 'own'),
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_revision TEXT,
  licence TEXT NOT NULL,
  UNIQUE (kind, lang)
);

CREATE TABLE event_fact (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  key TEXT NOT NULL CHECK (key IN (
    'hours', 'main_moments', 'stalls', 'access', 'launch_time', 'launch_length', 'shells', 'launch_site',
    'viewing_areas', 'paid_seats', 'rain_policy', 'attendance', 'organiser')),
  value_ja TEXT NOT NULL,
  value_en TEXT,
  source_id TEXT NOT NULL REFERENCES source (id),
  UNIQUE (event_id, key)
);

CREATE TABLE rule (
  event_id INTEGER PRIMARY KEY REFERENCES event (id),
  kind TEXT NOT NULL CHECK (kind IN (
    'fixed_date', 'nth_weekday', 'weekend_of_nth_sunday', 'nearest_sunday', 'nearest_weekend',
    'sports_day', 'first_horse_day', 'setsubun', 'month_only', 'none')),
  month INTEGER CHECK (month BETWEEN 1 AND 12),
  day INTEGER CHECK (day BETWEEN 1 AND 31),
  nth INTEGER CHECK (nth IN (-1, 1, 2, 3, 4, 5)),
  weekday INTEGER CHECK (weekday BETWEEN 0 AND 6),
  first_offset INTEGER,
  length INTEGER NOT NULL DEFAULT 1,
  every_years INTEGER NOT NULL DEFAULT 1,
  basis TEXT NOT NULL CHECK (basis IN (
    'announcement', 'shrine', 'ward_office', 'two_sources', 'independent_list', 'past_dates',
    'registry', 'last_known_date', 'none')),
  stability TEXT NOT NULL CHECK (stability IN (
    'announced', 'matched_recent_year', 'unchecked', 'single_year', 'unstable'))
);

CREATE TABLE occurrence (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  year INTEGER NOT NULL,
  start_date TEXT,
  end_date TEXT,
  month INTEGER CHECK (month BETWEEN 1 AND 12),
  state TEXT NOT NULL CHECK (state IN ('confirmed', 'expected', 'uncertain', 'month_only', 'cancelled')),
  alternative_start TEXT,
  alternative_end TEXT,
  checked_on TEXT NOT NULL,
  CHECK ((start_date IS NULL) = (end_date IS NULL)),
  CHECK (start_date IS NULL OR start_date <= end_date),
  CHECK (state NOT IN ('confirmed', 'expected', 'uncertain') OR start_date IS NOT NULL),
  CHECK (state <> 'month_only' OR start_date IS NULL)
);

CREATE TABLE past_date (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  year INTEGER NOT NULL,
  main_day TEXT,
  state TEXT NOT NULL CHECK (state IN ('held', 'cancelled', 'not_held'))
);

CREATE TABLE event_source (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  source_id TEXT NOT NULL REFERENCES source (id),
  url TEXT NOT NULL,
  checked_on TEXT NOT NULL
);

CREATE TABLE image (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('event', 'organiser', 'visitor', 'place', 'illustration')),
  motif TEXT,
  url TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  taken_year INTEGER,
  taken_on TEXT,
  is_cropped INTEGER NOT NULL DEFAULT 0 CHECK (is_cropped IN (0, 1)),
  changes TEXT,
  focus_x REAL CHECK (focus_x BETWEEN 0 AND 1),
  focus_y REAL CHECK (focus_y BETWEEN 0 AND 1),
  caption_ja TEXT,
  caption_en TEXT,
  author TEXT NOT NULL,
  source_name TEXT NOT NULL,
  page_url TEXT,
  licence TEXT NOT NULL,
  licence_url TEXT,
  credit_line TEXT,
  clearance TEXT NOT NULL CHECK (clearance IN ('licence', 'site_terms', 'permission', 'sender', 'own_work')),
  cleared_on TEXT NOT NULL,
  looked_on TEXT NOT NULL,
  CHECK ((focus_x IS NULL) = (focus_y IS NULL)),
  CHECK ((kind = 'illustration') = (motif IS NOT NULL)),
  CHECK (clearance <> 'licence' OR (licence_url IS NOT NULL AND page_url IS NOT NULL))
);

CREATE TABLE event_image (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  image_id INTEGER NOT NULL REFERENCES image (id),
  UNIQUE (event_id, image_id)
);

CREATE TABLE tier_reason (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES event (id),
  criterion TEXT NOT NULL CHECK (criterion IN ('heritage', 'list', 'article', 'visitors', 'television')),
  counts INTEGER NOT NULL CHECK (counts IN (0, 1)),
  statement_ja TEXT NOT NULL,
  statement_en TEXT NOT NULL,
  source_ja TEXT NOT NULL,
  source_en TEXT NOT NULL,
  source_url TEXT NOT NULL
);

CREATE INDEX event_place ON event (place_id);
CREATE INDEX event_slug_ja ON event (slug_ja);
CREATE INDEX event_slug_en ON event (slug_en);
CREATE INDEX old_address_slug ON old_address (slug);
CREATE INDEX occurrence_event ON occurrence (event_id);
CREATE INDEX occurrence_dates ON occurrence (start_date, end_date);
CREATE INDEX occurrence_month ON occurrence (year, month) WHERE start_date IS NULL;
CREATE INDEX past_date_event ON past_date (event_id);
CREATE INDEX event_source_event ON event_source (event_id);
CREATE INDEX event_image_event ON event_image (event_id);
CREATE INDEX event_image_image ON event_image (image_id);
CREATE INDEX event_fact_event ON event_fact (event_id);
CREATE INDEX municipality_parent ON municipality (parent_code) WHERE parent_code IS NOT NULL;
CREATE INDEX place_municipality ON place (municipality_code);

CREATE VIRTUAL TABLE event_position USING rtree (id, min_lat, max_lat, min_lon, max_lon);

CREATE VIRTUAL TABLE event_search USING fts5 (
  name, place, body, content = '', tokenize = "unicode61 remove_diacritics 0"
);
