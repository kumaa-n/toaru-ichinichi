package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/db"

	"app/database/factories"
	"app/tests"
)

// 同じブラウザで2回いいねしても1件としか数えない。
func TestABrowserCanLikeAPostOnlyOnce(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/like", post.ID)

	client.From("/").Post(url, nil).AssertRedirect("/")
	client.From("/").Post(url, nil).AssertRedirect("/")

	client.AssertDatabaseCount("likes", 1)

	client.Get("/").
		AssertProp("posts.0.likes_count", 1).
		AssertProp("likedPostIds", []int64{post.ID})
}

// 別のブラウザからは同じ投稿にもう1件いいねできる。
func TestAnotherBrowserCanAlsoLikeThePost(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/like", post.ID)

	client.Post(url, nil)
	other := client.NewBrowser()
	other.Post(url, nil)

	client.AssertDatabaseCount("likes", 2)
	other.Get("/").AssertProp("likedPostIds", []int64{post.ID})
}

// いいねした投稿はもう一度押すと取り消せる。
func TestABrowserCanTakeBackItsLike(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/like", post.ID)

	client.Post(url, nil)
	client.From("/").Delete(url).AssertRedirect("/")

	client.AssertDatabaseMissing("likes", db.Values{"post_id": post.ID})
	client.Get("/").AssertProp("likedPostIds", []int64{})
}

// 存在しない投稿へのいいねは404になる。
func TestLikingAMissingPostIsNotFound(t *testing.T) {
	client := tests.New(t)

	client.Post("/posts/999999/like", nil).AssertNotFound()
}

// 詳細ページにいいねの数と自分がいいね済みかが渡る。
func TestTheDetailPageShowsTheLikeCount(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/like", post.ID)

	client.Post(url, nil)
	client.NewBrowser().Post(url, nil)

	client.Get(fmt.Sprintf("/posts/%d", post.ID)).
		AssertProp("post.likes_count", 2).
		AssertProp("likedPostIds", []int64{post.ID})
}

// いいねしていないブラウザが取り消してもほかの人のいいねは消えない。
func TestTakingBackALikeThatWasNeverGivenChangesNothing(t *testing.T) {
	client := tests.New(t)
	post := client.Create(factories.Post)
	url := fmt.Sprintf("/posts/%d/like", post.ID)
	client.NewBrowser().Post(url, nil)

	client.From("/").Delete(url).AssertRedirect("/")

	client.AssertDatabaseCount("likes", 1)
}
