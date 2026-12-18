import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SbcModal,
  SbcPhotoViewer,
  SbcSideNav,
  bindRovingFocusRow,
  isEditableEventTarget,
  isNativeArrowControl,
  resolveEventOrigin,
  trapModalFocusKeyDown,
} from '../dist-lib/index.js';
import { MockElement, mountComponent } from './helpers/domTestHarness.ts';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('Shared ui-kit interaction primitives, SbcModal, SbcSideNav, and SbcPhotoViewer', () => {
  describe('interactionUtils Shadow-DOM guards, roving focus, and modal focus trap', () => {
    it('should handle null events, textarea, contentEditable, and non-text inputs accurately', () => {
      assert.equal(resolveEventOrigin(null), null);
      assert.equal(isEditableEventTarget(undefined), false);
      assert.equal(isNativeArrowControl(null), false);

      assert.equal(isEditableEventTarget({ target: { tagName: 'TEXTAREA' } }), true);
      assert.equal(isEditableEventTarget({ target: { tagName: 'DIV', isContentEditable: true } }), true);
      assert.equal(isEditableEventTarget({ target: { tagName: 'INPUT', type: 'checkbox' } }), false);
      assert.equal(isEditableEventTarget({ target: { tagName: 'INPUT', type: 'email' } }), true);
      assert.equal(isNativeArrowControl({ target: { tagName: 'BUTTON' } }), false);
    });

    it('should support vertical wrapping roving focus, Home/End navigation, and skip disabled items', () => {
      assert.equal(typeof bindRovingFocusRow(null, 'button'), 'function');

      const container = new MockElement('div');
      const b1 = new MockElement('button', { id: 'b1' });
      const b2 = new MockElement('button', { id: 'b2', disabled: '' });
      const b3 = new MockElement('button', { id: 'b3' });
      let focused = '';
      let scrolled = 0;

      for (const btn of [b1, b2, b3]) {
        Reflect.set(btn, 'focus', () => { focused = btn.getAttribute('id') || ''; });
        Reflect.set(btn, 'scrollIntoView', () => { scrolled += 1; });
      }
      Reflect.set(container, 'querySelectorAll', () => [b1, b2, b3]);

      const unbind: () => void = Reflect.apply(bindRovingFocusRow, undefined, [
        container,
        'button',
        { orientation: 'vertical', wrap: true },
      ]);

      // ArrowDown from b1 skips disabled b2 -> b3; ArrowDown wraps to b1; ArrowUp wraps to b3
      container.dispatchEvent({ type: 'keydown', key: 'ArrowDown', target: b1 });
      assert.equal(focused, 'b3');
      container.dispatchEvent({ type: 'keydown', key: 'ArrowDown', target: b3 });
      assert.equal(focused, 'b1');
      container.dispatchEvent({ type: 'keydown', key: 'ArrowUp', target: b1 });
      assert.equal(focused, 'b3');
      container.dispatchEvent({ type: 'keydown', key: 'Home', target: b3 });
      assert.equal(focused, 'b1');
      assert.ok(scrolled >= 4);

      // Non-matching / modified keys are ignored
      focused = '';
      container.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: b1 });
      container.dispatchEvent({ type: 'keydown', key: 'ArrowDown', ctrlKey: true, target: b1 });
      assert.equal(focused, '');
      unbind();
    });

    it('should trap Tab, Shift+Tab, ArrowLeft, and ArrowRight focus cycling inside modal containers', () => {
      Reflect.apply(trapModalFocusKeyDown, undefined, [null, { key: 'Tab' }]);

      const container = new MockElement('div');
      const cancelBtn = new MockElement('button', { id: 'cancel' });
      const confirmBtn = new MockElement('button', { id: 'confirm' });
      let focused = '';

      for (const btn of [cancelBtn, confirmBtn]) {
        Reflect.set(btn, 'focus', () => { focused = btn.getAttribute('id') || ''; });
      }
      Reflect.set(container, 'querySelectorAll', () => [cancelBtn, confirmBtn]);

      Reflect.apply(trapModalFocusKeyDown, undefined, [container, { key: 'Enter', target: cancelBtn }]);
      assert.equal(focused, '');

      Reflect.apply(trapModalFocusKeyDown, undefined, [container, { key: 'Tab', target: cancelBtn }]);
      assert.equal(focused, 'confirm');

      Reflect.apply(trapModalFocusKeyDown, undefined, [container, { key: 'Tab', shiftKey: true, target: cancelBtn }]);
      assert.equal(focused, 'confirm');

      Reflect.apply(trapModalFocusKeyDown, undefined, [container, { key: 'ArrowRight', target: confirmBtn }]);
      assert.equal(focused, 'cancel');

      Reflect.apply(trapModalFocusKeyDown, undefined, [container, { key: 'ArrowLeft', target: cancelBtn }]);
      assert.equal(focused, 'confirm');
    });
  });

  describe('SbcModal Escape close, focus trap, backdrop click, and opener restoration', () => {
    it('should trap focus, cancel on Escape and backdrop click, emit confirm, and restore opener focus on close', () => {
      const prevDoc = globalThis.document;
      const docListeners: Array<(e: KeyboardEvent) => void> = [];
      let openerFocused = 0;
      const opener = { focus: () => { openerFocused += 1; } };

      Reflect.set(globalThis, 'document', {
        activeElement: opener,
        addEventListener: (_ev: string, fn: (e: KeyboardEvent) => void) => { docListeners.push(fn); },
        removeEventListener: (_ev: string, fn: (e: KeyboardEvent) => void) => {
          const idx = docListeners.indexOf(fn);
          if (idx >= 0) docListeners.splice(idx, 1);
        },
      });

      try {
        const { el, root, dispatched } = mountComponent(SbcModal, {
          attrs: { open: '', heading: 'Delete Item', body: 'Proceed?' },
        });

        // Escape cancels modal via document listener
        assert.equal(docListeners.length, 1);
        docListeners[0]?.({ key: 'Escape', preventDefault: () => {} } as KeyboardEvent);
        assert.ok(dispatched.some((e) => e.type === 'sbc-modal-action' && e.detail.action === 'cancel'));

        // Tab inside open modal invokes focus trap cleanly
        docListeners[0]?.({ key: 'Tab', preventDefault: () => {}, stopPropagation: () => {} } as KeyboardEvent);

        // Backdrop click cancels; confirm button emits confirm
        const backdrop = asMock(root.querySelector('.backdrop'));
        backdrop.dispatchEvent({ type: 'click', target: backdrop });
        root.querySelector('button.confirm')?.click();
        assert.ok(dispatched.some((e) => e.type === 'sbc-modal-action' && e.detail.action === 'confirm'));

        // Closing removes document listener and restores opener focus
        el.removeAttribute('open');
        assert.equal(docListeners.length, 0);
        assert.equal(openerFocused, 1);
        el.disconnectedCallback();
      } finally {
        Reflect.set(globalThis, 'document', prevDoc);
      }
    });
  });

  describe('SbcSideNav layout switching, overflow More drawer, and menu toggles', () => {
    it('should switch layouts, toggle top-bar overflow More menu with Escape close, and emit navigation events', () => {
      const { el, root, dispatched } = mountComponent(SbcSideNav, { attrs: { layout: 'top-bar' } });
      el.items = [
        { path: '/', label: 'Home' },
        { path: '/movies', label: 'Movies' },
        { path: '/shows', label: 'Shows' },
        { path: '/live', label: 'Live TV' },
        { path: '/music', label: 'Music' },
        { path: '/books', label: 'Books' },
        { path: '/settings', label: 'Settings' },
      ];
      el.activePath = '/settings';
      assert.equal(el.layout, 'top-bar');

      // Open overflow More menu, then close via Escape
      root.querySelector('[data-more-toggle]')?.click();
      assert.equal(root.querySelector('.more-wrap')?.getAttribute('data-open'), 'true');
      asMock(root.querySelector('.nav-links')).dispatchEvent({ type: 'keydown', key: 'Escape' });
      assert.equal(root.querySelector('.more-wrap')?.getAttribute('data-open'), 'false');

      // Clicking a link inside opened More menu emits sbc-navigate and closes overflow
      root.querySelector('[data-more-toggle]')?.click();
      root.querySelector('button[data-path="/books"]')?.click();
      assert.ok(dispatched.some((e) => e.type === 'sbc-navigate' && e.detail.path === '/books'));

      // Collapsible drawer open/close/toggle and layout switching
      el.collapsible = true;
      assert.equal(el.collapsible, true);
      el.openMenu();
      assert.equal(el.menuOpen, true);
      root.querySelector('[data-nav-backdrop]')?.click();
      assert.equal(el.menuOpen, false);

      el.toggleMenu();
      assert.equal(el.menuOpen, true);
      el.menuOpen = false;
      assert.equal(el.menuOpen, false);

      el.setAttribute('layout', 'rail');
      assert.equal(el.layout, 'rail');
      el.layout = 'sidebar';
      el.collapsible = false;
      el.disconnectedCallback();
    });
  });

  describe('SbcPhotoViewer empty state, EXIF rendering, slideshow stop, and fullscreen toggle', () => {
    it('should render empty state, format EXIF metadata, toggle slideshow on/off, and request/exit fullscreen', () => {
      const { el, root, dispatched } = mountComponent(SbcPhotoViewer);
      assert.ok(root.innerHTML.includes('No photos available'));

      el.photos = [
        { id: 'p1', title: 'Alps', url: 'https://cdn.example.com/1.jpg', camera: 'Sony A7', resolution: '4K', takenAt: '2026-01-01' },
        { id: 'p2', title: 'Coast', url: 'https://cdn.example.com/2.jpg' },
      ];
      assert.ok(root.innerHTML.includes('Sony A7 · 4K · 2026-01-01'));

      // Editable keyboard events do not navigate
      asMock(root.querySelector('.viewer')).dispatchEvent({
        type: 'keydown',
        key: 'ArrowRight',
        target: new MockElement('input', { type: 'text' }),
      });
      assert.equal(dispatched.filter((e) => e.detail.action === 'navigate').length, 0);

      // Next button & slideshow start + stop
      root.querySelector('button[data-action="next"]')?.click();
      assert.ok(dispatched.some((e) => e.detail.action === 'navigate' && e.detail.index === 1));
      root.querySelector('button[data-action="slideshow"]')?.click();
      root.querySelector('button[data-action="slideshow"]')?.click();
      assert.ok(dispatched.some((e) => e.detail.action === 'slideshow' && e.detail.active === false));

      // Fullscreen enter and exit via document.fullscreenElement
      const viewer = asMock(root.querySelector('.viewer'));
      let reqCalls = 0;
      Reflect.set(viewer, 'requestFullscreen', async () => { reqCalls += 1; });
      root.querySelector('button[data-action="fullscreen"]')?.click();
      assert.equal(reqCalls, 1);

      const prevDoc = globalThis.document;
      let exitCalls = 0;
      try {
        Reflect.set(globalThis, 'document', {
          fullscreenElement: viewer,
          exitFullscreen: async () => { exitCalls += 1; },
        });
        root.querySelector('button[data-action="fullscreen"]')?.click();
        assert.equal(exitCalls, 1);
      } finally {
        Reflect.set(globalThis, 'document', prevDoc);
      }

      el.disconnectedCallback();
    });
  });
});
