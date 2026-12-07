package bootstrap

import (
	"net/http"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/mysql"
	"go.laravel.com/head"
	"go.laravel.com/inertia"

	"app/actions"
	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				ErrorPage: "Error",
			})
		},
		Views: resources.Views,
		Head: head.Config{
			Defaults: head.Head{
				TitleTemplate: "%s | とある一日",
				Description:   "一日を円グラフにして共有する場所。",
				Canonical:     head.CurrentURL("page", "sort"),
				Type:          "website",
				SiteName:      "とある一日",
				TwitterCard:   "summary_large_image",
				Images: []head.Image{{
					URL:    "/og.png",
					Alt:    "とある一日。一日の予定を円グラフにした例",
					Width:  actions.PostImageWidth,
					Height: actions.PostImageHeight,
				}},
			},
			Errors: func(status int) head.Head {
				switch status {
				case http.StatusNotFound:
					return head.Head{Title: "ページが見つかりません", Robots: "noindex, follow"}
				case http.StatusTooManyRequests:
					return head.Head{Title: "少しお待ちください", Robots: "noindex, follow"}
				default:
					return head.Head{Title: "エラー", Robots: "noindex, follow"}
				}
			},
		},

		Drivers:    []db.Driver{mysql.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}
