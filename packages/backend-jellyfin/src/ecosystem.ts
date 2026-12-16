import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { JsonHttpRequest } from '@openwebclient/backend-contract/types';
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
      async listGroups(): Promise<Array<{ id: string; name?: string; [key: string]: unknown }>> {
        const data = await request<unknown>('GET', '/SyncPlay/List');
        return Array.isArray(data) ? (data as Array<{ id: string; name?: string; [key: string]: unknown }>) : [];
      },
      async createGroup({ name }: { name: string }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
        const res = await request<Record<string, unknown>>('POST', '/SyncPlay/New', { body: { GroupName: name } });
        return { id: String(res['GroupId'] ?? res['id'] ?? ''), name: String(res['GroupName'] ?? name), ...res };
      },
      async joinGroup({ groupId }: { groupId: string }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
        const res = await request<Record<string, unknown>>('POST', '/SyncPlay/Join', { body: { GroupId: groupId } });
        return { id: String(res?.['GroupId'] ?? res?.['id'] ?? groupId), ...(res || {}) };
      },
      async leaveGroup() {
        return request('POST', '/SyncPlay/Leave');
      },
      async sendCommand({ groupId, command, positionSec }: { groupId?: string; command: string; positionSec?: number }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
        let res: Record<string, unknown> | null = null;
        if (command === 'play') res = await request<Record<string, unknown>>('POST', '/SyncPlay/Unpause');
        else if (command === 'pause') res = await request<Record<string, unknown>>('POST', '/SyncPlay/Pause');
        else if (command === 'seek') {
          res = await request<Record<string, unknown>>('POST', '/SyncPlay/Seek', {
            body: { PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
          });
        } else {
          throw new Error(`Unsupported SyncPlay command: ${command}`);
        }
        return { id: String(res?.['GroupId'] ?? res?.['id'] ?? groupId ?? ''), state: command, ...(res || {}) };
      },
    },

    sessions: {
      async listRemoteSessions(): Promise<Array<{ id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown }>> {
        const data = await request<unknown>('GET', '/Sessions');
        return Array.isArray(data)
          ? (data as Array<{ id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown }>)
          : [];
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
