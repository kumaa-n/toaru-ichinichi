package actions

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"image/color"
	"io/fs"
	"log/slog"
	"math"
	"strings"
	"sync"

	"github.com/fogleman/gg"
	"golang.org/x/image/font"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/font/sfnt"

	"go.laravel.com/storage"

	"app/models"
	"app/resources"
)

const (
	PostImageWidth  = 1200
	PostImageHeight = 630
)

var (
	paper     = color.RGBA{0xf8, 0xf5, 0xef, 0xff}
	paperDeep = color.RGBA{0xef, 0xe9, 0xdf, 0xff}
	surface   = color.RGBA{0xff, 0xfd, 0xf9, 0xff}
	line      = color.RGBA{0xe3, 0xdb, 0xcf, 0xff}
	lineDark  = color.RGBA{0xcf, 0xc4, 0xb5, 0xff}
	ink       = color.RGBA{0x2a, 0x25, 0x21, 0xff}
	inkSoft   = color.RGBA{0x5a, 0x51, 0x4a, 0xff}
	inkMute   = color.RGBA{0x70, 0x66, 0x5d, 0xff}
)

var loadFont = sync.OnceValues(func() (*opentype.Font, error) {
	data, err := resources.Fonts.ReadFile("fonts/ZenMaruGothic-Medium.ttf")
	if err != nil {
		return nil, fmt.Errorf("loading the font: %w", err)
	}

	return opentype.Parse(data)
})

// 描くのは重いので一度描いた画像はディスクに保存して使い回す（投稿は編集できない）。
// ファイル名に作成日時を入れるのは、DBを作り直してIDが再利用されたときに古い画像を返さないため。
func PostImage(ctx context.Context, post models.Post) ([]byte, error) {
	path := fmt.Sprintf("share-images/%d-%d.png", post.ID, post.CreatedAt.UnixMicro())

	png, err := storage.Get(ctx, path)
	if err == nil {
		return png, nil
	}
	if !errors.Is(err, fs.ErrNotExist) {
		slog.WarnContext(ctx, "Couldn't read a saved share image.", "path", path, "error", err)
	}

	png, err = RenderPostImage(post)
	if err != nil {
		return nil, err
	}
	// 保存に失敗しても描いた画像は返す。
	if err := storage.Put(ctx, path, png); err != nil {
		slog.WarnContext(ctx, "Couldn't save a share image.", "path", path, "error", err)
	}

	return png, nil
}

func RenderPostImage(post models.Post) ([]byte, error) {
	f, err := loadFont()
	if err != nil {
		return nil, err
	}

	c := canvas{gg.NewContext(PostImageWidth, PostImageHeight), f, map[float64]font.Face{}}
	c.SetColor(paper)
	c.Clear()

	c.drawChart(905, 315, post.ScheduleItems)
	c.drawText(post)

	var buf bytes.Buffer
	if err := c.EncodePNG(&buf); err != nil {
		return nil, err
	}

	return buf.Bytes(), nil
}

type canvas struct {
	*gg.Context
	font  *opentype.Font
	faces map[float64]font.Face
}

func (c canvas) use(size float64, col color.Color) {
	face, ok := c.faces[size]
	if !ok {
		var err error
		face, err = opentype.NewFace(c.font, &opentype.FaceOptions{Size: size, DPI: 72, Hinting: font.HintingNone})
		if err != nil {
			// フォントは同梱で読み込み済みなので失敗するのはサイズの指定を誤ったときだけ。
			panic(fmt.Sprintf("making a %v pt font face: %v", size, err))
		}
		c.faces[size] = face
	}
	c.SetFontFace(face)
	c.SetColor(col)
}

func (c canvas) drawText(post models.Post) {
	const left, width = 80.0, 500.0

	// 長いタイトルは「…」で省略する前に文字を小さくして3行まで使う。
	title := drawable(c.font, post.Title)
	if title == "" {
		title = "とある一日"
	}
	var lines []string
	var size float64
	for _, try := range []struct {
		size  float64
		lines int
	}{{48, 2}, {40, 3}, {34, 3}} {
		size = try.size
		c.use(size, ink)
		lines = c.wrap(title, width, try.lines)
		if !strings.HasSuffix(lines[len(lines)-1], "…") {
			break
		}
	}
	y := 84 + size
	for _, l := range lines {
		c.DrawString(l, left, y)
		y += size * 1.3
	}

	c.use(24, inkSoft)
	c.DrawString(c.fit("by "+drawable(c.font, post.Nickname), width), left, y-4)

	const shown = 3
	y += 28
	c.SetColor(line)
	c.SetLineWidth(1)
	c.DrawLine(left, y, left+width, y)
	c.Stroke()
	for i, item := range post.ScheduleItems {
		if i == shown {
			break
		}
		row := y + 38

		c.SetHexColor(item.Color)
		c.DrawCircle(left+6, row-8, 6)
		c.Fill()

		c.use(19, inkMute)
		start := item.StartMinute
		c.DrawString(fmt.Sprintf("%s–%s", clock(start), endClock(start, item.DurationMinutes)), left+24, row)

		c.use(22, ink)
		c.DrawString(c.fit(drawable(c.font, item.Name), width-170), left+170, row)

		y = row + 15
		c.SetColor(line)
		c.DrawLine(left, y, left+width, y)
		c.Stroke()
	}
	if extra := len(post.ScheduleItems) - shown; extra > 0 {
		c.use(18, inkMute)
		c.DrawString(fmt.Sprintf("ほか%d件", extra), left, y+32)
	}

	c.use(28, ink)
	c.DrawString("とある一日", left, 578)
}

