INSERT INTO tag (slug, name) VALUES
  ('spring-boot', 'Spring Boot'),
  ('devops', 'DevOps'),
  ('career', 'Kariyer')
ON CONFLICT DO NOTHING;

INSERT INTO post (slug, title, summary, content_markdown, status, published_at, language, reading_minutes) VALUES
  ('merhaba-dunya', 'Merhaba Dünya', 'İlk blog yazım.', '# Merhaba Dünya', 'PUBLISHED', now() - interval '2 days', 'tr', 1),
  ('docker-ile-baslangic', 'Docker ile Başlangıç', 'Docker Compose ile geliştirme ortamı.', '# Docker', 'PUBLISHED', now() - interval '1 day', 'tr', 3),
  ('taslak-yazi', 'Taslak Yazı', 'Henüz yayında değil.', '# Taslak', 'DRAFT', NULL, 'tr', 2),
  ('gelecek-yazi', 'Gelecek Yazı', 'Zamanlanmış yazı.', '# Gelecek', 'PUBLISHED', now() + interval '30 days', 'tr', 2)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO post_tag (post_id, tag_id)
SELECT p.id, t.id FROM post p, tag t
WHERE (p.slug, t.slug) IN (
  ('merhaba-dunya', 'career'),
  ('docker-ile-baslangic', 'devops'),
  ('docker-ile-baslangic', 'spring-boot'),
  ('taslak-yazi', 'spring-boot'),
  ('gelecek-yazi', 'spring-boot')
)
ON CONFLICT DO NOTHING;

-- Projects
INSERT INTO project (slug, title, summary, description_markdown, github_url, featured, sort_order, published) VALUES
  ('portfolio-site', 'Kişisel Portföy Sitesi', 'Spring Boot ve Next.js ile yazılmış portföy ve blog.', '# Portföy', 'https://github.com/MelekSarisoy/portfolio', TRUE, 1, TRUE),
  ('eski-proje', 'Eski Proje', 'Henüz yayında değil.', '# Eski', NULL, FALSE, 2, FALSE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO project_technology (project_id, position, technology)
SELECT p.id, v.pos, v.tech
FROM project p
JOIN (VALUES
  ('portfolio-site', 0, 'Java'),
  ('portfolio-site', 1, 'Spring Boot'),
  ('portfolio-site', 2, 'PostgreSQL'),
  ('portfolio-site', 3, 'Docker'),
  ('eski-proje', 0, 'Python')
) AS v(slug, pos, tech) ON v.slug = p.slug
ON CONFLICT DO NOTHING;

-- Settings (internal.* anahtarı dışarıya çıkmamalı)
INSERT INTO site_setting (setting_key, setting_value) VALUES
  ('public.site_title', 'Melek Sarısoy'),
  ('public.tagline', 'Bilgisayar mühendisi · Java ve Spring Boot'),
  ('public.github_url', 'https://github.com/MelekSarisoy'),
  ('internal.test_note', 'Bu dışarıdan görünmemeli')
ON CONFLICT DO NOTHING;
