import { readFileSync, createReadStream, existsSync, statSync, lstatSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { randomUUID } from 'node:crypto';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';
import packageInfo from './package.json' with { type: 'json' };

type DemoRecord = { dateiName: string; [key: string]: unknown };

function demoData(): Plugin {
  const root = resolve(process.cwd(), '../demo-data/ui-demo-30');
  const virtualId = '\0virtual:demo-data';
  let enabled = false;
  let allowedFiles = new Set<string>();
  return {
    name: 'local-demo-data',
    configResolved(config) {
      enabled = config.command === 'serve' && config.mode === 'demo';
    },
    resolveId(id) {
      if (id === 'virtual:demo-data') return virtualId;
    },
    load(id) {
      if (id !== virtualId) return;
      if (!enabled) return 'export default null';
      const records = JSON.parse(
        readFileSync(resolve(root, 'Dokumentenuebersicht.json'), 'utf8'),
      ) as DemoRecord[];
      allowedFiles = new Set(records.map((record) => record.dateiName));
      const transcripts = Object.fromEntries(
        records.flatMap(({ dateiName }) => {
          const file = resolve(root, dateiName.replace(/\.pdf$/i, '.json'));
          return existsSync(file) ? [[dateiName, JSON.parse(readFileSync(file, 'utf8'))]] : [];
        }),
      );
      const enriched = records.map((record) => ({
        ...record,
        sizeBytes: statSync(resolve(root, record.dateiName)).size,
      }));
      return `export default ${JSON.stringify({ records: enriched, transcripts })}`;
    },
    configureServer(server) {
      if (!enabled) return;
      const records = JSON.parse(
        readFileSync(resolve(root, 'Dokumentenuebersicht.json'), 'utf8'),
      ) as DemoRecord[];
      allowedFiles = new Set(records.map((record) => record.dateiName));
      server.middlewares.use('/__demo_pdf', (req, res, next) => {
        let name: string;
        try {
          name = decodeURIComponent((req.url ?? '').split('?')[0].slice(1));
        } catch {
          res.statusCode = 400;
          res.end();
          return;
        }
        if (!name || name !== basename(name) || /[\\/]/.test(name) || !allowedFiles.has(name)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        const file = resolve(root, name);
        if (!existsSync(file)) {
          next();
          return;
        }
        if (!lstatSync(file).isFile()) {
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader('Content-Type', 'application/pdf');
        createReadStream(file)
          .on('error', () => {
            res.statusCode = 500;
            res.end();
          })
          .pipe(res);
      });
    },
  };
}
type BuildInfo = {
  version: string;
  buildId: string;
  kind: 'build' | 'dev';
};

/** A single identity for the compiled UI, HTML entry point and deployment artifact. */
function buildIdentity(info: BuildInfo): Plugin {
  return {
    name: 'minidocs-build-identity',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { name: 'minidocs-version', content: info.version },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'minidocs-build-id', content: info.buildId },
          injectTo: 'head',
        },
      ];
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'build-info.json',
        source: JSON.stringify(info, null, 2) + '\n',
      });
    },
  };
}

export default defineConfig(({ command }) => {
  const buildInfo: BuildInfo = {
    version: packageInfo.version,
    buildId: randomUUID(),
    kind: command === 'build' ? 'build' : 'dev',
  };
  const certificate = process.env.MINIDOCS_DEV_CERT;
  const privateKey = process.env.MINIDOCS_DEV_KEY;
  const api = process.env.MINIDOCS_DEV_API;
  if ([certificate, privateKey, api].some(Boolean) && (!certificate || !privateKey || !api)) {
    throw new Error(
      'MINIDOCS_DEV_CERT, MINIDOCS_DEV_KEY und MINIDOCS_DEV_API gemeinsam konfigurieren.',
    );
  }
  if (api && (!api.startsWith('https://localhost:') || new URL(api).hostname !== 'localhost')) {
    throw new Error('MINIDOCS_DEV_API muss eine lokale HTTPS-Adresse sein.');
  }
  return {
    plugins: [react(), demoData(), buildIdentity(buildInfo)],
    define: { __MINIDOCS_BUILD_INFO__: JSON.stringify(buildInfo) },
    server:
      certificate && privateKey && api
        ? {
            https: { cert: readFileSync(certificate), key: readFileSync(privateKey) },
            proxy: { '/api': { target: api, secure: true } },
          }
        : undefined,
    test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], css: true, maxWorkers: 4 },
  };
});
