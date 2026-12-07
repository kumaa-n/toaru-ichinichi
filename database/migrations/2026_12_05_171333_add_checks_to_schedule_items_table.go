package migrations

import (
	"context"

	"go.laravel.com/schema"
)

// 入力チェック（handlers/posts）に加えて、seederなどフォームを通らない書き込みでも
// グラフや共有画像が崩れる値を入れないようにする。
func addChecksToScheduleItemsTable(ctx context.Context) error {
	return schema.Alter(ctx, "schedule_items", func(table *schema.Blueprint) {
		table.Check("schedule_items_start_minute_check", "start_minute BETWEEN 0 AND 1439")
		table.Check("schedule_items_duration_minutes_check", "duration_minutes BETWEEN 1 AND 1440")
		table.Check("schedule_items_color_check", "color REGEXP '^#[0-9a-fA-F]{6}$'")
	})
}
