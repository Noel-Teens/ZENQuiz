export default function WaitingRoom({ playerName, quizTitle }) {
    return (
        <div className="page waiting-page">
            <div className="waiting-content">
                <div className="waiting-icon">
                    <div className="pulse-ring"></div>
                    <div className="pulse-ring delay-1"></div>
                    <div className="pulse-ring delay-2"></div>
                    <span className="waiting-emoji">🎮</span>
                </div>

                <h1 className="waiting-title">You're in!</h1>
                <div className="player-badge">
                    <span className="badge-icon">👤</span>
                    <span className="badge-name">{playerName}</span>
                </div>

                <div className="quiz-info">
                    <p className="quiz-label">Quiz</p>
                    <p className="quiz-name">{quizTitle}</p>
                </div>

                <p className="waiting-message">Waiting for host to start the game...</p>

                <div className="dots-loader">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        </div>
    );
}
