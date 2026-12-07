package routes

import (
	"net/http"

	"go.laravel.com/config"
	"go.laravel.com/head"
	"go.laravel.com/middleware"
	"go.laravel.com/rate"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/likes"
	"app/handlers/posts"
)

// ログインなしなので連投をIPごとの回数で抑える。入力エラーで送り直した分も数える。
const (
	PostsPerMinute = 5
	PostsPerHour   = 30
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", posts.Home).Name("home")

	route.Get("/posts", posts.Index).Name("posts.index").WithHead(head.Head{Title: "みんなの一日"})

	// 投稿フォームのページ名はアプリ名を含むので「| とある一日」を付けない。
	route.Get("/posts/create", posts.Create).Name("posts.create").
		WithHead(head.Head{Title: "とある一日をつくる", TitleTemplate: "%s"})

	route.Post("/posts", posts.Store).Name("posts.store").
		Middleware(middleware.ThrottlePerMinute(PostsPerMinute).WithLimits(rate.PerHour(PostsPerHour)).WithBucket("posts"))

	route.Get("/posts/{post}", posts.Show).Name("posts.show")
	route.Get("/posts/{post}/og.png", posts.Image).Name("posts.image")

	route.Post("/posts/{post}/like", likes.Store).Name("likes.store")
	route.Delete("/posts/{post}/like", likes.Destroy).Name("likes.destroy")

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
