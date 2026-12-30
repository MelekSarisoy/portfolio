-- 2FA yedek kodları: yalnızca anahtarlı özetleri saklanır, düz kod hiçbir yerde tutulmaz.
CREATE TABLE admin_recovery_code (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_user_id BIGINT      NOT NULL REFERENCES admin_user (id) ON DELETE CASCADE,
    code_hash     VARCHAR(64) NOT NULL,
    used_at       TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_recovery_code UNIQUE (admin_user_id, code_hash)
);
