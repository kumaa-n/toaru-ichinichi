import { Link } from '@inertiajs/react';

import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/Pagination';
import PostCard from '@/components/PostCard';
import SectionHeading from '@/components/SectionHeading';
import AppLayout from '@/layouts/AppLayout';
import type { Paginated, Post } from '@/types/schedule';

type Sort = 'latest' | 'popular';

interface Props {
    posts: Paginated<Post>;
    likedPostIds: number[];
    sort: Sort;
}

const TABS: { value: Sort; label: string; href: string }[] = [
    { value: 'latest', label: '新着順', href: '/posts' },
    { value: 'popular', label: '人気順', href: '/posts?sort=popular' },
];

export default function Index({ posts, likedPostIds, sort }: Props) {
    const liked = new Set(likedPostIds);

    return (
        <AppLayout>
            <section className="mx-auto max-w-6xl px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-24">
                <SectionHeading as="h1" title="みんなの一日">
                    <nav aria-label="並び順" className="flex gap-6">
                        {TABS.map((tab) => (
                            <Link
                                key={tab.value}
                                href={tab.href}
                                aria-current={sort === tab.value ? 'page' : undefined}
                                className={`border-b-2 pb-1 text-sm transition ${
                                    sort === tab.value
                                        ? 'border-accent font-medium text-ink'
                                        : 'border-transparent text-ink-mute hover:text-ink'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </nav>
                </SectionHeading>

                {posts.total > 0 && (
                    <p className="mt-5 text-xs text-ink-mute tabular-nums">
                        全{posts.total}件のうち{posts.from}–{posts.to}件目
                    </p>
                )}

                {posts.data.length === 0 ? (
                    <EmptyState />
                ) : (
                    <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post) => (
                            <PostCard key={post.id} post={post} liked={liked.has(post.id)} />
                        ))}
                    </div>
                )}

                <Pagination page={posts} />
            </section>
        </AppLayout>
    );
}
