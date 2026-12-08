CREATE TABLE project (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug                 VARCHAR(200)  NOT NULL UNIQUE,
    title                VARCHAR(300)  NOT NULL,
    summary              VARCHAR(1000) NOT NULL,
    description_markdown TEXT          NOT NULL,
    cover_image_url      VARCHAR(500),
    github_url           VARCHAR(500),
    demo_url             VARCHAR(500),
    featured             BOOLEAN       NOT NULL DEFAULT FALSE,
    sort_order           INTEGER       NOT NULL DEFAULT 0,
    published            BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_public ON project (published, sort_order);

CREATE TABLE project_technology (
    project_id BIGINT      NOT NULL REFERENCES project (id) ON DELETE CASCADE,
    position   INTEGER     NOT NULL,
    technology VARCHAR(50) NOT NULL,
    PRIMARY KEY (project_id, position)
);

CREATE TABLE message (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(100)  NOT NULL,
    email      VARCHAR(254)  NOT NULL,
    body       VARCHAR(5000) NOT NULL,
    status     VARCHAR(20)   NOT NULL DEFAULT 'NEW'
               CHECK (status IN ('NEW', 'READ', 'ARCHIVED')),
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_message_status ON message (status, created_at DESC);
