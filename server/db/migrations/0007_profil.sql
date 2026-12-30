CREATE TABLE `profile` (
	`id` integer PRIMARY KEY NOT NULL,
	`available` integer NOT NULL,
	`available_note` text NOT NULL,
	`busy_note` text NOT NULL,
	`draft` text,
	CONSTRAINT "profile_single" CHECK("profile"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `profile_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`published_at` integer NOT NULL,
	`content` text NOT NULL
);
