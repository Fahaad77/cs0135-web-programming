import { mountDemos } from './lesson-tools.js';

export function createQuiz(root, questions) {
  const selections = new Map();
  const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
  const score = make('p');
  score.role = 'status';
  const progress = make('progress');
  progress.max = questions.length;
  progress.setAttribute('aria-label', 'Questions answered');
  const reset = make('button', 'Reset Quiz');
  reset.type = 'button';
  root.replaceChildren(score, progress);

  function updateScore() {
    const correct = questions.filter((question, index) => selections.get(index) === question.answer).length;
    score.textContent = `Score ${correct}/${questions.length} · ${selections.size}/${questions.length} answered`;
    progress.value = selections.size;
  }

  questions.forEach((question, index) => {
    const group = make('fieldset');
    group.className = 'quiz-question';
    const feedback = make('p');
    feedback.className = 'quiz-feedback';
    feedback.role = 'status';
    const choices = make('div');
    choices.className = 'demo-actions';
    const buttons = question.options.map((option, choice) => {
      const button = make('button', option);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        selections.set(index, choice);
        buttons.forEach((item) => {
          item.setAttribute('aria-pressed', String(item === button));
          item.classList.remove('correct', 'incorrect');
        });
        const correct = choice === question.answer;
        button.classList.add(correct ? 'correct' : 'incorrect');
        feedback.textContent = `${correct ? 'Correct.' : 'Try again.'} ${question.explanation}`;
        updateScore();
      });
      return button;
    });
    choices.append(...buttons);
    group.append(make('legend', `${index + 1}. ${question.question}`), choices, feedback);
    root.append(group);
  });
  reset.addEventListener('click', () => {
    createQuiz(root, questions);
    root.querySelector('button').focus();
  });
  root.append(reset);
  updateScore();
}

mountDemos({
  async quiz(root) {
    try {
      const response = await fetch(new URL(`../data/${root.dataset.questions}-questions.json`, import.meta.url));
      if (!response.ok) throw new Error(response.status);
      createQuiz(root, await response.json());
    } catch {
      root.textContent = 'The quiz could not load. Reload this page over HTTP to try again.';
    }
  },
});
