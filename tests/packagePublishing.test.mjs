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
  it('prepares all 6 @openclient/* component packages and publishes topologically via @build-once-spa/npm-publisher', async () => {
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
        scope: '@openclient',
      });
      assert.equal(plan.ok, true, JSON.stringify(plan.entries, null, 2));
      assert.equal(plan.counts.total, 6);
      assert.equal(plan.counts.publish, 6);

      // Verify strict topological order: core first, umbrella last, components after core/platform/media
      const order = plan.entries.map((e) => e.name);
      assert.equal(order[0], '@openclient/sbc-core');
      assert.equal(order[order.length - 1], '@openclient/shared-browser-client-components');
      assert.ok(order.indexOf('@openclient/sbc-platform') < order.indexOf('@openclient/sbc-media'));
      assert.ok(order.indexOf('@openclient/sbc-media') < order.indexOf('@openclient/sbc-components'));

      // Verify cross-domain imports in generated component package were rewritten to @openclient/sbc-*
      const authGateJs = await fs.readFile(
        path.join(DIST_PACKAGES, 'sbc-components', 'dist', 'account', 'SbcAuthGate.js'),
        'utf8',
      );
      assert.ok(authGateJs.includes("'@openclient/sbc-core/qrSvg'") || authGateJs.includes('"@openclient/sbc-core/qrSvg"'));

      const report = await executePublishPlan(plan, {
        dryRun: false,
        runner: async (_cmd, _args, opts) => {
          const pkg = JSON.parse(await fs.readFile(path.join(opts.cwd, 'package.json'), 'utf8'));
          published.set(pkg.name, { [pkg.version]: pkg });
          return { ok: true, code: 0, stdout: 'ok', stderr: '' };
        },
      });
      assert.equal(report.ok, true);
      assert.equal(report.results.filter((r) => r.status === 'published').length, 6);

      // Second plan against the same custom registry skips all 6 idempotently!
      const secondPlan = await buildPublishPlan({
        packagesDir: DIST_PACKAGES,
        registryUrl,
        scope: '@openclient',
      });
      assert.equal(secondPlan.ok, true);
      assert.equal(secondPlan.counts.skipExisting, 6);
      assert.equal(secondPlan.counts.publish, 0);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
