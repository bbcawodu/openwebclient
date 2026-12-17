import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  escapeHtml,
  formatTimecode,
  sanitizeCssUrl,
  SbcAppVersion,
  SbcAuthGate,
  SbcAvatarPicker,
  SbcButton,
  SbcContentDetails,
  SbcModal,
  SbcNotificationCenter,
  SbcProfileSwitcher,
  SbcSettingsPanel,
  SbcSideNav,
  SbcVirtualKeyboard,
} from '../../../../dist-lib/components/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Primitives Web Components (DOM & CustomEvents)', () => {
  it('SbcButton renders escaped label and emits sbc-activate on click', () => {
    const { root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Play <Now>', variant: 'secondary' },
    });
    assert.match(root.innerHTML, /Play &lt;Now&gt;/);
    root.querySelector('button')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-activate');
    assert.equal(dispatched[0]?.detail.variant, 'secondary');
  });

  it('SbcModal stays empty until open attribute is set and emits sbc-modal-action', () => {
    const { el, root, dispatched } = mountComponent(SbcModal, {
      attrs: { heading: 'Delete?' },
    });
    assert.equal(root.innerHTML, '');

    el.setAttribute('open', '');
    assert.match(root.innerHTML, /Delete\?/);
    assert.match(root.innerHTML, /backdrop-filter:\s*blur/);
    root.querySelector('button[data-action="confirm"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-modal-action', detail: { action: 'confirm' } });

    const backdrop = root.querySelector('.backdrop');
    backdrop?.dispatchEvent({ type: 'click', target: backdrop });
    assert.deepEqual(dispatched[1], { type: 'sbc-modal-action', detail: { action: 'cancel' } });
  });

  it('SbcSideNav renders monochrome SVG icons, supports top-bar/rail/drawer layouts, and emits sbc-navigate', () => {
    const { el, root, dispatched } = mountComponent(SbcSideNav, {
      props: {
        layout: 'top-bar',
        items: [
          { path: '/', label: 'Home' },
          { path: '/browse', label: 'Browse' },
          { path: '/source', label: 'Open Media' },
          { path: '/search', label: 'Search' },
          { path: '/watchlist', label: 'Watchlist' },
          { path: '/history', label: 'History' },
        ],
        activePath: '/',
      },
    });
    assert.equal(el.layout, 'top-bar');
    assert.match(root.innerHTML, /<svg /);
    assert.equal(root.innerHTML.includes('🏠'), false);
    assert.match(root.innerHTML, /data-more-toggle="true"/);
    root.querySelector('button[data-path="/history"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-navigate', detail: { path: '/history' } });

    el.layout = 'rail';
    assert.equal(el.layout, 'rail');
    el.layout = 'drawer';
    assert.equal(el.layout, 'drawer');
  });

  it('SbcVirtualKeyboard emits sbc-key-press for characters and control keys', () => {
    const { root, dispatched } = mountComponent(SbcVirtualKeyboard);
    root.querySelector('button[data-key="B"]')?.click();
    root.querySelector('button[data-key="SPACE"]')?.click();
    root.querySelector('button[data-key="BACKSPACE"]')?.click();

    assert.deepEqual(
      dispatched.map((e) => e.detail.key),
      ['B', 'SPACE', 'BACKSPACE'],
    );
    assert.equal(dispatched[0]?.type, 'sbc-key-press');
  });

  it('SbcNotificationCenter displays alerts and emits sbc-dismiss-notification', () => {
    const { root, dispatched } = mountComponent(SbcNotificationCenter, {
      props: { notifications: [{ id: 'n-1', message: 'Saved offline' }] },
    });
    assert.match(root.innerHTML, /Saved offline/);
    root.querySelector('button[data-id="n-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-dismiss-notification', detail: { id: 'n-1' } });
  });

  it('SbcAppVersion renders version badge asynchronously from manifest or fallback', async () => {
    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();
    assert.match(root.innerHTML, /<span>/);
  });

  it('should sanitize CSS URLs, escape single quotes, guard Infinity timecodes, and enforce ARIA child roles', () => {
    assert.equal(escapeHtml("O'Brien"), 'O&#39;Brien');
    assert.equal(sanitizeCssUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeCssUrl("https://cdn.example.com/a.jpg') ;"), 'https://cdn.example.com/a.jpg;');
    assert.equal(formatTimecode(Infinity), '00:00');
    assert.equal(formatTimecode(Number.NaN), '00:00');

    const avatar = mountComponent(SbcAvatarPicker);
    assert.match(avatar.root.innerHTML, /role="radio" aria-checked="true"/);

    const details = mountComponent(SbcContentDetails, {
      props: { item: { id: 's-1', title: 'Show', activeSeasonId: 'sn-1', seasons: [{ id: 'sn-1', title: 'S1' }] } },
    });
    assert.match(details.root.innerHTML, /role="tab" aria-selected="true"/);
  });
});

describe('Account Web Components (DOM & CustomEvents)', () => {
  it('SbcAuthGate supports email form submit, quick-connect pairing, and status message', () => {
    const emailMount = mountComponent(SbcAuthGate, { attrs: { mode: 'email' } });
    emailMount.el.statusMessage = 'Ready to sign in';
    assert.match(emailMount.root.innerHTML, /Ready to sign in/);
    const emailInput = emailMount.root.querySelector('input[name="email"]');
    assert.ok(emailInput);
    emailInput.value = 'dev@example.com';
    emailMount.root.querySelector('form')?.dispatchEvent({ type: 'submit' });
    assert.equal(emailMount.dispatched[0]?.type, 'sbc-auth-submit');
    assert.equal(emailMount.dispatched[0]?.detail.email, 'dev@example.com');

    const qcMount = mountComponent(SbcAuthGate, {
      attrs: { mode: 'quick-connect', 'device-code': 'QC-9999' },
    });
    assert.match(qcMount.root.innerHTML, /QC-9999/);
    qcMount.root.querySelector('button[data-action="pair"]')?.click();
    assert.equal(qcMount.dispatched[0]?.detail.mode, 'quick-connect');
  });

  it('SbcProfileSwitcher emits sbc-profile-select on click', () => {
    const { root, dispatched } = mountComponent(SbcProfileSwitcher, {
      props: { profiles: [{ id: 'p-1', name: 'Primary' }] },
    });
    root.querySelector('button[data-id="p-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-profile-select', detail: { profileId: 'p-1' } });
  });

  it('SbcSettingsPanel emits sbc-setting-change for checkboxes and selects', () => {
    const { root, dispatched } = mountComponent(SbcSettingsPanel, {
      props: { settings: { closedCaptions: false, audioLanguage: 'en-US' } },
    });
    const cb = root.querySelector('input[data-key="closedCaptions"]');
    assert.ok(cb);
    cb.checked = true;
    cb.dispatchEvent({ type: 'change' });
    assert.deepEqual(dispatched[0], {
      type: 'sbc-setting-change',
      detail: { key: 'closedCaptions', value: true },
    });
  });
});
