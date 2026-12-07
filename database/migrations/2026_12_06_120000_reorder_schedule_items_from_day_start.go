package migrations

import (
	"context"

	"go.laravel.com/db"
)

// 予定の並び順（position）を0時からではなく朝4時（actions.DayStart）からの時刻順に振り直す。
// 以前は送られてきた順のまま保存していたので一覧のカードや共有画像が詳細ページと違う順になっていた。
func reorderScheduleItemsFromDayStart(ctx context.Context) error {
	_, err := db.Exec(ctx, `
		update schedule_items
		join (
			select id, row_number() over (
				partition by post_id
				order by (start_minute - 240 + 1440) % 1440, position
			) - 1 as new_position
			from schedule_items
		) as ordered on schedule_items.id = ordered.id
		set schedule_items.position = ordered.new_position`)

	return err
}
