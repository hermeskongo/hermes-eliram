CREATE TABLE `requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`company` text DEFAULT '' NOT NULL,
	`contact` text NOT NULL,
	`type` text NOT NULL,
	`delay` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'nouvelle' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	CONSTRAINT "requests_status_valid" CHECK("requests"."status" IN ('nouvelle', 'en_cours', 'gagnee', 'perdue'))
);
--> statement-breakpoint
CREATE INDEX `requests_status` ON `requests` (`status`,`id`);