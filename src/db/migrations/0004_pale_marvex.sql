ALTER TABLE `posts` ADD `vendor` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `offer_type` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `region` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `requirements` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `value` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `code` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `risk_note` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `stock_status` text DEFAULT 'available' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `verified_at` integer;--> statement-breakpoint
ALTER TABLE `posts` ADD `trust_level` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `has_referral` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `submissions` ADD `vendor` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `offer_type` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `region` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `requirements` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `value` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `code` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `risk_note` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `has_referral` integer DEFAULT false NOT NULL;