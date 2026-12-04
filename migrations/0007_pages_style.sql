-- Bio page style, the shape of the page apart from its colors.

ALTER TABLE pages ADD COLUMN style TEXT NOT NULL DEFAULT 'classic';
