function Icon({ size = 24, children }) {
    return (
        <svg
            className="icon"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

export function BackIcon() {
    return <Icon size={20}><path d="m15 5-7 7 7 7" /></Icon>;
}

export function ArrowIcon() {
    return <Icon size={20}><path d="M5 12h14M13 6l6 6-6 6" /></Icon>;
}

export function CheckIcon() {
    return (
        <Icon>
            <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
            <path d="m8 12.5 2.8 2.8L16 9.5" />
        </Icon>
    );
}

export function EyeOffIcon() {
    return (
        <Icon>
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.7 3.6M6.5 6.6A16.5 16.5 0 0 0 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.3-1.6" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </Icon>
    );
}

export function InfoIcon() {
    return (
        <Icon size={20}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8v.01" />
        </Icon>
    );
}

export function WarningIcon() {
    return (
        <Icon size={22}>
            <path d="M12 4 2.5 20h19z" />
            <path d="M12 10v4M12 17v.01" />
        </Icon>
    );
}

// Машина сверху, как на макете. Цвет задаёт currentColor
export function CarIcon() {
    return (
        <svg className="icon" width="28" height="50" viewBox="0 0 28 50" aria-hidden="true">
            <rect x="0" y="14" width="28" height="4" rx="2" fill="currentColor" />
            <rect x="2" y="1" width="24" height="48" rx="8" fill="currentColor" />
            <path d="M5 16q9-5 18 0l-2 6H7z" fill="#26304A" />
            <rect x="7" y="24" width="14" height="10" rx="2" fill="#fff" opacity=".25" />
            <path d="M7 37h14l1.5 5h-17z" fill="#26304A" />
        </svg>
    );
}
