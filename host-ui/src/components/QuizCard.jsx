export default function QuizCard({ quiz, onEdit, onDelete, onDuplicate }) {
    return (
        <div className="quiz-card">
            <div className="quiz-card-body" onClick={onEdit}>
                <h3 className="quiz-card-title">{quiz.title}</h3>
                <div className="quiz-card-meta">
                    <span className="meta-item">📝 {quiz.question_count || 0} questions</span>
                    <span className="meta-item">📅 {new Date(quiz.created_at).toLocaleDateString()}</span>
                </div>
            </div>
            <div className="quiz-card-actions">
                <button className="btn btn-ghost btn-sm" onClick={onEdit} title="Edit">
                    ✏️ Edit
                </button>
                <button className="btn btn-ghost btn-sm" onClick={onDuplicate} title="Duplicate">
                    📋 Duplicate
                </button>
                <button className="btn btn-ghost btn-sm btn-danger-text" onClick={onDelete} title="Delete">
                    🗑️ Delete
                </button>
            </div>
        </div>
    );
}
