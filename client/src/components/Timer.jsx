export default function Timer({ timeRemaining, totalTime }) {
    const percentage = (timeRemaining / totalTime) * 100;
    const isUrgent = timeRemaining <= 5;
    const circumference = 2 * Math.PI * 36;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div className={`timer ${isUrgent ? 'timer-urgent' : ''}`}>
            <svg className="timer-svg" viewBox="0 0 80 80">
                <circle
                    className="timer-track"
                    cx="40" cy="40" r="36"
                    fill="none"
                    strokeWidth="4"
                />
                <circle
                    className="timer-progress"
                    cx="40" cy="40" r="36"
                    fill="none"
                    strokeWidth="4"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                />
            </svg>
            <span className="timer-text">{timeRemaining}</span>
        </div>
    );
}
