import type { EventBus } from '@openwebclient/core/types';

/** Synchronized watch-party room metadata and shared playhead position in seconds. */
export interface SyncPlayGroup {
  id: string;
  name?: string;
  members?: string[];
  state?: string;
  positionSec?: number;
  [key: string]: unknown;
}

/** Structural backend contract required to manage SyncPlay rooms and transport commands. */
export interface SyncPlayBackendLike {
  id?: string;
  capabilities?: { syncPlay?: boolean };
  syncPlay: {
    listGroups(): Promise<SyncPlayGroup[]>;
    createGroup(args: { name: string }): Promise<SyncPlayGroup>;
    joinGroup(args: { groupId: string }): Promise<SyncPlayGroup>;
    leaveGroup(): Promise<unknown>;
    sendCommand(args: {
      groupId?: string;
      command: string;
      positionSec?: number;
    }): Promise<SyncPlayGroup>;
  };
}

export function createSyncPlayController({
  backend,
  eventBus = null,
}: {
  backend?: SyncPlayBackendLike;
  eventBus?: EventBus | null;
} = {}) {
  let groups: SyncPlayGroup[] = [];
  let activeGroup: SyncPlayGroup | null = null;

  function emit(type: string, detail: Record<string, unknown> = {}): void {
    if (eventBus) eventBus.emit(type, { activeGroup, groups: groups.slice(), ...detail });
  }

  async function refreshGroups(): Promise<SyncPlayGroup[]> {
    if (!backend?.capabilities?.syncPlay) {
      groups = [];
      return [];
    }
    groups = await backend.syncPlay.listGroups();
    emit('syncplay:groups-updated');
    return groups.slice();
  }

  async function createGroup(name: string): Promise<SyncPlayGroup> {
    if (!backend?.capabilities?.syncPlay) {
      throw new Error(`Backend "${backend?.id ?? 'unknown'}" does not support SyncPlay.`);
    }
    activeGroup = await backend.syncPlay.createGroup({ name });
    groups = await backend.syncPlay.listGroups();
    emit('syncplay:joined', { group: activeGroup });
    return activeGroup;
  }

  async function joinGroup(groupId: string): Promise<SyncPlayGroup> {
    if (!backend?.capabilities?.syncPlay) {
      throw new Error(`Backend "${backend?.id ?? 'unknown'}" does not support SyncPlay.`);
    }
    activeGroup = await backend.syncPlay.joinGroup({ groupId });
    emit('syncplay:joined', { group: activeGroup });
    return activeGroup;
  }

  async function leaveGroup() {
    if (!activeGroup || !backend) return { left: true };
    const prev = activeGroup;
    await backend.syncPlay.leaveGroup();
    activeGroup = null;
    emit('syncplay:left', { previousGroup: prev });
    return { left: true };
  }

  async function sendCommand(command: string, positionSec?: number): Promise<SyncPlayGroup> {
    if (!backend) throw new Error('SyncPlay backend is not configured.');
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
