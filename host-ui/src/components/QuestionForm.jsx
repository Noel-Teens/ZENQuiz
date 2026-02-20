import { useState, useEffect } from 'react';

export default function QuestionForm({ question, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        question_text: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'a',
        time_limit: 20
    });

    useEffect(() => {
        if (question) {
            setFormData({
                question_text: question.question_text || '',
                option_a: question.option_a || '',
                option_b: question.option_b || '',
                option_c: question.option_c || '',
                option_d: question.option_d || '',
                correct_option: question.correct_option || 'a',
                time_limit: question.time_limit || 20
            });
        }
    }, [question]);

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.question_text.trim() || !formData.option_a.trim() || !formData.option_b.trim()) {
            alert('Question text, Option A and Option B are required');
            return;
        }
        onSubmit(formData);
    };

    return (
        <form className="question-form" onSubmit={handleSubmit}>
            <h3 className="form-title">{question ? 'Edit Question' : 'Add Question'}</h3>

            <div className="form-group">
                <label className="form-label">Question Text</label>
                <textarea
                    className="input-field textarea"
                    placeholder="Enter your question..."
                    value={formData.question_text}
                    onChange={(e) => handleChange('question_text', e.target.value)}
                    rows={3}
                    required
                />
            </div>

            <div className="options-form-grid">
                {['a', 'b', 'c', 'd'].map(key => (
                    <div key={key} className="form-group">
                        <label className="form-label">
                            Option {key.toUpperCase()}
                            {key <= 'b' && <span className="required">*</span>}
                        </label>
                        <div className="option-input-row">
                            <input
                                type="radio"
                                name="correct_option"
                                className="radio-correct"
                                checked={formData.correct_option === key}
                                onChange={() => handleChange('correct_option', key)}
                                title="Mark as correct"
                            />
                            <input
                                type="text"
                                className={`input-field ${formData.correct_option === key ? 'input-correct' : ''}`}
                                placeholder={`Option ${key.toUpperCase()}`}
                                value={formData[`option_${key}`]}
                                onChange={(e) => handleChange(`option_${key}`, e.target.value)}
                                required={key <= 'b'}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="form-group">
                <label className="form-label">Time Limit (seconds)</label>
                <input
                    type="number"
                    className="input-field time-input"
                    value={formData.time_limit}
                    onChange={(e) => handleChange('time_limit', Math.max(5, Math.min(120, parseInt(e.target.value) || 20)))}
                    min={5}
                    max={120}
                />
            </div>

            <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                    {question ? 'Update Question' : 'Add Question'}
                </button>
            </div>
        </form>
    );
}
