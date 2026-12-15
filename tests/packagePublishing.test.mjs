import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, it } from 'node:test';

import {
  buildPublishPlan,
  executePublishPlan,
} from '@build-once-spa/npm-publisher';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_PACKAGES = path.join(REPO_ROOT, 'dist-packages');

describe('Component Package Preparation & Injectable Registry Publishing', () => {
  it('prepares all 14 granular @openwebclient/* packages and publishes topologically via @build-once-spa/npm-publisher', async () => {
    await execFileAsync(process.execPath, ['scripts/prepare-component-packages.ts'], {
      cwd: REPO_ROOT,
    });

    const published = new Map();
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
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const registryUrl = `http://127.0.0.1:${server.address().port}/`;

    try {
      const plan = await buildPublishPlan({
        packagesDir: DIST_PACKAGES,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(plan.ok, true, JSON.stringify(plan.entries, null, 2));
      assert.equal(plan.counts.total, 14);
      assert.equal(plan.counts.publish, 14);

      // Verify strict topological order: foundational primitives first, opt-in domain packages middle, umbrella last
      const order = plan.entries.map((e) => e.name);
      assert.ok(order.indexOf('@openwebclient/core') < order.indexOf('@openwebclient/ui-kit'));
      assert.ok(order.indexOf('@openwebclient/backend-contract') < order.indexOf('@openwebclient/backend-jellyfin'));
      assert.ok(order.indexOf('@openwebclient/media-core') < order.indexOf('@openwebclient/media-shaka'));
      assert.ok(order.indexOf('@openwebclient/media-shaka') < order.indexOf('@openwebclient/ui-player'));
      assert.ok(order.indexOf('@openwebclient/ui-kit') < order.indexOf('@openwebclient/ui-catalog'));
      assert.equal(order[order.length - 1], '@openwebclient/all');

      // Verify zero-Shaka isolation on @openwebclient/media-core vs opt-in shaka-player on @openwebclient/media-shaka
      const mediaCorePkg = JSON.parse(await fs.readFile(path.join(DIST_PACKAGES, 'media-core', 'package.json'), 'utf8'));
      const mediaShakaPkg = JSON.parse(await fs.readFile(path.join(DIST_PACKAGES, 'media-shaka', 'package.json'), 'utf8'));
      assert.equal(mediaCorePkg.dependencies['shaka-player'], undefined);
      assert.ok(mediaShakaPkg.dependencies['shaka-player']);

      // Verify named subpath exports on @openwebclient/core and @openwebclient/ui-ecosystem
      const corePkg = JSON.parse(await fs.readFile(path.join(DIST_PACKAGES, 'core', 'package.json'), 'utf8'));
      const ecoPkg = JSON.parse(await fs.readFile(path.join(DIST_PACKAGES, 'ui-ecosystem', 'package.json'), 'utf8'));
      assert.ok(corePkg.exports['./consent'] && corePkg.exports['./ssr']);
      assert.ok(ecoPkg.exports['./live-tv'] && ecoPkg.exports['./books']);

      // Verify cross-package imports were rewritten cleanly to @openwebclient/ui-kit and @openwebclient/core
      const authGateJs = await fs.readFile(
        path.join(DIST_PACKAGES, 'ui-catalog', 'dist', 'account', 'SbcAuthGate.js'),
        'utf8',
      );
      assert.ok(authGateJs.includes("'@openwebclient/core/qrSvg'") || authGateJs.includes('"@openwebclient/core/qrSvg"'));
      assert.ok(authGateJs.includes("'@openwebclient/ui-kit/dom-utils'") || authGateJs.includes('"@openwebclient/ui-kit/dom-utils"'));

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

      // Second plan against the same custom registry skips all 14 idempotently!
      const secondPlan = await buildPublishPlan({
        packagesDir: DIST_PACKAGES,
        registryUrl,
        scope: '@openwebclient',
      });
      assert.equal(secondPlan.ok, true);
      assert.equal(secondPlan.counts.skipExisting, 14);
      assert.equal(secondPlan.counts.publish, 0);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
