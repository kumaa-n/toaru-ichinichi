import type { SVGProps } from 'react';

const paths = {
    plus: <path d="M12 5v14M5 12h14" />,
    heart: <path d="M19.5 12.57 12 20l-7.5-7.43A5 5 0 1 1 12 6.01a5 5 0 1 1 7.5 6.56Z" />,
    trash: (
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7" />
    ),
    up: <path d="m18 15-6-6-6 6" />,
    down: <path d="m6 9 6 6 6-6" />,
    back: <path d="m15 18-6-6 6-6" />,
    clock: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </>
    ),
    check: <path d="M20 6 9 17l-5-5" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    // Xのロゴは線ではなく塗りの図形なので線を消して塗る。
    x: (
        <path
            stroke="none"
            fill="currentColor"
            d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.18h1.7L7.4 4.72H5.58l11.09 14.46Z"
        />
    ),
} as const;

export type IconName = keyof typeof paths;

interface Props extends SVGProps<SVGSVGElement> {
    name: IconName;
    filled?: boolean;
}

export default function Icon({ name, filled = false, className = 'size-5', ...props }: Props) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill={filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className={className}
            {...props}
        >
            {paths[name]}
        </svg>
    );
}
