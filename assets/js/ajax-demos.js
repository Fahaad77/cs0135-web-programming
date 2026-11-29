import { enhanceCode, highlight, mountDemos, view } from './lesson-tools.js';

const base = new URL('../../weeks/week09/examples/', import.meta.url);
const request = (file, onState) => new Promise((resolve, reject) => {
  const xhr = new XMLHttpRequest();
  if (onState) {
    onState(xhr.readyState);
    xhr.addEventListener('readystatechange', () => onState(xhr.readyState));
  }
  xhr.open('GET', new URL(file, base), true);
  xhr.timeout = 8000;
  xhr.onload = () => resolve(xhr);
  xhr.onerror = xhr.ontimeout = () => reject(new Error('The request could not complete. Check the connection and retry.'));
  xhr.send();
});

function liveRequest(root, render) {
  const { part } = view(root);
  let latest = 0;
  return {
    reset(message) {
      latest += 1;
      part('output').textContent = message;
    },
    async load(file, value, onState) {
      const id = ++latest;
      part('output').textContent = 'Loading…';
      const track = onState && ((state) => {
        if (id === latest) onState(state);
      });
      try {
        const xhr = await request(file, track);
        if (id === latest) render(xhr, part('output'), value);
      } catch (error) {
        if (id === latest) part('output').textContent = error.message;
      }
    },
  };
}

function textResponse(xhr, output) {
  output.textContent = xhr.status === 200 ? xhr.responseText.trim() : `HTTP ${xhr.status} · Unable to load data.`;
}

const formats = {
  Text: ['ajax-example/message.txt', 'result.textContent = xhr.responseText;'],
  HTML: ['formats/welcome.html', '// Use only trusted HTML.\nresult.innerHTML = xhr.responseText;'],
  XML: ['formats/student.xml', 'const xml = xhr.responseXML;\nresult.textContent = xml.querySelector("name").textContent;'],
  JSON: ['student-profile/student.json', 'const student = JSON.parse(xhr.responseText);\nresult.textContent = student.name;'],
};

