export default function PlayerList({ players }) {
    if (!players || players.length === 0) {
        return (
            <div className="player-list-empty">
                <div className="empty-icon-sm">👥</div>
                <p>Waiting for players to join...</p>
            </div>
        );
    }

    return (
        <div className="player-list">
            <h3 className="player-list-title">Players ({players.length})</h3>
            <div className="player-chips">
                {players.map((player, i) => (
                    <div
                        key={i}
                        className="player-chip"
                        style={{ animationDelay: `${i * 0.05}s` }}
                    >
                        <span className="player-avatar">
                            {player.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="player-name">{player.name}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
