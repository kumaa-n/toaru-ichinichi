package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPostsTable(ctx context.Context) error {
	return schema.Create(ctx, "posts", func(table *schema.Blueprint) {
		table.ID()
		table.String("nickname").Length(30)
		table.String("title").Length(50)
		table.String("comment").Length(140).Nullable()
		table.Timestamps()

		table.Index("created_at")
	})
}
