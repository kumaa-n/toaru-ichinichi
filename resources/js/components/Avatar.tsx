import { SCHEDULE_COLORS } from '@/types/schedule';

export default function Avatar({ name, className = 'size-8 text-xs' }: { name: string; className?: string }) {
    const graphemes = Array.from(new Intl.Segmenter('ja').segment(name), (part) => part.segment);
    const hash = graphemes
        .join('')
        .split('')
        .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const color = SCHEDULE_COLORS[hash % SCHEDULE_COLORS.length];

    return (
        <span
            aria-hidden
            className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium ${className}`}
            // 予定の色をそのまま塗ると円グラフの一部に見え、黒い文字も重く見える。
            // そこで同じ色を背景には薄く、文字には濃く使う。
            style={{
                backgroundColor: `color-mix(in oklab, ${color} 35%, var(--color-surface))`,
                color: `color-mix(in oklab, ${color} 55%, var(--color-ink))`,
            }}
        >
            {graphemes[0] ?? '?'}
        </span>
    );
}
