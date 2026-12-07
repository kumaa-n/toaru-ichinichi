import { router } from '@inertiajs/react';
import { useEffect } from 'react';

const MESSAGE = '入力した内容は保存されません。ページを離れますか？';

/**
 * Inertiaのページ移動ではbeforeunloadが起きないのでbeforeイベントでも止める。
 * フォームの送信（GET以外）は離脱として扱わない。
 */
export function useConfirmLeave(dirty: boolean) {
    useEffect(() => {
        if (!dirty) return;
        const removeBefore = router.on('before', (event) => {
            if (event.detail.visit.method !== 'get') return;
            return window.confirm(MESSAGE);
        });
        const onUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            // preventDefaultだけでは確認を出さない古いブラウザ（Safari 16以前など）のため。
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', onUnload);
        return () => {
            removeBefore();
            window.removeEventListener('beforeunload', onUnload);
        };
    }, [dirty]);
}
