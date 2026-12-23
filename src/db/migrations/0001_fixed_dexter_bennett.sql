ALTER TABLE `posts` ADD `validity` text DEFAULT 'timed' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `ended_at` integer;--> statement-breakpoint
ALTER TABLE `submissions` ADD `validity` text DEFAULT 'timed' NOT NULL;