import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

import {
  buildPublishPlan,
  executePublishPlan,
} from '@build-once-spa/npm-publisher';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages');

describe('Workspace Package Structure & Injectable Registry Publishing', () => {
  it('mirrors all 14 granular @openwebclient/* packages directly under packages/ and publishes topologically', async () => {
    const published = new Map<string, Record<string, unknown>>();
    const server = http.createServer((req, res) => {
      const pkgName = decodeURIComponent((req.url || '/').slice(1));
      const versions = published.get(pkgName);
      if (!versions) {
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ name: pkgName, versions }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const registryUrl = `http://127.0.0.1:${addr.port}/`;

    try {
      const plan = await buildPublishPlan({
        packagesDir: PACKAGES_DIR,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(plan.ok, true, JSON.stringify(plan.entries, null, 2));
      assert.equal(plan.counts.total, 14);
      assert.equal(plan.counts.publish, 14);

      const order = plan.entries.map((e) => e.name);
      assert.ok(order.indexOf('@openwebclient/core') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/backend-jellyfin'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/media-shaka') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-catalog'));
      assert.equal(order[order.length - 1], '@openwebclient/all');

      const mediaCorePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-core', 'package.json'), 'utf8'));
      const mediaShakaPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'media-shaka', 'package.json'), 'utf8'));
      assert.equal(mediaCorePkg.dependencies['shaka-player'], undefined);
      assert.ok(mediaShakaPkg.dependencies['shaka-player']);

      const corePkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'core', 'package.json'), 'utf8'));
      const ecoPkg = JSON.parse(await fs.readFile(path.join(PACKAGES_DIR, 'ui-ecosystem', 'package.json'), 'utf8'));
      assert.ok(corePkg.exports['./consent'] && corePkg.exports['./ssr']);
      assert.ok(ecoPkg.exports['./live-tv'] && ecoPkg.exports['./books']);

      // Filesystem-to-package bijection: SbcAuthGate lives directly in packages/ui-catalog/src/account/
      const authGateSrc = await fs.readFile(
        path.join(PACKAGES_DIR, 'ui-catalog', 'src', 'account', 'SbcAuthGate.ts'),
        'utf8',
      );
      assert.ok(authGateSrc.includes('@openwebclient/core/qrSvg'));
      assert.ok(authGateSrc.includes('@openwebclient/ui-kit/dom-utils'));

      const authGateJs = await fs.readFile(
        path.join(PACKAGES_DIR, 'ui-catalog', 'dist', 'account', 'SbcAuthGate.js'),
        'utf8',
      );
      assert.ok(authGateJs.includes('@openwebclient/core/qrSvg'));
      assert.ok(authGateJs.includes('@openwebclient/ui-kit/dom-utils'));

      const report = await executePublishPlan(plan, {
        dryRun: false,
        runner: async (_cmd, _args, opts) => {
          const pkg = JSON.parse(await fs.readFile(path.join(opts.cwd, 'package.json'), 'utf8'));
          published.set(pkg.name, { [pkg.version]: pkg });
          return { ok: true, code: 0, stdout: 'ok', stderr: '' };
        },
      });
      assert.equal(report.ok, true);
      assert.equal(report.results.filter((r) => r.status === 'published').length, 14);

      const secondPlan = await buildPublishPlan({
        packagesDir: PACKAGES_DIR,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(secondPlan.ok, true);
      assert.equal(secondPlan.counts.skipExisting, 14);
      assert.equal(secondPlan.counts.publish, 0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
