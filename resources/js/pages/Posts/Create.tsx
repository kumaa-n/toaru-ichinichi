import { useForm } from '@inertiajs/react';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';

import BackLink from '@/components/BackLink';
import DayChart from '@/components/DayChart';
import Icon from '@/components/icons';
import { Field, RequiredMark, SectionTitle } from '@/components/post-form/fields';
import ScheduleRow, { type Row } from '@/components/post-form/ScheduleRow';
import SectionHeading from '@/components/SectionHeading';
import AppLayout from '@/layouts/AppLayout';
import { useConfirmLeave } from '@/lib/useConfirmLeave';
import { useKeyboardOpen } from '@/lib/useKeyboardOpen';
import {
    charCount,
    firstFreeStart,
    formatHours,
    freeMinutesFrom,
    LIMITS,
    MINUTES_PER_DAY,
    minutesIntoDay,
    overlapsOf,
    SCHEDULE_COLORS,
} from '@/types/schedule';

interface PostForm {
    nickname: string;
    title: string;
    comment: string;
    rows: Row[];
}

let nextKey = 1;
/** サーバーの入力チェックと同じ値。 */
const MAX_ROWS = 48;

/** 新しい行。最後の行のあとで最初に空いている時刻から始まり空きがあれば1時間にする。 */
function nextRow(rows: Row[]): Row | null {
    const last = rows.at(-1);
    const start = firstFreeStart(rows, last ? last.start + last.duration : 7 * 60);
    if (start === null) return null;

    return {
        key: nextKey++,
        name: '',
        color: SCHEDULE_COLORS[rows.length % SCHEDULE_COLORS.length],
        start,
        duration: Math.min(60, freeMinutesFrom(rows, -1, start)),
    };
}

/** 深夜の予定を足しても先頭に飛ばないよう朝4時（DAY_START）を区切りにして並べる。 */
function byStart(rows: Row[]): Row[] {
    return [...rows].sort((a, b) => minutesIntoDay(a.start) - minutesIntoDay(b.start));
}

