import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export default function Toast() {
    const { toast } = usePage().flash;
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        if (typeof toast !== 'string') return;

        setMessage(toast);
        const timer = setTimeout(() => setMessage(null), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    if (!message) return null;

    return (
        <div
            role="status"
            className="fixed top-24 left-1/2 z-50 flex -translate-x-1/2 animate-toast-in items-center gap-3 rounded-lg bg-surface py-3 pr-5 pl-4 text-sm text-ink shadow-hair motion-reduce:animate-none"
        >
            <span className="h-4 w-0.5 rounded-full bg-accent" />
            {message}
        </div>
    );
}
