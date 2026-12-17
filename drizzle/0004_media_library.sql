CREATE TABLE `media_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_folders_name_unique` ON `media_folders` (`name`);--> statement-breakpoint
ALTER TABLE `media` ADD `name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `media` ADD `original_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `media` ADD `folder_id` text REFERENCES media_folders(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `media` ADD `position` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `media` ADD `sha256` text;--> statement-breakpoint
CREATE INDEX `media_folder_idx` ON `media` (`folder_id`,`position`);--> statement-breakpoint
CREATE INDEX `media_sha256_idx` ON `media` (`sha256`);--> statement-breakpoint
ALTER TABLE `posts` ADD `next_post_id` text;--> statement-breakpoint
-- Existing images: recover the original file name from the upload log, then derive a display name from it.
UPDATE `media` SET `original_name` = coalesce((SELECT `detail` FROM `audit_log` WHERE `action` = 'media.upload' AND `target` = `media`.`id` ORDER BY `id` LIMIT 1), '');--> statement-breakpoint
UPDATE `media` SET `name` = trim(replace(replace(
  CASE WHEN instr(`original_name`, '.') > 0
    THEN rtrim(rtrim(`original_name`, replace(`original_name`, '.', '')), '.')
    ELSE `original_name` END,
  '_', ' '), '-', ' '));--> statement-breakpoint
UPDATE `media` SET `name` = 'Image ' || date(`created_at` / 1000, 'unixepoch') WHERE `name` = '';
