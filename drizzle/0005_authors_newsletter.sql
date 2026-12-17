CREATE TABLE `authors` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`slug` text NOT NULL,
	`display_name` text NOT NULL,
	`job_title` text DEFAULT '' NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`avatar_media_id` text,
	`links` text DEFAULT '{}' NOT NULL,
	`is_owner` integer DEFAULT false NOT NULL,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`avatar_media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `authors_user_id_unique` ON `authors` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `authors_slug_unique` ON `authors` (`slug`);--> statement-breakpoint
CREATE TABLE `newsletter_subscribers` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`confirm_token_hash` text,
	`confirm_sent_at` integer,
	`unsubscribe_token` text NOT NULL,
	`source` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`confirmed_at` integer,
	`unsubscribed_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `newsletter_subscribers_email_unique` ON `newsletter_subscribers` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `newsletter_subscribers_unsubscribe_token_unique` ON `newsletter_subscribers` (`unsubscribe_token`);--> statement-breakpoint
CREATE INDEX `newsletter_status_idx` ON `newsletter_subscribers` (`status`);--> statement-breakpoint
CREATE TABLE `post_authors` (
	`post_id` text NOT NULL,
	`author_id` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`post_id`, `author_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `authors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `post_authors_author_idx` ON `post_authors` (`author_id`);--> statement-breakpoint
-- Team profiles become authors, keeping their account id as the author id.
INSERT INTO `authors` (`id`, `user_id`, `slug`, `display_name`, `job_title`, `bio`, `avatar_media_id`, `links`, `is_owner`, `updated_at`)
SELECT `user_id`, `user_id`, `slug`, `display_name`, `job_title`, `bio`, `avatar_media_id`, `links`, `is_owner`, `updated_at` FROM `author_profiles`;--> statement-breakpoint
-- Each post is credited to its byline, or to the site owner when it had none.
INSERT INTO `post_authors` (`post_id`, `author_id`, `position`)
SELECT `p`.`id`, coalesce((SELECT `a`.`id` FROM `authors` `a` WHERE `a`.`id` = `p`.`byline_id`), (SELECT `id` FROM `authors` WHERE `is_owner` = 1 LIMIT 1)), 0
FROM `posts` `p`
WHERE coalesce((SELECT `a`.`id` FROM `authors` `a` WHERE `a`.`id` = `p`.`byline_id`), (SELECT `id` FROM `authors` WHERE `is_owner` = 1 LIMIT 1)) IS NOT NULL;
