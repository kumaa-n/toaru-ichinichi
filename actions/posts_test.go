package actions_test

import (
	"testing"

	"app/actions"
	"app/models"
)

func at(start, hours float64) models.ScheduleItem {
	return models.ScheduleItem{StartMinute: int(start * 60), DurationMinutes: int(hours * 60)}
}

// 朝4時を0として何分たったかを数える。4時より前は前日の続きになる。
func TestMinutesIntoDay(t *testing.T) {
	cases := []struct{ minute, want int }{
		{4 * 60, 0},
		{7 * 60, 3 * 60},
		{23 * 60, 19 * 60},
		{0, 20 * 60},
		{3*60 + 45, 23*60 + 45},
	}

	for _, c := range cases {
		if got := actions.MinutesIntoDay(c.minute); got != c.want {
			t.Errorf("MinutesIntoDay(%d) = %d, want %d", c.minute, got, c.want)
		}
	}
}

// 予定の重なりを日付をまたぐ場合も含めて見つける。ちょうど接するだけなら重ならない。
func TestFirstOverlap(t *testing.T) {
	cases := []struct {
		name     string
		items    []models.ScheduleItem
		index    int
		overlaps bool
	}{
		{"no items", nil, 0, false},
		{"one item", []models.ScheduleItem{at(8, 1)}, 0, false},
		{"items that touch end to start", []models.ScheduleItem{at(7, 1), at(8, 1)}, 0, false},
		{"items that share 15 minutes", []models.ScheduleItem{at(7, 1), at(7.75, 1)}, 1, true},
		{"an item inside another", []models.ScheduleItem{at(9, 8), at(12, 1)}, 1, true},
		{"overlap across midnight", []models.ScheduleItem{at(23, 8), at(6, 1)}, 1, true},
		{"touching across midnight", []models.ScheduleItem{at(23, 8), at(7, 1)}, 0, false},
		{"an item that ends exactly at midnight", []models.ScheduleItem{at(22, 2), at(0, 1)}, 0, false},
		{"one 24-hour item", []models.ScheduleItem{at(0, 24)}, 0, false},
		{"a 24-hour item and any other", []models.ScheduleItem{at(5, 24), at(12, 0.25)}, 1, true},
		{"the first overlap is the third item", []models.ScheduleItem{at(7, 1), at(9, 1), at(9.5, 1)}, 2, true},
		{"items given out of order", []models.ScheduleItem{at(20, 2), at(8, 1), at(21, 1)}, 2, true},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			index, overlaps := actions.FirstOverlap(c.items)

			if overlaps != c.overlaps || index != c.index {
				t.Errorf("FirstOverlap = (%d, %v), want (%d, %v)", index, overlaps, c.index, c.overlaps)
			}
		})
	}
}
