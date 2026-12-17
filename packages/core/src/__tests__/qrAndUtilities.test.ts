import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { mockFactory } from '@openwebclient/core/mockFactory';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { generateQrMatrix, renderQrSvg } from '@openwebclient/core/qrSvg';

describe('generateQrMatrix & renderQrSvg', () => {
  it('generates a deterministic 25x25 matrix with corner finder patterns and valid SVG', () => {
    const matrixA = generateQrMatrix('https://activate.example.com/?code=TEST');
    const matrixB = generateQrMatrix('https://activate.example.com/?code=TEST');

    assert.equal(matrixA.length, 25);
    assert.deepEqual(matrixA, matrixB);
    assert.equal(matrixA[0]?.[0], 1);
    assert.equal(matrixA[0]?.[24], 1);
    assert.equal(matrixA[24]?.[0], 1);

    const svg = renderQrSvg('https://activate.example.com/?code=TEST', { sizePx: 120 });
    assert.match(svg, /^<svg /);
    assert.match(svg, /width="120"/);
  });
});

describe('mockFactory', () => {
  it('produces shallow clones with partial overrides', () => {
    const createItem = mockFactory({ id: 'item-1', title: 'Base', rating: 'PG' });
    const custom = createItem({ id: 'item-2', title: 'Custom' });

    assert.deepEqual(custom, { id: 'item-2', title: 'Custom', rating: 'PG' });
    assert.notEqual(createItem(), createItem());
  });
});

describe('createPluginRegistry', () => {
  it('validates descriptors and invokes install/destroy symmetrically', () => {
    const eventBus = createEventBus();
    const sut = createPluginRegistry({ eventBus });
    const lifecycle: string[] = [];

    assert.throws(() => Reflect.apply(sut.register, sut, [{ name: '' }]), TypeError);

    sut.register({
      name: 'demo-plugin',
      install: () => { lifecycle.push('install'); },
      destroy: () => { lifecycle.push('destroy'); },
    });

    assert.deepEqual(sut.list(), ['demo-plugin']);
    sut.destroyAll();
    assert.deepEqual(sut.list(), []);
    assert.deepEqual(lifecycle, ['install', 'destroy']);
  });
});
