-- FabricMind — Anonymous analytics events table
-- Tracks usage patterns without storing any PII

CREATE TABLE IF NOT EXISTS analytics_events (
    id BIGSERIAL PRIMARY KEY,
    event TEXT NOT NULL,                  -- 'question', 'feedback', 'export', 'voice_input'
    category TEXT,                        -- Fabric category (if applicable)
    language TEXT DEFAULT 'en',           -- User's interface language
    metadata JSONB DEFAULT '{}',          -- Extra data (non-PII)
    fingerprint TEXT,                     -- Anonymous daily hash (not reversible)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast daily aggregation queries
CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics_events (event);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_fingerprint ON analytics_events (fingerprint);

-- Enable RLS (optional — analytics is non-sensitive)
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- Allow the service key to insert (backend only)
CREATE POLICY "Service can insert analytics" ON analytics_events
    FOR INSERT WITH CHECK (true);

-- Allow the service key to read (for global dashboard)
CREATE POLICY "Service can read analytics" ON analytics_events
    FOR SELECT USING (true);
