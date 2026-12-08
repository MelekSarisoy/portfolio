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
