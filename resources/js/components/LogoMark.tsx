/** public/favicon.svgも同じ形なので変えるときは両方そろえる。 */
export default function LogoMark({ className = 'size-6' }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden>
            <path fill="#ac5a36" d="M16.0 1.0A15.0 15.0 0 0 1 24.817 28.135L20.114 21.663A7.0 7.0 0 0 0 16.0 9.0Z" />
            <path fill="#8e9c7a" d="M23.5 28.99A15.0 15.0 0 0 1 1.082 17.568L9.038 16.732A7.0 7.0 0 0 0 19.5 22.062Z" />
            <path fill="#93a9c9" d="M1.0 16.0A15.0 15.0 0 0 1 14.432 1.082L15.268 9.038A7.0 7.0 0 0 0 9.0 16.0Z" />
        </svg>
    );
}
