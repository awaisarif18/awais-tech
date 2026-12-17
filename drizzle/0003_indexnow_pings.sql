ALTER TABLE `posts` ADD `indexnow_pinged_at` integer;--> statement-breakpoint
-- Posts already live were announced when they were published.
UPDATE `posts` SET `indexnow_pinged_at` = (unixepoch() * 1000) WHERE `status` = 'published' AND `published_at` <= (unixepoch() * 1000);
