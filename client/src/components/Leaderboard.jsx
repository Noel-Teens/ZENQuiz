export default function Leaderboard({ entries, highlightName }) {
    if (!entries || entries.length === 0) return null;

    return (
        <div className="leaderboard">
            <h3 className="leaderboard-title">🏆 Leaderboard</h3>
            <div className="leaderboard-list">
                {entries.map((entry, index) => {
                    const isMe = entry.name.toLowerCase() === highlightName?.toLowerCase();
                    return (
                        <div
                            key={index}
                            className={`leaderboard-row ${isMe ? 'leaderboard-me' : ''}`}
                            style={{ animationDelay: `${index * 0.06}s` }}
                        >
                            <div className="lb-rank">
                                {entry.rank <= 3 ? (
                                    <span className="lb-medal">
                                        {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}
                                    </span>
                                ) : (
                                    <span className="lb-number">#{entry.rank}</span>
                                )}
                            </div>
                            <div className="lb-name">{entry.name}</div>
                            <div className="lb-score">{entry.score.toLocaleString()}</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
