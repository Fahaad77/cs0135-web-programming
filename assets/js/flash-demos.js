import { enhanceCode, mountDemos, view } from './lesson-tools.js';

const svg = (tag, attributes) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
};

function ellipsePoint(angle, ratio = 1) {
  const radians = angle * Math.PI / 180;
  return `${200 + 112 * ratio * Math.cos(radians)},${145 + 85 * ratio * Math.sin(radians)}`;
}

function ellipseArc(start, sweep, ratio, clockwise) {
  const direction = clockwise ? 1 : -1;
  const steps = sweep >= 360 ? 2 : 1;
  return Array.from({ length: steps }, (_, i) => {
    const step = sweep / steps;
    return `A ${112 * ratio} ${85 * ratio} 0 ${Number(step > 180)} ${Number(clockwise)} ${ellipsePoint(start + direction * step * (i + 1), ratio)}`;
  }).join(' ');
}

function ovalPath(start, end, inner, closed) {
  const sweep = Math.abs(end - start) === 360 ? 360 : (end - start + 360) % 360;
  const outer = `M ${ellipsePoint(start)} ${ellipseArc(start, sweep, 1, true)}`;
  if (!closed) return inner
    ? `${outer} M ${ellipsePoint(start + sweep, inner)} ${ellipseArc(start + sweep, sweep, inner, false)}`
    : outer;
  if (!inner) return sweep === 360 ? `${outer} Z` : `${outer} L 200,145 Z`;
  const reverse = ellipseArc(start + sweep, sweep, inner, false);
  if (sweep === 360) return `${outer} Z M ${ellipsePoint(start + sweep, inner)} ${reverse} Z`;
  return `${outer} L ${ellipsePoint(start + sweep, inner)} ${reverse} Z`;
}

const symbols = { Star: '★', Car: '▰', Circle: '●', Button: '▣' };

