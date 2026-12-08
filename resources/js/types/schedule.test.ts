import { describe, expect, test } from 'vite-plus/test';

import {
    type Block,
    charCount,
    endCells,
    firstFreeStart,
    formatDuration,
    formatHours,
    formatEnd,
    formatMinute,
    freeMinutesFrom,
    minutesIntoDay,
    overlapsOf,
    startCells,
} from './schedule';

const at = (start: number, hours: number): Block => ({ start: start * 60, duration: hours * 60 });

// 0時からの分を「07:05」の形にする。24時以降やマイナスは一日の中に折り返す。
describe('formatMinute', () => {
    test.each([
        [0, '00:00'],
        [7 * 60 + 5, '07:05'],
        [23 * 60 + 45, '23:45'],
        [24 * 60, '00:00'],
        [25 * 60 + 30, '01:30'],
        [-15, '23:45'],
    ])('%i minutes is %s', (minute, text) => {
        expect(formatMinute(minute)).toBe(text);
    });
});

// 予定の長さを「1時間30分」のように書く。
describe('formatDuration', () => {
    test.each([
        [15, '15分'],
        [60, '1時間'],
        [90, '1時間30分'],
        [24 * 60, '24時間'],
    ])('%i minutes is %s', (minutes, text) => {
        expect(formatDuration(minutes)).toBe(text);
    });
});

// 予定の合計を「1.5h」のように書く（グラフの中央の表示）。
describe('formatHours', () => {
    test.each([
        [0, '0h'],
        [15, '0.3h'],
        [90, '1.5h'],
        [24 * 60, '24h'],
    ])('%i minutes is %s', (minutes, text) => {
        expect(formatHours(minutes)).toBe(text);
    });
});

// 予定の終わりの時刻。24時間ちょうどの予定は「24:00」や「翌07:00」になる。
describe('formatEnd', () => {
    test.each([
        [7 * 60, 60, '08:00'],
        [23 * 60, 9 * 60, '08:00'],
        [0, 24 * 60, '24:00'],
        [7 * 60, 24 * 60, '翌07:00'],
    ])('an item from %i for %i minutes ends at %s', (start, duration, end) => {
        expect(formatEnd(start, duration)).toBe(end);
    });
});

// 朝4時を0として何分たったかを数え深夜の予定が一覧の最後に来るようにする。
describe('minutesIntoDay', () => {
    test.each([
        [4 * 60, 0],
        [7 * 60, 3 * 60],
        [23 * 60, 19 * 60],
        [0, 20 * 60],
        [3 * 60 + 45, 23 * 60 + 45],
    ])('%i minutes past midnight is %i minutes into the day', (minute, into) => {
        expect(minutesIntoDay(minute)).toBe(into);
    });

    test('orders a day from 4:00, so late-night items come last', () => {
        const starts = [0, 23 * 60, 7 * 60, 2 * 60, 4 * 60];
        expect([...starts].sort((a, b) => minutesIntoDay(a) - minutesIntoDay(b))).toEqual([
            4 * 60,
            7 * 60,
            23 * 60,
            0,
            2 * 60,
        ]);
    });
});

// その時刻から次の予定まで何分空いているか（終了時刻の選択肢の上限）。
describe('freeMinutesFrom', () => {
    test('runs up to the next block', () => {
        expect(freeMinutesFrom([at(7, 1), at(12, 1)], -1, 8 * 60)).toBe(4 * 60);
    });

    test('wraps past midnight', () => {
        expect(freeMinutesFrom([at(7, 1)], -1, 22 * 60)).toBe(9 * 60);
    });

    test('is the whole day when nothing else is planned', () => {
        expect(freeMinutesFrom([at(7, 1)], 0, 7 * 60)).toBe(24 * 60);
    });

    test('is zero when the start is taken', () => {
        expect(freeMinutesFrom([at(7, 1)], -1, 7 * 60)).toBe(0);
    });
});

