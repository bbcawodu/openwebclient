import { normalizeMediaItem } from '../contract.js';

export function createJellyfinEcosystem({ request, state, origin }) {
  return {
    liveTv: {
      async getChannels() {
        const data = await request('GET', '/LiveTv/Channels', {
          query: { UserId: state.userId },
        });
        return (data.Items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso } = {}) {
        const data = await request('GET', '/LiveTv/Programs', {
          query: {
            UserId: state.userId,
            MinStartDate: startIso,
            MaxEndDate: endIso,
          },
        });
        return data.Items || [];
      },
      async listTimers() {
        const data = await request('GET', '/LiveTv/Timers');
        return data.Items || [];
      },
      async scheduleTimer({ programId, channelId, name }) {
        return request('POST', '/LiveTv/Timers', {
          body: { ProgramId: programId, ChannelId: channelId, Name: name },
        });
      },
      async cancelTimer(timerId) {
        await request('DELETE', `/LiveTv/Timers/${encodeURIComponent(timerId)}`);
        return { cancelled: timerId };
      },
    },

    syncPlay: {
      async listGroups() {
        return request('GET', '/SyncPlay/List');
      },
      async createGroup({ name }) {
        return request('POST', '/SyncPlay/New', { body: { GroupName: name } });
      },
      async joinGroup({ groupId }) {
        return request('POST', '/SyncPlay/Join', { body: { GroupId: groupId } });
      },
      async leaveGroup() {
        return request('POST', '/SyncPlay/Leave');
      },
      async sendCommand({ command, positionSec }) {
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
        const data = await request('GET', '/Sessions');
        return Array.isArray(data) ? data : [];
      },
      async sendRemoteCommand({ sessionId, command, itemId }) {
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
      async requestOfflineEntitlement(itemId) {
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
