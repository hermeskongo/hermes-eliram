CREATE TABLE `reviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`status` text DEFAULT 'brouillon' NOT NULL,
	`position` integer NOT NULL,
	`token` text,
	`answered_at` integer,
	`quote` text DEFAULT '' NOT NULL,
	`pull` text DEFAULT '' NOT NULL,
	`lang` text DEFAULT 'fr' NOT NULL,
	`rating` integer DEFAULT 0 NOT NULL,
	`author` text NOT NULL,
	`company` text DEFAULT '' NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`source_label` text DEFAULT '' NOT NULL,
	`source_url` text DEFAULT '' NOT NULL,
	`project_id` integer,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "reviews_status_valid" CHECK("reviews"."status" IN ('brouillon', 'publie')),
	CONSTRAINT "reviews_rating_valid" CHECK("reviews"."rating" BETWEEN 0 AND 5)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reviews_token_unique` ON `reviews` (`token`);--> statement-breakpoint
CREATE INDEX `reviews_order` ON `reviews` (`position`);