mountDemos({
  comparison(root) {
    const { field, on, part } = view(root);
    const run = (fullPage) => {
      if (fullPage) field('draft').value = '';
      part('output').textContent = fullPage
        ? 'Browser → requests a page → receives HTML → replaces the document. The unsaved draft was cleared.'
        : 'JavaScript → requests suggestions → receives data → updates only this result. The draft stays in place.';
    };
    on('traditional', () => run(true));
    on('ajax', () => run(false));
  },
  dom(root) {
    const { on, part } = view(root);
    on('change', () => { part('output').textContent = 'Hello Students'; });
    on('reset', () => { part('output').textContent = 'Welcome'; });
  },
  message(root) {
    const { on } = view(root);
    const demo = liveRequest(root, textResponse);
    on('load', () => demo.load('ajax-example/message.txt'));
    on('reset', () => demo.reset('Waiting for data…'));
  },
  university(root) {
    const demo = liveRequest(root, textResponse);
    root.querySelectorAll('[data-file]').forEach((button) => {
      button.addEventListener('click', () => demo.load(`university/${button.dataset.file}.txt`));
    });
  },
  states(root) {
    const { on, part, field } = view(root);
    const states = [
      '0 · UNSENT · Request object created',
      '1 · OPENED · Request configured',
      '2 · HEADERS_RECEIVED · Response headers received',
      '3 · LOADING · Response being received',
      '4 · DONE · Request completed',
    ];
    const markers = [...root.querySelectorAll('[data-state]')];
    const setState = (value) => {
      field('state').value = value;
      markers.forEach((marker, i) => marker.setAttribute('aria-current', i === value ? 'step' : 'false'));
      part('state').textContent = states[value];
    };
    field('state').addEventListener('input', () => setState(Number(field('state').value)));
    markers.forEach((marker, i) => marker.addEventListener('click', () => setState(i)));
    setState(0);
    const demo = liveRequest(root, (xhr, output) => {
      output.textContent = `HTTP ${xhr.status} · ${xhr.status === 200 ? 'OK' : xhr.status === 404 ? 'Not Found' : 'Request failed'}`;
    });
    on('request', () => {
      const file = field('resource').value === 'existing' ? 'message.txt' : 'not-found.txt';
      demo.load(`ajax-example/${file}`, undefined, setState);
    });
  },
  php(root) {
    const { on, part } = view(root);
    on('load', () => { part('output').textContent = 'GET server.php → PHP runs echo → 200 OK → Hello from the PHP server!'; });
  },
  greeting(root) {
    const { field, part } = view(root);
    root.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = field('name').value;
      const url = `server.php?name=${encodeURIComponent(name)}`;
      part('input').textContent = JSON.stringify(name);
      part('url').textContent = url;
      part('php').textContent = JSON.stringify(new URL(url, base).searchParams.get('name'));
      part('response').textContent = `200 OK · Welcome, ${name}`;
      part('output').textContent = `Welcome, ${name}`;
    });
  },
  profile(root) {
    const { on, part } = view(root);
    const demo = liveRequest(root, (xhr, output) => {
      if (xhr.status !== 200) return textResponse(xhr, output);
      const student = JSON.parse(xhr.responseText);
      part('raw').textContent = xhr.responseText;
      part('object').textContent = `student.name → ${JSON.stringify(student.name)} · student.age → ${student.age}`;
      output.textContent = `${student.name} · Age ${student.age} · ${student.program} · Grade ${student.grade}`;
    });
    on('load', () => demo.load('student-profile/student.json'));
  },
  lookup(root) {
    const { field, part } = view(root);
    const zip = root.dataset.lookup === 'zip';
    const show = (output, city, state) => {
      output.textContent = city;
      if (zip) part('state').textContent = state;
    };
    const demo = liveRequest(root, (xhr, output, value) => {
      if (xhr.status !== 200) return show(output, `HTTP ${xhr.status} · Unable to load data.`, '—');
      const data = JSON.parse(xhr.responseText);
      if (zip) {
        const location = Object.hasOwn(data, value) ? data[value] : null;
        show(output, location?.city ?? 'ZIP not found', location?.state ?? '—');
      } else {
        const student = data.find((item) => item.id === value);
        output.textContent = student
          ? `${student.name} · ${student.program} · Grade ${student.grade}` : 'Student not found.';
      }
    });
    root.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      const value = field('lookup').value.trim();
      if (zip) part('state').textContent = '—';
      if (!(zip ? /^\d{5}$/ : /^\d+$/).test(value)) {
        demo.reset(zip ? 'Enter exactly five digits.' : 'Enter a numeric student ID.');
        return;
      }
      demo.load(zip ? 'zip-browser/locations.json' : 'student-portal/students.json', value);
    });
  },
  formats(root) {
    const { part } = view(root);
    const tabs = [...root.querySelectorAll('[role=tab]')];
    const raw = part('raw');
    const demo = liveRequest(root, (xhr, output, format) => {
      if (xhr.status !== 200) return textResponse(xhr, output);
      raw.textContent = xhr.responseText.trim();
      if (format === 'Text') output.textContent = xhr.responseText;
      if (format === 'HTML') output.innerHTML = xhr.responseText; // Fixed, repository-owned HTML resource.
      if (format === 'XML') output.textContent = xhr.responseXML.querySelector('name').textContent;
      if (format === 'JSON') output.textContent = JSON.parse(xhr.responseText).name;
    });
    const choose = (tab) => {
      const format = tab.textContent;
      const [file, code] = formats[format];
      tabs.forEach((item) => {
        item.setAttribute('aria-selected', String(item === tab));
        item.tabIndex = item === tab ? 0 : -1;
      });
      part('panel').setAttribute('aria-labelledby', tab.id);
      raw.textContent = '';
      highlight(part('code'), code);
      demo.load(file, format);
    };
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => choose(tab));
      tab.addEventListener('keydown', (event) => {
        const index = tabs.indexOf(tab);
        const offsets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
        if (!Object.hasOwn(offsets, event.key)) return;
        event.preventDefault();
        const next = tabs[(offsets[event.key] + tabs.length) % tabs.length];
        choose(next);
        next.focus();
      });
    });
    choose(tabs[0]);
    enhanceCode(root);
  },
  http(root) {
    const { field, part, on } = view(root);
    const render = () => {
      const method = field('method').value;
      field('body').disabled = method === 'GET';
      part('output').textContent = [
        `${method} ${field('url').value.trim() || '/'} HTTP/1.1`,
        field('headers').value.trim(),
        method === 'POST' && field('body').value ? `\n${field('body').value}` : '',
      ].filter(Boolean).join('\n');
    };
    root.addEventListener('input', () => {
      part('response').textContent = '';
      render();
    });
    on('send', () => {
      render();
      part('response').textContent = field('method').value === 'GET'
        ? 'Example response · 200 OK · Existing topics returned.' : 'Example response · 201 Created · Submitted topic accepted.';
    });
    render();
  },
  cors(root) {
    const { field, part } = view(root);
    const outcomes = {
      same: ['https://course.example → https://course.example', 'Allowed. The scheme, host and port match.'],
      blocked: ['https://course.example → https://data.example', 'Blocked from reading. The response has no matching CORS permission.'],
      allowed: ['https://course.example → https://data.example', 'Allowed to read. The response includes Access-Control-Allow-Origin: https://course.example.'],
    };
    const render = () => {
      const [route, outcome] = outcomes[field('origin').value];
      part('route').textContent = route;
      part('output').textContent = outcome;
    };
    field('origin').addEventListener('change', render);
    render();
  },
  markup(root) {
    const { on, part } = view(root);
    const sample = '<strong>Welcome Students</strong>';
    on('text', () => { part('output').textContent = sample; });
    on('html', () => { part('output').innerHTML = sample; });
  },
});
enhanceCode(document);