export default function Create() {
    // 関数で渡すと最初の行（とそのキー）を描画のたびではなく1回だけ作る。
    const form = useForm<PostForm>(() => ({
        nickname: '',
        title: '',
        comment: '',
        rows: [nextRow([])!],
    }));
    const errors = form.errors as Record<string, string | undefined>;

    // サーバーは予定のエラーを位置（"items.2.name"）で返すが、行は時刻を変えると並び替わる。
    // 送信時にどの位置にどの行があったかを覚えておきエラーが正しい行に出るようにする。
    const [sentKeys, setSentKeys] = useState<number[]>([]);

    // 送信に失敗したら最初のエラー欄へ移動する。スマホでは投稿ボタンが画面下にあり、
    // 上のほうのエラーに気づきにくいため。
    const formRef = useRef<HTMLFormElement>(null);
    const [failedSubmits, setFailedSubmits] = useState(0);
    useEffect(() => {
        if (failedSubmits === 0) return;
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error]');
        first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        first?.focus({ preventScroll: true });
    }, [failedSubmits]);

    // 通信そのものが失敗したとき（サーバーのエラーページ、セッション切れ、通信切れ）のメッセージ。
    // 入力内容は残したまま知らせる。
    const [sendError, setSendError] = useState<string | null>(null);
    const hasErrors = Object.keys(form.errors).length > 0;
    function itemError(row: Row, field: string): string | undefined {
        const position = sentKeys.indexOf(row.key);
        return position === -1 ? undefined : errors[`items.${position}.${field}`];
    }

    // 行を編集したら変えた項目のサーバーのエラーを消す。
    // 古いメッセージ（「予定名を入力してください」など）が残らないようにするため。
    function clearItemErrors(row: Row, fields: string[]) {
        const position = sentKeys.indexOf(row.key);
        if (position === -1) return;
        // useFormの型はフォーム自身のキーしか知らずサーバーの"items.N.field"を受け付けないため。
        form.clearErrors(...fields.map((field) => `items.${position}.${field}` as keyof PostForm));
    }

    const rows = form.data.rows;
    const slices = rows.map((row) => ({
        name: row.name || '（未入力）',
        color: row.color,
        start_minute: row.start,
        duration_minutes: row.duration,
    }));
    const planned = slices.reduce((sum, s) => sum + s.duration_minutes, 0);
    const overlaps = overlapsOf(rows);
    const hasOverlap = overlaps.some((others) => others.length > 0);
    const tooLong =
        charCount(form.data.title) > LIMITS.title ||
        charCount(form.data.nickname) > LIMITS.nickname ||
        charCount(form.data.comment) > LIMITS.comment ||
        rows.some((row) => charCount(row.name) > LIMITS.itemName);
    const canAddRow = rows.length < MAX_ROWS && firstFreeStart(rows, 0) !== null;
    const cannotAddReason = canAddRow
        ? null
        : rows.length >= MAX_ROWS
          ? `予定は${MAX_ROWS}個までです。`
          : '24時間すべて予定で埋まっています。';

    useConfirmLeave(form.isDirty);

    const keyboardOpen = useKeyboardOpen();

    function updateRow(index: number, changes: Partial<Row>) {
        clearItemErrors(
            rows[index],
            Object.keys(changes).map((key) => (key === 'duration' ? 'duration_minutes' : key)),
        );
        form.setData(
            'rows',
            rows.map((row, i) => (i === index ? { ...row, ...changes } : row)),
        );
    }

    // 追加した行や並び替わった行は画面外へ行くことがあるのでそこまで移動して一瞬光らせる。
    const [followed, setFollowed] = useState<{
        key: number;
        focus: string;
    } | null>(null);
    useEffect(() => {
        if (!followed) return;
        const row = formRef.current?.querySelector<HTMLElement>(`[data-row="${followed.key}"]`);
        if (!row) return;
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        row.scrollIntoView({
            block: 'center',
            behavior: reduceMotion ? 'auto' : 'smooth',
        });
        row.querySelector<HTMLElement>(followed.focus)?.focus({ preventScroll: true });
        row.animate([{ backgroundColor: 'var(--color-accent-wash)' }, { backgroundColor: 'var(--color-surface)' }], {
            duration: 1200,
            easing: 'ease-out',
        });
    }, [followed]);

    function addRow() {
        const row = nextRow(rows);
        if (!row) return;
        form.setData('rows', byStart([...rows, row]));
        setFollowed({ key: row.key, focus: 'input[type="text"]' });
    }

    function changeStart(index: number, start: number) {
        const room = freeMinutesFrom(rows, index, start);
        const duration = Math.min(rows[index].duration, room);
        clearItemErrors(rows[index], ['start_minute', 'duration_minutes']);
        const sorted = byStart(rows.map((row, i) => (i === index ? { ...row, start, duration } : row)));
        form.setData('rows', sorted);
        if (sorted[index].key !== rows[index].key) {
            setFollowed({ key: rows[index].key, focus: 'button[aria-label^="開始時刻"]' });
        }
    }

    function removeRow(index: number) {
        clearItemErrors(rows[index], ['name', 'color', 'start_minute', 'duration_minutes']);
        form.setData(
            'rows',
            rows.filter((_, i) => i !== index),
        );
    }

    function handleEnter(event: KeyboardEvent<HTMLFormElement>) {
        const field = event.target;
        if (event.key !== 'Enter' || !(field instanceof HTMLInputElement) || event.nativeEvent.isComposing) return;
        event.preventDefault();
        // 229はSafariで変換を確定したときのEnter。
        if (event.keyCode === 229) return;
        if (field.enterKeyHint === 'next') {
            const fields = [...event.currentTarget.querySelectorAll<HTMLElement>('input[type="text"], textarea')];
            fields[fields.indexOf(field) + 1]?.focus();
        } else {
            field.blur();
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        setSentKeys(form.data.rows.map((row) => row.key));
        setSendError(null);
        form.transform((data) => ({
            nickname: data.nickname,
            title: data.title,
            comment: data.comment,
            items: data.rows.map((row) => ({
                name: row.name,
                color: row.color,
                start_minute: row.start,
                duration_minutes: row.duration,
            })),
        }));
        const failed = (message: string) => {
            // 応答が返ってこなかったので前回の送信で出たエラーはもう当てはまらない。
            form.clearErrors();
            setSendError(message);
            return false;
        };
        form.post('/posts', {
            onError: () => setFailedSubmits((n) => n + 1),
            onHttpException: (response) =>
                failed(
                    response.status === 429
                        ? '短い時間に続けて送信されました。1分ほどおいてもう一度お試しください。'
                        : '送信できませんでした。時間をおいてもう一度お試しください。',
                ),
            onNetworkError: () => failed('送信できませんでした。通信状態を確かめてもう一度お試しください。'),
        });
    }

    const submitButton = (
        <div className="flex w-full flex-col gap-2">
            <button
                type="submit"
                disabled={form.processing || hasOverlap || tooLong}
                className="btn-primary w-full py-3.5"
            >
                {form.processing ? '投稿しています…' : 'この一日を投稿する'}
                {!form.processing && <Icon name="arrow" className="size-4" />}
            </button>
            {hasOverlap && <p className="text-center text-[13px] text-danger">時間が重なっている予定があります。</p>}
            {tooLong && <p className="text-center text-[13px] text-danger">文字数が多すぎる項目があります。</p>}
            {errors.form && <p className="text-center text-[13px] text-danger">{errors.form}</p>}
            {sendError && <p className="text-center text-[13px] text-danger">{sendError}</p>}
            {hasErrors && !errors.form && !sendError && !hasOverlap && !tooLong && (
                <p className="text-center text-[13px] text-danger">入力内容を確認してください。</p>
            )}
        </div>
    );

    return (
        <AppLayout showPostButton={false}>
            <div className="mx-auto max-w-6xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12 lg:pb-24">
                <BackLink />

                <div className="mt-8">
                    <SectionHeading as="h1" title="とある一日をつくる" />
                    <p className="mt-4 text-xs text-ink-mute">
                        <span className="text-accent">*</span> は必須です
                    </p>
                </div>

                <form
                    ref={formRef}
                    onSubmit={submit}
                    onKeyDown={handleEnter}
                    className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px]"
                >
                    <section className="flex flex-col gap-6 lg:col-start-1">
                        <SectionTitle step={1}>どんな一日？</SectionTitle>

                        <Field
                            label="タイトル"
                            required
                            error={errors.title}
                            value={form.data.title}
                            max={LIMITS.title}
                        >
                            <input
                                type="text"
                                value={form.data.title}
                                aria-required
                                onChange={(e) => {
                                    form.setData('title', e.target.value);
                                    form.clearErrors('title');
                                }}
                                aria-invalid={Boolean(errors.title) || charCount(form.data.title) > LIMITS.title}
                                placeholder="例：最高の休日"
                                enterKeyHint="next"
                                className="input"
                            />
                        </Field>

                        <div className="flex flex-col gap-5">
                            <Field
                                label="ニックネーム"
                                required
                                error={errors.nickname}
                                value={form.data.nickname}
                                max={LIMITS.nickname}
                            >
                                <input
                                    type="text"
                                    value={form.data.nickname}
                                    aria-required
                                    onChange={(e) => {
                                        form.setData('nickname', e.target.value);
                                        form.clearErrors('nickname');
                                    }}
                                    aria-invalid={
                                        Boolean(errors.nickname) || charCount(form.data.nickname) > LIMITS.nickname
                                    }
                                    placeholder="例：くま"
                                    enterKeyHint="next"
                                    className="input"
                                />
                            </Field>

                            <div>
                                <Field
                                    label="ひとこと"
                                    hint="任意"
                                    error={errors.comment}
                                    value={form.data.comment}
                                    max={LIMITS.comment}
                                >
                                    <textarea
                                        rows={3}
                                        value={form.data.comment}
                                        onChange={(e) => {
                                            form.setData('comment', e.target.value);
                                            form.clearErrors('comment');
                                        }}
                                        aria-invalid={
                                            Boolean(errors.comment) || charCount(form.data.comment) > LIMITS.comment
                                        }
                                        placeholder="例：朝はゆっくり、夜は早めに。"
                                        className="input resize-y leading-relaxed"
                                    />
                                </Field>
                            </div>
                        </div>
                    </section>

                    <section className="flex flex-col gap-5 lg:col-start-1">
                        <div className="hidden lg:block">
                            <SectionTitle
                                step={2}
                                aside={<span className="text-xs text-ink-mute">朝4時から時刻順に並びます</span>}
                            >
                                <span>
                                    スケジュール
                                    <RequiredMark />
                                </span>
                            </SectionTitle>
                        </div>
                        {/* lg未満ではプレビューのカードがないので、詳細ページ（Posts/Show.tsx）と同じように
                            見出しと入力に連動するグラフをヘッダーの下に固定する。 */}
                        <div
                            className={`${keyboardOpen ? 'static' : 'sticky'} top-[65px] z-20 -mx-5 flex items-center justify-between gap-4 border-b border-line bg-paper px-5 py-2 sm:top-[73px] sm:-mx-8 sm:px-8 lg:hidden`}
                        >
                            <div className="min-w-0">
                                <h2 className="flex items-baseline gap-3 font-display text-xl whitespace-nowrap text-ink">
                                    <span className="text-base text-accent tabular-nums">02</span>
                                    <span>
                                        スケジュール
                                        <RequiredMark />
                                    </span>
                                </h2>
                                <p className="mt-1.5 text-xs text-ink-mute tabular-nums">
                                    予定 {formatHours(planned)}・空き{' '}
                                    {formatHours(Math.max(0, MINUTES_PER_DAY - planned))}
                                </p>
                                <p className="mt-0.5 text-xs text-ink-mute">朝4時から時刻順に並びます</p>
                            </div>
                            <div className="shrink-0">
                                <DayChart slices={slices} size={112} tooltips={false} />
                            </div>
                        </div>
                        {errors.items && (
                            <p data-error className="text-[13px] text-danger">
                                {errors.items}
                            </p>
                        )}

                        <ol className="flex flex-col gap-3">
                            {rows.map((row, index) => (
                                <ScheduleRow
                                    key={row.key}
                                    rows={rows}
                                    index={index}
                                    overlaps={overlaps[index]}
                                    errorOf={(field) => itemError(row, field)}
                                    onChange={(changes) => updateRow(index, changes)}
                                    onStartChange={(start) => changeStart(index, start)}
                                    onRemove={() => removeRow(index)}
                                />
                            ))}
                        </ol>

                        {/* 一覧が長くなっても下まで戻らずに足せるよう一覧を見ている間は画面の下に固定する。
                            一覧を過ぎると一覧の直後に収まる。 */}
                        <div
                            className={`${keyboardOpen ? 'static' : 'sticky'} bottom-0 z-10 -mx-1 flex flex-col gap-2 bg-paper px-1 pt-2 pb-3`}
                        >
                            <button
                                type="button"
                                onClick={addRow}
                                disabled={!canAddRow}
                                className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-paper py-[13px] text-sm text-ink-soft transition hover:border-accent hover:text-accent disabled:opacity-40"
                            >
                                <Icon name="plus" className="size-4" />
                                予定を追加
                            </button>
                            {cannotAddReason && (
                                <p className="text-center text-[13px] text-ink-mute">{cannotAddReason}</p>
                            )}
                        </div>
                    </section>

                    <div className="-mt-9 lg:hidden">{submitButton}</div>

                    {/* Tabで予定を追加の次に投稿ボタンへ進むよう最後に書く。 */}
                    <aside className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block">
                        <div className="card flex flex-col items-center gap-5 lg:sticky lg:top-28">
                            <p className="self-start text-sm font-medium text-ink-soft">プレビュー</p>
                            <DayChart slices={slices} size={320}>
                                <span className="font-display text-2xl text-ink tabular-nums">
                                    {formatHours(planned)}
                                </span>
                                <span className="text-xs text-ink-mute">
                                    空き {formatHours(Math.max(0, MINUTES_PER_DAY - planned))}
                                </span>
                            </DayChart>
                            <div className="hidden w-full lg:block">{submitButton}</div>
                        </div>
                    </aside>
                </form>
            </div>
        </AppLayout>
    );
}
