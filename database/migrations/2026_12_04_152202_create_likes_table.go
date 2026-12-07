package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createLikesTable(ctx context.Context) error {
	return schema.Create(ctx, "likes", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("post_id").Constrained().CascadeOnDelete()
		table.String("liker").Length(64)
		table.Timestamps()

		table.Unique("post_id", "liker")
		table.Index("liker")
	})
}
