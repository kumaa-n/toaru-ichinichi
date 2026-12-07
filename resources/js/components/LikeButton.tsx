import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';

import Icon from '@/components/icons';

interface Props {
    postId: number;
    count: number;
    liked: boolean;
    /** いいねのあとに読み込み直すprops。数と状態を最新にするため。 */
    reload: string[];
    outlined?: boolean;
    className?: string;
}

export default function LikeButton({ postId, count, liked, reload, outlined = false, className = '' }: Props) {
    // 返事を待たずに表示を切り替え、待つ間に押し直されたら返事のあとに最後の状態を送る。
    const [wanted, setWanted] = useState<boolean | null>(null);
    const wantedRef = useRef<boolean | null>(null);
    const sending = useRef(false);

    const shownLiked = wanted ?? liked;
    const shownCount = count + (shownLiked === liked ? 0 : shownLiked ? 1 : -1);

    function want(next: boolean | null) {
        wantedRef.current = next;
        setWanted(next);
    }

    function send(like: boolean) {
        sending.current = true;
        const options = {
            preserveScroll: true,
            only: reload,
            async: true,
            onFinish: () => {
                sending.current = false;
                const latest = wantedRef.current;
                if (latest !== null && latest !== like) {
                    send(latest);
                } else {
                    want(null);
                }
            },
        };
        if (like) {
            router.post(`/posts/${postId}/like`, {}, options);
        } else {
            router.delete(`/posts/${postId}/like`, options);
        }
    }

    function toggle() {
        const next = !(wantedRef.current ?? liked);
        want(next);
        if (!sending.current) send(next);
    }

    const look = outlined
        ? `gap-2 border px-4 py-[7px] font-medium ${
              shownLiked
                  ? 'border-heart/40 text-heart'
                  : 'border-line-strong text-ink-soft hover:border-heart/40 hover:text-heart'
          }`
        : `min-h-10 gap-1.5 px-2 ${shownLiked ? 'text-heart' : 'text-ink-mute hover:text-heart'}`;

    return (
        <button
            type="button"
            onClick={toggle}
            aria-pressed={shownLiked}
            className={`flex items-center rounded-lg text-sm transition active:translate-y-px ${look} ${className}`}
        >
            <Icon name="heart" filled={shownLiked} className="size-[18px]" />
            <span className={outlined ? '' : 'sr-only'}>いいね</span>
            <span className="tabular-nums">{shownCount}</span>
        </button>
    );
}
