export function createInMemoryEcosystem(store, getProviderId) {
  const { liveChannels, guidePrograms, timers, syncGroups, remoteSessions } = store;

  return {
    liveTv: {
      async getChannels() {
        return liveChannels.slice();
      },
      async getGuide() {
        return guidePrograms.slice();
      },
      async listTimers() {
        return timers.slice();
      },
      async scheduleTimer({ programId, channelId, name }) {
        const timer = {
          id: `timer-${timers.length + 1}`,
          programId,
          channelId,
          name,
          status: 'Scheduled',
        };
        timers.push(timer);
        return timer;
      },
      async cancelTimer(timerId) {
        const idx = timers.findIndex((t) => t.id === timerId);
        if (idx >= 0) timers.splice(idx, 1);
        return { cancelled: timerId };
      },
    },

    syncPlay: {
      async listGroups() {
        return syncGroups.slice();
      },
      async createGroup({ name }) {
        const group = {
          id: `sync-room-${syncGroups.length + 1}`,
          name,
          members: [store.session.user.name],
          state: 'paused',
          positionSec: 0,
        };
        syncGroups.push(group);
        return group;
      },
      async joinGroup({ groupId }) {
        const group = syncGroups.find((g) => g.id === groupId);
        if (!group) throw new Error(`SyncPlay group "${groupId}" not found.`);
        if (!group.members.includes(store.session.user.name)) {
          group.members.push(store.session.user.name);
        }
        return { ...group };
      },
      async leaveGroup() {
        return { left: true };
      },
      async sendCommand({ groupId, command, positionSec }) {
        const group = syncGroups.find((g) => g.id === groupId) || syncGroups[0];
        if (command === 'play') group.state = 'playing';
        if (command === 'pause') group.state = 'paused';
        if (command === 'seek' && typeof positionSec === 'number') {
          group.positionSec = positionSec;
        }
        return { ...group };
      },
    },

    sessions: {
      async listRemoteSessions() {
        return remoteSessions.slice();
      },
      async sendRemoteCommand({ sessionId, command, itemId }) {
        const target = remoteSessions.find((s) => s.id === sessionId);
        if (!target) throw new Error(`Session "${sessionId}" not found.`);
        if (command === 'playItem') target.nowPlaying = itemId;
        return { sessionId, command, itemId, ok: true };
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId) {
        return {
          itemId,
          downloadUrl: `./offline/${itemId}.mp4`,
          expiresInHours: 72,
        };
      },
    },

    admin: {
      async getServerInfo() {
        return {
          provider: getProviderId(),
          version: '10.10.0-sim',
          libraryRefreshCount: store.libraryRefreshCount,
          activeSessions: remoteSessions.length,
        };
      },
      async triggerLibraryRefresh() {
        store.libraryRefreshCount += 1;
        return {
          refreshStarted: true,
          libraryRefreshCount: store.libraryRefreshCount,
        };
      },
    },
  };
}
