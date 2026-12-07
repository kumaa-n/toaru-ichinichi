import type { ReactNode } from 'react';

interface Props {
    title: ReactNode;
    as?: 'h1' | 'h2';
    children?: ReactNode;
}

export default function SectionHeading({ title, as: Tag = 'h2', children }: Props) {
    return (
        <div className="flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
            <Tag className="font-display text-2xl font-medium text-ink sm:text-[28px]">{title}</Tag>
            {children}
        </div>
    );
}
