import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createClientRouter } from '@openwebclient/core/router';

describe('createClientRouter', () => {
  const routes = [
    { path: '/', view: 'home' },
    { path: '/items/:id', view: 'details' },
    { path: '/watch/:id', view: 'player' },
  ];
  let eventBus: ReturnType<typeof createEventBus>;

  beforeEach(() => {
    eventBus = createEventBus();
  });

  it('resolves hosted subpath basePath, params, assets, and hrefs', () => {
    const sut = createClientRouter({
      routes,
      eventBus,
      runtimeGlobal: {
        location: {
          protocol: 'https:',
          pathname: '/previews/pr-77/items/doc-9',
          search: '?tab=episodes',
        },
      },
    });

    const current = sut.resolveCurrent();
    assert.equal(sut.packaged, false);
    assert.equal(sut.basePath, '/previews/pr-77');
    assert.equal(current.path, '/items/doc-9');
    assert.equal(current.params.id, 'doc-9');
    assert.equal(sut.resolveAsset('/img/a.png'), '/previews/pr-77/img/a.png');
    assert.equal(sut.resolveHref('/watch/doc-9'), '/previews/pr-77/watch/doc-9');
  });

  it('resolves packaged file:// hash routes and relative assets', () => {
    const sut = createClientRouter({
      routes,
      eventBus,
      runtimeGlobal: {
        location: {
          protocol: 'file:',
          pathname: '/opt/tv/index.html',
          hash: '#/watch/42',
        },
      },
    });

    assert.equal(sut.packaged, true);
    assert.equal(sut.resolveCurrent().params.id, '42');
    assert.equal(sut.resolveAsset('/img/a.png'), './img/a.png');
    assert.equal(sut.resolveHref('/items/42'), '#/items/42');
  });

  it('notifies subscribers and emits router:change on navigate()', () => {
    const changes: unknown[] = [];
    eventBus.on('router:change', (route) => {
      if (route && typeof route === 'object' && 'path' in route) {
        changes.push(route.path);
      }
    });
    const sut = createClientRouter({
      routes,
      eventBus,
      runtimeGlobal: {
        location: { protocol: 'https:', pathname: '/' },
        history: { pushState() {}, replaceState() {} },
      },
    });

    const observed: string[] = [];
    const unsub = sut.subscribe((r) => observed.push(r.path));
    sut.navigate('/items/123');
    unsub();
    sut.navigate('/watch/123');

    assert.deepEqual(observed, ['/items/123']);
    assert.deepEqual(changes, ['/items/123', '/watch/123']);
  });
});
