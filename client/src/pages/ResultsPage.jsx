import Leaderboard from '../components/Leaderboard';

export default function ResultsPage({ playerName, leaderboard, onPlayAgain }) {
    const playerResult = leaderboard.find(
        (p) => p.name.toLowerCase() === playerName.toLowerCase()
    );

    const rank = playerResult?.rank || '—';
    const score = playerResult?.score || 0;

    const getMedalEmoji = (r) => {
        if (r === 1) return '🥇';
        if (r === 2) return '🥈';
        if (r === 3) return '🥉';
        return '🏅';
    };

    const getRankMessage = (r) => {
        if (r === 1) return 'Champion! 🎉';
        if (r === 2) return 'Amazing! 🔥';
        if (r === 3) return 'Great job! ⭐';
        if (r <= 5) return 'Well played! 👏';
        return 'Good effort! 💪';
    };

    return (
        <div className="page results-page">
            <div className="results-header">
                <h1 className="results-title">Game Over!</h1>
            </div>

            <div className="personal-result">
                <div className="result-medal">{getMedalEmoji(rank)}</div>
                <div className="result-rank">#{rank}</div>
                <div className="result-name">{playerName}</div>
                <div className="result-score">{score.toLocaleString()} pts</div>
                <div className="result-message">{getRankMessage(rank)}</div>
            </div>

            <Leaderboard entries={leaderboard} highlightName={playerName} />

            <button className="btn btn-primary btn-lg" onClick={onPlayAgain}>
                Play Again
            </button>
        </div>
    );
}
