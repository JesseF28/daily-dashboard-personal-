CREATE TABLE `activity` (
	`id` text PRIMARY KEY NOT NULL,
	`at` text NOT NULL,
	`source` text NOT NULL,
	`title` text NOT NULL,
	`detail` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`external_id` text NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`start` text,
	`end` text,
	`all_day` integer DEFAULT false NOT NULL,
	`course` text,
	`location` text,
	`url` text,
	`detail` text,
	`status` text DEFAULT 'active' NOT NULL,
	`updated_at` text NOT NULL,
	`fingerprint` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `preferences` (
	`id` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sync_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`at` text NOT NULL,
	`status` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sources` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`status` text NOT NULL,
	`account` text,
	`detail` text NOT NULL,
	`last_sync` text,
	`last_attempt` text
);
