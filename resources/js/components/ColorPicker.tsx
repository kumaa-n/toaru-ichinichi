import { useEffect, useRef, useState } from 'react';

import Icon from '@/components/icons';
import { SCHEDULE_COLORS } from '@/types/schedule';

interface Props {
    value: string;
    onChange: (color: string) => void;
}

export default function ColorPicker({ value, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        function close(event: MouseEvent | KeyboardEvent) {
            if (
                event instanceof KeyboardEvent ? event.key === 'Escape' : !root.current?.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [open]);

    function choose(color: string) {
        onChange(color);
        setOpen(false);
    }

    return (
        <div ref={root} className="relative">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-label="色を選ぶ"
                aria-expanded={open}
                className="flex size-[46px] items-center justify-center rounded-lg border border-line bg-surface transition hover:border-line-strong"
            >
                <span className="size-6 rounded-full" style={{ backgroundColor: value }} />
            </button>

            {open && (
                <div className="absolute top-13 left-0 z-30 w-56 rounded-xl bg-surface p-3 shadow-hair">
                    <div className="grid grid-cols-5 gap-2">
                        {SCHEDULE_COLORS.map((color) => (
                            <button
                                key={color}
                                type="button"
                                onClick={() => choose(color)}
                                aria-label={color}
                                className="flex size-8 items-center justify-center rounded-full transition hover:scale-110"
                                style={{ backgroundColor: color }}
                            >
                                {color === value && <Icon name="check" className="size-4 text-ink" />}
                            </button>
                        ))}
                    </div>
                    <label className="mt-3 flex cursor-pointer items-center justify-between border-t border-line px-1 pt-3 text-xs text-ink-mute hover:text-ink">
                        ほかの色
                        <input
                            type="color"
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            className="h-6 w-8 border-0 bg-transparent p-0"
                        />
                    </label>
                </div>
            )}
        </div>
    );
}
