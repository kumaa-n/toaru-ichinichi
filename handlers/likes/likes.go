package likes

import (
	"crypto/rand"

	"go.laravel.com/cookie"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

const likerCookie = "liker"

func Store(r *web.Request) *web.Response {
	post, err := model.FromRoute[models.Post](r, "post")
	if err != nil {
		return web.Fail(err)
	}

	liker, isNew := likerOf(r)

	_, _, err = model.FirstOrCreate[models.Like](r, db.Values{"post_id": post.ID, "liker": liker}, nil)
	if err != nil {
		return web.Fail(err)
	}

	response := web.Back()
	if isNew {
		response = response.WithCookie(cookie.Forever(likerCookie, liker))
	}

	return response
}

func Destroy(r *web.Request) *web.Response {
	post, err := model.FromRoute[models.Post](r, "post")
	if err != nil {
		return web.Fail(err)
	}

	liker, isNew := likerOf(r)
	if isNew {
		return web.Back()
	}

	_, err = model.Query[models.Like]().
		WhereEq("post_id", post.ID).
		WhereEq("liker", liker).
		Delete(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.Back()
}

func LikedPostIDs(r *web.Request, posts []models.Post) ([]int64, error) {
	liker, isNew := likerOf(r)
	if isNew || len(posts) == 0 {
		return []int64{}, nil
	}

	ids := make([]int64, len(posts))
	for i, post := range posts {
		ids[i] = post.ID
	}

	return model.Query[models.Like]().
		WhereEq("liker", liker).
		WhereIn("post_id", ids).
		Pluck[int64](r, "post_id")
}

// ログインがないので暗号化Cookieのトークンでブラウザを見分ける。2つ目の戻り値は新しく発行したときにtrue。
func likerOf(r *web.Request) (string, bool) {
	if c, err := r.Cookie(likerCookie); err == nil && c.Value != "" {
		return c.Value, false
	}

	return rand.Text(), true
}
