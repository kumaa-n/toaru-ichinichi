import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import Icon from '@/components/icons';
import type { HourCell } from '@/types/schedule';

export default function TimePicker({
    label,
    text,
    value,
    invalid,
    align,
    cellsOf,
    onChange,
}: {
    label: string;
    /** スマホ幅で右の欄から開いても画面からはみ出さないよう、欄のどちらの端にそろえるか。 */
    align: 'left' | 'right';
    text: string;
    value: number;
    invalid: boolean;
    /** 行ごとに入力のたびに計算すると重いので開いたときだけ計算する。 */
    cellsOf: () => HourCell[];
    onChange: (value: number) => void;
}) {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState<number | null>(null);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const hourList = useRef<HTMLDivElement>(null);

    const cells = open ? cellsOf() : [];
    const shown = picked ?? cells.findIndex((cell) => cell.minutes.some((m) => m.value === value));
    const minutes = cells[shown]?.minutes ?? [];

    function close(refocus: boolean) {
        setOpen(false);
        setPicked(null);
        if (refocus) trigger.current?.focus();
    }

    useEffect(() => {
        if (!open) return;
        panel.current?.scrollIntoView({ block: 'nearest' });
        const list = hourList.current;
        const current = list?.querySelector<HTMLElement>('[tabindex="0"]');
        if (list && current) {
            list.scrollTop +=
                current.getBoundingClientRect().top -
                list.getBoundingClientRect().top -
                parseFloat(getComputedStyle(list).paddingTop);
            current.focus({ preventScroll: true });
        }

        function onPointerDown(event: PointerEvent) {
            if (!root.current?.contains(event.target as Node)) close(false);
        }
        function onKeyDown(event: globalThis.KeyboardEvent) {
            if (event.key === 'Escape') close(true);
        }
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    function moveHour(event: KeyboardEvent<HTMLDivElement>) {
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        let i = shown + step;
        while (cells[i] && cells[i].minutes.every((m) => m.disabled)) i += step;
        if (!cells[i]) return;
        setPicked(i);
        hourList.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.focus();
    }

    const cellClass = (selected: boolean) =>
        `h-10 w-full shrink-0 rounded-lg text-[15px] tabular-nums transition disabled:text-line-strong ${
            selected ? 'bg-accent text-white' : 'text-ink hover:bg-paper-deep disabled:hover:bg-transparent'
        }`;

    return (
        <div ref={root} className="relative min-w-0 flex-1 sm:flex-none">
            <button
                ref={trigger}
                type="button"
                onClick={() => (open ? close(false) : setOpen(true))}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${label} ${text}`}
                aria-invalid={invalid}
                className="input flex items-center justify-between gap-1 px-3 tabular-nums sm:w-30"
            >
                {text}
                <Icon name="down" className="size-4 shrink-0 text-ink-mute" />
            </button>

            {open && (
                <div
                    ref={panel}
                    role="dialog"
                    aria-label={label}
                    className={`absolute top-full z-30 mt-2 w-44 rounded-xl bg-surface p-2 shadow-hair ${
                        align === 'left' ? 'left-0' : 'right-0'
                    }`}
                >
                    <p className="px-2 pt-1 text-xs text-ink-mute">{label}</p>
                    <div className="mt-2 grid grid-cols-2">
                        <p className="border-b border-line pb-1.5 text-center text-xs text-ink-mute">時</p>
                        <p className="border-b border-l border-line pb-1.5 text-center text-xs text-ink-mute">分</p>
                        <div
                            ref={hourList}
                            onKeyDown={moveHour}
                            className="flex max-h-52 flex-col gap-1 overflow-y-auto overscroll-contain px-1 pt-1 [scrollbar-width:thin]"
                        >
                            {cells.map((cell, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    data-index={i}
                                    tabIndex={i === shown ? 0 : -1}
                                    disabled={cell.minutes.every((m) => m.disabled)}
                                    onClick={() => setPicked(i)}
                                    aria-label={`${cell.nextDay ? '翌' : ''}${cell.hour}時`}
                                    aria-pressed={i === shown}
                                    className={cellClass(i === shown)}
                                >
                                    {cell.nextDay && <span className="text-[11px]">翌</span>}
                                    {String(cell.hour).padStart(2, '0')}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-col gap-1 border-l border-line pt-1 pl-1">
                            {minutes.map((m) => (
                                <button
                                    key={m.minute}
                                    type="button"
                                    disabled={m.disabled}
                                    onClick={() => {
                                        onChange(m.value);
                                        close(true);
                                    }}
                                    aria-label={`${m.minute}分`}
                                    aria-pressed={m.value === value}
                                    className={cellClass(m.value === value)}
                                >
                                    {String(m.minute).padStart(2, '0')}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
