import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../App';
import QuizCard from '../components/QuizCard';

export default function DashboardPage() {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newTitle, setNewTitle] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [serverInfo, setServerInfo] = useState({ lanIP: '...', port: 3000 });
    const navigate = useNavigate();

    useEffect(() => {
        fetchQuizzes();
        fetchServerInfo();
    }, []);

    const fetchServerInfo = async () => {
        // Try Electron IPC first, fall back to API
        if (window.electronAPI) {
            const info = await window.electronAPI.getServerInfo();
            setServerInfo(info);
        } else {
            try {
                const res = await fetch(`${API_BASE}/api/health`);
                const data = await res.json();
                setServerInfo({ lanIP: data.lanIP, port: data.port });
            } catch (e) {
                console.error('Failed to get server info');
            }
        }
    };

    const fetchQuizzes = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/quizzes`);
            const data = await res.json();
            setQuizzes(data);
        } catch (err) {
            console.error('Failed to fetch quizzes:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newTitle.trim()) return;
        try {
            const res = await fetch(`${API_BASE}/api/quizzes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: newTitle.trim() })
            });
            const quiz = await res.json();
            setNewTitle('');
            setShowCreate(false);
            navigate(`/quiz/${quiz.id}`);
        } catch (err) {
            alert('Failed to create quiz');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this quiz and all its questions?')) return;
        try {
            await fetch(`${API_BASE}/api/quizzes/${id}`, { method: 'DELETE' });
            setQuizzes(quizzes.filter(q => q.id !== id));
        } catch (err) {
            alert('Failed to delete quiz');
        }
    };

    const handleDuplicate = async (id) => {
        try {
            const res = await fetch(`${API_BASE}/api/quizzes/${id}/duplicate`, { method: 'POST' });
            await res.json();
            fetchQuizzes();
        } catch (err) {
            alert('Failed to duplicate quiz');
        }
    };

    return (
        <div className="page dashboard-page">
            {/* Header */}
            <header className="dashboard-header">
                <div className="header-left">
                    <h1 className="brand-title">⚡ ZENQuiz</h1>
                    <span className="brand-subtitle">Host Control Panel</span>
                </div>
                <div className="header-right">
                    <div className="server-badge">
                        <span className="server-dot"></span>
                        <span className="server-ip">{serverInfo.lanIP}:{serverInfo.port}</span>
                    </div>
                </div>
            </header>

            {/* Actions Bar */}
            <div className="actions-bar">
                <h2 className="section-title">Your Quizzes <span className="count-badge">{quizzes.length}</span></h2>
                <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                    <span>＋</span> New Quiz
                </button>
            </div>

            {/* Create Quiz Modal */}
            {showCreate && (
                <div className="modal-overlay" onClick={() => setShowCreate(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="modal-title">Create New Quiz</h3>
                        <form onSubmit={handleCreate}>
                            <input
                                type="text"
                                className="input-field"
                                placeholder="Enter quiz title..."
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                autoFocus
                                maxLength={100}
                            />
                            <div className="modal-actions">
                                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={!newTitle.trim()}>
                                    Create Quiz
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Quiz Grid */}
            {loading ? (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading quizzes...</p>
                </div>
            ) : quizzes.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📝</div>
                    <h3>No quizzes yet</h3>
                    <p>Create your first quiz to get started!</p>
                    <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                        Create Quiz
                    </button>
                </div>
            ) : (
                <div className="quiz-grid">
                    {quizzes.map(quiz => (
                        <QuizCard
                            key={quiz.id}
                            quiz={quiz}
                            onEdit={() => navigate(`/quiz/${quiz.id}`)}
                            onDelete={() => handleDelete(quiz.id)}
                            onDuplicate={() => handleDuplicate(quiz.id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
