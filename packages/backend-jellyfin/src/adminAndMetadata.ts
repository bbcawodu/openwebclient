import type { JsonHttpRequest } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from './authAndProfiles.ts';

/** Extended Jellyfin REST surface for server administration, metadata editing, and setup wizard flows. */
export interface JellyfinAdminAndMetadataApi {
  readonly adminExtended: {
    listUsers(): Promise<ReadonlyArray<Record<string, unknown>>>;
    listScheduledTasks(): Promise<ReadonlyArray<Record<string, unknown>>>;
    runScheduledTask(taskId: string): Promise<{ started: boolean; taskId: string }>;
    listApiKeys(): Promise<ReadonlyArray<Record<string, unknown>>>;
    createApiKey(appName: string): Promise<{ created: boolean; appName: string }>;
    revokeApiKey(key: string): Promise<{ revoked: boolean; key: string }>;
    listServerLogs(): Promise<ReadonlyArray<Record<string, unknown>>>;
  };
  readonly metadata: {
    updateItem(itemId: string, patch: Record<string, unknown>): Promise<{ updated: boolean; itemId: string }>;
    identifyItem(itemId: string, searchInfo: Record<string, unknown>): Promise<ReadonlyArray<Record<string, unknown>>>;
    createCollection(name: string, itemIds?: ReadonlyArray<string>): Promise<Record<string, unknown>>;
  };
  readonly wizard: {
    updateStartupConfiguration(config: Record<string, unknown>): Promise<{ saved: boolean }>;
    createInitialAdminUser(user: { name: string; password: string }): Promise<{ saved: boolean }>;
    completeStartupWizard(): Promise<{ completed: boolean }>;
  };
}

/**
 * Live Jellyfin Server REST mutations for the 8-tab Admin Console,
 * Metadata/Collections Editor, and 5-step First-Run Setup Wizard.
 */
export function createJellyfinAdminAndMetadata({
  request,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
}): JellyfinAdminAndMetadataApi {
  return Object.freeze({
    adminExtended: {
      async listUsers() {
        const res = await request<unknown>('GET', '/Users');
        return Array.isArray(res) ? (res as Array<Record<string, unknown>>) : [];
      },
      async listScheduledTasks() {
        const res = await request<unknown>('GET', '/ScheduledTasks');
        return Array.isArray(res) ? (res as Array<Record<string, unknown>>) : [];
      },
      async runScheduledTask(taskId: string) {
        await request('POST', `/ScheduledTasks/Running/${encodeURIComponent(taskId)}`);
        return { started: true, taskId };
      },
      async listApiKeys() {
        const res = await request<{ Items?: Array<Record<string, unknown>> }>('GET', '/Auth/Keys');
        return Array.isArray(res?.Items) ? res.Items : [];
      },
      async createApiKey(appName: string) {
        await request('POST', '/Auth/Keys', { query: { app: appName } });
        return { created: true, appName };
      },
      async revokeApiKey(key: string) {
        await request('DELETE', '/Auth/Keys', { query: { key } });
        return { revoked: true, key };
      },
      async listServerLogs() {
        const res = await request<unknown>('GET', '/System/Logs');
        return Array.isArray(res) ? (res as Array<Record<string, unknown>>) : [];
      },
    },

    metadata: {
      async updateItem(itemId: string, patch: Record<string, unknown>) {
        await request('POST', `/Items/${encodeURIComponent(itemId)}`, { body: patch });
        return { updated: true, itemId };
      },
      async identifyItem(itemId: string, searchInfo: Record<string, unknown>) {
        const res = await request<unknown>('POST', '/Items/RemoteSearch/Movie', {
          body: { ItemId: itemId, SearchInfo: searchInfo },
        });
        return Array.isArray(res) ? (res as Array<Record<string, unknown>>) : [];
      },
      async createCollection(name: string, itemIds: ReadonlyArray<string> = []) {
        return request<Record<string, unknown>>('POST', '/Collections', {
          query: { Name: name, Ids: itemIds.join(',') },
        });
      },
    },

    wizard: {
      async updateStartupConfiguration(config: Record<string, unknown>) {
        await request('POST', '/Startup/Configuration', { body: config });
        return { saved: true };
      },
      async createInitialAdminUser(user: { name: string; password: string }) {
        await request('POST', '/Startup/User', { body: { Name: user.name, Password: user.password } });
        return { saved: true };
      },
      async completeStartupWizard() {
        await request('POST', '/Startup/Complete');
        return { completed: true };
      },
    },
  });
}
