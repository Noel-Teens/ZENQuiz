import Timer from '../components/Timer';
import OptionButton from '../components/OptionButton';

const OPTION_KEYS = ['a', 'b', 'c', 'd'];
const OPTION_LABELS = { a: 'A', b: 'B', c: 'C', d: 'D' };

export default function QuestionPage({
    question,
    timeRemaining,
    totalTime,
    onAnswer,
    hasAnswered,
    answerResult
}) {
    if (!question) return null;

    const { question: q, questionIndex, totalQuestions } = question;
    const options = [
        { key: 'a', text: q.option_a },
        { key: 'b', text: q.option_b },
        { key: 'c', text: q.option_c },
        { key: 'd', text: q.option_d }
    ].filter(o => o.text); // Only show non-null options

    return (
        <div className="page question-page">
            {/* Header with timer and progress */}
            <div className="question-header">
                <div className="question-progress">
                    <span className="progress-current">{questionIndex + 1}</span>
                    <span className="progress-separator">/</span>
                    <span className="progress-total">{totalQuestions}</span>
                </div>
                <Timer timeRemaining={timeRemaining} totalTime={totalTime} />
            </div>

            {/* Timer bar */}
            <div className="timer-bar-container">
                <div
                    className="timer-bar"
                    style={{
                        width: `${(timeRemaining / totalTime) * 100}%`,
                        backgroundColor: timeRemaining <= 5 ? 'var(--color-danger)' : 'var(--color-primary)'
                    }}
                />
            </div>

            {/* Question text */}
            <div className="question-body">
                <h2 className="question-text">{q.question_text}</h2>
            </div>

            {/* Answer result overlay */}
            {answerResult && (
                <div className={`answer-feedback ${answerResult.isCorrect ? 'correct' : 'incorrect'}`}>
                    <div className="feedback-icon">
                        {answerResult.isCorrect ? '✅' : '❌'}
                    </div>
                    <div className="feedback-text">
                        {answerResult.isCorrect ? 'Correct!' : 'Wrong!'}
                    </div>
                    <div className="feedback-points">
                        {answerResult.isCorrect ? `+${answerResult.points} pts` : `Answer: ${OPTION_LABELS[answerResult.correctOption]}`}
                    </div>
                    <div className="feedback-total">
                        Total: {answerResult.totalScore} pts
                    </div>
                </div>
            )}

            {/* Options */}
            {!answerResult && (
                <div className="options-grid">
                    {options.map((option, index) => (
                        <OptionButton
                            key={option.key}
                            label={OPTION_LABELS[option.key]}
                            text={option.text}
                            index={index}
                            disabled={hasAnswered}
                            onClick={() => onAnswer(option.key)}
                        />
                    ))}
                </div>
            )}

            {/* Waiting indicator after answering but before result */}
            {hasAnswered && !answerResult && (
                <div className="waiting-answer">
                    <div className="spinner"></div>
                    <p>Answer submitted!</p>
                </div>
            )}
        </div>
    );
}
