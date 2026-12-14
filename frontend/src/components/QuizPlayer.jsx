import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  RotateCcw,
  Send,
  Shuffle,
  XCircle,
  Award,
} from 'lucide-react';
import { api } from '../api';

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizPlayer({ chapter, mode, onExit, onQuizSubmitted }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [difficulty, setDifficulty] = useState('ALL');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getChapterQuestions(chapter.id, difficulty);
        if (!active) return;
        setQuestions(data);
        setCurrentIndex(0);
        setAnswers({});
        setResult(null);
        setElapsedSeconds(0);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [chapter.id, difficulty]);

  useEffect(() => {
    if (loading || result || questions.length === 0) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, result, questions.length]);

  const currentQuestion = questions[currentIndex] || null;

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [questions, answers]
  );

  const practiceStats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    for (const q of questions) {
      const picked = answers[q.id];
      if (!picked) continue;
      if (picked === q.correctOption) correct++;
      else wrong++;
    }
    return { correct, wrong };
  }, [questions, answers]);

  function handleSelectOption(questionId, optionKey) {
    if (result) return;
    if (mode === 'practice' && answers[questionId]) {
      return;
    }
    setAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
  }

  function handleShuffle() {
    if (questions.length <= 1) return;
    const copy = [...questions];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setQuestions(copy);
    setCurrentIndex(0);
  }

  async function handleSubmitExam() {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.submitQuiz(chapter.id, answers);
      setResult(res);
      onQuizSubmitted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
    setElapsedSeconds(0);
  }

  if (loading) {
    return (
      <div className="card">
        <p style={{ margin: 0 }}>Loading questions for {chapter.title}...</p>
      </div>
    );
  }

  if (result) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card" style={{ padding: 28 }}>
          <div className="quiz-header" style={{ marginBottom: 12 }}>
            <div>
              <span className="badge badge-subject">{chapter.subject}</span>
              <h2 style={{ margin: '8px 0 4px' }}>{chapter.title} — Exam Result</h2>
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                Completed in {formatDuration(elapsedSeconds)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={handleReset}>
                <RotateCcw size={16} /> Retake Quiz
              </button>
              <button type="button" className="btn btn-primary" onClick={onExit}>
                <ArrowLeft size={16} /> Back to Chapters
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 12,
              marginTop: 14,
            }}
          >
            <div className="card" style={{ background: 'var(--primary-soft)', borderColor: '#c7d2fe' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}>Score</span>
              <strong style={{ fontSize: '1.7rem', color: 'var(--primary)' }}>
                {result.scorePercentage}%
              </strong>
            </div>
            <div className="card" style={{ background: 'var(--success-soft)', borderColor: '#a7f3d0' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 600 }}>Correct</span>
              <strong style={{ fontSize: '1.7rem', color: 'var(--success)' }}>
                {result.correctAnswers}
              </strong>
            </div>
            <div className="card" style={{ background: 'var(--danger-soft)', borderColor: '#fecaca' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--danger)', fontWeight: 600 }}>Wrong</span>
              <strong style={{ fontSize: '1.7rem', color: 'var(--danger)' }}>
                {result.wrongAnswers}
              </strong>
            </div>
            <div className="card" style={{ background: 'var(--surface-muted)' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', fontWeight: 600 }}>
                Unanswered
              </span>
              <strong style={{ fontSize: '1.7rem' }}>{result.unanswered}</strong>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 8px' }}>Answer Review &amp; Explanations</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {result.reviews.map((item, idx) => {
              const opts = { A: item.optionA, B: item.optionB, C: item.optionC, D: item.optionD };
              return (
                <div key={item.questionId} className="question-admin-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <strong>
                      Q{idx + 1}. {item.question}
                    </strong>
                    {item.correct ? (
                      <span className="badge badge-easy">
                        <CheckCircle2 size={14} /> Correct
                      </span>
                    ) : (
                      <span className="badge badge-hard">
                        <XCircle size={14} /> {item.selectedOption ? 'Incorrect' : 'Skipped'}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Your answer:{' '}
                    <strong>
                      {item.selectedOption
                        ? `${item.selectedOption} (${opts[item.selectedOption]})`
                        : 'Not answered'}
                    </strong>{' '}
                    | Correct answer:{' '}
                    <strong style={{ color: 'var(--success)' }}>
                      {item.correctOption} ({opts[item.correctOption]})
                    </strong>
                  </div>
                  {item.explanation && (
                    <div className="explanation-box" style={{ marginTop: 4 }}>
                      <strong>Explanation:</strong> {item.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="quiz-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={onExit}>
            <ArrowLeft size={15} /> Chapters
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{chapter.title}</h2>
              <span className="badge badge-subject">
                {mode === 'practice' ? 'Practice Mode' : 'Exam Mode'}
              </span>
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-subtle)' }}>
              {chapter.subject} • {questions.length} question(s)
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <button type="button" className="btn btn-outline btn-sm" onClick={handleShuffle}>
            <Shuffle size={15} /> Shuffle
          </button>

          <span className="badge badge-count" style={{ padding: '7px 12px' }}>
            <Clock size={14} /> {formatDuration(elapsedSeconds)}
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {questions.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 12px' }}>
            No questions found for this chapter{difficulty !== 'ALL' ? ` with difficulty ${difficulty}` : ''}.
          </p>
          <button type="button" className="btn btn-outline" onClick={onExit}>
            Back to Chapters
          </button>
        </div>
      ) : (
        <>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.round((answeredCount / questions.length) * 100)}%` }}
            />
          </div>

          <div className="quiz-layout">
            <div className="card" style={{ padding: 26 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-subtle)' }}>
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span
                  className={`badge ${
                    currentQuestion.difficulty === 'EASY'
                      ? 'badge-easy'
                      : currentQuestion.difficulty === 'HARD'
                      ? 'badge-hard'
                      : 'badge-medium'
                  }`}
                >
                  {currentQuestion.difficulty}
                </span>
              </div>

              <h3 className="question-stem">{currentQuestion.question}</h3>

              <div className="options-list">
                {[
                  ['A', currentQuestion.optionA],
                  ['B', currentQuestion.optionB],
                  ['C', currentQuestion.optionC],
                  ['D', currentQuestion.optionD],
                ].map(([key, text]) => {
                  const selected = answers[currentQuestion.id];
                  const isSelected = selected === key;
                  const showReveal = mode === 'practice' && Boolean(selected);
                  const isCorrectOpt = currentQuestion.correctOption === key;

                  let stateClass = '';
                  if (showReveal) {
                    if (isCorrectOpt) stateClass = 'correct';
                    else if (isSelected) stateClass = 'wrong';
                  } else if (isSelected) {
                    stateClass = 'selected';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`option-btn ${stateClass}`}
                      onClick={() => handleSelectOption(currentQuestion.id, key)}
                    >
                      <span className="option-key">{key}</span>
                      <span style={{ flex: 1 }}>{text}</span>
                      {showReveal && isCorrectOpt && <CheckCircle2 size={18} color="#059669" />}
                      {showReveal && isSelected && !isCorrectOpt && <XCircle size={18} color="#dc2626" />}
                    </button>
                  );
                })}
              </div>

              {mode === 'practice' && answers[currentQuestion.id] && (
                <div className="explanation-box">
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {answers[currentQuestion.id] === currentQuestion.correctOption
                      ? 'Correct!'
                      : `Incorrect — Right answer is Option ${currentQuestion.correctOption}`}
                  </div>
                  <div>
                    {currentQuestion.explanation || 'No explanation provided for this question.'}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border)',
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                >
                  Previous
                </button>

                <div style={{ display: 'flex', gap: 10 }}>
                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    >
                      Next Question
                    </button>
                  ) : mode === 'exam' ? (
                    <button
                      type="button"
                      className="btn btn-success"
                      disabled={submitting}
                      onClick={handleSubmitExam}
                    >
                      <Send size={16} /> {submitting ? 'Submitting...' : 'Submit Exam'}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-outline" onClick={handleReset}>
                      <RotateCcw size={16} /> Restart Practice
                    </button>
                  )}
                </div>
              </div>
            </div>

            <aside className="card">
              <h4 style={{ margin: 0 }}>Question Navigator</h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-subtle)' }}>
                {answeredCount} of {questions.length} answered
              </p>

              <div className="palette-grid">
                {questions.map((q, idx) => {
                  const picked = answers[q.id];
                  let cls = '';
                  if (mode === 'practice' && picked) {
                    cls = picked === q.correctOption ? 'right' : 'bad';
                  } else if (picked) {
                    cls = 'answered';
                  }
                  if (idx === currentIndex) cls += ' current';
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className={`palette-btn ${cls}`}
                      onClick={() => setCurrentIndex(idx)}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {mode === 'practice' ? (
                <div
                  style={{
                    paddingTop: 12,
                    borderTop: '1px solid var(--border)',
                    fontSize: '0.85rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ color: 'var(--success)', fontWeight: 700 }}>
                    Correct: {practiceStats.correct}
                  </span>
                  <span style={{ color: 'var(--danger)', fontWeight: 700 }}>
                    Wrong: {practiceStats.wrong}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={submitting}
                  onClick={handleSubmitExam}
                  style={{ width: '100%', marginTop: 6 }}
                >
                  <Award size={16} /> {submitting ? 'Grading...' : 'Finish & Submit Exam'}
                </button>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
