import type { ReactNode } from 'react';

interface Props {
    children: ReactNode;
    /** 円がグラフからどこまではみ出すか（Tailwindのinsetクラスで指定）。 */
    inset?: string;
    className?: string;
}

/** グラフの後ろに敷くsurface色の円。空き時間の部分が背景に溶け込まないようにする。 */
export default function ChartBackdrop({ children, inset = '-inset-4 sm:-inset-8', className = '' }: Props) {
    return (
        <div className={`relative isolate ${className}`}>
            <div className={`absolute -z-10 rounded-full border border-line bg-surface ${inset}`} aria-hidden />
            {children}
        </div>
    );
}
