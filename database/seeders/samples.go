package seeders

import (
	"context"

	"app/actions"
	"app/models"
)

type sampleItem struct {
	name  string
	color string
	start int
	hours float64
}

type samplePost struct {
	nickname string
	title    string
	comment  string
	items    []sampleItem
}

var samples = []samplePost{
	{"くま", "のんびり休日", "朝はゆっくり、夜は早めに。", []sampleItem{
		{"睡眠", "#93a9c9", 23 * 60, 9},
		{"朝ごはん", "#e3c77d", 8 * 60, 1},
		{"散歩", "#a9bf94", 9 * 60, 1.5},
		{"読書", "#b3a3c4", 10*60 + 30, 2.5},
		{"昼ごはん", "#d9a07a", 13 * 60, 1},
		{"昼寝", "#8fb5b0", 14 * 60, 1},
		{"カフェ", "#bfae97", 15 * 60, 2},
		{"夕ごはん", "#c98b7a", 18 * 60, 1.5},
		{"お風呂", "#d9a3ae", 20 * 60, 1},
	}},
	{"はやおき", "朝型エンジニア", "", []sampleItem{
		{"睡眠", "#93a9c9", 22 * 60, 7},
		{"ランニング", "#a9bf94", 5 * 60, 1},
		{"コーディング", "#d9a07a", 7 * 60, 4},
		{"ランチ", "#e3c77d", 11 * 60, 1},
		{"コーディング", "#d9a07a", 12 * 60, 4},
		{"ジム", "#8e9c7a", 17 * 60, 1.5},
		{"自由時間", "#b3a3c4", 19 * 60, 3},
	}},
	{"おしかつ", "推し活デー", "ライブ最高！", []sampleItem{
		{"睡眠", "#93a9c9", 1 * 60, 8},
		{"準備", "#d9a3ae", 9 * 60, 2},
		{"グッズ列", "#e3c77d", 11 * 60, 3},
		{"ライブ", "#c98b7a", 17 * 60, 3},
		{"打ち上げ", "#d9a07a", 20*60 + 30, 3},
	}},
	{"AI頼み", "Claude Codeと働く一日", "トークンが尽きたら定時です", []sampleItem{
		{"睡眠", "#93a9c9", 0, 7},
		{"朝の支度", "#e3c77d", 7 * 60, 1},
		{"Claude Codeに丸投げ", "#d9a07a", 9 * 60, 3},
		{"昼ごはん", "#a9bf94", 12 * 60, 1},
		{"Claude Codeとペアプロ", "#d9a07a", 13 * 60, 2},
		{"トークンが尽きる", "#c98b7a", 15 * 60, 0.25},
		{"無能エンジニアになる", "#bfae97", 15*60 + 15, 1.75},
		{"退勤", "#8fb5b0", 17 * 60, 0.25},
		{"晩ごはん", "#d9a3ae", 19 * 60, 1},
		{"トークンの回復を待つ", "#b3a3c4", 20 * 60, 4},
	}},
	{"Vimmer", "Vimmerの一日", "Vimハラはしません", []sampleItem{
		{"Vim", "#8e9c7a", 0, 24},
	}},
}

func samplePosts(ctx context.Context) error {
	for _, sample := range samples {
		post := models.Post{Nickname: sample.nickname, Title: sample.title}
		if sample.comment != "" {
			post.Comment = &sample.comment
		}

		items := make([]models.ScheduleItem, len(sample.items))
		for i, item := range sample.items {
			items[i] = models.ScheduleItem{
				Name:            item.name,
				Color:           item.color,
				StartMinute:     item.start,
				DurationMinutes: int(item.hours * 60),
			}
		}

		if err := actions.CreatePost(ctx, &post, items); err != nil {
			return err
		}
	}

	return nil
}
