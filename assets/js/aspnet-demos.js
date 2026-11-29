import { enhanceCode, highlight, mountDemos, view } from './lesson-tools.js';

const stages = [
  ['Initialization', 'Page_Init', 'ASP.NET creates the controls declared in the ASPX page.'],
  ['Restore state and form data', 'Load ViewState and post data', 'On postback, restore saved control state, then apply the values submitted by the browser.'],
  ['Load', 'Page_Load', 'Run page-level logic. Use IsPostBack to distinguish the first request.'],
  ['Handle events', 'Button1_Click', 'On a button postback, run the handler and assign the response text to Label1.'],
  ['Render', 'Render', 'Save the new state and generate HTML for the response.'],
  ['Unload', 'Page_Unload', 'Release resources after rendering.'],
];

const controlTypes = {
  Button: ['input', 'button', 'Text'],
  TextBox: ['input', 'text', 'Text'],
  Label: ['span', '', 'Text'],
  CheckBox: ['input', 'checkbox', 'Text'],
  DropDownList: ['select', '', 'ListItem'],
};

mountDemos({
  'server-output'(root) {
    const { field, on, part } = view(root);
    on('run', () => {
      part('trace').textContent = field('language').value === 'PHP' ? 'PHP executes echo' : 'Web Forms executes Response.Write';
      part('output').textContent = 'Hello Students';
    });
  },
  controls(root) {
    const { field, part } = view(root);
    const render = () => {
      const name = field('type').value;
      const value = field('value').value;
      const [tag, type, property] = controlTypes[name];
      const encoded = value.replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      })[character]);
      const html = document.createElement(tag);
      html.setAttribute('aria-label', `${name} preview`);
      if (type) html.type = type;
      let markup = `<asp:${name} ID="${name}1" runat="server" ${property}="${encoded}" />`;
      if (name === 'DropDownList') {
        markup = `<asp:DropDownList ID="DropDownList1" runat="server">\n  <asp:ListItem>${encoded}</asp:ListItem>\n  <asp:ListItem>CSS</asp:ListItem>\n  <asp:ListItem>JavaScript</asp:ListItem>\n</asp:DropDownList>`;
        html.append(new Option(value), new Option('CSS'), new Option('JavaScript'));
      } else if (name === 'Label') {
        html.textContent = value;
      } else if (name !== 'CheckBox') {
        html.value = value;
      }
      part('event').textContent = '';
      part('output').replaceChildren(html);
      if (name === 'CheckBox') {
        const label = document.createElement('label');
        label.append(html, ` ${value}`);
        part('output').replaceChildren(label);
      }
      html.addEventListener(name === 'Button' ? 'click' : 'change', () => {
        part('event').textContent = name === 'Button' ? 'Button clicked · a server button can trigger a postback.'
          : name === 'CheckBox' ? `Checked = ${html.checked}` : `Value = ${html.value}`;
      });
      highlight(part('markup'), markup);
      part('tag').textContent = type ? `<input type="${type}">` : `<${tag}>`;
    };
    field('type').addEventListener('change', render);
    field('value').addEventListener('input', render);
    render();
  },
  'webforms-greeting'(root) {
    const { field, part } = view(root);
    root.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      part('output').textContent = `Welcome, ${field('name').value}`;
      part('trace').textContent = 'POST → ASP.NET restores submitted TextBox1.Text → Button1_Click encodes it and sets Label1.Text → response HTML renders the greeting.';
    });
  },
  predict(root) {
    const { field, part, on } = view(root);
    const render = () => {
      highlight(part('code'), `int mark = ${field('mark').value};\nif (mark >= 60)\n    Label1.Text = "Pass";\nelse\n    Label1.Text = "Fail";`);
      part('mark').textContent = field('mark').value;
      part('output').textContent = '';
    };
    field('mark').addEventListener('input', render);
    on('reveal', () => {
      const mark = Number(field('mark').value);
      part('output').textContent = mark >= 60 ? 'Pass · the mark is at least 60.' : 'Fail · the mark is below 60.';
    });
    render();
  },
  postback(root) {
    const { on, part } = view(root);
    const show = (posted) => {
      part('trace').textContent = posted ? 'POST Greeting.aspx → Page_Load → IsPostBack = true'
        : 'GET Greeting.aspx → Page_Load → IsPostBack = false';
      part('output').textContent = posted ? 'Welcome back!' : 'First visit!';
      part('submit').disabled = false;
    };
    on('open', () => show(false));
    on('submit', () => show(true));
  },
  viewstate(root) {
    const { field, on, part } = view(root);
    let count = 0;
    let preserved = 0;
    const render = () => {
      part('mode').textContent = field('enabled').checked ? 'Enabled' : 'Disabled';
      part('count').textContent = count;
      part('saved').textContent = field('enabled').checked ? preserved : '—';
      part('output').textContent = field('enabled').checked
        ? 'The next postback restores the saved count.' : 'Each postback starts from 0 and then increases to 1.';
    };
    const reset = () => {
      count = 0;
      preserved = 0;
      render();
    };
    on('increase', () => {
      count = (field('enabled').checked ? preserved : 0) + 1;
      if (field('enabled').checked) preserved = count;
      render();
    });
    on('reset', reset);
    field('enabled').addEventListener('change', reset);
    reset();
  },
  lifecycle(root) {
    const { on, part } = view(root);
    let index = 0;
    const markers = [...root.querySelectorAll('[data-stage]')];
    const render = () => {
      const [heading, event, description] = stages[index];
      part('heading').textContent = heading;
      part('event').textContent = event;
      part('output').textContent = description;
      part('progress').textContent = `${index + 1} of ${stages.length}`;
      markers.forEach((button, i) => button.setAttribute('aria-current', index === i ? 'step' : 'false'));
      part('previous').disabled = index === 0;
      part('next').disabled = index === stages.length - 1;
    };
    const show = (stage) => {
      index = stage;
      render();
    };
    on('previous', () => show(index - 1));
    on('next', () => show(index + 1));
    on('reset', () => show(0));
    markers.forEach((button, i) => button.addEventListener('click', () => show(i)));
    render();
  },
});
enhanceCode(document);
