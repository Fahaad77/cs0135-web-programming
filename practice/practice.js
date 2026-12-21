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

  const state = {
    bank: null,
    mode: 'practice',
    modelId: 'model-1',
    topic: 'all',
    questions: [],
    index: 0,
    answers: new Map(),
    revealed: new Set(),
    submitted: false,
  };

  function setText(element, value) {
    element.textContent = value;
  }

  function shuffleQuestions(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randomizeAnswerPositions(question) {
    const copy = { ...question, options: [...question.options] };
    if (question.type !== 'multiple_choice') return copy;

    const answerPairs = question.options.map((option, index) => ({
      option,
      originalIndex: index,
    }));
    const shuffledAnswers = shuffleQuestions(answerPairs);
    copy.options = shuffledAnswers.map((answer) => answer.option);
    copy.correctIndex = shuffledAnswers.findIndex((answer) => answer.originalIndex === question.correctIndex);
    return copy;
  }

  function validateBank(bank) {
    if (!bank || !Array.isArray(bank.models) || bank.models.length !== 4) {
      throw new Error('The question bank must contain four models.');
    }
    const ids = new Set();
    let total = 0;
    for (const model of bank.models) {
      if (!Array.isArray(model.questions)) throw new Error('Missing questions in ' + model.id + '.');
      for (const question of model.questions) {
        if (ids.has(question.id)) throw new Error('Duplicate question ID: ' + question.id);
        ids.add(question.id);
        total += 1;
        if (!question.question || !question.topic || !question.explanation || !Array.isArray(question.options)) {
          throw new Error('Incomplete question: ' + question.id);
        }
        if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) {
          throw new Error('Invalid answer index: ' + question.id);
        }
      }
    }
    if (total !== 140) throw new Error('Expected 140 questions, found ' + total + '.');
  }

  function modelQuestions() {
    if (!state.bank) return [];
    const selected = state.modelId === 'mixed'
      ? state.bank.models.flatMap((model) => model.questions)
      : (state.bank.models.find((model) => model.id === state.modelId)?.questions || []);
    const filtered = state.topic === 'all'
      ? selected
      : selected.filter((question) => question.topic === state.topic);
    return shuffleQuestions(filtered).map(randomizeAnswerPositions);
  }

  function topicsForSelectedModel() {
    if (!state.bank) return [];
    const selected = state.modelId === 'mixed'
      ? state.bank.models.flatMap((model) => model.questions)
      : (state.bank.models.find((model) => model.id === state.modelId)?.questions || []);
    return [...new Set(selected.map((question) => question.topic))].sort((a, b) => a.localeCompare(b));
  }

  function populateTopics() {
    const current = state.topic;
    els.topic.replaceChildren();
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = 'All topics';
    els.topic.append(all);
    topicsForSelectedModel().forEach((topic) => {
      const option = document.createElement('option');
      option.value = topic;
      option.textContent = topic;
      els.topic.append(option);
    });
    els.topic.value = topicsForSelectedModel().includes(current) ? current : 'all';
    state.topic = els.topic.value;
  }

  function currentQuestion() {
    return state.questions[state.index];
  }

  function answerFor(question) {
    return state.answers.get(question?.id);
  }

  function isRevealed(question) {
    return Boolean(question && (state.revealed.has(question.id) || state.submitted));
  }

  function calculateScore() {
    let correct = 0;
    let unanswered = 0;
    state.questions.forEach((question) => {
      const answer = answerFor(question);
      if (answer === undefined) unanswered += 1;
      else if (answer === question.correctIndex) correct += 1;
    });
    return { correct, unanswered, incorrect: state.questions.length - correct - unanswered };
  }

  function updateProgress() {
    const total = state.questions.length;
    const answered = state.questions.filter((question) => answerFor(question) !== undefined).length;
    const score = calculateScore();
    const percentage = total ? Math.round((score.correct / total) * 100) : 0;
    setText(els.progressCount, 'Question ' + (total ? state.index + 1 : 0) + ' of ' + total);
    setText(els.answeredCount, answered + ' answered');
    setText(els.scoreCount, state.mode === 'practice' && answered ? 'Score ' + score.correct + '/' + answered : 'Score —');
    els.progressBar.style.width = (total ? (answered / total) * 100 : 0) + '%';
    els.progressTrack.setAttribute('aria-valuemax', String(total));
    els.progressTrack.setAttribute('aria-valuenow', String(answered));
    els.progressTrack.setAttribute('aria-valuetext', answered + ' of ' + total + ' answered' + (total ? ', ' + percentage + '% correct out of all questions' : ''));
  }

  function makeOption(question, option, index) {
    const label = document.createElement('label');
    label.className = 'option-label';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'question-' + question.id;
    input.value = String(index);
    input.checked = answerFor(question) === index;
    input.disabled = isRevealed(question);
    input.addEventListener('change', () => {
      state.answers.set(question.id, index);
      setText(els.message, state.mode === 'practice' ? 'Answer selected. Check it when you are ready.' : 'Answer recorded for this question.');
      updateProgress();
    });
    const letter = document.createElement('span');
    letter.className = 'option-letter';
    letter.textContent = String.fromCharCode(65 + index) + '.';
    const text = document.createElement('span');
    text.className = 'option-text';
    text.textContent = option;
    label.append(input, letter, text);
    return label;
  }

  function renderFeedback(question) {
    const answer = answerFor(question);
    const revealed = isRevealed(question);
    els.feedback.replaceChildren();
    if (!revealed) {
      els.feedback.hidden = true;
      return;
    }
    els.feedback.hidden = false;
    const correct = answer === question.correctIndex;
    els.feedback.className = 'answer-feedback ' + (correct ? 'is-correct' : 'is-incorrect');
    const title = document.createElement('span');
    title.className = 'feedback-title';
    title.textContent = answer === undefined ? 'Unanswered' : (correct ? 'Correct' : 'Not quite');
    const answerLine = document.createElement('p');
    answerLine.className = 'feedback-line';
    answerLine.textContent = 'Correct answer: ' + String.fromCharCode(65 + question.correctIndex) + '. ' + question.options[question.correctIndex];
    const explanation = document.createElement('p');
    explanation.className = 'feedback-line';
    explanation.textContent = 'Explanation: ' + question.explanation;
    els.feedback.append(title, answerLine, explanation);
  }

  function renderQuestion() {
    const question = currentQuestion();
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
    setText(els.number, 'Question ' + (state.index + 1) + ' of ' + state.questions.length);
    setText(els.text, question.question);
    els.options.replaceChildren();
    question.options.forEach((option, index) => els.options.append(makeOption(question, option, index)));
    renderFeedback(question);
    els.previous.disabled = state.index === 0;
    els.check.hidden = state.mode !== 'practice' || isRevealed(question);
    els.next.hidden = state.mode === 'mock' && !state.submitted && state.index === state.questions.length - 1;
    els.next.textContent = state.index === state.questions.length - 1 ? 'Finish practice' : 'Next question';
    els.submit.hidden = state.mode !== 'mock' || state.submitted;
    if (state.submitted) {
      els.next.hidden = false;
      els.next.textContent = state.index === state.questions.length - 1 ? 'Back to result' : 'Next review';
    }
    updateProgress();
  }

  function renderResults() {
    const score = calculateScore();
    const total = state.questions.length;
    const percent = total ? Math.round((score.correct / total) * 100) : 0;
    setText(els.resultPercent, percent + '%');
    setText(els.resultFraction, score.correct + ' / ' + total + ' correct');
    setText(els.resultCorrect, String(score.correct));
    setText(els.resultIncorrect, String(score.incorrect));
    setText(els.resultUnanswered, String(score.unanswered));
    els.review.replaceChildren();
    state.questions.forEach((question, index) => {
      const answer = answerFor(question);
      const item = document.createElement('li');
      item.className = 'review-item ' + (answer === undefined ? 'is-unanswered' : answer === question.correctIndex ? 'is-correct' : 'is-incorrect');
      const heading = document.createElement('strong');
      heading.textContent = (index + 1) + '. ' + (answer === undefined ? 'Unanswered' : answer === question.correctIndex ? 'Correct' : 'Incorrect') + ' — ' + question.topic;
      const prompt = document.createElement('p');
      prompt.textContent = question.question;
      const detail = document.createElement('p');
      detail.textContent = 'Correct answer: ' + String.fromCharCode(65 + question.correctIndex) + '. ' + question.options[question.correctIndex] + ' Explanation: ' + question.explanation;
      item.append(heading, prompt, detail);
      els.review.append(item);
    });
    els.results.hidden = false;
  }

  function startSession() {
    state.modelId = els.model.value;
    state.topic = els.topic.value;
    state.questions = modelQuestions();
    state.index = 0;
    state.answers = new Map();
    state.revealed = new Set();
    state.submitted = false;
    els.results.hidden = true;
    setText(els.message, state.questions.length ? 'New randomized session ready. Read the question, choose one answer, and continue.' : 'No questions match this topic filter.');
    renderQuestion();
    if (state.questions.length) els.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeButtons.forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    setText(els.message, mode === 'practice' ? 'Practice mode reveals feedback after you check each answer.' : 'Mock exam mode keeps answers hidden until submission.');
    renderQuestion();
  }

  function move(delta) {
    if (!state.questions.length) return;
    state.index = Math.max(0, Math.min(state.questions.length - 1, state.index + delta));
    renderQuestion();
    els.text.focus();
  }

  function checkPractice() {
    const question = currentQuestion();
    if (!question) return;
    if (answerFor(question) === undefined) {
      setText(els.message, 'Choose an answer before checking.');
      els.options.querySelector('input')?.focus();
      return;
    }
    state.revealed.add(question.id);
    renderQuestion();
    setText(els.message, 'Feedback revealed. Review the explanation before continuing.');
  }

  function submitMock() {
    if (!state.questions.length) return;
    state.submitted = true;
    state.revealed = new Set(state.questions.map((question) => question.id));
    renderQuestion();
    renderResults();
    setText(els.message, 'Mock exam submitted. Correct answers and explanations are now available below.');
    els.results.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function nextQuestion() {
    if (state.index < state.questions.length - 1) {
      move(1);
      return;
    }
    if (state.submitted) {
      els.results.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (state.mode === 'practice') {
      state.submitted = true;
      renderResults();
      setText(els.message, 'Practice complete. Your score and explanations are below.');
      els.results.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  function resetSession() {
    state.questions = [];
    state.index = 0;
    state.answers = new Map();
    state.revealed = new Set();
    state.submitted = false;
    els.results.hidden = true;
    els.card.hidden = true;
    els.empty.hidden = false;
    setText(els.message, 'Session reset. Select a model and start again.');
    updateProgress();
  }

  async function init() {
    try {
      const response = await fetch('questions.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Question bank could not be loaded.');
      state.bank = await response.json();
      validateBank(state.bank);
      populateTopics();
      setText(els.loadStatus, '140 verified questions ready');
      setText(els.message, 'Choose a question set and mode to begin.');
      updateProgress();
    } catch (error) {
      setText(els.loadStatus, error.message);
      setText(els.message, 'The practice bank is unavailable. Please reload the page or use the downloadable study guide.');
      els.start.disabled = true;
    }
  }

  els.modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  els.model.addEventListener('change', () => {
    state.modelId = els.model.value;
    state.topic = 'all';
    populateTopics();
  });
  els.topic.addEventListener('change', () => { state.topic = els.topic.value; });
  els.start.addEventListener('click', startSession);
  els.reset.addEventListener('click', resetSession);
  els.retry.addEventListener('click', startSession);
  els.previous.addEventListener('click', () => move(-1));
  els.next.addEventListener('click', nextQuestion);
  els.check.addEventListener('click', checkPractice);
  els.submit.addEventListener('click', submitMock);
  init();
})();
