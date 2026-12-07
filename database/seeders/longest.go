package seeders

import (
	"context"
	"fmt"
	"strings"

	"app/actions"
	"app/models"
)

// 文字数も予定の数も上限いっぱいの投稿。長い文字が画面や共有画像でどう収まるかを見るため。
func longestPost(ctx context.Context) error {
	colors := []string{"#d9a07a", "#e3c77d", "#a9bf94", "#8fb5b0", "#93a9c9", "#b3a3c4", "#d9a3ae", "#c98b7a", "#bfae97", "#8e9c7a"}

	comment := fill("ひとことも上限の140文字まで書いて、カードや詳細ページでどう折り返されるかを確かめる。", 140)
	post := models.Post{
		Nickname: fill("ながいニックネームのひと", 30),
		Title:    fill("文字数の上限まで書いたとても長いタイトル", 30),
		Comment:  &comment,
	}

	const count, duration = 48, actions.MinutesPerDay / 48
	items := make([]models.ScheduleItem, count)
	for i := range items {
		items[i] = models.ScheduleItem{
			Name:            fill(fmt.Sprintf("%02d番目の予定も名前を上限まで書く", i+1), 30),
			Color:           colors[i%len(colors)],
			StartMinute:     (actions.DayStart + i*duration) % actions.MinutesPerDay,
			DurationMinutes: duration,
		}
	}

	return actions.CreatePost(ctx, &post, items)
}

func fill(s string, n int) string {
	return string([]rune(strings.Repeat(s, n/len([]rune(s))+1))[:n])
}
