CREATE TABLE `projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`published_at` integer,
	`slug` text NOT NULL,
	`status` text DEFAULT 'brouillon' NOT NULL,
	`position` integer NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`name` text NOT NULL,
	`pitch` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`year` text DEFAULT '' NOT NULL,
	`badge` text DEFAULT '' NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`context` text DEFAULT '' NOT NULL,
	`need` text DEFAULT '' NOT NULL,
	`work` text DEFAULT '' NOT NULL,
	`result` text DEFAULT '' NOT NULL,
	`points` text DEFAULT '[]' NOT NULL,
	`shots` text DEFAULT '[]' NOT NULL,
	`role` text DEFAULT '' NOT NULL,
	`duration` text DEFAULT '' NOT NULL,
	`stage` text DEFAULT '' NOT NULL,
	`part` text DEFAULT '' NOT NULL,
	`tags` text DEFAULT '[]' NOT NULL,
	`links` text DEFAULT '[]' NOT NULL,
	`install` text DEFAULT '' NOT NULL,
	`similar` text DEFAULT '' NOT NULL,
	CONSTRAINT "projects_status_valid" CHECK("projects"."status" IN ('brouillon', 'publie'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `projects_slug_unique` ON `projects` (`slug`);--> statement-breakpoint
CREATE INDEX `projects_order` ON `projects` (`position`);