mountDemos({
  workspace(root) {
    const { part } = view(root);
    const descriptions = {
      Toolbar: 'Choose Selection, Pen, Brush, Line, Rectangle, Oval or PolyStar to draw and edit objects.',
      Stage: 'The Stage is the visible canvas. Objects outside its bounds are outside the published view.',
      Properties: 'Adjust the selected object’s fill, stroke, dimensions or text settings.',
      Library: 'Store reusable symbols, images, fonts and sound. Place copies called instances on the Stage.',
      Timeline: 'Arrange frames over time. Layers keep background and foreground objects separate.',
    };
    const buttons = [...root.querySelectorAll('[data-area]')];
    buttons.forEach((button) => button.addEventListener('click', () => {
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      part('output').textContent = descriptions[button.dataset.area];
    }));
  },
  shapes(root) {
    const { field, part } = view(root);
    const form = root.querySelector('form');
    const render = () => {
      const type = field('shape').value;
      const isOval = type === 'oval';
      part('oval').hidden = !isOval;
      part('rectangle').hidden = type !== 'rectangle';
      const closed = field('closed').checked;
      let shape;
      if (type === 'rectangle') {
        shape = svg('rect', { x: 100, y: 55, width: 200, height: 180, rx: field('radius').value });
      } else if (isOval) {
        shape = svg('path', { d: ovalPath(+field('start').value, +field('end').value, +field('inner').value / 100, closed) });
      } else {
        shape = svg('polygon', { points: '200,35 225,115 310,115 245,165 270,250 200,200 130,250 155,165 90,115 175,115' });
      }
      shape.setAttribute('fill', isOval && !closed ? 'none' : field('fill').value);
      shape.setAttribute('stroke', field('stroke').value);
      shape.setAttribute('stroke-width', field('width').value);
      shape.setAttribute('opacity', +field('alpha').value / 100);
      part('canvas').replaceChildren(shape);
      root.querySelectorAll('[data-reading]').forEach((label) => {
        label.textContent = field(label.dataset.reading).value + label.dataset.unit;
      });
      part('color').textContent = field('fill').value.toUpperCase();
    };
    form.addEventListener('input', render);
    form.addEventListener('reset', () => queueMicrotask(render));
    render();
  },
  'flash-text'(root) {
    const { field, on, part } = view(root);
    let count = 0;
    const render = () => {
      Object.assign(part('preview').style, {
        fontSize: `${field('size').value}px`,
        color: field('color').value,
        textAlign: field('align').value,
        letterSpacing: `${field('spacing').value}px`,
      });
    };
    root.addEventListener('input', render);
    on('count', () => { part('count').textContent = ++count; });
    on('reset', () => {
      root.querySelector('form').reset();
      count = 0;
      part('count').textContent = count;
      render();
    });
    render();
  },
  library(root) {
    const { field, on, part } = view(root);
    const stage = part('stage');
    const colors = new Map(Object.keys(symbols).map((name) => [name, '#007c6c']));
    let selected;
    let nextID = 0;
    const settings = () => {
      field('color').value = colors.get(field('symbol').value);
      part('output').textContent = selected ? `Selected ${selected.getAttribute('aria-label')}.` : 'Select an instance to move or delete it.';
      part('delete').disabled = !selected;
    };
    const select = (instance) => {
      selected = instance;
      stage.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', String(item === instance)));
      if (instance) field('symbol').value = instance.dataset.symbol;
      settings();
    };
    function move(instance, x, y) {
      instance.style.left = `${Math.max(8, Math.min(92, x))}%`;
      instance.style.top = `${Math.max(16, Math.min(84, y))}%`;
    }
    on('add', () => {
      const symbol = field('symbol').value;
      const instance = document.createElement('button');
      instance.type = 'button';
      instance.dataset.instance = '';
      instance.dataset.symbol = symbol;
      instance.textContent = symbols[symbol];
      instance.style.setProperty('background', colors.get(symbol));
      instance.style.color = '#fff';
      instance.setAttribute('aria-label', `${symbol} instance ${++nextID}`);
      move(instance, 22 + ((nextID - 1) % 5) * 13, 32 + ((nextID - 1) % 3) * 16);
      stage.append(instance);
      select(instance);
      instance.addEventListener('click', () => select(instance));
      instance.addEventListener('keydown', (event) => {
        const offset = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[event.key];
        if (!offset) return;
        event.preventDefault();
        select(instance);
        move(instance, parseFloat(instance.style.left) + offset[0], parseFloat(instance.style.top) + offset[1]);
      });
      instance.addEventListener('pointerdown', (event) => {
        if (event.button === 0) instance.setPointerCapture(event.pointerId);
      });
      instance.addEventListener('pointermove', (event) => {
        if (!instance.hasPointerCapture(event.pointerId)) return;
        const box = stage.getBoundingClientRect();
        move(instance, (event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100);
      });
    });
    field('symbol').addEventListener('change', settings);
    field('color').addEventListener('input', () => {
      const symbol = field('symbol').value;
      colors.set(symbol, field('color').value);
      stage.querySelectorAll('button').forEach((item) => {
        if (item.dataset.symbol === symbol) item.style.background = field('color').value;
      });
    });
    on('delete', () => {
      selected?.remove();
      select(null);
      part('add').focus();
    });
    on('clear', () => {
      stage.replaceChildren();
      select(null);
    });
    settings();
  },
  tween(root) {
    const { field, on, part } = view(root);
    const totalFrames = 24;
    let frame = 1;
    let playback = null;
    let lastTime;
    let position = 1;
    const draw = () => {
      const progress = (frame - 1) / (totalFrames - 1);
      const motion = field('mode').value === 'motion';
      const x = motion ? 30 + (310 - 30) * progress : 170;
      const radius = motion ? 0 : progress * 30;
      part('shape').setAttribute('x', x);
      part('shape').setAttribute('rx', radius);
      part('frame').textContent = `Frame ${frame}/${totalFrames}`;
      part('timeline').value = frame;
      part('output').textContent = motion ? `Horizontal position ${Math.round(x)}` : `Corner radius ${radius.toFixed(1)}`;
      field('frame').value = frame;
    };
    const stop = () => {
      if (playback !== null) cancelAnimationFrame(playback);
      playback = null;
      part('play').disabled = false;
      part('pause').disabled = true;
    };
    const seek = (value) => {
      stop();
      frame = Math.max(1, Math.min(totalFrames, value));
      draw();
    };
    const tick = (now) => {
      if (lastTime !== undefined) position = Math.min(totalFrames, position + (now - lastTime) * +field('speed').value / 1000);
      lastTime = now;
      frame = Math.floor(position);
      draw();
      if (frame < totalFrames) playback = requestAnimationFrame(tick);
      else stop();
    };
    on('play', () => {
      position = frame === totalFrames ? 1 : frame;
      lastTime = undefined;
      playback = requestAnimationFrame(tick);
      part('play').disabled = true;
      part('pause').disabled = false;
    });
    on('pause', stop);
    on('previous', () => seek(frame - 1));
    on('next', () => seek(frame + 1));
    on('reset', () => {
      root.querySelector('form').reset();
      seek(1);
    });
    field('mode').addEventListener('change', draw);
    field('frame').addEventListener('input', () => seek(+field('frame').value));
    const slide = root.closest('.slide');
    if (slide) {
      new MutationObserver(() => {
        if (!slide.classList.contains('active')) stop();
      }).observe(slide, { attributes: true, attributeFilter: ['class'] });
    }
    stop();
    draw();
  },
  car(root) {
    const { field, on, part } = view(root);
    const car = part('car');
    const sound = part('audio');
    const journey = car.animate([{ left: '0%' }, { left: 'calc(100% - 4rem)' }], { duration: 4000, iterations: Infinity });
    journey.pause();
    let playing = false;
    let context;
    let soundBuffer;
    let loop;
    let soundRequest = 0;

    async function syncSound() {
      const request = ++soundRequest;
      if (!playing || !field('sound').checked) {
        loop?.stop();
        loop = undefined;
        sound.textContent = '';
        return;
      }
      if (loop) return;
      try {
        context ??= new AudioContext();
        const resume = context.resume();
        soundBuffer ??= fetch(sound.dataset.src)
          .then((response) => {
            if (!response.ok) throw new Error('Audio response unavailable');
            return response.arrayBuffer();
          })
          .then((bytes) => context.decodeAudioData(bytes));
        const [, buffer] = await Promise.all([resume, soundBuffer]);
        if (request !== soundRequest) return;
        loop = context.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(context.destination);
        loop.start();
        sound.textContent = 'Engine sound on.';
      } catch {
        soundBuffer = undefined;
        if (request === soundRequest) sound.textContent = 'Engine sound unavailable.';
      }
    }

    const sync = () => {
      const reverse = field('direction').value === 'reverse';
      journey.effect.updateTiming({ direction: reverse ? 'reverse' : 'normal' });
      journey.updatePlaybackRate(+field('speed').value);
      car.style.transform = reverse ? 'scaleX(-1)' : '';
      car.style.color = field('color').value;
      syncSound();
      part('output').textContent = playing ? 'Playing' : 'Paused';
    };
    on('play', () => { playing = true; journey.play(); sync(); });
    on('pause', () => { playing = false; journey.pause(); sync(); });
    on('reset', () => {
      playing = false;
      journey.pause();
      journey.currentTime = 0;
      root.querySelector('form').reset();
      sync();
    });
    root.querySelector('form').addEventListener('input', sync);
    const slide = root.closest('.slide');
    if (slide) {
      new MutationObserver(() => {
        if (slide.classList.contains('active')) return;
        playing = false;
        journey.pause();
        sync();
      }).observe(slide, { attributes: true, attributeFilter: ['class'] });
    }
    sync();
  },
});
enhanceCode(document);
