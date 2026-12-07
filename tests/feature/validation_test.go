package feature_test

import (
	"strings"
	"testing"

	"go.laravel.com/db"

	"app/tests"
)

// 各ケースはこの正しい予定の1項目だけを変えて境界を確かめる。
func item(name string, start, duration int) map[string]any {
	return map[string]any{"name": name, "color": "#d9a07a", "start_minute": start, "duration_minutes": duration}
}

func manyItems(n int) []map[string]any {
	items := make([]map[string]any, n)
	for i := range n {
		items[i] = item("予定", i*15, 15)
	}
	return items
}

func withField(field string, value any) map[string]any {
	post := validPost()
	post[field] = value
	return post
}

func withItemField(field string, value any) map[string]any {
	only := item("散歩", 8*60, 60)
	only[field] = value
	return withField("items", []map[string]any{only})
}

// 各項目の上限ちょうどの値は投稿できる。
func TestPostFieldsAcceptValuesUpToTheirLimits(t *testing.T) {
	cases := map[string]map[string]any{
		"a 30-character title":              withField("title", strings.Repeat("あ", 30)),
		"a 30-character nickname":           withField("nickname", strings.Repeat("あ", 30)),
		"a 140-character comment":           withField("comment", strings.Repeat("あ", 140)),
		"one item":                          withField("items", manyItems(1)),
		"48 items":                          withField("items", manyItems(48)),
		"a 30-character item name":          withItemField("name", strings.Repeat("あ", 30)),
		"a lowercase color":                 withItemField("color", "#abcdef"),
		"an uppercase color":                withItemField("color", "#ABCDEF"),
		"an item starting at 0:00":          withItemField("start_minute", 0),
		"an item starting at 23:45":         withItemField("start_minute", 23*60+45),
		"a 15-minute item":                  withItemField("duration_minutes", 15),
		"a 24-hour item":                    withItemField("duration_minutes", 24*60),
		"an item crossing midnight (23-07)": withField("items", []map[string]any{item("睡眠", 23*60, 8*60)}),
	}

	for name, post := range cases {
		t.Run(name, func(t *testing.T) {
			client := tests.New(t)

			client.PostJSON("/posts", post).AssertRedirectContains("/posts/")

			client.AssertDatabaseCount("posts", 1)
		})
	}
}

// 各項目の上限を1つ超えた値や空の値はその項目のエラーになる。
func TestPostFieldsRejectValuesPastTheirLimits(t *testing.T) {
	cases := []struct {
		name  string
		post  map[string]any
		field string
	}{
		{"a 31-character title", withField("title", strings.Repeat("あ", 31)), "title"},
		{"an empty title", withField("title", ""), "title"},
		{"a title of only full-width spaces", withField("title", "　　"), "title"},
		{"a 31-character nickname", withField("nickname", strings.Repeat("あ", 31)), "nickname"},
		{"an empty nickname", withField("nickname", ""), "nickname"},
		{"a 141-character comment", withField("comment", strings.Repeat("あ", 141)), "comment"},
		{"no items", withField("items", []map[string]any{}), "items"},
		{"49 items", withField("items", manyItems(49)), "items"},
		{"a 31-character item name", withItemField("name", strings.Repeat("あ", 31)), "items.0.name"},
		{"an empty item name", withItemField("name", ""), "items.0.name"},
		{"an item name of only spaces", withItemField("name", "   "), "items.0.name"},
		{"a color name", withItemField("color", "red"), "items.0.color"},
		{"a short hex color", withItemField("color", "#abc"), "items.0.color"},
		{"an empty color", withItemField("color", ""), "items.0.color"},
		{"a negative start", withItemField("start_minute", -15), "items.0.start_minute"},
		{"a start of 24:00", withItemField("start_minute", 24*60), "items.0.start_minute"},
		{"a start off the 15-minute grid", withItemField("start_minute", 7*60+5), "items.0.start_minute"},
		{"a zero-length item", withItemField("duration_minutes", 0), "items.0.duration_minutes"},
		{"an item longer than a day", withItemField("duration_minutes", 24*60+15), "items.0.duration_minutes"},
		{"a length off the 15-minute grid", withItemField("duration_minutes", 50), "items.0.duration_minutes"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			client := tests.New(t)

			client.PostJSON("/posts", c.post).AssertInvalid(c.field)

			client.AssertDatabaseCount("posts", 0)
		})
	}
}

// 入力エラーの文言が日本語で返る。
func TestValidationMessagesAreInJapanese(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/posts", map[string]any{"items": []map[string]any{}}).
		AssertInvalidMessage("title", "タイトルを入力してください。").
		AssertInvalidMessage("nickname", "ニックネームを入力してください。").
		AssertInvalidMessage("items", "予定を1つ以上追加してください。")

	client.PostJSON("/posts", withItemField("name", strings.Repeat("あ", 31))).
		AssertInvalidMessage("items.0.name", "予定名は30文字以内で入力してください。")

	client.PostJSON("/posts", withItemField("start_minute", 7*60+5)).
		AssertInvalidMessage("items.0.start_minute", "時刻は15分単位で指定してください。")

	client.PostJSON("/posts", withField("items", []map[string]any{item("睡眠", 23*60, 8*60), item("朝ラン", 6*60, 60)})).
		AssertInvalidMessage("items.1.start_minute", "ほかの予定と時間が重なっています。")
}

// タイトル・ニックネーム・予定名の前後の空白は取り除いて保存する。
func TestSurroundingSpacesAreTrimmedBeforeSaving(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["title"] = "  最高の休日  "
	post["nickname"] = " くま "
	post["items"] = []map[string]any{item("  散歩  ", 8*60, 60)}

	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")

	client.AssertDatabaseHas("posts", db.Values{"title": "最高の休日", "nickname": "くま"})
	client.AssertDatabaseHas("schedule_items", db.Values{"name": "散歩"})
}

// 空のひとことは空文字ではなくNULLで保存する。
func TestAnEmptyCommentIsSavedAsNull(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/posts", withField("comment", "")).AssertRedirectContains("/posts/")
	client.PostJSON("/posts", withField("comment", "朝はゆっくり。")).AssertRedirectContains("/posts/")

	client.AssertDatabaseHas("posts", db.Values{"comment": nil})
	client.AssertDatabaseHas("posts", db.Values{"comment": "朝はゆっくり。"})
}
