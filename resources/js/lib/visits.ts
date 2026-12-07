import { router } from '@inertiajs/react';

// ひとつ前に見ていたページのURL。「戻る」リンクで来たページへ戻れるようにするため。
let current: string | null = null;
let previous: string | null = null;

export function trackVisits() {
    router.on('navigate', (event) => {
        const url = event.detail.page.url;
        if (url === current) return;
        previous = current;
        current = url;
    });
}

/** 外から直接来たときはnull。 */
export function previousUrl(): string | null {
    return previous;
}
