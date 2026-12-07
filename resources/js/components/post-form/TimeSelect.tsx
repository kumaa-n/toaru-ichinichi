import Icon from '@/components/icons';

export interface TimeOption {
    value: number;
    label: string;
    disabled: boolean;
}

export default function TimeSelect({
    label,
    value,
    options,
    invalid,
    onChange,
}: {
    label: string;
    value: number;
    options: TimeOption[];
    invalid: boolean;
    onChange: (value: number) => void;
}) {
    return (
        <div className="relative min-w-0 flex-1 sm:flex-none">
            <select
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                aria-label={label}
                aria-invalid={invalid}
                className="input w-full appearance-none px-3 pr-8 tabular-nums sm:w-30"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                        {option.label}
                    </option>
                ))}
            </select>
            <Icon
                name="down"
                className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-mute"
            />
        </div>
    );
}