func (c canvas) drawChart(cx, cy float64, items []models.ScheduleItem) {
	const outer, inner, backdrop = 192.0, 115.0, 262.0
	mid, ring := (outer+inner)/2, outer-inner

	c.SetColor(surface)
	c.DrawCircle(cx, cy, backdrop)
	c.FillPreserve()
	c.SetColor(line)
	c.SetLineWidth(1.5)
	c.Stroke()

	c.SetColor(paperDeep)
	c.SetLineWidth(ring)
	c.DrawCircle(cx, cy, mid)
	c.Stroke()

	for h := range 24 {
		a := angle(h * 60)
		length, col := 9.0, line
		if h%6 == 0 {
			length, col = 15, lineDark
		}
		c.SetColor(col)
		c.SetLineWidth(2)
		c.DrawLine(cx+(outer+10)*math.Cos(a), cy+(outer+10)*math.Sin(a),
			cx+(outer+10+length)*math.Cos(a), cy+(outer+10+length)*math.Sin(a))
		c.Stroke()
	}
	c.use(20, inkMute)
	for _, h := range []int{0, 6, 12, 18} {
		a := angle(h * 60)
		r := outer + 42
		c.DrawStringAnchored(fmt.Sprint(h), cx+r*math.Cos(a), cy+r*math.Sin(a), 0.5, 0.35)
	}

	planned := 0
	for _, item := range items {
		duration := min(item.DurationMinutes, MinutesPerDay)
		planned += duration
		a1, a2 := angle(item.StartMinute), angle(item.StartMinute+duration)

		c.NewSubPath()
		c.DrawArc(cx, cy, outer, a1, a2)
		c.DrawArc(cx, cy, inner, a2, a1)
		c.ClosePath()
		c.SetHexColor(item.Color)
		c.FillPreserve()
		c.SetColor(surface)
		c.SetLineWidth(3)
		c.Stroke()
	}

	c.use(46, ink)
	c.DrawStringAnchored(hours(planned), cx, cy+2, 0.5, 0)
	c.use(18, inkMute)
	c.DrawStringAnchored("の予定", cx, cy+34, 0.5, 0)
}

// 絵文字などフォントにない文字を取り除く。空の四角（豆腐）が描かれないようにするため。
func drawable(f *opentype.Font, text string) string {
	var buf sfnt.Buffer
	return strings.TrimSpace(strings.Map(func(r rune) rune {
		if i, err := f.GlyphIndex(&buf, r); err != nil || i == 0 {
			return -1
		}
		return r
	}, text))
}

// 日本語は単語の間に空白がないので1文字ずつ折り返す。max行に収まらないときは最後の行を「…」で終える。
func (c canvas) wrap(text string, width float64, max int) []string {
	var lines []string
	var current []rune
	for _, r := range text {
		next := string(append(current, r))
		if w, _ := c.MeasureString(next); w > width && len(current) > 0 {
			lines = append(lines, string(current))
			current = []rune{r}
			if len(lines) == max {
				return append(lines[:max-1], c.fit(lines[max-1]+text[len(strings.Join(lines, "")):], width))
			}
			continue
		}
		current = append(current, r)
	}

	return append(lines, string(current))
}

func (c canvas) fit(text string, width float64) string {
	if w, _ := c.MeasureString(text); w <= width {
		return text
	}
	runes := []rune(text)
	for len(runes) > 0 {
		runes = runes[:len(runes)-1]
		if w, _ := c.MeasureString(string(runes) + "…"); w <= width {
			break
		}
	}

	return string(runes) + "…"
}

// 0時を真上にして時計回りに進む。
func angle(minute int) float64 {
	return float64(minute)/MinutesPerDay*2*math.Pi - math.Pi/2
}

// 予定の終わりの時刻。24時間ぴったりの予定は0分に見えないよう、0時始まりなら「24:00」、
// ほかは「翌07:00」と書く（画面側のformatEndと同じ）。
func endClock(start, duration int) string {
	if duration < MinutesPerDay {
		return clock(start + duration)
	}
	if start%MinutesPerDay == 0 {
		return "24:00"
	}
	return "翌" + clock(start)
}

func clock(minute int) string {
	minute %= MinutesPerDay
	return fmt.Sprintf("%02d:%02d", minute/60, minute%60)
}

func hours(minutes int) string {
	if minutes%60 == 0 {
		return fmt.Sprintf("%dh", minutes/60)
	}

	// %.1fは0.5を偶数側に丸める（21.25→21.2）ので、画面のMath.roundと同じく四捨五入してから出す。
	return fmt.Sprintf("%.1fh", math.Round(float64(minutes)/6)/10)
}
