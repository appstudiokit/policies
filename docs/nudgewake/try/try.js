'use strict';
/*
 * Draws a sample screen for a theme the app passes in: window.nudgewake(theme, scheme).
 * No theme art is stored here. Text is only ever set with textContent.
 */
(function () {
  var SVG = 'http://www.w3.org/2000/svg';
  var BOXES = {banner: [360, 288], window: [360, 430], full: [360, 780]};
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var theme = null;
  var view = 'home';
  var scheme = 'light';
  var phone = document.getElementById('phone');

  /** An element with a class, text and children. */
  function el(tag, cls, text, children) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  /** A drawn colour in the current scheme. */
  function paint(colour) {
    var swap = scheme === 'light' && theme.lightArt;
    return (swap && swap[colour]) || colour || 'none';
  }

  /** The part of the day: day 06-17, dusk 17-19, night 19-06. */
  function dayPart() {
    var h = new Date().getHours();
    return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night';
  }

  /** One layer's movement, matching the app. */
  function move(node, m) {
    if (still || !m) return;
    var n = m.amount;
    var steps = {
      drift: ['translateX(0px)', 'translateX(' + n + 'px)'],
      slide: ['translateX(0px)', 'translateX(' + n + 'px)'],
      float: ['translateY(0px)', 'translateY(' + n + 'px)'],
      fall: ['translateY(0px)', 'translateY(' + n + 'px)'],
      pulse: ['scale(1)', 'scale(' + n + ')'],
      spin: ['rotate(0deg)', 'rotate(' + n + 'deg)'],
      sway: ['rotate(' + -n + 'deg)', 'rotate(' + n + 'deg)']
    }[m.kind];
    var frames = m.kind === 'fade' ? [{opacity: 1}, {opacity: n}] : steps && steps.map(function (t) { return {transform: t}; });
    if (!frames) return;
    var restarts = m.kind === 'drift' || m.kind === 'spin' || m.kind === 'fall';
    node.style.transformBox = 'view-box';
    node.style.transformOrigin = (m.cx || 0) + 'px ' + (m.cy || 0) + 'px';
    node.animate(frames, {duration: m.ms, delay: m.delayMs || 0, iterations: Infinity,
      direction: restarts ? 'normal' : 'alternate', easing: restarts ? 'linear' : 'ease-in-out'});
  }

  /** The art as one SVG. */
  function art(layers, box, cls, fit) {
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + box[0] + ' ' + box[1]);
    svg.setAttribute('preserveAspectRatio', fit);
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    layers.forEach(function (l) {
      if (l.when && l.when !== dayPart()) return;
      var group = document.createElementNS(SVG, 'g');
      var path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', l.d);
      path.setAttribute('fill', paint(l.fill));
      path.setAttribute('stroke', paint(l.stroke));
      path.setAttribute('stroke-width', l.width === undefined ? 1 : l.width);
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('opacity', l.opacity === undefined ? 1 : l.opacity);
      group.appendChild(path);
      svg.appendChild(group);
      move(group, l.motion);
    });
    return svg;
  }

  /** Give the page the theme's colours and shapes. */
  function dress(p) {
    var look = theme.look;
    var fonts = {sans: 'sans-serif', condensed: 'sans-serif-condensed', serif: 'serif', mono: 'monospace'};
    var vars = {bg: p.bg, card: p.card, ink: p.ink, muted: p.muted, line: p.line, accent: p.accent, 'on-accent': p.onAccent,
      s: look.radius.s + 'px', m: look.radius.m + 'px', l: look.radius.l + 'px', xl: look.radius.xl + 'px',
      border: look.borderWidth + 'px', heading: fonts[look.headingFont] || 'sans-serif', 'case': look.headingUpper ? 'uppercase' : 'none'};
    Object.keys(vars).forEach(function (k) { document.documentElement.style.setProperty('--' + k, vars[k]); });
  }

  /** The greeting written on the picture. */
  function words(p) {
    var box = el('div', 'words', '', [
      el('div', 'hello', 'Good morning'),
      el('div', 'small', 'Next: Office, 7:30 AM'),
      el('div', 'status', '', [el('span', '', '2 place alarms watching'), el('span', 'chip', '2/3 · Free')])
    ]);
    box.style.setProperty('--wash', p.card + 'A8');
    box.style.setProperty('--wash-soft', p.card + '75');
    return box;
  }

  function row(name, detail) {
    return el('div', 'row over', '', [el('div', '', '', [el('b', '', name), el('small', '', detail)]), el('div', 'switch')]);
  }

  function home(p) {
    var layout = theme.layout;
    var out = [el('div', 'brand over', 'NudgeWake'), el('div', 'search over', 'Search alarms')];
    if (layout === 'full') {
      out.unshift(art(theme.scene, BOXES.full, 'fill', 'xMidYMax slice'));
      out.push(words(p));
    } else if (theme.scene) {
      out.push(el('div', 'picture ' + layout, '', [
        art(theme.scene, BOXES[layout], 'fill', 'xMidYMid slice'),
        words(p)
      ]));
    }
    var tabs = el('div', 'tabs over', '', [el('span', 'on', 'Place · 2'), el('span', '', 'Time · 1')]);
    return out.concat([tabs, row('Office', 'Arriving · 500 m'), row('Howrah Station', 'Arriving · 300 m'), el('div', 'plus', '+')]);
  }

  /** The ringing and start screens: words on a card over the home picture. */
  function screen(p, inside, extra) {
    var out = [];
    var ring = (scheme === 'light' && theme.ringLight) || theme.ring;
    if (theme.scene) {
      var box = BOXES[theme.layout];
      phone.style.setProperty('--screen', paint(theme.scene[0].fill));
      out.push(art(theme.scene, box, 'stand', 'xMidYMax meet'));
    } else {
      phone.style.setProperty('--screen', ring.bg);
      if (theme.ringing) out.push(art(theme.ringing, [360, 640], 'fill', 'xMidYMid slice'));
    }
    var card = el('div', theme.scene ? 'card backed' : 'card', '', inside);
    if (!theme.scene) card.style.color = ring.text;
    return out.concat([card], extra || []);
  }

  function draw() {
    if (!theme) return;
    var p = theme[scheme];
    dress(p);
    phone.classList.toggle('mono', theme.look.headingFont === 'mono');
    phone.style.removeProperty('--screen');
    var nodes = view === 'home' ? home(p)
      : view === 'ring' ? screen(p, [el('div', 'clock', '7:30'), el('div', 'hello', 'Howrah Station'), el('div', 'small', 'You are arriving')], [el('div', 'stop', 'Stop')])
      : screen(p, [el('div', 'hello', 'NudgeWake'), el('div', 'small', 'Never miss your stop')]);
    phone.replaceChildren.apply(phone, nodes);
    document.querySelectorAll('nav button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.view === view || b.dataset.scheme === scheme);
    });
  }

  document.querySelector('nav').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    view = b.dataset.view || view;
    scheme = b.dataset.scheme || scheme;
    draw();
  });

  window.nudgewake = function (data, mode) {
    theme = data;
    scheme = mode === 'dark' ? 'dark' : 'light';
    draw();
  };
})();
