(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const els = {
    topic: $('#topic-select'), topicField: $('#topic-field'), start: $('#start-button'), reset: $('#reset-button'), loadStatus: $('#load-status'),
    modeButtons: [...document.querySelectorAll('[data-mode]')], progressCount: $('#progress-count'), answeredCount: $('#answered-count'), scoreCount: $('#score-count'),
    progressTrack: document.querySelector('[role="progressbar"]'), progressBar: $('#progress-bar'), card: $('#question-card'), empty: $('#empty-state'),
    topicLabel: $('#question-topic'), typeLabel: $('#question-type'), text: $('#question-text'), options: $('#options-list'), feedback: $('#answer-feedback'),
    check: $('#check-button'), next: $('#next-button'), submit: $('#submit-button'), message: $('#session-message'), results: $('#results-panel'),
    resultPercent: $('#result-percent'), resultFraction: $('#result-fraction'), resultCorrect: $('#result-correct'), resultIncorrect: $('#result-incorrect'),
    resultUnanswered: $('#result-unanswered'), review: $('#review-list'), retry: $('#retry-button'),
  };

  const state = { bank: [], mode: 'practice', questions: [], index: 0, answers: new Map(), revealed: new Set(), submitted: false };
  const setText = (element, value) => { if (element) element.textContent = value; };

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy;
  }

  function randomizeAnswers(question) {
    if (question.type !== 'multiple_choice') return { ...question, options: [...question.options] };
    const options = shuffle(question.options.map((option, originalIndex) => ({ option, originalIndex })));
    return { ...question, options: options.map((item) => item.option), correctIndex: options.findIndex((item) => item.originalIndex === question.correctIndex) };
  }

  function groupsBy(items, key) {
    const groups = new Map();
    items.forEach((item) => { if (!groups.has(item[key])) groups.set(item[key], []); groups.get(item[key]).push(item); });
    return [...groups.values()];
  }

  function balancedSelection(pool, total = 30) {
    const target = Math.min(total, pool.length);
    const topicGroups = shuffle(groupsBy(pool, 'topic'));
    const chosen = [];
    const base = topicGroups.length ? Math.floor(target / topicGroups.length) : 0;
    let remainder = topicGroups.length ? target % topicGroups.length : 0;
    topicGroups.forEach((topicItems) => {
      const quota = Math.min(topicItems.length, base + (remainder > 0 ? 1 : 0));
      if (remainder > 0) remainder -= 1;
      const typeGroups = shuffle(groupsBy(shuffle(topicItems), 'type'));
      const typeBase = typeGroups.length ? Math.floor(quota / typeGroups.length) : 0;
      let typeRemainder = typeGroups.length ? quota % typeGroups.length : 0;
      typeGroups.forEach((typeItems) => {
        const typeQuota = Math.min(typeItems.length, typeBase + (typeRemainder > 0 ? 1 : 0));
        if (typeRemainder > 0) typeRemainder -= 1;
        chosen.push(...shuffle(typeItems).slice(0, typeQuota));
      });
    });
    if (chosen.length < target) { const used = new Set(chosen); chosen.push(...shuffle(pool).filter((item) => !used.has(item)).slice(0, target - chosen.length)); }
    return shuffle(chosen).slice(0, target);
  }

  function validateBank(bank) {
    if (!bank || !Array.isArray(bank.questions) || bank.questions.length !== 140) throw new Error('Expected one unified bank of 140 questions.');
    bank.questions.forEach((question, index) => {
      if (!question.question || !question.topic || !question.explanation || !Array.isArray(question.options)) throw new Error(`Incomplete question ${index + 1}.`);
      if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) throw new Error(`Invalid answer index ${index + 1}.`);
    });
  }

  function populateTopics() {
    const topics = [...new Set(state.bank.map((question) => question.topic))].sort((a, b) => a.localeCompare(b));
    els.topic.replaceChildren(new Option('All topics', 'all'), ...topics.map((topic) => new Option(topic, topic)));
  }

  function currentQuestion() { return state.questions[state.index]; }
  function answerFor(index) { return state.answers.get(index); }
  function isRevealed() { return state.submitted || state.revealed.has(state.index); }

  function score() {
    let correct = 0; let unanswered = 0;
    state.questions.forEach((question, index) => { const answer = answerFor(index); if (answer === undefined) unanswered += 1; else if (answer === question.correctIndex) correct += 1; });
    return { correct, unanswered, incorrect: state.questions.length - correct - unanswered };
  }

  function updateProgress() {
    const total = state.questions.length; const answered = state.questions.filter((_, index) => answerFor(index) !== undefined).length; const result = score();
    setText(els.progressCount, `Question ${total ? state.index + 1 : 0} of ${total}`);
    setText(els.answeredCount, `${answered} answered`); setText(els.scoreCount, state.mode === 'practice' && answered ? `Score ${result.correct}/${answered}` : 'Score —');
    els.progressBar.style.width = `${total ? (answered / total) * 100 : 0}%`; els.progressTrack.setAttribute('aria-valuemax', String(total)); els.progressTrack.setAttribute('aria-valuenow', String(answered));
  }

  function renderFeedback(question) {
    if (!isRevealed()) { els.feedback.hidden = true; return; }
    const answer = answerFor(state.index); const correct = answer === question.correctIndex;
    els.feedback.hidden = false; els.feedback.className = `answer-feedback ${correct ? 'is-correct' : 'is-incorrect'}`;
    const title = document.createElement('span'); title.className = 'feedback-title'; title.textContent = answer === undefined ? 'Unanswered' : correct ? 'Correct' : 'Not quite';
    const answerLine = document.createElement('p'); answerLine.className = 'feedback-line'; answerLine.textContent = `Correct answer: ${String.fromCharCode(65 + question.correctIndex)}. ${question.options[question.correctIndex]}`;
    const explanation = document.createElement('p'); explanation.className = 'feedback-line'; explanation.textContent = `Explanation: ${question.explanation}`;
    els.feedback.replaceChildren(title, answerLine, explanation);
  }

  function renderQuestion() {
    const question = currentQuestion();
    if (!question) { els.card.hidden = true; els.empty.hidden = false; updateProgress(); return; }
    els.card.hidden = false; els.empty.hidden = true; setText(els.topicLabel, question.topic); setText(els.typeLabel, question.type === 'true_false' ? 'True / False' : 'Multiple Choice'); setText(els.text, question.question); els.options.replaceChildren();
    question.options.forEach((option, optionIndex) => {
      const label = document.createElement('label'); label.className = 'option-label'; const input = document.createElement('input'); input.type = 'radio'; input.name = 'practice-answer'; input.value = String(optionIndex); input.checked = answerFor(state.index) === optionIndex; input.disabled = isRevealed();
      input.addEventListener('change', () => { state.answers.set(state.index, optionIndex); setText(els.message, state.mode === 'practice' ? 'Answer selected. Check it when you are ready.' : 'Answer recorded for this mock exam.'); updateProgress(); });
      const letter = document.createElement('span'); letter.className = 'option-letter'; letter.textContent = `${String.fromCharCode(65 + optionIndex)}.`; const text = document.createElement('span'); text.className = 'option-text'; text.textContent = option; label.append(input, letter, text); els.options.append(label);
    });
    renderFeedback(question); els.check.hidden = state.mode !== 'practice' || isRevealed(); els.next.hidden = state.mode === 'mock' && !state.submitted && state.index === state.questions.length - 1;
    els.next.textContent = state.index === state.questions.length - 1 ? (state.submitted ? 'Back to result' : 'Finish practice') : state.submitted ? 'Next review' : 'Next question'; els.submit.hidden = state.mode !== 'mock' || state.submitted; updateProgress();
  }

  function renderResults() {
    const result = score(); const total = state.questions.length; setText(els.resultPercent, `${total ? Math.round((result.correct / total) * 100) : 0}%`); setText(els.resultFraction, `${result.correct} / ${total} correct`); setText(els.resultCorrect, String(result.correct)); setText(els.resultIncorrect, String(result.incorrect)); setText(els.resultUnanswered, String(result.unanswered)); els.review.replaceChildren();
    state.questions.forEach((question, index) => { const answer = answerFor(index); const item = document.createElement('li'); item.className = `review-item ${answer === undefined ? 'is-unanswered' : answer === question.correctIndex ? 'is-correct' : 'is-incorrect'}`; const heading = document.createElement('strong'); heading.textContent = `${index + 1}. ${answer === undefined ? 'Unanswered' : answer === question.correctIndex ? 'Correct' : 'Incorrect'} — ${question.topic}`; const prompt = document.createElement('p'); prompt.textContent = question.question; const detail = document.createElement('p'); detail.textContent = `Correct answer: ${String.fromCharCode(65 + question.correctIndex)}. ${question.options[question.correctIndex]} Explanation: ${question.explanation}`; item.append(heading, prompt, detail); els.review.append(item); });
    els.results.hidden = false;
  }

  function startSession() {
    const selectedTopic = state.mode === 'practice' ? els.topic.value : 'all'; const focused = selectedTopic === 'all' ? state.bank : state.bank.filter((question) => question.topic === selectedTopic); let selected = balancedSelection(focused, 30);
    if (selected.length < 30) { const used = new Set(selected); selected = [...selected, ...balancedSelection(state.bank.filter((question) => !used.has(question)), 30 - selected.length)]; }
    state.questions = shuffle(selected).map(randomizeAnswers); state.index = 0; state.answers = new Map(); state.revealed = new Set(); state.submitted = false; els.results.hidden = true; setText(els.message, `New randomized 30-question ${state.mode === 'mock' ? 'mock exam' : 'practice'} ready.`); renderQuestion(); els.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function setMode(mode) { state.mode = mode; const practiceMode = mode === 'practice'; els.topicField.hidden = !practiceMode; els.topic.disabled = !practiceMode; els.topicField.setAttribute('aria-hidden', String(!practiceMode)); els.modeButtons.forEach((button) => { const selected = button.dataset.mode === mode; button.classList.toggle('is-selected', selected); button.setAttribute('aria-pressed', String(selected)); }); setText(els.message, practiceMode ? 'Practice mode reveals feedback after each checked answer.' : 'Mock exam mode keeps answers hidden until submission.'); renderQuestion(); }
  function checkPractice() { if (!currentQuestion()) return; if (answerFor(state.index) === undefined) { setText(els.message, 'Choose an answer before checking.'); els.options.querySelector('input')?.focus(); return; } state.revealed.add(state.index); renderQuestion(); setText(els.message, 'Feedback revealed. Review the explanation before continuing.'); }
  function nextQuestion() { if (!state.questions.length) return; if (state.index < state.questions.length - 1) { state.index += 1; renderQuestion(); els.text.focus(); return; } if (state.submitted) { els.results.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; } state.submitted = true; state.revealed = new Set(state.questions.map((_, index) => index)); renderQuestion(); renderResults(); setText(els.message, `${state.mode === 'mock' ? 'Mock exam' : 'Practice'} complete. Your score and explanations are below.`); els.results.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  function submitMock() { if (!state.questions.length) return; state.submitted = true; state.revealed = new Set(state.questions.map((_, index) => index)); renderQuestion(); renderResults(); setText(els.message, 'Mock exam submitted. Correct answers and explanations are now available below.'); els.results.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  function resetSession() { state.questions = []; state.index = 0; state.answers = new Map(); state.revealed = new Set(); state.submitted = false; els.results.hidden = true; setText(els.message, 'Session reset. Choose a mode and start again.'); renderQuestion(); }

  async function init() { try { const response = await fetch('questions.json', { cache: 'no-store' }); if (!response.ok) throw new Error('Question bank could not be loaded.'); const bank = await response.json(); validateBank(bank); state.bank = bank.questions; populateTopics(); setText(els.loadStatus, '140 questions ready'); setText(els.message, 'Choose a mode and start a randomized 30-question session.'); els.start.disabled = false; updateProgress(); } catch (error) { setText(els.loadStatus, error.message); setText(els.message, 'The practice bank is unavailable. Please reload the page.'); els.start.disabled = true; } }

  els.modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode))); els.start.addEventListener('click', startSession); els.reset.addEventListener('click', resetSession); els.retry.addEventListener('click', startSession); els.next.addEventListener('click', nextQuestion); els.check.addEventListener('click', checkPractice); els.submit.addEventListener('click', submitMock); setMode('practice'); init();
})();
