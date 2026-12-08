export const MINUTES_PER_DAY = 24 * 60;

export const SCHEDULE_COLORS = [
    '#d9a07a',
    '#e3c77d',
    '#a9bf94',
    '#8fb5b0',
    '#93a9c9',
    '#b3a3c4',
    '#d9a3ae',
    '#c98b7a',
    '#bfae97',
    '#8e9c7a',
];

export interface ScheduleItem {
    id: number;
    name: string;
    color: string;
    start_minute: number;
    duration_minutes: number;
}

export interface Post {
    id: number;
    nickname: string;
    title: string;
    comment: string | null;
    created_at: string;
    schedule_items: ScheduleItem[];
    likes_count: number;
}

export interface ChartSlice {
    name: string;
    color: string;
    start_minute: number;
    duration_minutes: number;
}

export function formatMinute(minute: number): string {
    const m = ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * 予定の終わりの時刻。24時間ぴったりの予定は0分に見えないよう0時始まりなら「24:00」、ほかは「翌07:00」と書く。
 * 日付をまたぐだけの予定（23:00–08:00）には「翌」を付けない。
 */
export function formatEnd(start: number, duration: number): string {
    if (duration < MINUTES_PER_DAY) return formatMinute(start + duration);
    return formatMinute(start) === '00:00' ? '24:00' : `翌${formatMinute(start)}`;
}

export function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}分`;

    return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

export function formatHours(minutes: number): string {
    const hours = Math.round((minutes / 60) * 10) / 10;
    return `${hours}h`;
}

/**
 * 予定を並べるときの一日の区切り（朝4時）。深夜の予定は前日の続きとして後ろに来る。
 * actions/posts.goのDayStartと同じ値にする。
 */
export const DAY_START = 4 * 60;

export function minutesIntoDay(minute: number): number {
    return (((minute - DAY_START) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export const MINUTE_STEP = 15;
const SLOTS_PER_DAY = MINUTES_PER_DAY / MINUTE_STEP;

export interface Block {
    start: number;
    duration: number;
}

function slotsOf(block: Block): number[] {
    const first = Math.floor(block.start / MINUTE_STEP);
    const count = Math.ceil(block.duration / MINUTE_STEP);
    return Array.from({ length: count }, (_, i) => (first + i) % SLOTS_PER_DAY);
}

function takenSlots(blocks: Block[], except: number): boolean[] {
    const taken = Array.from({ length: SLOTS_PER_DAY }, () => false);
    blocks.forEach((block, i) => {
        if (i !== except) slotsOf(block).forEach((slot) => (taken[slot] = true));
    });
    return taken;
}

/** `except`番目のブロック（いま編集している行）は数えない。 */
export function freeMinutesFrom(blocks: Block[], except: number, start: number): number {
    const taken = takenSlots(blocks, except);
    const first = Math.floor(start / MINUTE_STEP);
    let free = 0;
    while (free < SLOTS_PER_DAY && !taken[(first + free) % SLOTS_PER_DAY]) free++;

    return free * MINUTE_STEP;
}

export interface HourCell {
    hour: number;
    nextDay: boolean;
    minutes: { minute: number; value: number; disabled: boolean }[];
}

const QUARTERS = [0, 15, 30, 45];

/** 値は0時からの分。 */
export function startCells(blocks: Block[], index: number): HourCell[] {
    const taken = takenSlots(blocks, index);
    const current = blocks[index].start;
    return Array.from({ length: 24 }, (_, hour) => ({
        hour,
        nextDay: false,
        minutes: QUARTERS.map((minute) => {
            const value = hour * 60 + minute;
            return { minute, value, disabled: value !== current && taken[value / MINUTE_STEP] };
        }),
    }));
}

/** 値は長さ（分）。開始時刻の時から翌日の同じ時まで25個並べる。 */
export function endCells(blocks: Block[], index: number): HourCell[] {
    const { start, duration } = blocks[index];
    const room = freeMinutesFrom(blocks, index, start);
    const startHour = Math.floor(start / 60);
    return Array.from({ length: 25 }, (_, i) => ({
        hour: (startHour + i) % 24,
        nextDay: startHour + i >= 24,
        minutes: QUARTERS.map((minute) => {
            const value = (startHour + i) * 60 + minute - start;
            const outOfDay = value <= 0 || value > MINUTES_PER_DAY;
            return { minute, value, disabled: outOfDay || (value > room && value !== duration) };
        }),
    }));
}

/** 0時をまたいで探す。一日が埋まっていればnull。 */
export function firstFreeStart(blocks: Block[], from: number): number | null {
    const taken = takenSlots(blocks, -1);
    const first = Math.floor(from / MINUTE_STEP);
    for (let i = 0; i < SLOTS_PER_DAY; i++) {
        const slot = (first + i) % SLOTS_PER_DAY;
        if (!taken[slot]) return slot * MINUTE_STEP;
    }

    return null;
}

export function overlapsOf(blocks: Block[]): number[][] {
    const owners: number[][] = Array.from({ length: SLOTS_PER_DAY }, () => []);
    blocks.forEach((block, i) => slotsOf(block).forEach((slot) => owners[slot].push(i)));

    return blocks.map((block, i) => {
        const others = new Set<number>();
        slotsOf(block).forEach((slot) => owners[slot].forEach((j) => j !== i && others.add(j)));
        return [...others].sort((a, b) => a - b);
    });
}

export interface PageLink {
    url: string | null;
    label: string;
    page?: number;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PageLink[];
}

/** 各項目の最大文字数。サーバーの入力チェックと同じ値。 */
export const LIMITS = { title: 30, nickname: 30, comment: 140, itemName: 30 } as const;

/**
 * サーバーやDBと同じくコードポイント単位で文字数を数える。
 * 😀のような絵文字も1文字になる（ブラウザのmaxLengthは2文字と数える）。
 */
export function charCount(text: string): number {
    return text.match(/[\s\S]/gu)?.length ?? 0;
}
