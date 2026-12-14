/**
 * Event-driven SyncPlay Watch Party controller delegating network operations
 * to an injected `MediaBackendContract` (`backend.syncPlay`).
 */
export function createSyncPlayController({ backend, eventBus = null } = {}) {
  let groups = [];
  let activeGroup = null;

  function emit(type, detail = {}) {
    if (eventBus) eventBus.emit(type, { activeGroup, groups: groups.slice(), ...detail });
  }

  async function refreshGroups() {
    if (!backend?.capabilities?.syncPlay) {
      groups = [];
      return [];
    }
    groups = await backend.syncPlay.listGroups();
    emit('syncplay:groups-updated');
    return groups.slice();
  }

  async function createGroup(name) {
    if (!backend?.capabilities?.syncPlay) {
      throw new Error(`Backend "${backend?.id}" does not support SyncPlay.`);
    }
    activeGroup = await backend.syncPlay.createGroup({ name });
    groups = await backend.syncPlay.listGroups();
    emit('syncplay:joined', { group: activeGroup });
    return activeGroup;
  }

  async function joinGroup(groupId) {
    if (!backend?.capabilities?.syncPlay) {
      throw new Error(`Backend "${backend?.id}" does not support SyncPlay.`);
    }
    activeGroup = await backend.syncPlay.joinGroup({ groupId });
    emit('syncplay:joined', { group: activeGroup });
    return activeGroup;
  }

  async function leaveGroup() {
    if (!activeGroup) return { left: true };
    const prev = activeGroup;
    await backend.syncPlay.leaveGroup();
    activeGroup = null;
    emit('syncplay:left', { previousGroup: prev });
    return { left: true };
  }

  async function sendCommand(command, positionSec) {
    if (!activeGroup) throw new Error('Join a SyncPlay group before sending commands.');
    activeGroup = await backend.syncPlay.sendCommand({
      groupId: activeGroup.id,
      command,
      positionSec,
    });
    emit('syncplay:command', { command, positionSec, group: activeGroup });
    return activeGroup;
  }

  return Object.freeze({
    getState: () => ({
      supported: Boolean(backend?.capabilities?.syncPlay),
      activeGroup,
      groups: groups.slice(),
    }),
    refreshGroups,
    createGroup,
    joinGroup,
    leaveGroup,
    sendCommand,
  });
}
