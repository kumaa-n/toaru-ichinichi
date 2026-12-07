package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_04_152150_create_posts_table", Run: createPostsTable},
	{Name: "2026_12_04_152156_create_schedule_items_table", Run: createScheduleItemsTable},
	{Name: "2026_12_04_152202_create_likes_table", Run: createLikesTable},
	{Name: "2026_12_05_171333_add_checks_to_schedule_items_table", Run: addChecksToScheduleItemsTable},
	{Name: "2026_12_06_120000_reorder_schedule_items_from_day_start", Run: reorderScheduleItemsFromDayStart},
}
