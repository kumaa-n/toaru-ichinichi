import { Link } from '@inertiajs/react';

import Icon from '@/components/icons';

export default function EmptyState() {
    return (
        <div className="py-16">
            <p className="font-display text-xl text-ink">まだ投稿がありません</p>
            <p className="mt-3 text-sm text-phrase text-ink-soft">最初の一日を投稿してみませんか。</p>
            <Link href="/posts/create" className="btn-primary mt-8 w-full sm:w-auto">
                とある一日をつくる
                <Icon name="arrow" className="size-4" />
            </Link>
        </div>
    );
}
