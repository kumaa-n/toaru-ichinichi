package actions

import "testing"

// 共有画像の合計時間は画面のformatHoursと同じ値になる（0.05は切り上げる）。
func TestHours(t *testing.T) {
	cases := []struct {
		minutes int
		want    string
	}{
		{7 * 60, "7h"},
		{90, "1.5h"},
		{15, "0.3h"},
		{21*60 + 15, "21.3h"},
		{22*60 + 45, "22.8h"},
		{24 * 60, "24h"},
	}
	for _, c := range cases {
		if got := hours(c.minutes); got != c.want {
			t.Errorf("hours(%d) = %q, want %q", c.minutes, got, c.want)
		}
	}
}
