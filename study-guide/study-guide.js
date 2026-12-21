const progressKey = 'cs0135-study-guide-progress-v1';
const topicChecks = [...document.querySelectorAll('[data-complete]')];
const progressBar = document.querySelector('#journey-progress');
const progressLabel = document.querySelector('#progress-label');

function readProgress() {
  try { return JSON.parse(localStorage.getItem(progressKey) || '{}'); } catch { return {}; }
}

function saveProgress(progress) {
  try { localStorage.setItem(progressKey, JSON.stringify(progress)); } catch { /* progress is optional */ }
}

function updateProgress() {
  const progress = readProgress();
  let complete = 0;
  topicChecks.forEach((check) => {
    const done = progress[check.dataset.complete] === true;
    check.checked = done;
    check.closest('.topic-card')?.classList.toggle('is-complete', done);
    document.querySelector(`[data-roadmap-link="${check.dataset.complete}"]`)?.classList.toggle('is-complete', done);
    if (done) complete += 1;
  });
  const percent = (complete / topicChecks.length) * 100;
  progressBar.style.width = `${percent}%`;
  progressBar.setAttribute('aria-valuenow', String(complete));
  progressLabel.textContent = `${complete} of ${topicChecks.length} topics complete`;
}

topicChecks.forEach((check) => check.addEventListener('change', () => {
  const progress = readProgress();
  progress[check.dataset.complete] = check.checked;
  saveProgress(progress);
  updateProgress();
}));

document.querySelector('#reset-progress')?.addEventListener('click', () => {
  saveProgress({});
  updateProgress();
});

document.querySelectorAll('[data-cycle-step]').forEach((button) => button.addEventListener('click', () => {
  const status = document.querySelector('#request-cycle-status');
  const arrow = document.querySelector('#request-arrow');
  const messages = {
    request: 'The browser sends an HTTP GET request for a resource.',
    response: 'The server returns an HTTP response with a status and content.',
    inspect: 'Use Network for requests and Console for JavaScript errors.'
  };
  status.textContent = messages[button.dataset.cycleStep];
  arrow.classList.toggle('is-forward', button.dataset.cycleStep === 'request');
  arrow.classList.toggle('is-back', button.dataset.cycleStep === 'response');
}));

function updateRange(id, outputId, cssProperty, unit = 'px') {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${outputId}`);
  if (!input || !output) return;
  const update = () => {
    const value = `${input.value}${unit}`;
    output.textContent = value;
    document.documentElement.style.setProperty(cssProperty, value);
  };
  input.addEventListener('input', update);
  update();
}

updateRange('padding-range', 'padding-value', '--padding-size');
updateRange('margin-range', 'margin-value', '--margin-size');

const radius = document.querySelector('#svg-radius');
const radiusOutput = document.querySelector('#svg-radius-value');
const circle = document.querySelector('#demo-circle');
radius?.addEventListener('input', () => {
  circle.setAttribute('r', radius.value);
  radiusOutput.textContent = radius.value;
});

document.querySelector('#dom-add')?.addEventListener('click', (event) => {
  const tree = document.querySelector('#live-dom-tree');
  if (tree.querySelector('.added-node')) return;
  const node = document.createElement('span');
  node.className = 'tree-indent tree-indent-more added-node';
  node.textContent = '└─ strong (new text node)';
  tree.append(node);
  event.currentTarget.textContent = 'Result node added';
  event.currentTarget.disabled = true;
});

document.querySelector('#run-ajax-demo')?.addEventListener('click', (event) => {
  const packet = document.querySelector('#ajax-packet');
  const status = document.querySelector('#ajax-status');
  packet.classList.remove('is-moving');
  void packet.offsetWidth;
  packet.classList.add('is-moving');
  status.textContent = 'Request sent… waiting for the response.';
  event.currentTarget.disabled = true;
  window.setTimeout(() => {
    status.textContent = 'Response received: JSON can now update part of the page.';
    event.currentTarget.disabled = false;
  }, 900);
});

const playground = document.querySelector('#playground-code');
const playgroundOutput = document.querySelector('#playground-output');
document.querySelector('#run-playground')?.addEventListener('click', () => {
  const code = playground.value.replace(/<\/script/gi, '<\\/script');
  playgroundOutput.srcdoc = `<!doctype html><html><body style="font: 16px system-ui; padding: 12px; color: #101820"><script>${code}</script></body></html>`;
});

function highlightCode() {
  const tokenPattern = /(<\/?[\w:-]+|\b(?:const|let|function|return|if|else|new|true|false|null|async|await|throw|echo|protected|void|class)\b|\b\d+(?:\.\d+)?\b|"[^"\n]*"|'[^'\n]*'|\/\/[^\n]*|\/\*[^]*?\*\/)/g;
  document.querySelectorAll('pre code').forEach((code) => {
    const source = code.textContent;
    const fragment = document.createDocumentFragment();
    let last = 0;
    for (const match of source.matchAll(tokenPattern)) {
      fragment.append(source.slice(last, match.index));
      const span = document.createElement('span');
      const token = match[0];
      span.className = token.startsWith('//') || token.startsWith('/*') ? 'token-comment'
        : token.startsWith('"') || token.startsWith("'") ? 'token-string'
          : token.startsWith('<') ? 'token-tag' : 'token-keyword';
      span.textContent = token;
      fragment.append(span);
      last = match.index + token.length;
    }
    fragment.append(source.slice(last));
    code.replaceChildren(fragment);
  });
}

updateProgress();
highlightCode();
