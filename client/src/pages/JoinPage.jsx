import { useState } from 'react';

export default function JoinPage({ onJoin }) {
    const [name, setName] = useState('');
    const [pin, setPin] = useState('');
    const [isJoining, setIsJoining] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim() || !pin.trim()) return;
        setIsJoining(true);
        onJoin(name.trim(), pin.trim());
        setTimeout(() => setIsJoining(false), 3000);
    };

    return (
        <div className="page join-page">
            <div className="join-header">
                <div className="logo-icon">⚡</div>
                <h1 className="app-title">ZENQuiz</h1>
                <p className="app-subtitle">Join the game!</p>
            </div>

            <form className="join-form" onSubmit={handleSubmit}>
                <div className="input-group">
                    <label className="input-label" htmlFor="pin">Game PIN</label>
                    <input
                        id="pin"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="input-field pin-input"
                        placeholder="Enter 6-digit PIN"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        maxLength={6}
                        autoComplete="off"
                    />
                </div>

                <div className="input-group">
                    <label className="input-label" htmlFor="name">Your Name</label>
                    <input
                        id="name"
                        type="text"
                        className="input-field"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={20}
                        autoComplete="off"
                    />
                </div>

                <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={!name.trim() || pin.length < 6 || isJoining}
                >
                    {isJoining ? (
                        <span className="btn-loading">
                            <span className="spinner"></span>
                            Joining...
                        </span>
                    ) : (
                        'Join Game'
                    )}
                </button>
            </form>
        </div>
    );
}
