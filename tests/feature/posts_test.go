package feature_test

import (
	"fmt"
	"image/png"
	"maps"
	"strings"
	"testing"
	"time"

	"go.laravel.com/db"

	"app/database/factories"
	"app/models"
	"app/routes"
	"app/tests"
)

func validPost() map[string]any {
	return map[string]any{
		"nickname": "くま",
		"title":    "最高の休日",
		"comment":  "",
		"items": []map[string]any{
			{"name": "睡眠", "color": "#3b82f6", "start_minute": 23 * 60, "duration_minutes": 8 * 60},
			{"name": "朝食", "color": "#f59e0b", "start_minute": 7 * 60, "duration_minutes": 60},
		},
	}
}

// 一覧ページに投稿といいねの数が渡る。
func TestThePostListShowsPostsWithTheirSchedules(t *testing.T) {
	client := tests.New(t)
	client.Create(factories.Post, func(p *models.Post) { p.Title = "朝型の一日" })

	client.Get("/posts").
		AssertOK().
		AssertInertia("Posts/Index").
		AssertProp("posts.data.0.title", "朝型の一日").
		AssertProp("posts.data.0.likes_count", 0).
		AssertProp("posts.total", 1).
		AssertProp("likedPostIds", []int64{})
}

// トップには新しい順に3件だけ出す。
func TestTheTopPageShowsOnlyTheNewestThreePosts(t *testing.T) {
	client := tests.New(t)
	for i := range 4 {
		client.Create(factories.Post, func(p *models.Post) { p.Title = fmt.Sprintf("一日%d", i+1) })
	}

	client.Get("/").
		AssertOK().
		AssertInertia("Home").
		AssertProp("posts.0.title", "一日4").
		AssertProp("posts.2.title", "一日2").
		AssertPropMissing("posts.3")
}

// 一覧は6件ずつのページに分かれ人気順でもページを送れる。
func TestThePostListIsPaginatedSixAtATime(t *testing.T) {
	client := tests.New(t)
	for i := range 7 {
		client.Create(factories.Post, func(p *models.Post) { p.Title = fmt.Sprintf("一日%d", i+1) })
	}

	client.Get("/posts").
		AssertProp("posts.current_page", 1).
		AssertProp("posts.last_page", 2).
		AssertProp("posts.data.0.title", "一日7").
		AssertProp("posts.data.5.title", "一日2").
		AssertPropMissing("posts.data.6")

	client.Get("/posts?page=2&sort=popular").
		AssertProp("posts.current_page", 2).
		AssertProp("posts.data.0.title", "一日1").
		AssertProp("posts.prev_page_url", "http://example.com/posts?sort=popular&page=1")
}

// 投稿フォームが開ける。
func TestTheCreatePageRenders(t *testing.T) {
	client := tests.New(t)

	client.Get("/posts/create").AssertOK().AssertInertia("Posts/Create")
}

// ログインなしで投稿でき予定も保存される。
func TestVisitorsCanPostADay(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/posts", validPost()).AssertRedirectContains("/posts/")

	client.AssertDatabaseHas("posts", db.Values{"nickname": "くま", "title": "最高の休日", "comment": nil})
	client.AssertDatabaseHas("schedule_items", db.Values{"name": "朝食", "position": 0})
	client.AssertDatabaseHas("schedule_items", db.Values{
		"name": "睡眠", "position": 1, "start_minute": 23 * 60, "duration_minutes": 8 * 60,
	})
}

// タイトル・ニックネーム・予定がないと投稿できない。
func TestAPostNeedsATitleNicknameAndItems(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/posts", map[string]any{"comment": "hi"}).
		AssertInvalid("title", "nickname", "items")

	client.AssertDatabaseCount("posts", 0)
}

