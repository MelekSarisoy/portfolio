CREATE TABLE media (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind         VARCHAR(10)  NOT NULL CHECK (kind IN ('IMAGE', 'CV')),
    stored_name  VARCHAR(100) NOT NULL UNIQUE,
    content_type VARCHAR(100) NOT NULL,
    size_bytes   BIGINT       NOT NULL CHECK (size_bytes > 0),
    active       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CHECK (kind = 'CV' OR active = FALSE)
);

-- Aynı anda en fazla bir aktif CV olabilir
CREATE UNIQUE INDEX uq_media_active_cv ON media (kind) WHERE kind = 'CV' AND active;
CREATE INDEX idx_media_kind ON media (kind, created_at DESC);
