package posts

import (
	"fmt"
	"io"
	"log/slog"
	"net/url"
	"regexp"
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/handlers/likes"
	"app/models"
)

type StorePost struct {
	Nickname string              `json:"nickname"`
	Title    string              `json:"title"`
	Comment  *string             `json:"comment"`
	Items    []StoreScheduleItem `json:"items"`
}

func (f *StorePost) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Nickname,
			rule.Required.Message("ニックネームを入力してください。"),
			rule.Max(30).Message("ニックネームは:max文字以内で入力してください。"),
		),
		rule.Field(&f.Title,
			rule.Required.Message("タイトルを入力してください。"),
			rule.Max(30).Message("タイトルは:max文字以内で入力してください。"),
		),
		rule.Field(&f.Comment,
			rule.Max(140).Message("ひとことは:max文字以内で入力してください。"),
		),
		rule.Field(&f.Items,
			rule.Required.Message("予定を1つ以上追加してください。"),
			rule.Max(48).Message("予定は:max個までです。"),
		),
	)
}

type StoreScheduleItem struct {
	Name            string `json:"name"`
	Color           string `json:"color"`
	StartMinute     int    `json:"start_minute"`
	DurationMinutes int    `json:"duration_minutes"`
}

func (i *StoreScheduleItem) Rules() validation.Rules {
	return validation.For(i,
		rule.Field(&i.Name,
			rule.Required.Message("予定名を入力してください。"),
			rule.Max(30).Message("予定名は:max文字以内で入力してください。"),
		),
		rule.Field(&i.Color,
			rule.Required.Message("色を選んでください。"),
			rule.Regex(`^#[0-9a-fA-F]{6}$`).Message("色の形式が正しくありません。"),
		),
		rule.Field(&i.StartMinute,
			rule.Required.Message("開始時刻を入力してください。"),
			rule.Between(0, actions.MinutesPerDay-1).Message("開始時刻が正しくありません。"),
			rule.MultipleOf(actions.MinuteStep).Message("時刻は15分単位で指定してください。"),
		),
		rule.Field(&i.DurationMinutes,
			rule.Required.Message("終了時刻を入力してください。"),
			rule.Between(actions.MinuteStep, actions.MinutesPerDay).Message("予定は15分以上にしてください。"),
			rule.MultipleOf(actions.MinuteStep).Message("時刻は15分単位で指定してください。"),
		),
	)
}

type PostFilters struct {
	Sort string `json:"sort"`
}

const (
	SortPopular = "popular"
	HomeCount   = 3
	PerPage     = 6
)

func withSchedule() *model.Builder[models.Post] {
	return model.Query[models.Post]().
		WithQuery("schedule_items", func(q *model.Builder[models.ScheduleItem]) *model.Builder[models.ScheduleItem] {
			return q.OrderBy("position")
		}).
		WithCount("likes")
}

func Home(r *web.Request) *web.Response {
	posts, err := withSchedule().Latest("created_at").OrderByDesc("id").Limit(HomeCount).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	liked, err := likes.LikedPostIDs(r, posts)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Home", inertia.Props{
		"posts":        posts,
		"likedPostIds": liked,
	})
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[PostFilters]()
	if err != nil {
		return web.Fail(err)
	}

	sort := "latest"
	query := withSchedule()
	links := url.Values{}
	if filters.Sort == SortPopular {
		sort = SortPopular
		query = query.OrderByCountDesc("likes")
		links.Set("sort", SortPopular)
	}

	posts, err := query.Latest("created_at").OrderByDesc("id").Paginate(r, r.Page(PerPage))
	if err != nil {
		return web.Fail(err)
	}

	liked, err := likes.LikedPostIDs(r, posts.Items())
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Posts/Index", inertia.Props{
		"posts":        posts.Appends(links).OnEachSide(1),
		"likedPostIds": liked,
		"sort":         sort,
	})
}

func Show(r *web.Request) *web.Response {
	post, err := withSchedule().FromRoute(r, "post")
	if err != nil {
		return web.Fail(err)
	}

	liked, err := likes.LikedPostIDs(r, []models.Post{post})
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{
		Title:       post.Title,
		Description: describe(post),
		Type:        "article",
		Images: []head.Image{{
			URL:    fmt.Sprintf("/posts/%d/og.png", post.ID),
			Alt:    fmt.Sprintf("%sさんのとある一日「%s」の円グラフ", post.Nickname, post.Title),
			Width:  actions.PostImageWidth,
			Height: actions.PostImageHeight,
		}},
	})

	return inertia.Render("Posts/Show", inertia.Props{
		"post":         post,
		"likedPostIds": liked,
	})
}

func Image(r *web.Request) *web.Response {
	post, err := withSchedule().FromRoute(r, "post")
	if err != nil {
		return web.Fail(err)
	}

	png, err := actions.PostImage(r, post)
	if err != nil {
		return web.Fail(err)
	}

	return web.Stream(func(w io.Writer) error {
		_, err := w.Write(png)
		return err
	}).
		WithHeader("Content-Type", "image/png").
		WithHeader("Cache-Control", "public, max-age=31536000, immutable")
}

// 改行は残すが、空行が続いて縦に間延びしないよう連続した改行は1つにまとめる。
var blankLines = regexp.MustCompile(`\n(?:[ \t\x{3000}]*\n)+`)

func tidyComment(comment *string) *string {
	if comment == nil {
		return nil
	}
	text := strings.ReplaceAll(strings.ReplaceAll(*comment, "\r\n", "\n"), "\r", "\n")
	text = strings.TrimSpace(blankLines.ReplaceAllString(text, "\n"))
	if text == "" {
		return nil
	}

	return &text
}

func describe(post models.Post) string {
	names := make([]string, 0, 4)
	for i, item := range post.ScheduleItems {
		if i == 4 {
			names = append(names, "…")
			break
		}
		names = append(names, item.Name)
	}

	text := fmt.Sprintf("%sさんのとある一日。%s", post.Nickname, strings.Join(names, "・"))
	if post.Comment != nil && *post.Comment != "" {
		comment := strings.ReplaceAll(*post.Comment, "\n", " ")
		text = fmt.Sprintf("%sさんのとある一日「%s」%s", post.Nickname, comment, strings.Join(names, "・"))
	}

	return text
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("Posts/Create", nil)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StorePost]()
	if err != nil {
		return web.Fail(err)
	}

	items := make([]models.ScheduleItem, len(form.Items))
	for i, item := range form.Items {
		items[i] = models.ScheduleItem{
			Name:            item.Name,
			Color:           item.Color,
			StartMinute:     item.StartMinute,
			DurationMinutes: item.DurationMinutes,
		}
	}

	if i, overlaps := actions.FirstOverlap(items); overlaps {
		return web.Invalid(fmt.Sprintf("items.%d.start_minute", i), "ほかの予定と時間が重なっています。")
	}

	post := models.Post{Nickname: form.Nickname, Title: form.Title, Comment: tidyComment(form.Comment)}

	if err := actions.CreatePost(r, &post, items); err != nil {
		slog.ErrorContext(r, "Couldn't save a post.", "error", err)
		// エラーページではなく入力内容を残したままフォームに戻す。
		return web.Invalid("form", "送信できませんでした。時間をおいてもう一度お試しください。")
	}

	inertia.Flash(r, "toast", "投稿しました！")

	return web.RedirectRoute("posts.show", "post", post.ID)
}
