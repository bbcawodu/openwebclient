/**
 * Lightweight zero-dependency Shadow DOM & CustomEvent harness for unit testing
 * all plain-TS Web Components in Node.js (RFC-001 §10).
 */

/** Minimal classList contract implemented by `MockElement`. */
export interface MockClassList {
  _set: Set<string>;
  add: (...cls: string[]) => void;
  remove: (...cls: string[]) => void;
  toggle: (c: string, force?: boolean) => void;
  contains: (c: string) => boolean;
}

/** Synthetic DOM event object dispatched on `MockElement` or mounted components. */
export interface MockEvent {
  type: string;
  target?: MockElement;
  detail?: unknown;
  preventDefault?: () => void;
  [key: string]: unknown;
}

/** Listener callback accepted by `MockElement.addEventListener`. */
export type MockEventListener = (event: MockEvent) => void;

/** Recorded CustomEvent dispatched by a mounted component. */
export interface DispatchedEvent {
  type: string;
  detail: Record<string, unknown>;
}

/** Options accepted by `mountComponent`. */
export interface MountComponentOptions {
  attrs?: Record<string, unknown>;
  props?: Record<string, unknown>;
}

/** Return handle produced by `mountComponent`. */
export interface MountedComponent<T extends object> {
  el: T;
  readonly root: MockShadowRoot;
  dispatched: DispatchedEvent[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class MockElement {
  tagName: string;
  attrs: Map<string, string>;
  children: MockElement[];
  listeners: Map<string, MockEventListener[]>;
  textContent: string;
  value: string;
  checked: boolean;
  type: string;
  style: Record<string, string>;
  hidden: boolean;
  disabled: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  paused: boolean;
  classList: MockClassList;
  _shadowRoot?: MockShadowRoot;

  constructor(tagName: string, attrs: Record<string, string> = {}) {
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
      add: (...cls: string[]) => cls.forEach((c) => this.classList._set.add(c)),
      remove: (...cls: string[]) => cls.forEach((c) => this.classList._set.delete(c)),
      toggle: (c: string, force?: boolean) => {
        const next = force ?? !this.classList._set.has(c);
        if (next) this.classList._set.add(c);
        else this.classList._set.delete(c);
      },
      contains: (c: string) => this.classList._set.has(c),
    };
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attrs.has(name);
  }

  setAttribute(name: string, value: unknown): void {
    this.attrs.set(name, String(value));
  }

  addEventListener(type: string, fn: MockEventListener): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: MockEventListener): void {
    const arr = this.listeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx >= 0) arr.splice(idx, 1);
  }

  dispatchEvent(ev: MockEvent = { type: '' }): boolean {
    if (!ev.target) ev.target = this;
    if (!ev.preventDefault) ev.preventDefault = () => {};
    for (const fn of this.listeners.get(ev.type) ?? []) {
      fn(ev);
    }
    return true;
  }

  click(): void {
    this.dispatchEvent({ type: 'click' });
  }

  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  querySelectorAll(selector: string): MockElement[] {
    return this._shadowRoot ? this._shadowRoot.querySelectorAll(selector) : [];
  }

  querySelector(selector: string): MockElement | null {
    return this._shadowRoot ? this._shadowRoot.querySelector(selector) : null;
  }
}

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    const key = m[1];
    if (key) {
      attrs[key] = m[2] ?? m[3] ?? '';
    }
  }
  return attrs;
}

function parseHtmlNodes(html: string): MockElement[] {
  const cleaned = String(html || '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const nodes: MockElement[] = [];
  const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)\/?>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(cleaned)) !== null) {
    const tag = m[1]?.toLowerCase();
    if (!tag) continue;
    const attrs = parseAttributes(m[2] || '');
    const el = new MockElement(tag, attrs);
    nodes.push(el);
  }
  return nodes;
}

function matchesSingleSelector(el: MockElement, sel: string): boolean {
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

function matchesSelector(el: MockElement, selector: string): boolean {
  return selector.split(',').some((part) => matchesSingleSelector(el, part));
}

export class MockShadowRoot {
  private _html = '';
  private _nodes: MockElement[] = [];

  get innerHTML(): string {
    return this._html;
  }

  set innerHTML(val: string) {
    this._html = String(val || '');
    this._nodes = parseHtmlNodes(this._html);
    for (const node of this._nodes) {
      node._shadowRoot = this;
    }
  }

  querySelectorAll(selector: string): MockElement[] {
    return this._nodes.filter((n) => matchesSelector(n, selector));
  }

  querySelector(selector: string): MockElement | null {
    return this._nodes.find((n) => matchesSelector(n, selector)) ?? null;
  }
}

export function mountComponent<T extends object>(
  ComponentClass: new () => T,
  { attrs = {}, props = {} }: MountComponentOptions = {},
): MountedComponent<T> {
  const el = new ComponentClass();
  const attrMap = new Map<string, string>();
  const dispatched: DispatchedEvent[] = [];
  const listeners = new Map<string, MockEventListener[]>();
  let shadow: MockShadowRoot | null = null;

  const invokeAttributeChanged = (name: string, prev: string | null, next: string | null): void => {
    const cb: unknown = Reflect.get(el, 'attributeChangedCallback');
    if (typeof cb === 'function') {
      Reflect.apply(cb, el, [name, prev, next]);
    }
  };

  Reflect.set(el, 'shadowRoot', null);
  Reflect.set(el, 'attachShadow', () => {
    shadow = new MockShadowRoot();
    Reflect.set(el, 'shadowRoot', shadow);
    return shadow;
  });
  Reflect.set(el, 'getAttribute', (k: string): string | null => attrMap.get(k) ?? null);
  Reflect.set(el, 'hasAttribute', (k: string): boolean => attrMap.has(k));
  Reflect.set(el, 'setAttribute', (k: string, v: unknown): void => {
    const prev = attrMap.get(k) ?? null;
    const next = String(v);
    attrMap.set(k, next);
    invokeAttributeChanged(k, prev, next);
  });
  Reflect.set(el, 'removeAttribute', (k: string): void => {
    const prev = attrMap.get(k) ?? null;
    attrMap.delete(k);
    invokeAttributeChanged(k, prev, null);
  });
  Reflect.set(el, 'addEventListener', (type: string, fn: MockEventListener): void => {
    const list = listeners.get(type) ?? [];
    list.push(fn);
    listeners.set(type, list);
  });
  Reflect.set(el, 'dispatchEvent', (ev: MockEvent): boolean => {
    const rawDetail = 'detail' in ev ? ev.detail : undefined;
    dispatched.push({
      type: ev.type,
      detail: isRecord(rawDetail) ? rawDetail : {},
    });
    for (const fn of listeners.get(ev.type) ?? []) {
      fn(ev);
    }
    return true;
  });

  for (const [k, v] of Object.entries(attrs)) {
    attrMap.set(k, String(v));
  }
  for (const [k, v] of Object.entries(props)) {
    Reflect.set(el, k, v);
  }
  const connectedCb: unknown = Reflect.get(el, 'connectedCallback');
  if (typeof connectedCb === 'function') {
    Reflect.apply(connectedCb, el, []);
  }

  return {
    el,
    get root(): MockShadowRoot {
      const current: unknown = Reflect.get(el, 'shadowRoot');
      if (current instanceof MockShadowRoot) return current;
      if (shadow) return shadow;
      throw new Error('Component did not attach a shadow root');
    },
    dispatched,
  };
}
