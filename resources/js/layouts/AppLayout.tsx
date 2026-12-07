import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import LogoMark from '@/components/LogoMark';
import Toast from '@/components/Toast';

interface Props {
    children: ReactNode;
    showPostButton?: boolean;
}

export default function AppLayout({ children, showPostButton = true }: Props) {
    return (
        <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:h-[72px] sm:px-8">
                    <Wordmark />

                    <nav className="flex items-center gap-3 sm:gap-8">
                        <Link
                            href="/posts"
                            className="hidden py-2 text-sm font-medium whitespace-nowrap text-ink-soft transition hover:text-ink min-[360px]:inline"
                        >
                            みんなの一日
                        </Link>
                        {showPostButton && (
                            <Link href="/posts/create" className="btn-primary px-3.5 py-2 whitespace-nowrap sm:px-5">
                                投稿する
                            </Link>
                        )}
                    </nav>
                </div>
            </header>

            <Toast />

            <main className="flex-1">{children}</main>

            <footer className="border-t border-line">
                <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-8">
                    <div>
                        <Wordmark />
                        <p className="mt-3 max-w-sm text-xs leading-relaxed text-ink-mute">
                            一日を円グラフにして共有する場所。
                        </p>
                    </div>
                    <p className="text-[11px] tracking-wider text-ink-mute">© {new Date().getFullYear()} とある一日</p>
                </div>
            </footer>
        </div>
    );
}

function Wordmark() {
    return (
        <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-wider whitespace-nowrap text-ink sm:text-xl"
        >
            <LogoMark className="size-6 sm:size-7" />
            とある一日
        </Link>
    );
}
