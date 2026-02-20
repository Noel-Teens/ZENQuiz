import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_BASE } from '../App';
import QuestionForm from '../components/QuestionForm';

export default function QuizBuilderPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingTitle, setEditingTitle] = useState(false);
    const [title, setTitle] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);

    useEffect(() => {
        fetchQuiz();
    }, [id]);

    const fetchQuiz = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/quizzes/${id}`);
            const data = await res.json();
            setQuiz(data);
            setTitle(data.title);
            setQuestions(data.questions || []);
        } catch (err) {
            console.error('Failed to fetch quiz:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateTitle = async () => {
        if (!title.trim() || title === quiz.title) {
            setEditingTitle(false);
            setTitle(quiz.title);
            return;
        }
        try {
            await fetch(`${API_BASE}/api/quizzes/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: title.trim() })
            });
            setQuiz({ ...quiz, title: title.trim() });
            setEditingTitle(false);
        } catch (err) {
            alert('Failed to update title');
        }
    };

    const handleAddQuestion = async (questionData) => {
        try {
            const res = await fetch(`${API_BASE}/api/quizzes/${id}/questions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(questionData)
            });
            const q = await res.json();
            setQuestions([...questions, q]);
            setShowAddForm(false);
        } catch (err) {
            alert('Failed to add question');
        }
    };

    const handleUpdateQuestion = async (questionId, questionData) => {
        try {
            const res = await fetch(`${API_BASE}/api/questions/${questionId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(questionData)
            });
            const updated = await res.json();
            setQuestions(questions.map(q => q.id === questionId ? updated : q));
            setEditingQuestion(null);
        } catch (err) {
            alert('Failed to update question');
        }
    };

    const handleDeleteQuestion = async (questionId) => {
        if (!confirm('Delete this question?')) return;
        try {
            await fetch(`${API_BASE}/api/questions/${questionId}`, { method: 'DELETE' });
            setQuestions(questions.filter(q => q.id !== questionId));
        } catch (err) {
            alert('Failed to delete question');
        }
    };

    const handleStartSession = async () => {
        if (questions.length === 0) {
            alert('Add at least one question before starting a session.');
            return;
        }
        try {
            const res = await fetch(`${API_BASE}/api/sessions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quiz_id: parseInt(id) })
            });
            const session = await res.json();
            navigate(`/session/${session.id}`);
        } catch (err) {
            alert('Failed to start session');
        }
    };

    if (loading) {
        return (
            <div className="page loading-state">
                <div className="spinner"></div>
                <p>Loading quiz...</p>
            </div>
        );
    }

    return (
        <div className="page builder-page">
            {/* Header */}
            <header className="builder-header">
                <button className="btn btn-ghost btn-icon" onClick={() => navigate('/')}>
                    ← Back
                </button>
                <div className="builder-title-area">
                    {editingTitle ? (
                        <input
                            className="input-field title-input"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onBlur={handleUpdateTitle}
                            onKeyDown={(e) => e.key === 'Enter' && handleUpdateTitle()}
                            autoFocus
                        />
                    ) : (
                        <h1 className="builder-title" onClick={() => setEditingTitle(true)}>
                            {quiz.title} <span className="edit-hint">✏️</span>
                        </h1>
                    )}
                </div>
                <button className="btn btn-success" onClick={handleStartSession}>
                    🚀 Start Session
                </button>
            </header>

            {/* Questions List */}
            <div className="questions-section">
                <div className="questions-header">
                    <h2 className="section-title">
                        Questions <span className="count-badge">{questions.length}</span>
                    </h2>
                    <button className="btn btn-primary btn-sm" onClick={() => { setShowAddForm(true); setEditingQuestion(null); }}>
                        ＋ Add Question
                    </button>
                </div>

                {/* Add / Edit Form */}
                {(showAddForm || editingQuestion) && (
                    <div className="question-form-wrapper">
                        <QuestionForm
                            question={editingQuestion}
                            onSubmit={editingQuestion
                                ? (data) => handleUpdateQuestion(editingQuestion.id, data)
                                : handleAddQuestion
                            }
                            onCancel={() => { setShowAddForm(false); setEditingQuestion(null); }}
                        />
                    </div>
                )}

                {/* Questions List */}
                {questions.length === 0 && !showAddForm ? (
                    <div className="empty-state small">
                        <p>No questions yet. Add your first question!</p>
                    </div>
                ) : (
                    <div className="questions-list">
                        {questions.map((q, index) => (
                            <div key={q.id} className="question-card">
                                <div className="question-number">Q{index + 1}</div>
                                <div className="question-content">
                                    <p className="question-text-preview">{q.question_text}</p>
                                    <div className="question-options-preview">
                                        {['a', 'b', 'c', 'd'].map(key => {
                                            const val = q[`option_${key}`];
                                            if (!val) return null;
                                            return (
                                                <span
                                                    key={key}
                                                    className={`option-tag ${q.correct_option === key ? 'correct' : ''}`}
                                                >
                                                    {key.toUpperCase()}: {val}
                                                </span>
                                            );
                                        })}
                                    </div>
                                    <span className="question-timer-badge">⏱ {q.time_limit}s</span>
                                </div>
                                <div className="question-actions">
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => { setEditingQuestion(q); setShowAddForm(false); }}
                                        title="Edit"
                                    >
                                        ✏️
                                    </button>
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => handleDeleteQuestion(q.id)}
                                        title="Delete"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
