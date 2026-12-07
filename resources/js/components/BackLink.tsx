import { Link } from '@inertiajs/react';
import type { MouseEvent } from 'react';

import Icon from '@/components/icons';
import { previousUrl } from '@/lib/visits';

/**
 * 投稿一覧へ戻るリンク。一覧から来たときは履歴を戻るので
 * 見ていたページ番号・並び順・スクロール位置がそのまま残る。
 */
export default function BackLink() {
    function back(event: MouseEvent) {
        const from = previousUrl();
        if (from && (from === '/posts' || from.startsWith('/posts?'))) {
            event.preventDefault();
            window.history.back();
        }
    }

    return (
        <Link
            href="/posts"
            onClick={back}
            className="inline-flex items-center gap-1 text-sm text-ink-mute transition hover:text-ink"
        >
            <Icon name="back" className="size-4" />
            みんなの一日へ戻る
        </Link>
    );
}
