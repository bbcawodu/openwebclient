import { normalizeMediaItem, type RawMediaItemInput } from '../contract.ts';
import type { JsonHttpRequest } from '../types.ts';
import type { JellyfinAdapterState } from './authAndProfiles.ts';

export function createJellyfinEcosystem({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) {
  return {
    liveTv: {
      async getChannels() {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', '/LiveTv/Channels', {
          query: { UserId: state.userId },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso }: { startIso?: string; endIso?: string } = {}) {
        const data = await request<{ Items?: unknown[] }>('GET', '/LiveTv/Programs', {
          query: {
            UserId: state.userId,
            MinStartDate: startIso,
            MaxEndDate: endIso,
          },
        });
        return data.Items || [];
      },
      async listTimers() {
        const data = await request<{ Items?: unknown[] }>('GET', '/LiveTv/Timers');
        return data.Items || [];
      },
      async scheduleTimer({
        programId,
        channelId,
        name,
      }: { programId?: string; channelId?: string; name?: string }) {
        return request('POST', '/LiveTv/Timers', {
          body: { ProgramId: programId, ChannelId: channelId, Name: name },
        });
      },
      async cancelTimer(timerId: string) {
        await request('DELETE', `/LiveTv/Timers/${encodeURIComponent(timerId)}`);
        return { cancelled: timerId };
      },
    },

    syncPlay: {
      async listGroups() {
        return request('GET', '/SyncPlay/List');
      },
      async createGroup({ name }: { name: string }) {
        return request('POST', '/SyncPlay/New', { body: { GroupName: name } });
      },
      async joinGroup({ groupId }: { groupId: string }) {
        return request('POST', '/SyncPlay/Join', { body: { GroupId: groupId } });
      },
      async leaveGroup() {
        return request('POST', '/SyncPlay/Leave');
      },
      async sendCommand({ command, positionSec }: { command: string; positionSec?: number }) {
        if (command === 'play') return request('POST', '/SyncPlay/Unpause');
        if (command === 'pause') return request('POST', '/SyncPlay/Pause');
        if (command === 'seek') {
          return request('POST', '/SyncPlay/Seek', {
            body: { PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
          });
        }
        throw new Error(`Unsupported SyncPlay command: ${command}`);
      },
    },

    sessions: {
      async listRemoteSessions() {
        const data = await request<unknown>('GET', '/Sessions');
        return Array.isArray(data) ? data : [];
      },
      async sendRemoteCommand({
        sessionId,
        command,
        itemId,
      }: { sessionId: string; command: string; itemId?: string }) {
        if (command === 'playItem' && itemId) {
          return request(
            'POST',
            `/Sessions/${encodeURIComponent(sessionId)}/Playing`,
            { query: { ItemIds: itemId, PlayCommand: 'PlayNow' } },
          );
        }
        return request(
          'POST',
          `/Sessions/${encodeURIComponent(sessionId)}/Playing/${encodeURIComponent(command)}`,
        );
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId: string) {
        return {
          itemId,
          downloadUrl: `${origin}/Items/${encodeURIComponent(itemId)}/Download?api_key=${encodeURIComponent(state.accessToken || '')}`,
        };
      },
    },

    admin: {
      async getServerInfo() {
        return request('GET', '/System/Info');
      },
      async triggerLibraryRefresh() {
        await request('POST', '/Library/Refresh');
        return { refreshStarted: true };
      },
    },
  };
}
