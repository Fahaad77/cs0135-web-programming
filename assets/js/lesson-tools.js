export function mountDemos(demos) {
  document.querySelectorAll('[data-demo]').forEach((root) => {
    const setup = demos[root.dataset.demo];
    if (setup) setup(root);
  });
}

export function view(root) {
  return {
    field: (name) => root.querySelector(`[name="${name}"]`),
    part: (name) => root.querySelector(`[data-part="${name}"]`),
    on: (action, callback) => root.querySelector(`[data-action="${action}"]`).addEventListener('click', callback),
  };
}

const tokens = /<!--[^]*?-->|\/\*[^]*?\*\/|\/\/[^\n]*|"[^"\n]*"|'[^'\n]*'|<\/?[\w:%!?-]+|\b(?:const|let|function|return|if|else|new|true|false|null|async|await|throw|using|namespace|public|partial|class|protected|void|string|int|echo|exit)\b|\b\d+(?:\.\d+)?\b/g;

export function highlight(code, source = code.textContent) {
  code.replaceChildren();
  let offset = 0;
  for (const match of source.matchAll(tokens)) {
    const [token] = match;
    code.append(source.slice(offset, match.index));
    const span = document.createElement('span');
    span.className = token.startsWith('<!') || token.startsWith('/') ? 'token-comment'
      : /^["']/.test(token) ? 'token-string' : token.startsWith('<') ? 'token-tag' : 'token-attr';
    span.textContent = token;
    code.append(span);
    offset = match.index + token.length;
  }
  code.append(source.slice(offset));
}

export function enhanceCode(root) {
  root.querySelectorAll('pre:has(code)').forEach((pre) => {
    if (pre.dataset.copyReady !== undefined) return;
    pre.dataset.copyReady = '';
    const code = pre.querySelector('code');
    if (!code.children.length) highlight(code);
    pre.tabIndex = 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = 'Copy Code';
    const status = document.createElement('span');
    status.role = 'status';
    const actions = document.createElement('div');
    actions.className = 'code-actions';
    actions.append(button, status);
    pre.after(actions);
    button.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(code.textContent);
        status.textContent = 'Copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Code selected. Use your device’s copy command.';
      }
    });
  });
}
