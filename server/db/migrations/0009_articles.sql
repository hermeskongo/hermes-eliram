CREATE TABLE `articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`published_at` integer,
	`slug` text NOT NULL,
	`online` integer DEFAULT false NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`topic` text DEFAULT 'conseils' NOT NULL,
	`cover` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`minutes` integer DEFAULT 0 NOT NULL,
	`draft` text,
	CONSTRAINT "articles_topic_valid" CHECK("articles"."topic" IN ('conseils', 'technique')),
	CONSTRAINT "articles_online_valid" CHECK("articles"."online" = 0 OR "articles"."published_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `articles_slug_unique` ON `articles` (`slug`);--> statement-breakpoint
CREATE INDEX `articles_online` ON `articles` (`online`,`published_at`);