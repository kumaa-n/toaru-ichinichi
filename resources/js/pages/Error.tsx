import { Link } from '@inertiajs/react';

import Icon from '@/components/icons';
import AppLayout from '@/layouts/AppLayout';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function ErrorPage({ error }: Props) {
    const copy =
        error.status === 404
            ? {
                  title: 'ページが見つかりませんでした',
                  body: 'URLが間違っているか、ページがなくなった可能性があります。',
              }
            : error.status === 429
              ? { title: '操作が続いたので、少し止めています', body: '1分ほどおいてもう一度お試しください。' }
              : { title: 'うまく表示できませんでした', body: '時間をおいてもう一度開いてみてください。' };

    return (
        <AppLayout>
            <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
                <h1 className="font-display text-2xl leading-snug font-medium text-phrase text-ink sm:text-[28px]">
                    {copy.title}
                </h1>
                <p className="mt-4 max-w-[34em] text-sm leading-relaxed text-phrase text-ink-soft">{copy.body}</p>
                <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
                    <Link href="/posts" className="btn-primary px-6 py-3">
                        みんなの一日を見る
                        <Icon name="arrow" className="size-4" />
                    </Link>
                    <Link href="/" className="link-arrow self-center sm:self-auto">
                        トップへ
                    </Link>
                </div>
            </section>
        </AppLayout>
    );
}
