import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    lint: {
        ignorePatterns: ['public/**', 'bootstrap/ssr/**', 'storage/**'],
        options: { denyWarnings: true, typeAware: true, typeCheck: true },
    },
    fmt: {
        printWidth: 120,
        tabWidth: 4,
        singleQuote: true,
        ignorePatterns: ['**/*.md', 'resources/views/**'],
    },
    test: {
        include: ['resources/js/**/*.test.ts'],
        environment: 'node',
    },
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: false,
            detectTls: false,
        }),
        inertia(),
        react(),
        tailwindcss(),
    ]),
    server: {
        host: process.env.VITE_HOST ?? 'localhost',
        port: 5173,
        strictPort: true,
        origin: 'http://localhost:5173',
        hmr: { host: 'localhost' },
        cors: { origin: ['http://localhost:8000', 'http://127.0.0.1:8000'] },
        watch: { ignored: ['**/storage/**'], usePolling: process.env.VITE_POLL === 'true' },
    },
});
