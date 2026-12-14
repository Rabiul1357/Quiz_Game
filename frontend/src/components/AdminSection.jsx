import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileJson,
  FolderPlus,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';

const SAMPLE_JSON_TEMPLATE = {
  chapterTitle: 'Operating Systems Basics',
  subject: 'Computer Science',
  description: 'Processes, threads, scheduling, and memory management',
  questions: [
    {
      question: 'Which scheduling algorithm can cause starvation of low-priority processes?',
      options: {
        A: 'Round Robin',
        B: 'First-Come, First-Served',
        C: 'Priority Scheduling',
        D: 'Shortest Job Next with Aging',
      },
      correctOption: 'C',
      explanation: 'Without aging, low-priority processes may wait indefinitely if higher-priority processes keep arriving.',
      difficulty: 'MEDIUM',
    },
    {
      question: 'Which memory allocation problem occurs when free memory is broken into small non-contiguous blocks?',
      options: {
        A: 'Internal Fragmentation',
        B: 'External Fragmentation',
        C: 'Thrashing',
        D: 'Deadlock',
      },
      correctOption: 'B',
      explanation: 'External fragmentation happens when enough total free memory exists, but it is scattered in non-contiguous chunks.',
      difficulty: 'EASY',
    },
  ],
};

export function AdminSection({ chapters, onRefresh }) {
  const [targetMode, setTargetMode] = useState('fromJson'); // 'fromJson' | 'existing' | 'new'
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(false);

  const [jsonText, setJsonText] = useState(JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2));
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text }
  const [previewInfo, setPreviewInfo] = useState(null);

  // Quick create chapter
  const [blankTitle, setBlankTitle] = useState('');
  const [blankSubject, setBlankSubject] = useState('');
  const [blankDesc, setBlankDesc] = useState('');

  // Question inspector
  const [inspectedChapter, setInspectedChapter] = useState(null);
  const [inspectedQuestions, setInspectedQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  function validateJsonLocally(text) {
    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(list) || list.length === 0) {
        setPreviewInfo({
          valid: false,
          message: 'JSON must be an array of questions or an object containing a non-empty "questions" array.',
        });
        return false;
      }
      const detectedTitle = Array.isArray(parsed)
        ? '(From selected/new chapter)'
        : parsed.chapterTitle || parsed.chapter || '(From selected/new chapter)';
      setPreviewInfo({
        valid: true,
        chapterTitle: detectedTitle,
        count: list.length,
        sampleQuestion: list[0]?.question || list[0]?.questionText || '(Question text)',
      });
      return true;
    } catch (err) {
      setPreviewInfo({ valid: false, message: `Syntax error: ${err.message}` });
      return false;
    }
  }

  async function handleFileSelection(file) {
    if (!file) return;
    setSelectedFile(file);
    try {
      const content = await file.text();
      setJsonText(content);
      validateJsonLocally(content);
      setStatusMessage(null);
    } catch {
      setStatusMessage({ type: 'error', text: 'Could not read the selected file.' });
    }
  }

  async function handleLoadSample() {
    try {
      const sample = await api.getSampleJson();
      const formatted = JSON.stringify(sample, null, 2);
      setJsonText(formatted);
      setSelectedFile(null);
      validateJsonLocally(formatted);
      setStatusMessage(null);
    } catch {
      const formatted = JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2);
      setJsonText(formatted);
      validateJsonLocally(formatted);
    }
  }

  function handleDownloadTemplate() {
    const blob = new Blob([JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample-chapter-mcq.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    setStatusMessage(null);

    if (targetMode === 'existing' && !selectedChapterId) {
      setStatusMessage({ type: 'error', text: 'Please choose an existing target chapter.' });
      return;
    }
    if (targetMode === 'new' && !newTitle.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter a new chapter title.' });
      return;
    }
    if (!validateJsonLocally(jsonText)) {
      setStatusMessage({ type: 'error', text: 'Fix the JSON validation error before uploading.' });
      return;
    }

    const params = { replaceExisting };
    if (targetMode === 'existing') {
      params.chapterId = selectedChapterId;
    } else if (targetMode === 'new') {
      params.chapterTitle = newTitle.trim();
      if (newSubject.trim()) params.subject = newSubject.trim();
      if (newDescription.trim()) params.description = newDescription.trim();
    }

    setUploading(true);
    try {
      const res = selectedFile
        ? await api.uploadJsonFile(selectedFile, params)
        : await api.uploadRawJson(jsonText, params);

      setStatusMessage({
        type: 'success',
        text: `${res.message} Total questions in "${res.chapterTitle}": ${res.totalQuestionsInChapter}.`,
      });
      setSelectedFile(null);
      await onRefresh();
      if (inspectedChapter && inspectedChapter.id === res.chapterId) {
        await inspectChapter(inspectedChapter);
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateBlankChapter(e) {
    e.preventDefault();
    if (!blankTitle.trim()) return;
    setStatusMessage(null);
    try {
      const created = await api.createChapter({
        title: blankTitle.trim(),
        subject: blankSubject.trim() || 'General',
        description: blankDesc.trim(),
      });
      setBlankTitle('');
      setBlankSubject('');
      setBlankDesc('');
      setStatusMessage({ type: 'success', text: `Created chapter "${created.title}".` });
      await onRefresh();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  }

  async function inspectChapter(chapter) {
    setInspectedChapter(chapter);
    setLoadingQuestions(true);
    try {
      const list = await api.getChapterQuestions(chapter.id);
      setInspectedQuestions(list);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setLoadingQuestions(false);
    }
  }

  async function handleDeleteChapter(chapter) {
    if (!window.confirm(`Delete chapter "${chapter.title}" and all its ${chapter.questionCount} questions?`)) {
      return;
    }
    try {
      await api.deleteChapter(chapter.id);
      if (inspectedChapter?.id === chapter.id) {
        setInspectedChapter(null);
        setInspectedQuestions([]);
      }
      setStatusMessage({ type: 'success', text: `Deleted chapter "${chapter.title}".` });
      await onRefresh();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteQuestion(questionId) {
    try {
      await api.deleteQuestion(questionId);
      setInspectedQuestions((prev) => prev.filter((q) => q.id !== questionId));
      await onRefresh();
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  }

  async function handleExportChapter(chapter) {
    try {
      const payload = await api.exportChapterJson(chapter.id);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${chapter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="hero-banner" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)' }}>
        <div>
          <h2>Admin Portal — Chapter-wise JSON MCQ Upload</h2>
          <p>
            Upload <code>.json</code> files or paste JSON arrays directly to add or replace MCQs in
            any chapter. Everything persists directly to your SQL database.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={handleDownloadTemplate}>
          <Download size={16} /> Download Sample JSON
        </button>
      </section>

      {statusMessage && (
        <div className={`alert ${statusMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {statusMessage.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="admin-grid">
        {/* Left: JSON Uploader */}
        <form className="card" onSubmit={handleUploadSubmit}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileJson size={20} color="var(--primary)" /> Upload Questions (JSON)
            </h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLoadSample}>
              Load Sample
            </button>
          </div>

          <div className="field-group">
            <span className="field-label">Target Chapter Destination</span>
            <div className="filter-pills">
              <button
                type="button"
                className={`pill-btn ${targetMode === 'fromJson' ? 'active' : ''}`}
                onClick={() => setTargetMode('fromJson')}
              >
                Read from JSON
              </button>
              <button
                type="button"
                className={`pill-btn ${targetMode === 'existing' ? 'active' : ''}`}
                onClick={() => setTargetMode('existing')}
              >
                Existing Chapter
              </button>
              <button
                type="button"
                className={`pill-btn ${targetMode === 'new' ? 'active' : ''}`}
                onClick={() => setTargetMode('new')}
              >
                New Chapter
              </button>
            </div>
          </div>

          {targetMode === 'existing' && (
            <div className="field-group">
              <label className="field-label" htmlFor="target-chapter-select">
                Select Existing Chapter
              </label>
              <select
                id="target-chapter-select"
                className="select"
                value={selectedChapterId}
                onChange={(e) => setSelectedChapterId(e.target.value)}
              >
                <option value="">-- Choose a chapter --</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.subject} • {c.questionCount} MCQs)
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetMode === 'new' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="two-col">
                <div className="field-group">
                  <label className="field-label">New Chapter Title *</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Data Structures"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Subject</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                  />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">Description</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Optional chapter summary"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>
            </div>
          )}

          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelection(file);
            }}
            onClick={() => document.getElementById('json-file-input')?.click()}
          >
            <input
              id="json-file-input"
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
            />
            <Upload size={22} color="var(--primary)" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
              {selectedFile
                ? `Selected file: ${selectedFile.name}`
                : 'Click or drag & drop a .json file here'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
              Or edit/paste JSON directly in the editor below
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="json-textarea">
              JSON Payload
            </label>
            <textarea
              id="json-textarea"
              className="textarea mono"
              rows={13}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setSelectedFile(null);
              }}
              spellCheck={false}
            />
          </div>

          {previewInfo && (
            <div className={`alert ${previewInfo.valid ? 'alert-info' : 'alert-error'}`}>
              {previewInfo.valid ? (
                <div>
                  <strong>Valid JSON:</strong> {previewInfo.count} question(s) ready for{' '}
                  <strong>{previewInfo.chapterTitle}</strong>. First question:{' '}
                  <em>{previewInfo.sampleQuestion}</em>
                </div>
              ) : (
                <div>{previewInfo.message}</div>
              )}
            </div>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
            />
            Replace existing questions if this chapter already exists
          </label>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => validateJsonLocally(jsonText)}
            >
              Validate JSON
            </button>
            <button type="submit" className="btn btn-primary" disabled={uploading} style={{ flex: 1 }}>
              <Upload size={16} /> {uploading ? 'Uploading to SQL DB...' : 'Upload Chapter MCQs'}
            </button>
          </div>
        </form>

        {/* Right: Chapter Management & JSON Format Reference */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form className="card" onSubmit={handleCreateBlankChapter}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderPlus size={19} color="var(--primary)" /> Create Empty Chapter
            </h3>
            <div className="two-col">
              <input
                className="input"
                type="text"
                placeholder="Chapter title *"
                value={blankTitle}
                onChange={(e) => setBlankTitle(e.target.value)}
                required
              />
              <input
                className="input"
                type="text"
                placeholder="Subject (e.g. Math)"
                value={blankSubject}
                onChange={(e) => setBlankSubject(e.target.value)}
              />
            </div>
            <input
              className="input"
              type="text"
              placeholder="Short description (optional)"
              value={blankDesc}
              onChange={(e) => setBlankDesc(e.target.value)}
            />
            <button type="submit" className="btn btn-outline">
              Add Chapter
            </button>
          </form>

          <div className="card">
            <h3 style={{ margin: 0 }}>Existing Chapters ({chapters.length})</h3>
            {chapters.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-subtle)' }}>No chapters in database yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {chapters.map((chapter) => (
                  <div
                    key={chapter.id}
                    className="question-admin-item"
                    style={{
                      borderColor:
                        inspectedChapter?.id === chapter.id ? 'var(--primary)' : 'var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                      <div>
                        <strong>{chapter.title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
                          {chapter.subject} • {chapter.questionCount} question(s)
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          title="Inspect Questions"
                          onClick={() => inspectChapter(chapter)}
                        >
                          <Eye size={14} /> View
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          title="Export Chapter as JSON"
                          onClick={() => handleExportChapter(chapter)}
                        >
                          <Download size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title="Delete Chapter"
                          onClick={() => handleDeleteChapter(chapter)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h4 style={{ margin: 0 }}>Expected JSON Schema</h4>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Upload either a full chapter object (below) or a plain array <code>[ ... ]</code> of
              question objects when targeting an Existing/New chapter.
            </p>
            <pre className="code-preview">{`{
  "chapterTitle": "Chapter Name",
  "subject": "Subject",
  "description": "Optional summary",
  "questions": [
    {
      "question": "Question text?",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correctOption": "B",
      "explanation": "Optional explanation",
      "difficulty": "EASY | MEDIUM | HARD"
    }
  ]
}`}</pre>
          </div>
        </div>
      </div>

      {/* Chapter Questions Inspector */}
      {inspectedChapter && (
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0 }}>
                Questions in &ldquo;{inspectedChapter.title}&rdquo; ({inspectedQuestions.length})
              </h3>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-subtle)' }}>
                {inspectedChapter.subject}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setInspectedChapter(null);
                setInspectedQuestions([]);
              }}
            >
              Close Inspector
            </button>
          </div>

          {loadingQuestions ? (
            <p style={{ margin: 0 }}>Loading questions...</p>
          ) : inspectedQuestions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-subtle)' }}>
              This chapter currently has no questions.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {inspectedQuestions.map((q, idx) => (
                <div key={q.id} className="question-admin-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <strong>
                      {idx + 1}. {q.question}
                    </strong>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                      <span className="badge badge-count">{q.difficulty}</span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteQuestion(q.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    A) {q.optionA} &nbsp;|&nbsp; B) {q.optionB} &nbsp;|&nbsp; C) {q.optionC}{' '}
                    &nbsp;|&nbsp; D) {q.optionD}
                  </div>
                  <div style={{ fontSize: '0.85rem' }}>
                    Correct: <strong style={{ color: 'var(--success)' }}>{q.correctOption}</strong>
                    {q.explanation ? ` — ${q.explanation}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
