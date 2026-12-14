import { useMemo, useState } from 'react';
import { BookOpen, Play, Search, Trophy, History } from 'lucide-react';
import { QuizPlayer } from './QuizPlayer';

export function UserSection({ chapters, attempts, loading, onRefresh }) {
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [activeSession, setActiveSession] = useState(null); // { chapter, mode }

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(chapters.map((c) => c.subject || 'General'))).sort();
    return ['ALL', ...unique];
  }, [chapters]);

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chapters.filter((c) => {
      const matchesSubject = selectedSubject === 'ALL' || c.subject === selectedSubject;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [chapters, search, selectedSubject]);

  const totalQuestions = useMemo(
    () => chapters.reduce((acc, c) => acc + (c.questionCount || 0), 0),
    [chapters]
  );

  if (activeSession) {
    return (
      <QuizPlayer
        chapter={activeSession.chapter}
        mode={activeSession.mode}
        onExit={() => setActiveSession(null)}
        onQuizSubmitted={onRefresh}
      />
    );
  }

  return (
    <div>
      <section className="hero-banner">
        <div>
          <h2>Practice &amp; Solve Chapter-wise MCQs</h2>
          <p>
            Choose any chapter below to solve questions in <strong>Practice Mode</strong> (instant
            explanations) or take a timed <strong>Exam Mode</strong> test with full review.
          </p>
        </div>
        <div className="hero-stats">
          <div className="hero-stat-pill">
            <strong>{chapters.length}</strong>
            <span>Chapters</span>
          </div>
          <div className="hero-stat-pill">
            <strong>{totalQuestions}</strong>
            <span>Total MCQs</span>
          </div>
          <div className="hero-stat-pill">
            <strong>{attempts.length}</strong>
            <span>Recent Exams</span>
          </div>
        </div>
      </section>

      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            className="input"
            type="text"
            placeholder="Search chapters or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {subjects.map((subject) => (
            <button
              key={subject}
              type="button"
              className={`pill-btn ${selectedSubject === subject ? 'active' : ''}`}
              onClick={() => setSelectedSubject(subject)}
            >
              {subject === 'ALL' ? 'All Subjects' : subject}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card">Loading chapters from database...</div>
      ) : filteredChapters.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={34} style={{ marginBottom: 8, opacity: 0.6 }} />
          <p style={{ margin: 0 }}>
            No matching chapters available yet. Switch to the <strong>Admin Section</strong> to
            upload JSON questions!
          </p>
        </div>
      ) : (
        <div className="chapter-grid">
          {filteredChapters.map((chapter) => (
            <article key={chapter.id} className="card chapter-card">
              <div className="card-top">
                <span className="badge badge-subject">{chapter.subject}</span>
                <span className="badge badge-count">{chapter.questionCount} MCQs</span>
              </div>

              <h3 className="chapter-title">{chapter.title}</h3>
              <p className="chapter-desc">
                {chapter.description || 'Chapter-wise multiple choice question bank.'}
              </p>

              <div className="chapter-meta">
                <span>Attempts: {chapter.attemptCount}</span>
                <span>
                  <Trophy size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                  Best: {chapter.bestScore !== null ? `${chapter.bestScore}%` : '—'}
                </span>
              </div>

              <div className="card-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={chapter.questionCount === 0}
                  onClick={() => setActiveSession({ chapter, mode: 'practice' })}
                >
                  <BookOpen size={15} /> Practice
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={chapter.questionCount === 0}
                  onClick={() => setActiveSession({ chapter, mode: 'exam' })}
                >
                  <Play size={15} /> Start Exam
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {attempts.length > 0 && (
        <section className="card" style={{ marginTop: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={18} color="var(--primary)" />
            <h3 style={{ margin: 0 }}>Recent Exam Attempts</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Chapter</th>
                  <th>Subject</th>
                  <th>Score</th>
                  <th>Correct</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.chapterTitle}</strong>
                    </td>
                    <td>{a.subject}</td>
                    <td>
                      <span
                        className={`badge ${
                          a.scorePercentage >= 75
                            ? 'badge-easy'
                            : a.scorePercentage >= 40
                            ? 'badge-medium'
                            : 'badge-hard'
                        }`}
                      >
                        {a.scorePercentage}%
                      </span>
                    </td>
                    <td>
                      {a.correctAnswers} / {a.totalQuestions}
                    </td>
                    <td style={{ color: 'var(--text-subtle)' }}>
                      {new Date(a.submittedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
