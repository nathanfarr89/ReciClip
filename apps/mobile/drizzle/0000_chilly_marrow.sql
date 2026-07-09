CREATE TABLE `recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`source_url` text NOT NULL,
	`source_name` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`image_url` text,
	`servings` text,
	`prep_time_minutes` integer,
	`cook_time_minutes` integer,
	`total_time_minutes` integer,
	`ingredients` text NOT NULL,
	`steps` text NOT NULL,
	`saved_at` text NOT NULL
);
