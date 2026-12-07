import { Link } from '@inertiajs/react';

import ChartBackdrop from '@/components/ChartBackdrop';
import DayChart from '@/components/DayChart';
import EmptyState from '@/components/EmptyState';
import Icon from '@/components/icons';
import PostCard from '@/components/PostCard';
import SectionHeading from '@/components/SectionHeading';
import AppLayout from '@/layouts/AppLayout';
import { type ChartSlice, type Post, SCHEDULE_COLORS } from '@/types/schedule';

interface Props {
    posts: Post[];
    likedPostIds: number[];
}

const HERO_SAMPLE: ChartSlice[] = [
    { name: '朝ごはん', color: SCHEDULE_COLORS[1], start_minute: 7 * 60, duration_minutes: 60 },
    { name: '散歩', color: SCHEDULE_COLORS[2], start_minute: 8 * 60, duration_minutes: 90 },
    { name: 'おでかけ', color: SCHEDULE_COLORS[0], start_minute: 10 * 60, duration_minutes: 7 * 60 },
    { name: '夕ごはん', color: SCHEDULE_COLORS[7], start_minute: 18 * 60, duration_minutes: 90 },
    { name: '読書', color: SCHEDULE_COLORS[5], start_minute: 20 * 60, duration_minutes: 120 },
    { name: '睡眠', color: SCHEDULE_COLORS[4], start_minute: 23 * 60, duration_minutes: 8 * 60 },
];

const STEPS = [
    { title: '予定をならべる', body: '起きてから寝るまでの予定を書き出します。' },
    { title: '円グラフにする', body: '24時間を円グラフで見られます。' },
    { title: '共有する', body: 'ログインなしで投稿、Xで共有できます。' },
];

export default function Home({ posts, likedPostIds }: Props) {
    const liked = new Set(likedPostIds);

    return (
        <AppLayout>
            <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-20 sm:pb-24 md:grid-cols-12 md:gap-6 lg:gap-12">
                <div className="md:col-span-7">
                    <h1 className="font-display text-[34px] leading-[1.35] font-medium text-phrase text-ink sm:text-5xl sm:leading-[1.3] md:text-[44px] lg:text-5xl">
                        {/* 幅が足りないときは「とある｜一日を円に」ではなく「とある一日を｜円に」で折り返す。 */}
                        <span className="inline-block">とある一日を</span>円に
                    </h1>
                    <p className="mt-6 max-w-[30em] leading-loose text-phrase text-ink-soft">
                        勉強を頑張った日、理想の休日。
                        <br />
                        一日を円グラフにして共有しましょう。
                    </p>

                    <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
                        <Link href="/posts/create" className="btn-primary px-6 py-3">
                            とある一日をつくる
                            <Icon name="arrow" className="size-4" />
                        </Link>
                        <Link href="/posts" className="link-arrow self-center sm:self-auto">
                            みんなの一日を見る
                        </Link>
                    </div>
                </div>

                <figure className="mx-auto w-full max-w-[300px] px-4 sm:px-0 md:col-span-5 md:mx-0 md:max-w-[332px] md:justify-self-end md:pr-8">
                    <ChartBackdrop>
                        <DayChart slices={HERO_SAMPLE} size={300} tooltips={false}>
                            <span className="font-display text-sm text-ink-mute">たとえば</span>
                            <span className="mt-1 font-display text-lg text-ink">ある休日</span>
                        </DayChart>
                    </ChartBackdrop>
                    <figcaption className="mt-12 text-center text-xs text-ink-mute">
                        朝ごはん・散歩・おでかけ…
                    </figcaption>
                </figure>
            </section>

            <section className="border-y border-line bg-paper-deep/50">
                <ol className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-3 sm:gap-12 sm:px-8 sm:py-14">
                    {STEPS.map((step, i) => (
                        <li key={step.title} className="flex gap-5">
                            <span className="font-display text-2xl text-accent tabular-nums">
                                {String(i + 1).padStart(2, '0')}
                            </span>
                            <div>
                                <h3 className="font-medium text-ink">{step.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-phrase text-ink-soft">{step.body}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
                <SectionHeading title="みんなの一日" />

                {posts.length === 0 ? (
                    <EmptyState />
                ) : (
                    <>
                        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {posts.map((post) => (
                                <PostCard key={post.id} post={post} liked={liked.has(post.id)} />
                            ))}
                        </div>
                        <div className="mt-10 flex justify-end">
                            <Link href="/posts" className="link-arrow">
                                みんなの一日をもっと見る
                            </Link>
                        </div>
                    </>
                )}
            </section>

            {posts.length > 0 && (
                <section className="border-t border-line bg-paper-deep/50">
                    <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-12 md:gap-6 lg:gap-10">
                        <div className="md:col-span-7">
                            <h2 className="font-display text-2xl leading-snug font-medium text-phrase text-ink sm:text-[28px]">
                                あなたの一日を
                                <br />
                                円グラフにしてみませんか
                            </h2>
                            <p className="mt-4 max-w-[30em] text-sm leading-relaxed text-phrase text-ink-soft">
                                予定をならべるだけで、すぐにできます。
                            </p>
                            <Link href="/posts/create" className="btn-primary mt-8 w-full px-6 py-3 sm:w-auto">
                                とある一日をつくる
                                <Icon name="arrow" className="size-4" />
                            </Link>
                        </div>

                        <div className="hidden justify-self-end pr-8 md:col-span-5 md:block" aria-hidden>
                            <ChartBackdrop inset="-inset-6">
                                <DayChart slices={[]} size={260} tooltips={false}>
                                    <span className="font-display text-xs text-ink-mute">まだ白紙の</span>
                                    <span className="mt-1 font-display text-base text-ink">あなたの一日</span>
                                </DayChart>
                            </ChartBackdrop>
                        </div>
                    </div>
                </section>
            )}
        </AppLayout>
    );
}
