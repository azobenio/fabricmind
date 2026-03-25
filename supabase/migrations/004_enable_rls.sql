-- FabricMind — Enable Row-Level Security on all tables
-- This ensures that even if the anon/publishable key is used,
-- no data is accessible without proper policies.
--
-- Since FabricMind uses the service_role key from the backend only,
-- we enable RLS and create policies that restrict anon access
-- while allowing the service role to operate freely.

-- ============================================================
-- 1. DOCUMENTS — read-only for anon, full access for service
-- ============================================================
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Anon users can read documents (needed for categories endpoint)
CREATE POLICY "Anon can read documents"
    ON documents FOR SELECT
    USING (true);

-- Only service role can insert/update/delete
CREATE POLICY "Service can manage documents"
    ON documents FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');


-- ============================================================
-- 2. CHUNKS — read-only for anon (needed for vector search)
-- ============================================================
ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;

-- Anon users can read chunks (match_chunks RPC needs this)
CREATE POLICY "Anon can read chunks"
    ON chunks FOR SELECT
    USING (true);

-- Only service role can insert/update/delete
CREATE POLICY "Service can manage chunks"
    ON chunks FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');


-- ============================================================
-- 3. CHAT SESSIONS — no anon access (backend-only via service key)
-- ============================================================
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;

-- Only service role can access chat sessions
CREATE POLICY "Service can manage chat_sessions"
    ON chat_sessions FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');


-- ============================================================
-- 4. CHAT MESSAGES — no anon access (backend-only via service key)
-- ============================================================
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Only service role can access chat messages
CREATE POLICY "Service can manage chat_messages"
    ON chat_messages FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');


-- ============================================================
-- 5. CHAT FEEDBACK — no anon access (backend-only via service key)
-- ============================================================
ALTER TABLE chat_feedback ENABLE ROW LEVEL SECURITY;

-- Only service role can access feedback
CREATE POLICY "Service can manage chat_feedback"
    ON chat_feedback FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
