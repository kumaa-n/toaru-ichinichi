import ColorPicker from '@/components/ColorPicker';
import Icon from '@/components/icons';
import TimeSelect from '@/components/post-form/TimeSelect';
import {
    charCount,
    formatDuration,
    formatMinute,
    freeMinutesFrom,
    isTaken,
    LIMITS,
    MINUTE_STEP,
    MINUTES_PER_DAY,
} from '@/types/schedule';

export interface Row {
    key: number;
    name: string;
    color: string;
    start: number;
    duration: number;
}

const START_OPTIONS = Array.from({ length: MINUTES_PER_DAY / MINUTE_STEP }, (_, i) => i * MINUTE_STEP);
const FIELDS = ['name', 'color', 'start_minute', 'duration_minutes'];

function endLabel(start: number, duration: number): string {
    const end = start + duration;
    return `${end >= MINUTES_PER_DAY ? '翌' : ''}${formatMinute(end)}`;
}

export default function ScheduleRow({
    rows,
    index,
    overlaps,
    errorOf,
    onChange,
    onStartChange,
    onRemove,
}: {
    rows: Row[];
    index: number;
    /** この行と時間が重なっている行の位置。 */
    overlaps: number[];
    /** サーバーが返したこの行の項目のエラー。 */
    errorOf: (field: string) => string | undefined;
    onChange: (changes: Partial<Row>) => void;
    onStartChange: (start: number) => void;
    onRemove: () => void;
}) {
    const row = rows[index];
    const rowErrors = FIELDS.map(errorOf).filter((message): message is string => Boolean(message));
    const nameTooLong = charCount(row.name) > LIMITS.itemName;
    const overlapNames = overlaps.map((j) => `「${rows[j].name || `予定${j + 1}`}」`);
    const room = freeMinutesFrom(rows, index, row.start);
    const durationOptions = Array.from(
        { length: Math.max(room, row.duration) / MINUTE_STEP },
        (_, i) => (i + 1) * MINUTE_STEP,
    );

    return (
        <li
            data-row={row.key}
            className={`relative flex gap-2 rounded-xl border bg-surface p-3 transition sm:gap-3 sm:p-4 ${
                rowErrors.length || overlapNames.length || nameTooLong ? 'border-danger/50' : 'border-line'
            }`}
        >
            <span className="w-6 shrink-0 pt-3 text-center text-[13px] text-ink-mute tabular-nums">
                {String(index + 1).padStart(2, '0')}
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center gap-2">
                    <ColorPicker value={row.color} onChange={(color) => onChange({ color })} />
                    <div className="relative min-w-0 flex-1">
                        <input
                            type="text"
                            value={row.name}
                            onChange={(e) => onChange({ name: e.target.value })}
                            aria-invalid={nameTooLong || Boolean(errorOf('name'))}
                            placeholder="例：朝ごはん"
                            enterKeyHint="done"
                            aria-label="予定名"
                            aria-required
                            className={`input ${row.name ? 'pr-14' : ''}`}
                        />
                        <span
                            hidden={!row.name}
                            className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] tabular-nums ${
                                nameTooLong ? 'text-danger' : 'text-ink-mute'
                            }`}
                            aria-hidden
                        >
                            {charCount(row.name)}/{LIMITS.itemName}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onRemove}
                        disabled={rows.length === 1}
                        aria-label="この予定を削除"
                        className="flex size-[46px] shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition hover:border-danger/50 hover:text-danger disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink-soft"
                    >
                        <Icon name="trash" className="size-6" />
                    </button>
                </div>

                {/* スマホでは2つの時刻で1行を分け合い長さはその下に置く。幅によって折り返し方が変わらないようにするため。 */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
                        <TimeSelect
                            label="開始時刻"
                            value={row.start}
                            onChange={onStartChange}
                            invalid={overlapNames.length > 0 || Boolean(errorOf('start_minute'))}
                            options={START_OPTIONS.map((minute) => ({
                                value: minute,
                                label: formatMinute(minute),
                                disabled: minute !== row.start && isTaken(rows, index, minute),
                            }))}
                        />
                        <span className="text-ink-mute">–</span>
                        <TimeSelect
                            label="終了時刻"
                            value={row.duration}
                            onChange={(duration) => onChange({ duration })}
                            invalid={Boolean(errorOf('duration_minutes'))}
                            options={durationOptions.map((duration) => ({
                                value: duration,
                                label: endLabel(row.start, duration),
                                disabled: duration > room && duration !== row.duration,
                            }))}
                        />
                    </div>
                    <span className="flex basis-full items-center gap-1 text-[13px] text-ink-mute sm:basis-auto">
                        <Icon name="clock" className="size-3.5" />
                        {formatDuration(row.duration)}
                    </span>
                </div>

                {nameTooLong && (
                    <p className="text-[13px] text-danger">予定名は{LIMITS.itemName}文字以内で入力してください。</p>
                )}
                {overlapNames.length > 0 && (
                    <p className="text-[13px] text-danger">
                        {overlapNames.join('')}
                        と時間が重なっています。時刻を変えてください。
                    </p>
                )}

                {rowErrors.map((message) => (
                    <p key={message} className="text-[13px] text-danger">
                        {message}
                    </p>
                ))}
            </div>
        </li>
    );
}
