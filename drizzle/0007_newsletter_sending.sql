CREATE TABLE `newsletter_sends` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text,
	`subject` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'sending' NOT NULL,
	`broadcast_id` text,
	`recipients` integer DEFAULT 0 NOT NULL,
	`error` text DEFAULT '' NOT NULL,
	`stats` text,
	`sent_by` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`sent_at` integer,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`sent_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `newsletter_sends_post_idx` ON `newsletter_sends` (`post_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `newsletter_subscribers` ADD `unsubscribe_reason` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `newsletter_subscribers` ADD `resend_contact_id` text;--> statement-breakpoint
ALTER TABLE `newsletter_subscribers` ADD `needs_sync` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `archived_to_id` text;