// 予定の名前・色・時刻が正しくないとその項目のエラーになる。
func TestScheduleItemsAreValidated(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["items"] = []map[string]any{
		{"name": "", "color": "red", "start_minute": 1440, "duration_minutes": 0},
	}

	client.PostJSON("/posts", post).
		AssertInvalid("items.0.name", "items.0.color", "items.0.start_minute", "items.0.duration_minutes")
}

// 日付をまたぐ予定と重なる予定は投稿できない。
func TestOverlappingItemsAreRejectedIncludingAcrossMidnight(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["items"] = []map[string]any{
		{"name": "睡眠", "color": "#3b82f6", "start_minute": 23 * 60, "duration_minutes": 8 * 60},
		{"name": "早朝ラン", "color": "#10b981", "start_minute": 6 * 60, "duration_minutes": 60},
	}

	client.PostJSON("/posts", post).AssertInvalid("items.1.start_minute")

	client.AssertDatabaseCount("posts", 0)
}

// 人気順ではいいねの多い順に並び指定がなければ新着順になる。
func TestThePopularTabOrdersPostsByLikes(t *testing.T) {
	client := tests.New(t)
	quiet := client.Create(factories.Post, func(p *models.Post) { p.Title = "静かな一日" })
	loved := client.Create(factories.Post, func(p *models.Post) { p.Title = "人気の一日" })
	client.Create(factories.Post, func(p *models.Post) { p.Title = "新しい一日" })

	for range 2 {
		client.NewBrowser().Post(fmt.Sprintf("/posts/%d/like", loved.ID), nil)
	}
	client.NewBrowser().Post(fmt.Sprintf("/posts/%d/like", quiet.ID), nil)

	client.Get("/posts?sort=popular").
		AssertProp("sort", "popular").
		AssertProp("posts.data.0.title", "人気の一日").
		AssertProp("posts.data.1.title", "静かな一日")

	client.Get("/posts").
		AssertProp("sort", "latest").
		AssertProp("posts.data.0.title", "新しい一日")
}

// 時刻と長さが15分単位でないと投稿できない。
func TestScheduleTimesMustBeInFifteenMinuteSteps(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["items"] = []map[string]any{
		{"name": "朝ごはん", "color": "#d9a07a", "start_minute": 7*60 + 5, "duration_minutes": 50},
	}

	client.PostJSON("/posts", post).AssertInvalid("items.0.start_minute", "items.0.duration_minutes")

	client.AssertDatabaseCount("posts", 0)
}

// 詳細ページにタイトルとXなどで共有するためのOGPタグが出る。
func TestAPostHasItsOwnPageWithSocialTags(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post, func(p *models.Post) {
		p.Title = "朝型の一日"
		p.Nickname = "そら"
	})
	page := fmt.Sprintf("/posts/%d", post.ID)

	client.Get(page).
		AssertOK().
		AssertInertia("Posts/Show").
		AssertProp("post.title", "朝型の一日").
		AssertProp("likedPostIds", []int64{}).
		AssertTitle("朝型の一日 | とある一日").
		AssertMeta("og:type", "article").
		AssertMeta("og:image", fmt.Sprintf("http://example.com/posts/%d/og.png", post.ID)).
		AssertMeta("twitter:card", "summary_large_image")
}

// 投稿以外のページは共通の共有画像（public/og.png）を指す。
func TestOtherPagesShareTheSiteImage(t *testing.T) {
	client := tests.New(t)

	for _, page := range []string{"/", "/posts", "/posts/create"} {
		client.Get(page).
			AssertMeta("og:image", "http://example.com/og.png").
			AssertMeta("twitter:card", "summary_large_image")
	}
}

// 存在しない投稿の詳細ページと共有画像は404になる。
func TestAMissingPostIsNotFound(t *testing.T) {
	client := tests.New(t)

	client.Get("/posts/999").AssertNotFound()
	client.Get("/posts/999/og.png").AssertNotFound()
}

