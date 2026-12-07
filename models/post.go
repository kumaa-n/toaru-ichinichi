package models

import "time"

type Post struct {
	ID        int64     `json:"id"`
	Nickname  string    `json:"nickname"`
	Title     string    `json:"title"`
	Comment   *string   `json:"comment"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	ScheduleItems []ScheduleItem `json:"schedule_items,omitzero" model:"has_many"`
	Likes         []Like         `json:"likes,omitzero" model:"has_many"`
	LikesCount    *int           `json:"likes_count,omitzero" model:"count"`
}

type ScheduleItem struct {
	ID              int64     `json:"id"`
	PostID          int64     `json:"post_id"`
	Position        int       `json:"position"`
	Name            string    `json:"name"`
	Color           string    `json:"color"`
	StartMinute     int       `json:"start_minute"`
	DurationMinutes int       `json:"duration_minutes"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type Like struct {
	ID        int64     `json:"id"`
	PostID    int64     `json:"post_id"`
	Liker     string    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
