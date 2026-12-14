/**
 * Persistent plain-JS reactive Audio / Music Queue controller
 * (`jellyfin-web` music & audiobook parity).
 */
export function createAudioQueue({ eventBus = null } = {}) {
  let state = {
    tracks: [],
    currentIndex: -1,
    playing: false,
    shuffle: false,
    repeat: 'off', // off | one | all
  };

  function emit(type, extra = {}) {
    if (eventBus) eventBus.emit(type, { state: getState(), ...extra });
    return getState();
  }

  function getState() {
    return {
      ...state,
      tracks: state.tracks.slice(),
      currentTrack: state.currentIndex >= 0 ? state.tracks[state.currentIndex] || null : null,
    };
  }

  function enqueue(track, { playNow = false } = {}) {
    state.tracks.push(track);
    if (playNow || state.currentIndex === -1) {
      state.currentIndex = state.tracks.length - 1;
      state.playing = true;
    }
    return emit('audio:enqueue', { track });
  }

  function togglePlay() {
    if (state.tracks.length === 0) return getState();
    if (state.currentIndex === -1) state.currentIndex = 0;
    state.playing = !state.playing;
    return emit('audio:playstate', { playing: state.playing });
  }

  function next() {
    if (state.tracks.length === 0) return getState();
    if (state.repeat === 'one') return emit('audio:track-change');
    if (state.shuffle && state.tracks.length > 1) {
      state.currentIndex = (state.currentIndex + 1 + Math.floor(Math.random() * (state.tracks.length - 1))) % state.tracks.length;
    } else if (state.currentIndex + 1 < state.tracks.length) {
      state.currentIndex += 1;
    } else if (state.repeat === 'all') {
      state.currentIndex = 0;
    } else {
      state.playing = false;
    }
    return emit('audio:track-change');
  }

  function prev() {
    if (state.tracks.length === 0) return getState();
    state.currentIndex = Math.max(0, state.currentIndex - 1);
    return emit('audio:track-change');
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    return emit('audio:shuffle', { shuffle: state.shuffle });
  }

  function cycleRepeat() {
    const order = ['off', 'all', 'one'];
    state.repeat = order[(order.indexOf(state.repeat) + 1) % order.length];
    return emit('audio:repeat', { repeat: state.repeat });
  }

  function clear() {
    state = { tracks: [], currentIndex: -1, playing: false, shuffle: false, repeat: 'off' };
    return emit('audio:clear');
  }

  return Object.freeze({
    getState,
    enqueue,
    togglePlay,
    next,
    prev,
    toggleShuffle,
    cycleRepeat,
    clear,
  });
}