// 共有画像は1200×630のPNGで長くキャッシュさせる。
func TestAPostHasAShareImage(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)

	response := client.Get(fmt.Sprintf("/posts/%d/og.png", post.ID)).
		AssertOK().
		AssertHeader("Content-Type", "image/png").
		AssertHeaderContains("Cache-Control", "immutable")

	img, err := png.Decode(strings.NewReader(response.Body))
	if err != nil {
		t.Fatalf("the share image isn't a PNG: %v", err)
	}
	if size := img.Bounds().Size(); size.X != 1200 || size.Y != 630 {
		t.Errorf("the share image is %v, want 1200x630", size)
	}
}

// 共有画像は一度だけ描いて保存し2回目からは保存したものを返す。
func TestAShareImageIsDrawnOnceAndThenReused(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/og.png", post.ID)

	client.Get(url).AssertOK()

	disk := client.Disk("local")
	var saved []string
	for path, err := range disk.Files(client.Context(), "share-images") {
		if err != nil {
			t.Fatal(err)
		}
		saved = append(saved, path)
	}
	if len(saved) != 1 {
		t.Fatalf("saved share images = %v, want exactly one", saved)
	}

	// 保存したファイルを差し替えると2回目はそれがそのまま返る（描き直していない）。
	if err := disk.Put(client.Context(), saved[0], []byte("saved")); err != nil {
		t.Fatal(err)
	}
	if body := client.Get(url).AssertOK().Body; body != "saved" {
		t.Errorf("the second request drew the image again instead of reusing the saved one")
	}
}

// 文字数は絵文字も1文字として数え全角スペースだけの入力は空とみなす。
func TestTextLimitsCountCharactersSoEmojiCountAsOne(t *testing.T) {
	client := tests.New(t)

	tooLong := validPost()
	tooLong["title"] = strings.Repeat("あ", 31)
	client.PostJSON("/posts", tooLong).AssertInvalid("title")

	blank := validPost()
	blank["nickname"] = "　　"
	client.PostJSON("/posts", blank).AssertInvalid("nickname")

	emoji := validPost()
	emoji["title"] = strings.Repeat("☀", 30)
	emoji["nickname"] = strings.Repeat("😀", 30)
	client.PostJSON("/posts", emoji).AssertRedirectContains("/posts/")
	client.AssertDatabaseHas("posts", db.Values{"nickname": strings.Repeat("😀", 30)})
}

// 前の予定の終わりと次の予定の始まりが同じ時刻なら重なりにならない。
func TestItemsThatTouchEndToStartCanBePosted(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["items"] = []map[string]any{
		{"name": "朝ごはん", "color": "#d9a07a", "start_minute": 7 * 60, "duration_minutes": 60},
		{"name": "散歩", "color": "#a9bf94", "start_minute": 8 * 60, "duration_minutes": 60},
	}

	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")

	client.AssertDatabaseCount("schedule_items", 2)
}

// 予定は送った順ではなく朝4時からの時刻順で保存・表示される。
func TestItemsAreSavedInOrderFromFourAM(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["items"] = []map[string]any{
		{"name": "夜ふかし", "color": "#93a9c9", "start_minute": 60, "duration_minutes": 60},
		{"name": "仕事", "color": "#d9a07a", "start_minute": 9 * 60, "duration_minutes": 8 * 60},
		{"name": "早起き", "color": "#a9bf94", "start_minute": 4 * 60, "duration_minutes": 60},
		{"name": "読書", "color": "#b3a3c4", "start_minute": 20 * 60, "duration_minutes": 60},
	}

	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")

	client.AssertDatabaseHas("schedule_items", db.Values{"name": "早起き", "position": 0})
	client.AssertDatabaseHas("schedule_items", db.Values{"name": "仕事", "position": 1})
	client.AssertDatabaseHas("schedule_items", db.Values{"name": "読書", "position": 2})
	client.AssertDatabaseHas("schedule_items", db.Values{"name": "夜ふかし", "position": 3})

	id := client.Get("/posts").Prop[int64]("posts.data.0.id")
	client.Get("/posts").AssertProp("posts.data.0.schedule_items.0.name", "早起き")
	client.Get(fmt.Sprintf("/posts/%d", id)).
		AssertProp("post.schedule_items.0.name", "早起き").
		AssertProp("post.schedule_items.3.name", "夜ふかし")
}

