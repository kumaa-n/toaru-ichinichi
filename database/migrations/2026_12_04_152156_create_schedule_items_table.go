package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createScheduleItemsTable(ctx context.Context) error {
	return schema.Create(ctx, "schedule_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("post_id").Constrained().CascadeOnDelete()
		table.Integer("position")
		table.String("name").Length(30)
		table.String("color").Length(7)
		table.Integer("start_minute")
		table.Integer("duration_minutes")
		table.Timestamps()

		table.Index("post_id", "position")
	})
}
