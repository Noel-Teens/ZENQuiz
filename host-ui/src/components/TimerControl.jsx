export default function TimerControl({ timeRemaining, totalTime }) {
    const percentage = totalTime > 0 ? (timeRemaining / totalTime) * 100 : 0;
    const isUrgent = timeRemaining <= 5 && timeRemaining > 0;

    return (
        <div className={`timer-control ${isUrgent ? 'urgent' : ''}`}>
            <div className="timer-circle">
                <svg viewBox="0 0 60 60" className="timer-svg-host">
                    <circle
                        cx="30" cy="30" r="26"
                        fill="none"
                        stroke="var(--bg-elevated)"
                        strokeWidth="4"
                    />
                    <circle
                        cx="30" cy="30" r="26"
                        fill="none"
                        stroke={isUrgent ? 'var(--color-danger)' : 'var(--color-primary)'}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={2 * Math.PI * 26 * (1 - percentage / 100)}
                        transform="rotate(-90 30 30)"
                        style={{ transition: 'stroke-dashoffset 1s linear' }}
                    />
                </svg>
                <span className="timer-value">{timeRemaining}</span>
            </div>
        </div>
    );
}
