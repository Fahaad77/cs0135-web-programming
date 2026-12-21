(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const els = {
    model: $('#model-select'),
    topic: $('#topic-select'),
    start: $('#start-button'),
    reset: $('#reset-button'),
    loadStatus: $('#load-status'),
    modeButtons: Array.from(document.querySelectorAll('[data-mode]')),
    progressCount: $('#progress-count'),
    answeredCount: $('#answered-count'),
    scoreCount: $('#score-count'),
    progressTrack: document.querySelector('[role="progressbar"]'),
    progressBar: $('#progress-bar'),
    card: $('#question-card'),
    empty: $('#empty-state'),
    topicLabel: $('#question-topic'),
    typeLabel: $('#question-type'),
    idLabel: $('#question-id'),
    number: $('#question-number'),
    text: $('#question-text'),
    options: $('#options-list'),
    feedback: $('#answer-feedback'),
    previous: $('#previous-button'),
    check: $('#check-button'),
    next: $('#next-button'),
    submit: $('#submit-button'),
    message: $('#session-message'),
    results: $('#results-panel'),
    resultPercent: $('#result-percent'),
    resultFraction: $('#result-fraction'),
    resultCorrect: $('#result-correct'),
    resultIncorrect: $('#result-incorrect'),
    resultUnanswered: $('#result-unanswered'),
    review: $('#review-list'),
    retry: $('#retry-button'),
  };

  const API_BASE = (document.body.dataset.practiceApi || '').replace(/\/$/, '');
  const state = {
    mode: 'practice',
    sessionId: null,
    question: null,
    position: 0,
    total: 0,
    answered: 0,
    correct: 0,
    selected: undefined,
    answeredCurrent: false,
    submitted: false,
  };

  function setText(element, value) {
    if (element) element.textContent = value;
  }

  async function api(path, body) {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Practice service returned ${response.status}.`);
    return data;
  }

  function turnstileToken() {
    return document.querySelector('[name="cf-turnstile-response"]')?.value || '';
  }

  function updateProgress() {
    const total = state.total;
    setText(els.progressCount, `Question ${state.position} of ${total}`);
    setText(els.answeredCount, `${state.answered} answered`);
    setText(els.scoreCount, state.mode === 'practice' && state.answered ? `Score ${state.correct}/${state.answered}` : 'Score —');
    els.progressBar.style.width = `${total ? (state.answered / total) * 100 : 0}%`;
    els.progressTrack.setAttribute('aria-valuemax', String(total));
    els.progressTrack.setAttribute('aria-valuenow', String(state.answered));
    els.progressTrack.setAttribute('aria-valuetext', `${state.answered} of ${total} answered`);
  }

  function renderFeedback(result) {
    els.feedback.replaceChildren();
    if (!result) {
      els.feedback.hidden = true;
      return;
    }
    els.feedback.hidden = false;
    els.feedback.className = `answer-feedback ${result.correct ? 'is-correct' : 'is-incorrect'}`;
    const title = document.createElement('span');
    title.className = 'feedback-title';
    title.textContent = result.correct ? 'Correct' : 'Not quite';
    const answer = document.createElement('p');
    answer.className = 'feedback-line';
    answer.textContent = `Correct answer: ${result.correctAnswer}`;
    const explanation = document.createElement('p');
    explanation.className = 'feedback-line';
    explanation.textContent = `Explanation: ${result.explanation}`;
    els.feedback.append(title, answer, explanation);
  }

  function renderQuestion() {
    const question = state.question;
    if (!question) {
      els.card.hidden = true;
      els.empty.hidden = false;
      updateProgress();
      return;
    }
    els.card.hidden = false;
    els.empty.hidden = true;
    setText(els.topicLabel, question.topic);
    setText(els.typeLabel, question.type === 'true_false' ? 'True / False' : 'Multiple Choice');
    setText(els.idLabel, question.id);
    setText(els.number, `Question ${state.position} of ${state.total}`);
    setText(els.text, question.question);
    els.options.replaceChildren();
    question.options.forEach((option, index) => {
      const label = document.createElement('label');
      label.className = 'option-label';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `question-${question.id}`;
      input.value = String(index);
      input.checked = state.selected === index;
      input.disabled = state.answeredCurrent || state.submitted;
      input.addEventListener('change', () => {
        state.selected = index;
        setText(els.message, state.mode === 'practice' ? 'Answer selected. Check it when you are ready.' : 'Answer selected. Continue or submit when ready.');
      });
      const letter = document.createElement('span');
      letter.className = 'option-letter';
      letter.textContent = `${String.fromCharCode(65 + index)}.`;
      const text = document.createElement('span');
      text.className = 'option-text';
      text.textContent = option;
      label.append(input, letter, text);
      els.options.append(label);
    });
    els.previous.disabled = true;
    els.check.hidden = state.mode !== 'practice' || state.answeredCurrent;
    els.next.hidden = state.mode === 'mock' && state.submitted;
    els.next.textContent = state.position === state.total ? 'Finish practice' : 'Next question';
    els.submit.hidden = state.mode !== 'mock' || state.submitted;
    renderFeedback(null);
    updateProgress();
  }

  async function answerCurrent() {
    if (!state.question || state.answeredCurrent) return true;
    if (state.selected === undefined) {
      setText(els.message, 'Choose an answer before continuing.');
      els.options.querySelector('input')?.focus();
      return false;
    }
    const result = await api(`/api/session/${state.sessionId}/answer`, { answerIndex: state.selected });
    state.answeredCurrent = true;
    state.answered += 1;
    if (state.mode === 'practice' && result.correct) state.correct += 1;
    renderQuestion();
    if (state.mode === 'practice') renderFeedback(result);
    setText(els.message, state.mode === 'practice' ? 'Feedback revealed. Review the explanation before continuing.' : 'Answer recorded for this mock exam.');
    return true;
  }

  async function finishSession() {
    const result = await api(`/api/session/${state.sessionId}/submit`, { turnstileToken: turnstileToken() });
    state.submitted = true;
    const correct = Number(result.correct || 0);
    const total = Number(result.total || state.total);
    setText(els.resultPercent, `${total ? Math.round((correct / total) * 100) : 0}%`);
    setText(els.resultFraction, `${correct} / ${total} correct`);
    setText(els.resultCorrect, String(correct));
    setText(els.resultIncorrect, String(result.incorrect || 0));
    setText(els.resultUnanswered, String(result.unanswered || 0));
    els.review.replaceChildren();
    const note = document.createElement('li');
    note.className = 'review-item';
    note.textContent = 'Detailed feedback remains available through the protected session, one question at a time.';
    els.review.append(note);
    els.results.hidden = false;
    renderQuestion();
    setText(els.message, 'Session submitted. Your score is available below.');
    els.results.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  async function nextQuestion() {
    if (!state.question) return;
    if (!await answerCurrent()) return;
    if (state.position === state.total) {
      await finishSession();
      return;
    }
    const result = await api(`/api/session/${state.sessionId}/next`, {});
    state.question = result.question;
    state.position += 1;
    state.selected = undefined;
    state.answeredCurrent = false;
    renderQuestion();
    els.text.focus();
  }

  async function submitMock() {
    if (state.selected !== undefined && !state.answeredCurrent && !await answerCurrent()) return;
    await finishSession();
  }

  async function startSession() {
    if (!API_BASE) {
      setText(els.loadStatus, 'Protected service not deployed');
      setText(els.message, 'The protected practice service is not connected yet. Please use the study guide while deployment is pending.');
      return;
    }
    try {
      const result = await api('/api/session/start', {
        mode: state.mode,
        modelId: els.model.value,
        topic: els.topic.value,
        turnstileToken: turnstileToken(),
      });
      state.sessionId = result.sessionId;
      state.question = result.question;
      state.position = result.question.number;
      state.total = result.question.total;
      state.answered = 0;
      state.correct = 0;
      state.selected = undefined;
      state.answeredCurrent = false;
      state.submitted = false;
      els.results.hidden = true;
      setText(els.loadStatus, 'Protected session ready');
      setText(els.message, 'New randomized protected session ready.');
      renderQuestion();
      els.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (error) {
      setText(els.loadStatus, 'Protected service unavailable');
      setText(els.message, error.message);
    }
  }

  function resetSession() {
    state.sessionId = null;
    state.question = null;
    state.position = 0;
    state.total = 0;
    state.answered = 0;
    state.correct = 0;
    state.selected = undefined;
    state.answeredCurrent = false;
    state.submitted = false;
    els.results.hidden = true;
    setText(els.loadStatus, API_BASE ? 'Protected service ready' : 'Protected service not deployed');
    setText(els.message, 'Session reset. Start a protected session when ready.');
    renderQuestion();
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeButtons.forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    setText(els.message, mode === 'practice' ? 'Practice mode reveals feedback after each server-checked answer.' : 'Mock exam mode keeps answers hidden until server-side submission.');
  }

  els.modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  els.start.addEventListener('click', startSession);
  els.reset.addEventListener('click', resetSession);
  els.retry.addEventListener('click', startSession);
  els.next.addEventListener('click', () => nextQuestion().catch((error) => setText(els.message, error.message)));
  els.check.addEventListener('click', () => answerCurrent().catch((error) => setText(els.message, error.message)));
  els.submit.addEventListener('click', () => submitMock().catch((error) => setText(els.message, error.message)));
  setText(els.loadStatus, API_BASE ? 'Protected service ready' : 'Protected service not deployed');
  setText(els.message, API_BASE ? 'Sign in and complete verification to begin.' : 'The protected practice service is not deployed yet.');
  updateProgress();
})();
