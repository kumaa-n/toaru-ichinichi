package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Post = factory.New(func(fake *factory.Faker) models.Post {
	return models.Post{
		Nickname: fake.FirstName(),
		Title:    "理想の休日",
	}
}).Has("schedule_items", 2, ScheduleItem)

var ScheduleItem = factory.New(func(fake *factory.Faker) models.ScheduleItem {
	return models.ScheduleItem{
		Name:            "散歩",
		Color:           "#10b981",
		StartMinute:     fake.Number(0, 23) * 60,
		DurationMinutes: 30,
	}
})
