/**
 * Lightweight zero-dependency Shadow DOM & CustomEvent harness for unit testing
 * all 26 plain-JS Web Components in Node.js (RFC-001 §10).
 */
class MockElement {
  constructor(tagName, attrs = {}) {
    this.tagName = String(tagName || 'div').toUpperCase();
    this.attrs = new Map(Object.entries(attrs));
    this.children = [];
    this.listeners = new Map();
    this.textContent = '';
    this.value = attrs.value ?? '';
    this.checked = 'checked' in attrs;
    this.type = attrs.type ?? '';
    this.style = {};
    this.hidden = false;
    this.disabled = 'disabled' in attrs;
    this.currentTime = 0;
    this.duration = 120;
    this.playbackRate = 1;
    this.paused = true;
    this.classList = {
      _set: new Set(String(attrs.class || '').split(/\s+/).filter(Boolean)),
      add: (...cls) => cls.forEach((c) => this.classList._set.add(c)),
      remove: (...cls) => cls.forEach((c) => this.classList._set.delete(c)),
      toggle: (c, force) => {
        const next = force ?? !this.classList._set.has(c);
        if (next) this.classList._set.add(c);
        else this.classList._set.delete(c);
      },
      contains: (c) => this.classList._set.has(c),
    };
  }

  getAttribute(name) {
    return this.attrs.has(name) ? this.attrs.get(name) : null;
  }

  hasAttribute(name) {
    return this.attrs.has(name);
  }

  setAttribute(name, value) {
    this.attrs.set(name, String(value));
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }

  removeEventListener(type, fn) {
    const arr = this.listeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx >= 0) arr.splice(idx, 1);
  }

  dispatchEvent(ev) {
    const event = ev || {};
    event.target = event.target || this;
    event.preventDefault = event.preventDefault || (() => {});
    for (const fn of this.listeners.get(event.type) || []) {
      fn(event);
    }
    return true;
  }

  click() {
    this.dispatchEvent({ type: 'click' });
  }

  play() {
    this.paused = false;
    return Promise.resolve();
  }

  pause() {
    this.paused = true;
  }

  querySelectorAll(selector) {
    return this._shadowRoot ? this._shadowRoot.querySelectorAll(selector) : [];
  }

  querySelector(selector) {
    return this._shadowRoot ? this._shadowRoot.querySelector(selector) : null;
  }
}

function parseAttributes(attrStr) {
  const attrs = {};
  const re = /([a-zA-Z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
  let m;
  while ((m = re.exec(attrStr))) {
    attrs[m[1]] = m[2] ?? m[3] ?? '';
  }
  return attrs;
}

function parseHtmlNodes(html) {
  const cleaned = String(html || '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const nodes = [];
  const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)\/?>/g;
  let m;
  while ((m = tagRe.exec(cleaned))) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttributes(m[2] || '');
    const el = new MockElement(tag, attrs);
    nodes.push(el);
  }
  return nodes;
}

function matchesSingleSelector(el, sel) {
  const s = sel.trim();
  if (!s) return false;
  if (s === '*') return true;
  if (s.startsWith('#')) return el.getAttribute('id') === s.slice(1);
  if (s.startsWith('.')) return el.classList.contains(s.slice(1));
  const m = s.match(/^([a-z0-9-]*)?(?:#([a-z0-9_-]+))?(?:\.([a-z0-9_-]+))?(?:\[([a-z0-9_-]+)(?:="([^"]*)")?\])?$/i);
  if (!m) return false;
  const [, tag, id, cls, attr, attrVal] = m;
  if (tag && el.tagName.toLowerCase() !== tag.toLowerCase()) return false;
  if (id && el.getAttribute('id') !== id) return false;
  if (cls && !el.classList.contains(cls)) return false;
  if (attr) {
    if (!el.hasAttribute(attr)) return false;
    if (attrVal !== undefined && el.getAttribute(attr) !== attrVal) return false;
  }
  return true;
}

function matchesSelector(el, selector) {
  return selector.split(',').some((part) => matchesSingleSelector(el, part));
}

class MockShadowRoot {
  constructor() {
    this._html = '';
    this._nodes = [];
  }

  get innerHTML() {
    return this._html;
  }

  set innerHTML(val) {
    this._html = String(val || '');
    this._nodes = parseHtmlNodes(this._html);
    for (const node of this._nodes) {
      node._shadowRoot = this;
    }
  }

  querySelectorAll(selector) {
    return this._nodes.filter((n) => matchesSelector(n, selector));
  }

  querySelector(selector) {
    return this._nodes.find((n) => matchesSelector(n, selector)) || null;
  }
}

export function mountComponent(ComponentClass, { attrs = {}, props = {} } = {}) {
  const el = new ComponentClass();
  const attrMap = new Map();
  const dispatched = [];
  const listeners = new Map();
  let shadow = null;

  el.shadowRoot = null;
  el.attachShadow = () => {
    shadow = new MockShadowRoot();
    el.shadowRoot = shadow;
    return shadow;
  };
  el.getAttribute = (k) => (attrMap.has(k) ? attrMap.get(k) : null);
  el.hasAttribute = (k) => attrMap.has(k);
  el.setAttribute = (k, v) => {
    const prev = attrMap.get(k) ?? null;
    attrMap.set(k, String(v));
    el.attributeChangedCallback?.(k, prev, String(v));
  };
  el.removeAttribute = (k) => {
    const prev = attrMap.get(k) ?? null;
    attrMap.delete(k);
    el.attributeChangedCallback?.(k, prev, null);
  };
  el.addEventListener = (type, fn) => {
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(fn);
  };
  el.dispatchEvent = (ev) => {
    dispatched.push({ type: ev.type, detail: ev.detail });
    for (const fn of listeners.get(ev.type) || []) fn(ev);
    return true;
  };

  for (const [k, v] of Object.entries(attrs)) {
    attrMap.set(k, String(v));
  }
  for (const [k, v] of Object.entries(props)) {
    el[k] = v;
  }
  el.connectedCallback?.();

  return {
    el,
    get root() {
      return el.shadowRoot;
    },
    dispatched,
  };
}
