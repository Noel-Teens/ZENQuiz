const OPTION_COLORS = [
    'var(--option-1)',
    'var(--option-2)',
    'var(--option-3)',
    'var(--option-4)'
];

const OPTION_ICONS = ['▲', '◆', '●', '■'];

export default function OptionButton({ label, text, index, disabled, onClick }) {
    return (
        <button
            className={`option-btn option-${index}`}
            style={{
                '--option-color': OPTION_COLORS[index],
                animationDelay: `${index * 0.08}s`
            }}
            disabled={disabled}
            onClick={onClick}
        >
            <span className="option-icon">{OPTION_ICONS[index]}</span>
            <span className="option-text">{text}</span>
        </button>
    );
}