// 予定を追加するときの開始時刻。指定した時刻以降で最初に空いている時刻を探す。
// 時刻を選ぶマス目。分は、ほかの予定が使っている時間帯だけ選べない。
describe('startCells', () => {
    const cells = startCells([at(7, 1), at(9, 1)], 0);
    const minutes = (hour: number) => cells.find((cell) => cell.hour === hour)!.minutes;

    test('0時から並ぶ', () => {
        expect(cells.map((cell) => cell.hour)).toEqual(Array.from({ length: 24 }, (_, hour) => hour));
    });

    test('値は0時からの分', () => {
        expect(minutes(7).map((m) => m.value)).toEqual([420, 435, 450, 465]);
    });

    test('ほかの予定の時間帯は選べず自分の時間帯は選べる', () => {
        expect(minutes(9).every((m) => m.disabled)).toBe(true);
        expect(minutes(7).some((m) => m.disabled)).toBe(false);
        expect(minutes(10).some((m) => m.disabled)).toBe(false);
    });

    test('0時をまたぐ予定の時間帯も選べない', () => {
        const night = startCells([at(12, 1), at(23, 8)], 0);
        const hourOf = (hour: number) => night.find((cell) => cell.hour === hour)!.minutes;
        expect(hourOf(23).every((m) => m.disabled)).toBe(true);
        expect(hourOf(3).every((m) => m.disabled)).toBe(true);
        expect(hourOf(7).some((m) => m.disabled)).toBe(false);
    });
});

// 終了時刻のマス目。値は長さで、次の予定までの空きを超える長さは選べない。
describe('endCells', () => {
    const cells = endCells([at(7, 1), at(9, 1)], 0);
    const minutes = (hour: number) => cells.find((cell) => cell.hour === hour)!.minutes;

    test('開始時刻の時から翌日の同じ時まで並び0時を過ぎたら翌日になる', () => {
        expect(cells[0]).toMatchObject({ hour: 7, nextDay: false });
        expect(cells[16]).toMatchObject({ hour: 23, nextDay: false });
        expect(cells[17]).toMatchObject({ hour: 0, nextDay: true });
        expect(cells[24]).toMatchObject({ hour: 7, nextDay: true });
        expect(cells).toHaveLength(25);
    });

    test('次の予定の開始までは選べる', () => {
        expect(minutes(7).map((m) => [m.value, m.disabled])).toEqual([
            [0, true],
            [15, false],
            [30, false],
            [45, false],
        ]);
        expect(minutes(9).map((m) => [m.value, m.disabled])).toEqual([
            [120, false],
            [135, true],
            [150, true],
            [165, true],
        ]);
        expect(minutes(0)[0]).toEqual({ minute: 0, value: 1020, disabled: true });
    });

    test('開始時刻と同じ時は開始より後だけ、翌日の同じ時は24時間までだけ選べる', () => {
        const half = endCells([{ start: 7 * 60 + 30, duration: 60 }], 0);
        expect(half[0].minutes.map((m) => [m.value, m.disabled])).toEqual([
            [-30, true],
            [-15, true],
            [0, true],
            [15, false],
        ]);
        expect(half[24].minutes.map((m) => [m.value, m.disabled])).toEqual([
            [1410, false],
            [1425, false],
            [1440, false],
            [1455, true],
        ]);
    });

    test('空きを超えていても今の長さは選べる', () => {
        const overlapping = endCells([{ start: 7 * 60, duration: 180 }, at(9, 1)], 0);
        expect(overlapping[3].minutes[0]).toEqual({ minute: 0, value: 180, disabled: false });
    });
});

describe('firstFreeStart', () => {
    test('is the given time when it is free', () => {
        expect(firstFreeStart([at(7, 1)], 9 * 60)).toBe(9 * 60);
    });

    test('skips past taken time', () => {
        expect(firstFreeStart([at(7, 1), at(8, 1)], 7 * 60)).toBe(9 * 60);
    });

    test('wraps past midnight', () => {
        expect(firstFreeStart([at(22, 2)], 22 * 60)).toBe(0);
    });

    test('is null when the day is full', () => {
        expect(firstFreeStart([at(0, 24)], 0)).toBeNull();
    });
});

// 時間が重なっている予定を見つける。ちょうど接するだけなら重ならない。
describe('overlapsOf', () => {
    test('finds none for blocks that only touch', () => {
        expect(overlapsOf([at(7, 1), at(8, 1)])).toEqual([[], []]);
    });

    test('lists the blocks each block overlaps', () => {
        expect(overlapsOf([at(7, 2), at(8, 1), at(12, 1)])).toEqual([[1], [0], []]);
    });

    test('sees overlaps across midnight', () => {
        expect(overlapsOf([at(23, 8), at(6, 1)])).toEqual([[1], [0]]);
    });
});

// サーバーと同じく絵文字も1文字として文字数を数える。
describe('charCount', () => {
    test.each([
        ['', 0],
        ['abc', 3],
        ['最高の休日', 5],
        ['😀', 1],
        ['😀😀', 2],
        ['👨‍👩‍👧', 5],
    ])('%j has %i characters', (text, count) => {
        expect(charCount(text)).toBe(count);
    });
});
