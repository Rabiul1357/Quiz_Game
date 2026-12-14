const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!response.ok) {
    const errorMsg = data?.message || data?.error || `Request failed (${response.status})`;
    throw new Error(errorMsg);
  }
  return data;
}

export const api = {
  getChapters: () => request('/chapters'),

  getChapterQuestions: (chapterId, difficulty = '') => {
    const query = difficulty && difficulty !== 'ALL' ? `?difficulty=${encodeURIComponent(difficulty)}` : '';
    return request(`/chapters/${chapterId}/questions${query}`);
  },

  submitQuiz: (chapterId, answers) =>
    request('/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterId, answers }),
    }),

  getRecentAttempts: () => request('/quiz/attempts'),

  createChapter: (payload) =>
    request('/admin/chapters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deleteChapter: (chapterId) =>
    request(`/admin/chapters/${chapterId}`, {
      method: 'DELETE',
    }),

  deleteQuestion: (questionId) =>
    request(`/admin/questions/${questionId}`, {
      method: 'DELETE',
    }),

  uploadRawJson: (rawJson, params = {}) => {
    const search = new URLSearchParams();
    if (params.chapterId) search.set('chapterId', String(params.chapterId));
    if (params.chapterTitle) search.set('chapterTitle', params.chapterTitle);
    if (params.subject) search.set('subject', params.subject);
    if (params.description) search.set('description', params.description);
    if (params.replaceExisting) search.set('replaceExisting', 'true');
    const qs = search.toString() ? `?${search.toString()}` : '';
    return request(`/admin/upload-json${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: rawJson,
    });
  },

  uploadJsonFile: (file, params = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    const search = new URLSearchParams();
    if (params.chapterId) search.set('chapterId', String(params.chapterId));
    if (params.chapterTitle) search.set('chapterTitle', params.chapterTitle);
    if (params.subject) search.set('subject', params.subject);
    if (params.description) search.set('description', params.description);
    if (params.replaceExisting) search.set('replaceExisting', 'true');
    const qs = search.toString() ? `?${search.toString()}` : '';
    return request(`/admin/upload-json-file${qs}`, {
      method: 'POST',
      body: formData,
    });
  },

  exportChapterJson: (chapterId) => request(`/admin/chapters/${chapterId}/export-json`),

  getSampleJson: () => request('/admin/sample-json'),
};
