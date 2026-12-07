import { Link } from '@inertiajs/react';
import { useRef, useState } from 'react';

import Avatar from '@/components/Avatar';
import BackLink from '@/components/BackLink';
import ChartBackdrop from '@/components/ChartBackdrop';
import DayChart from '@/components/DayChart';
import Icon from '@/components/icons';
import LikeButton from '@/components/LikeButton';
import AppLayout from '@/layouts/AppLayout';
import { formatDuration, formatHours, formatEnd, formatMinute, MINUTES_PER_DAY, type Post } from '@/types/schedule';

/** 予定がこの件数より多いときは先頭だけ出して「すべて表示」ボタンを置く。 */
const SCHEDULE_PREVIEW = 10;

interface Props {
    post: Post;
    likedPostIds: number[];
}

function shareOnX(post: Post) {
    const intent = new URL('https://x.com/intent/post');
    intent.searchParams.set('text', post.title);
    intent.searchParams.set('url', window.location.href);
    intent.searchParams.set('hashtags', 'とある一日');
    window.open(intent, '_blank', 'noopener,noreferrer');
}

export default function Show({ post, likedPostIds }: Props) {
    const planned = post.schedule_items.reduce((sum, item) => sum + item.duration_minutes, 0);
    const items = post.schedule_items;
    const [showAll, setShowAll] = useState(false);
    const scheduleRef = useRef<HTMLElement>(null);
    const hiddenCount = items.length - SCHEDULE_PREVIEW;
    const shown = showAll || hiddenCount <= 0 ? items : items.slice(0, SCHEDULE_PREVIEW);

    function toggleSchedule() {
        if (showAll) {
            // 長い一覧を閉じると読んでいた位置が一覧よりずっと下になるので、一覧の先頭まで戻す。
            const section = scheduleRef.current;
            if (section && section.getBoundingClientRect().top < 0) {
                section.scrollIntoView({ block: 'start' });
            }
        }
        setShowAll(!showAll);
    }

    return (
        <AppLayout>
            <div className="mx-auto max-w-6xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12 sm:pb-24">
                <BackLink />

                <article className="mt-12 grid sm:mt-16 grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-10">
                    <figure className="w-full px-4 sm:px-0 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-28 lg:self-start">
                        <ChartBackdrop className="mx-auto max-w-[360px]">
                            <DayChart slices={post.schedule_items} size={360}>
                                <span className="font-display text-3xl text-ink tabular-nums">
                                    {formatHours(planned)}
                                </span>
                                <span className="mt-1 text-xs text-ink-mute">
                                    空き {formatHours(Math.max(0, MINUTES_PER_DAY - planned))}
                                </span>
                            </DayChart>
                        </ChartBackdrop>
                    </figure>

                    <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1">
                        <h1 className="font-display text-3xl leading-snug font-medium wrap-anywhere text-ink sm:text-4xl">
                            {post.title}
                        </h1>
                        <p className="mt-4 flex items-center gap-2 text-ink-soft">
                            <Avatar name={post.nickname} className="size-7 text-xs" />
                            <span className="min-w-0 wrap-anywhere">{post.nickname}</span>
                        </p>

                        {post.comment && (
                            <blockquote className="mt-8 border-l-2 border-accent/60 pl-4 leading-relaxed wrap-anywhere whitespace-pre-line text-ink-soft">
                                {post.comment}
                            </blockquote>
                        )}

                        <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-line py-3">
                            <LikeButton
                                postId={post.id}
                                count={post.likes_count}
                                liked={likedPostIds.includes(post.id)}
                                reload={['post', 'likedPostIds']}
                                outlined
                            />
                            <button
                                type="button"
                                onClick={() => shareOnX(post)}
                                aria-label="Xで共有する"
                                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-bold tracking-wide text-paper transition hover:bg-ink/85 active:translate-y-px"
                            >
                                <Icon name="x" className="size-4" />
                                で共有する
                            </button>
                        </div>
                    </div>

                    <section
                        ref={scheduleRef}
                        className="scroll-mt-16 sm:scroll-mt-[72px] lg:scroll-mt-28 lg:col-span-7 lg:col-start-6 lg:row-start-2"
                    >
                        {/* lg未満では大きなグラフがスクロールで見えなくなるので、見出しの横に小さなグラフを出してヘッダーの下に固定する。 */}
                        <div className="sticky top-[65px] z-20 -mx-5 flex items-center justify-between gap-4 border-b border-line bg-paper px-5 py-2 sm:top-[73px] sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
                            <h2 className="flex items-baseline gap-3 font-display text-xl whitespace-nowrap text-ink">
                                スケジュール
                                <span className="font-sans text-xs text-ink-mute tabular-nums">{items.length}件</span>
                            </h2>
                            <div className="shrink-0 lg:hidden">
                                <DayChart slices={post.schedule_items} size={112} tooltips={false} />
                            </div>
                        </div>
                        <dl className="divide-y divide-line border-b border-line lg:mt-4 lg:border-t">
                            {shown.map((item) => (
                                <div key={item.id} className="flex items-center gap-4 py-2.5">
                                    <dt className="flex w-32 shrink-0 items-center gap-2 text-sm text-ink-mute tabular-nums">
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        {formatMinute(item.start_minute)}–
                                        {formatEnd(item.start_minute, item.duration_minutes)}
                                    </dt>
                                    <dd className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                                        <span className="min-w-0 wrap-anywhere text-ink">{item.name}</span>
                                        <span className="shrink-0 text-xs text-ink-mute">
                                            {formatDuration(item.duration_minutes)}
                                        </span>
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {hiddenCount > 0 && (
                            <button
                                type="button"
                                onClick={toggleSchedule}
                                aria-expanded={showAll}
                                className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg py-2 text-sm font-medium text-ink-soft transition hover:text-accent"
                            >
                                {showAll ? '閉じる' : `すべて表示（ほか${hiddenCount}件）`}
                                <Icon name={showAll ? 'up' : 'down'} className="size-4" />
                            </button>
                        )}
                    </section>
                </article>

                <div className="mt-14 flex flex-col gap-6 border-t border-line pt-10 sm:mt-20 sm:flex-row sm:items-center sm:justify-between">
                    <p className="font-display text-xl text-phrase text-ink">あなたの一日を円グラフにしてみませんか</p>
                    <Link href="/posts/create" className="btn-primary px-6 py-3">
                        とある一日をつくる
                        <Icon name="arrow" className="size-4" />
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
