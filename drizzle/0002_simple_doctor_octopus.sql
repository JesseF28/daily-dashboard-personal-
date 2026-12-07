CREATE TABLE `assistant_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`status` text DEFAULT 'proposed' NOT NULL,
	`result` text,
	`error` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `assistant_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`body` text NOT NULL,
	`refs` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`source_id` text,
	`recipient` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `practice_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`course` text NOT NULL,
	`topic` text NOT NULL,
	`confidence` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `study_materials` (
	`id` text PRIMARY KEY NOT NULL,
	`course` text NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`excerpt` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `study_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`assessment_id` text NOT NULL,
	`plan` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `study_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`title` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`detail` text NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`manual` integer DEFAULT 0 NOT NULL,
	`action_id` text,
	`updated_at` text NOT NULL
);
