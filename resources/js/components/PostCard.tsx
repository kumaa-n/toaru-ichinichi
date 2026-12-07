import { Link } from '@inertiajs/react';

import Avatar from '@/components/Avatar';
import DayChart from '@/components/DayChart';
import Icon from '@/components/icons';
import LikeButton from '@/components/LikeButton';
import { formatEnd, formatHours, formatMinute, type Post } from '@/types/schedule';

const SHOWN_ITEMS = 3;

/**
 * 一覧に並ぶ投稿のカード。タイトルのリンクをカード全面に広げてカード全体をリンクにし
 * いいねボタンだけをその上に重ねる。
 */
export default function PostCard({ post, liked }: { post: Post; liked: boolean }) {
    const planned = post.schedule_items.reduce((sum, item) => sum + item.duration_minutes, 0);
    const items = post.schedule_items.slice(0, SHOWN_ITEMS);
    const hidden = post.schedule_items.length - items.length;

    // カード全体がリンクなのでマウスを乗せたら少し浮かせて押せることを伝える。
    return (
        <article className="card group relative flex flex-col transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-hair motion-reduce:hover:translate-y-0">
            {/* カードが横に並ぶ幅ではタイトルに2行分の高さを取り隣のカードとグラフの位置をそろえる。長いタイトルは「…」で省略する。 */}
            <h3 className="line-clamp-2 font-display sm:min-h-[2lh] text-xl leading-snug font-medium wrap-anywhere text-ink">
                <Link
                    href={`/posts/${post.id}`}
                    className="rounded-xl after:absolute after:inset-0 after:z-[1] after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
                >
                    {post.title}
                </Link>
            </h3>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
                <Avatar name={post.nickname} className="size-6 text-[11px]" />
                <span className="min-w-0 truncate">{post.nickname}</span>
            </p>

            <div className="my-6 flex justify-center">
                <DayChart slices={post.schedule_items} size={240} tooltips={false}>
                    <span className="font-display text-xl text-ink tabular-nums">{formatHours(planned)}</span>
                    <span className="text-[11px] tracking-wider text-ink-mute">の予定</span>
                </DayChart>
            </div>

            {post.comment && (
                <blockquote className="mb-5 line-clamp-2 border-l-2 border-accent/60 pl-4 text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-ink-soft">
                    {post.comment}
                </blockquote>
            )}

            <dl className="divide-y divide-line border-y border-line text-sm">
                {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 py-2">
                        <dt className="flex w-28 shrink-0 items-center gap-2 text-xs text-ink-mute tabular-nums">
                            <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                            {formatMinute(item.start_minute)}–{formatEnd(item.start_minute, item.duration_minutes)}
                        </dt>
                        <dd className="truncate text-ink">{item.name}</dd>
                    </div>
                ))}
            </dl>
            {hidden > 0 && <p className="mt-2 text-xs text-ink-mute">ほか{hidden}件の予定</p>}

            <div className="mt-auto flex items-center justify-between pt-4">
                <LikeButton
                    postId={post.id}
                    count={post.likes_count}
                    liked={liked}
                    reload={['posts', 'likedPostIds']}
                    className="relative z-10 -ml-2"
                />

                <span
                    className="inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition group-hover:text-accent"
                    aria-hidden
                >
                    詳しく見る
                    <Icon name="arrow" className="size-4" />
                </span>
            </div>
        </article>
    );
}
