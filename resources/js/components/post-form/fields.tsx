import type { ReactNode } from 'react';

import { charCount } from '@/types/schedule';

export function SectionTitle({ step, aside, children }: { step: number; aside?: ReactNode; children: ReactNode }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-line pb-3">
            <h2 className="flex items-baseline gap-3 font-display text-xl text-ink">
                <span className="text-base text-accent tabular-nums">{String(step).padStart(2, '0')}</span>
                {children}
            </h2>
            {aside}
        </div>
    );
}

export function Field({
    label,
    required = false,
    hint,
    error,
    value,
    max,
    children,
}: {
    label: string;
    required?: boolean;
    hint?: string;
    error?: string;
    value?: string;
    max?: number;
    children: ReactNode;
}) {
    const count = value === undefined ? 0 : charCount(value);
    const over = max !== undefined && count > max;
    const message = error ?? (over ? `${label}は${max}文字以内で入力してください。` : undefined);

    return (
        <label className="flex flex-col gap-1.5">
            <span className="flex items-center gap-2 text-[15px] font-medium text-ink">
                <span>
                    {label}
                    {required && <RequiredMark />}
                </span>
                {hint && <span className="text-[13px] font-normal text-ink-mute">{hint}</span>}
                {max !== undefined && (
                    <span
                        className={`ml-auto text-[13px] font-normal tabular-nums ${over ? 'text-danger' : 'text-ink-mute'}`}
                    >
                        {count}/{max}
                    </span>
                )}
            </span>
            {children}
            {message && <span className="text-[13px] text-danger">{message}</span>}
        </label>
    );
}

/** 必須項目のラベルに付ける「*」。読み上げでは入力欄のaria-requiredで必須を伝える。 */
export function RequiredMark() {
    return (
        <span className="ml-0.5 text-accent" aria-hidden>
            *
        </span>
    );
}
