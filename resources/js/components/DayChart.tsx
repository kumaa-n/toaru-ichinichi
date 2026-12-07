import type { ReactNode } from 'react';

import { type ChartSlice, formatEnd, formatMinute, MINUTES_PER_DAY } from '@/types/schedule';

interface Props {
    slices: ChartSlice[];
    size?: number;
    tooltips?: boolean;
    children?: ReactNode;
}

const VIEW = 260;
const CENTER = VIEW / 2;
const OUTER = 100;
const INNER = 60;

export default function DayChart({ slices, size = 260, tooltips = true, children }: Props) {
    const visible = slices.filter((s) => s.duration_minutes > 0);

    return (
        <div className="relative aspect-square max-w-full" style={{ width: size }}>
            <svg
                viewBox={`0 0 ${VIEW} ${VIEW}`}
                className="size-full"
                // 予定はどの画面でも近くに一覧で出しているのでグラフは読み上げない。
                aria-hidden
            >
                <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={(OUTER + INNER) / 2}
                    fill="none"
                    className="stroke-paper-deep"
                    strokeWidth={OUTER - INNER}
                />

                {Array.from({ length: 24 }, (_, hour) => {
                    const major = hour % 6 === 0;
                    const [x1, y1] = point(hour * 60, OUTER + 5);
                    const [x2, y2] = point(hour * 60, OUTER + (major ? 11 : 8));
                    return (
                        <line
                            key={hour}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            className={major ? 'stroke-line-strong' : 'stroke-line'}
                            strokeWidth={major ? 1.5 : 1}
                            strokeLinecap="round"
                        />
                    );
                })}

                {[0, 6, 12, 18].map((hour) => {
                    const [x, y] = point(hour * 60, OUTER + 21);
                    return (
                        <text
                            key={hour}
                            x={x}
                            y={y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            className="fill-ink-mute text-[11px] tabular-nums"
                        >
                            {hour}
                        </text>
                    );
                })}

                {visible.map((slice, i) => (
                    <path
                        key={i}
                        d={ringPath(slice.start_minute, Math.min(slice.duration_minutes, MINUTES_PER_DAY))}
                        fill={slice.color}
                        className="stroke-surface"
                        strokeWidth={1.5}
                        strokeLinejoin="round"
                    >
                        {tooltips && (
                            <title>
                                {`${formatMinute(slice.start_minute)}〜${formatEnd(slice.start_minute, slice.duration_minutes)} ${slice.name}`}
                            </title>
                        )}
                    </path>
                ))}
            </svg>

            {children && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    {children}
                </div>
            )}
        </div>
    );
}

function point(minute: number, radius: number): [number, number] {
    const angle = (minute / MINUTES_PER_DAY) * 2 * Math.PI - Math.PI / 2;
    return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
}

function ringPath(start: number, duration: number): string {
    const span = Math.min(duration, MINUTES_PER_DAY - 0.01);
    const largeArc = span > MINUTES_PER_DAY / 2 ? 1 : 0;
    const [ox1, oy1] = point(start, OUTER);
    const [ox2, oy2] = point(start + span, OUTER);
    const [ix1, iy1] = point(start + span, INNER);
    const [ix2, iy2] = point(start, INNER);

    return [
        `M ${ox1} ${oy1}`,
        `A ${OUTER} ${OUTER} 0 ${largeArc} 1 ${ox2} ${oy2}`,
        `L ${ix1} ${iy1}`,
        `A ${INNER} ${INNER} 0 ${largeArc} 0 ${ix2} ${iy2}`,
        'Z',
    ].join(' ');
}
