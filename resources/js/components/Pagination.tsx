import { Link } from '@inertiajs/react';

import Icon from '@/components/icons';
import type { Paginated } from '@/types/schedule';

export default function Pagination({ page }: { page: Paginated<unknown> }) {
    if (page.last_page <= 1) return null;

    // 最初と最後のリンクはページネーターが付ける「前へ」「次へ」なので番号だけを使う。
    const numbers = page.links.slice(1, -1);
    const edge = 'flex min-h-10 items-center gap-1 px-2 text-sm transition';

    return (
        <nav
            aria-label="ページ送り"
            className="mt-14 flex items-center justify-between gap-4 border-t border-line pt-6"
        >
            {page.prev_page_url ? (
                <Link href={page.prev_page_url} className={`${edge} text-ink-soft hover:text-ink`}>
                    <Icon name="back" className="size-4" />
                    前へ
                </Link>
            ) : (
                <span className={`${edge} text-line-strong`} aria-hidden>
                    <Icon name="back" className="size-4" />
                    前へ
                </span>
            )}

            <ol className="flex flex-wrap items-center justify-center gap-1">
                {numbers.map((link, i) => (
                    <li key={link.page ?? `gap-${i}`}>
                        {link.url === null ? (
                            <span className="px-1 text-sm text-ink-mute">…</span>
                        ) : (
                            <Link
                                href={link.url}
                                aria-current={link.active ? 'page' : undefined}
                                className={`flex size-10 items-center justify-center rounded-lg text-sm tabular-nums transition ${
                                    link.active
                                        ? 'border border-line-strong bg-surface font-medium text-ink'
                                        : 'text-ink-mute hover:bg-paper-deep hover:text-ink'
                                }`}
                            >
                                {link.label}
                            </Link>
                        )}
                    </li>
                ))}
            </ol>

            {page.next_page_url ? (
                <Link href={page.next_page_url} className={`${edge} text-ink-soft hover:text-ink`}>
                    次へ
                    <Icon name="arrow" className="size-4" />
                </Link>
            ) : (
                <span className={`${edge} text-line-strong`} aria-hidden>
                    次へ
                    <Icon name="arrow" className="size-4" />
                </span>
            )}
        </nav>
    );
}
