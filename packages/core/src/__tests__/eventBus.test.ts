import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';

describe('createEventBus', () => {
  let sut: ReturnType<typeof createEventBus>;

  beforeEach(() => {
    sut = createEventBus({ maxHistory: 3 });
  });

  it('delivers events to matching subscribers and supports unsubscribe', () => {
    const received: unknown[] = [];
    const unsub = sut.on('playback:play', (payload) => received.push(payload));

    sut.emit('playback:play', { id: 'a' });
    unsub();
    sut.emit('playback:play', { id: 'b' });

    assert.deepEqual(received, [{ id: 'a' }]);
  });

  it('invokes once() listeners exactly one time', () => {
    let count = 0;
    sut.once('app:ready', () => {
      count += 1;
    });

    sut.emit('app:ready', {});
    sut.emit('app:ready', {});

    assert.equal(count, 1);
  });

  it('broadcasts all events to wildcard (*) subscribers', () => {
    const seen: unknown[] = [];
    sut.on('*', (entry) => {
      if (entry && typeof entry === 'object' && 'type' in entry) {
        seen.push(entry.type);
      }
    });

    sut.emit('a:one', {});
    sut.emit('b:two', {});

    assert.deepEqual(seen, ['a:one', 'b:two']);
  });

  it('caps recorded history to maxHistory', () => {
    sut.emit('e1', 1);
    sut.emit('e2', 2);
    sut.emit('e3', 3);
    sut.emit('e4', 4);

    assert.deepEqual(
      sut.getHistory().map((h) => h.type),
      ['e2', 'e3', 'e4'],
    );
  });

  it('throws Error on empty or non-string event names', () => {
    assert.throws(() => sut.emit('', {}), /non-empty string/);
    assert.throws(() => Reflect.apply(sut.emit, sut, [null, {}]), /non-empty string/);
  });
});
