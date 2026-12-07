package actions

import (
	"cmp"
	"context"
	"slices"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

const (
	MinutesPerDay = 24 * 60
	MinuteStep    = 15

	// 予定を並べるときの一日の区切り（朝4時）。0時からだと多くの投稿が睡眠から始まるため。
	DayStart = 4 * 60
)

func MinutesIntoDay(minute int) int {
	return ((minute-DayStart)%MinutesPerDay + MinutesPerDay) % MinutesPerDay
}

// 一覧のカード・詳細ページ・共有画像が同じ順になるよう予定は朝4時からの時刻順でpositionを振る。
func CreatePost(ctx context.Context, post *models.Post, items []models.ScheduleItem) error {
	return db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Create(ctx, post); err != nil {
			return err
		}

		slices.SortStableFunc(items, func(a, b models.ScheduleItem) int {
			return cmp.Compare(MinutesIntoDay(a.StartMinute), MinutesIntoDay(b.StartMinute))
		})

		for i := range items {
			items[i].Position = i
			if err := model.CreateRelated(ctx, post, "schedule_items", &items[i]); err != nil {
				return err
			}
		}

		post.ScheduleItems = items

		return nil
	})
}

// 日付をまたぐ予定（23:00–07:00など）も判定できるよう一日を円として扱う。
func FirstOverlap(items []models.ScheduleItem) (int, bool) {
	var taken [MinutesPerDay]bool

	for i, item := range items {
		for m := range item.DurationMinutes {
			minute := (item.StartMinute + m) % MinutesPerDay
			if taken[minute] {
				return i, true
			}
			taken[minute] = true
		}
	}

	return 0, false
}