// 投稿すると作った投稿の詳細ページへ移り「投稿しました！」が出る。
func TestPostingOpensTheNewPostWithAToast(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/posts", validPost()).
		AssertInertia("Posts/Show").
		AssertProp("post.title", "最高の休日").
		AssertFlash("toast", "投稿しました！")

	id := client.Get("/posts").Prop[int64]("posts.data.0.id")
	client.PostJSON("/posts", validPost()).AssertRedirect(fmt.Sprintf("/posts/%d", id+1))
}

// 投稿が1件もなくてもトップが開ける。
func TestTheTopPageRendersWithNoPosts(t *testing.T) {
	client := tests.New(t)

	client.Get("/").
		AssertOK().
		AssertInertia("Home").
		AssertProp("posts", []any{})
}

// 知らない並び順が指定されたら新着順にする。
func TestTheListFallsBackToNewestForAnUnknownSort(t *testing.T) {
	client := tests.New(t)
	client.Create(factories.Post, func(p *models.Post) { p.Title = "古い一日" })
	client.Create(factories.Post, func(p *models.Post) { p.Title = "新しい一日" })

	client.Get("/posts?sort=whatever").
		AssertOK().
		AssertProp("sort", "latest").
		AssertProp("posts.data.0.title", "新しい一日")
}

// 人気順で見ているときは次のページへのリンクにも並び順が付く。
func TestThePopularSortCarriesOverToPageLinks(t *testing.T) {
	client := tests.New(t)
	for range 7 {
		client.Create(factories.Post)
	}

	client.Get("/posts?sort=popular").
		AssertProp("posts.next_page_url", "http://example.com/posts?sort=popular&page=2")

	client.Get("/posts").
		AssertProp("posts.next_page_url", "http://example.com/posts?page=2")
}

// 最後より後ろのページを開いてもエラーではなく0件になる。
func TestAPagePastTheEndIsEmpty(t *testing.T) {
	client := tests.New(t)
	client.Create(factories.Post)

	client.Get("/posts?page=5").
		AssertOK().
		AssertProp("posts.current_page", 5).
		AssertProp("posts.data", []any{})
}

// OGPの説明文にニックネーム・ひとこと・予定名が入る。
func TestThePostDescriptionListsItsItemsAndComment(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")
	withComment := validPost()
	withComment["nickname"] = "そら"
	withComment["comment"] = "朝はゆっくり。"
	client.PostJSON("/posts", withComment).AssertRedirectContains("/posts/")

	ids := client.Get("/posts").Prop[[]struct {
		ID int64 `json:"id"`
	}]("posts.data")

	client.Get(fmt.Sprintf("/posts/%d", ids[1].ID)).
		AssertMeta("og:description", "くまさんのとある一日。朝食・睡眠")
	client.Get(fmt.Sprintf("/posts/%d", ids[0].ID)).
		AssertMeta("og:description", "そらさんのとある一日「朝はゆっくり。」朝食・睡眠")
}

// 長いタイトルや予定の多い投稿でも共有画像が描ける。
func TestShareImagesRenderForBusyAndLongPosts(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["title"] = strings.Repeat("長", 30)
	post["comment"] = strings.Repeat("ひとこと", 35)
	items := make([]map[string]any, 12)
	for i := range items {
		items[i] = map[string]any{"name": strings.Repeat("予", 30), "color": "#93a9c9", "start_minute": i * 60, "duration_minutes": 45}
	}
	post["items"] = items
	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")
	id := client.Get("/posts").Prop[int64]("posts.data.0.id")

	response := client.Get(fmt.Sprintf("/posts/%d/og.png", id)).
		AssertOK().
		AssertHeader("Content-Type", "image/png")

	img, err := png.Decode(strings.NewReader(response.Body))
	if err != nil {
		t.Fatalf("the share image isn't a PNG: %v", err)
	}
	if size := img.Bounds().Size(); size.X != 1200 || size.Y != 630 {
		t.Errorf("the share image is %v, want 1200x630", size)
	}
}

