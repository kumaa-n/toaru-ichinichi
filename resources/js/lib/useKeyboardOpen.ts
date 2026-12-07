import { useEffect, useState } from 'react';

const KEYBOARD_MIN_HEIGHT = 150;

function isTextField(element: Element | null): boolean {
    return element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && element.type === 'text');
}

/** iPhoneのSafariはキーボードが出てもinnerHeightを変えずvisualViewportだけを縮めるので、その差で見分ける。 */
export function useKeyboardOpen(): boolean {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        const update = () =>
            setOpen(
                isTextField(document.activeElement) &&
                    window.innerHeight - viewport.height * viewport.scale > KEYBOARD_MIN_HEIGHT,
            );
        viewport.addEventListener('resize', update);
        document.addEventListener('focusin', update);
        document.addEventListener('focusout', update);
        return () => {
            viewport.removeEventListener('resize', update);
            document.removeEventListener('focusin', update);
            document.removeEventListener('focusout', update);
        };
    }, []);

    return open;
}
