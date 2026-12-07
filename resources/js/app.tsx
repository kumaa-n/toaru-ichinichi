import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';

import { trackVisits } from '@/lib/visits';

trackVisits();

void createInertiaApp({
    serverHead: true,
    progress: {
        // app.cssのアクセント色。
        color: '#ac5a36',
    },
});