// 存在しないURLではサイトの見た目のエラーページを404で出す。
func TestAnUnknownURLRendersTheErrorPage(t *testing.T) {
	client := tests.New(t)

	client.Get("/no-such-page").
		AssertNotFound().
		AssertInertia("Error").
		AssertProp("error.status", 404).
		AssertTitle("ページが見つかりません | とある一日")
}

// ページごとのタブのタイトル。
func TestEachPageHasItsOwnTitle(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertTitle("とある一日")
	client.Get("/posts").AssertTitle("みんなの一日 | とある一日")
	client.Get("/posts/create").AssertTitle("とある一日をつくる")
}

// 投稿はIPごとに1分5回までで、ほかのIPや時間がたったあとは投稿できる。
func TestPostingIsLimitedPerMinute(t *testing.T) {
	client := tests.New(t)

	for range routes.PostsPerMinute {
		client.PostJSON("/posts", validPost()).AssertRedirectContains("/posts/")
	}
	client.PostJSON("/posts", validPost()).AssertTooManyRequests()
	client.AssertDatabaseCount("posts", routes.PostsPerMinute)

	// ほかの人（別のIP）は投稿できる。
	client.WithIP("203.0.113.7").PostJSON("/posts", validPost()).AssertRedirectContains("/posts/")

	client.Travel(2 * time.Minute)
	client.PostJSON("/posts", validPost()).AssertRedirectContains("/posts/")
}

// フォームを通さずに範囲外の予定を書き込んでもDBの制約ではじく。
func TestTheDatabaseRejectsScheduleItemsOutOfRange(t *testing.T) {
	cases := map[string]db.Values{
		"a start of 24:00":       {"start_minute": 24 * 60},
		"a negative start":       {"start_minute": -15},
		"a zero-length item":     {"duration_minutes": 0},
		"an item over 24 hours":  {"duration_minutes": 24*60 + 1},
		"a color that isn't hex": {"color": "red"},
	}

	for name, broken := range cases {
		t.Run(name, func(t *testing.T) {
			client := tests.New(t)
			post := client.Create(factories.Post)
			row := db.Values{
				"post_id": post.ID, "position": 99, "name": "壊れた予定", "color": "#d9a07a",
				"start_minute": 0, "duration_minutes": 60,
			}
			maps.Copy(row, broken)

			err := db.Table("schedule_items").Insert(client.Context(), row)
			if db.FailureOf(err) != db.CheckViolation {
				t.Errorf("inserting %v: err = %v, want a check violation", broken, err)
			}
		})
	}
}

// ひとことの改行は残し、続いた改行や空行は1つにまとめて保存する。説明文では改行を空白にする。
func TestCommentLineBreaksAreKeptButCollapsed(t *testing.T) {
	client := tests.New(t)
	post := validPost()
	post["comment"] = "朝はゆっくり。\r\n\r\n\n　\n夜は早めに。\n"
	client.PostJSON("/posts", post).AssertRedirectContains("/posts/")

	client.AssertDatabaseHas("posts", db.Values{"comment": "朝はゆっくり。\n夜は早めに。"})
	id := client.Get("/posts").Prop[int64]("posts.data.0.id")
	client.Get(fmt.Sprintf("/posts/%d", id)).
		AssertMeta("og:description", "くまさんのとある一日「朝はゆっくり。 夜は早めに。」朝食・睡眠")
}
