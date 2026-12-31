CREATE TABLE `section_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`section` text NOT NULL,
	`published_at` integer NOT NULL,
	`content` text NOT NULL,
	FOREIGN KEY (`section`) REFERENCES `sections`(`name`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `section_versions_latest` ON `section_versions` (`section`,`id`);--> statement-breakpoint
CREATE TABLE `sections` (
	`name` text PRIMARY KEY NOT NULL,
	`draft` text
);
