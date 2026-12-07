// @vitest-environment node
import { expect, it } from 'vitest';
import { createDocumentArchive, expandDocumentArchives } from './documentArchive';
import type { ArchiveExportSource } from './documentArchive';

const MiB = 1024 * 1024;

function sources(sizes: readonly number[]): ArchiveExportSource[] {
  return sizes.map((size, index) => ({
    fileName: 'Probe-' + (index + 1) + '.pdf',
    pdfBytes: size,
    async read() {
      const bytes = new Uint8Array(size);
      bytes.set(new TextEncoder().encode('%PDF-1.7\n'), 0);
      bytes[size - 1] = index;
      return { pdf: new Blob([bytes], { type: 'application/pdf' }) };
    },
  }));
}

async function measure<T>(label: string, operation: () => Promise<T>): Promise<T> {
  const started = performance.now();
  const before = process.memoryUsage();
  let peak = before;
  const sample = () => {
    const current = process.memoryUsage();
    peak = {
      ...current,
      rss: Math.max(peak.rss, current.rss),
      heapUsed: Math.max(peak.heapUsed, current.heapUsed),
      arrayBuffers: Math.max(peak.arrayBuffers, current.arrayBuffers),
    };
  };
  const timer = setInterval(sample, 5);
  try {
    return await operation();
  } finally {
    clearInterval(timer);
    sample();
    console.info(
      'AP02_RESOURCE',
      JSON.stringify({
        label,
        ms: Math.round(performance.now() - started),
        rssStartMiB: Math.round(before.rss / MiB),
        rssPeakMiB: Math.round(peak.rss / MiB),
        heapPeakMiB: Math.round(peak.heapUsed / MiB),
        buffersPeakMiB: Math.round(peak.arrayBuffers / MiB),
      }),
    );
  }
}

it('misst kleine und grenznahe Store-Archive, Abbruch, Übergröße und erneute Freigabe des Archivjobs', async () => {
  for (const [label, sizes] of [
    ['klein', [32 * 1024]],
    ['grenznah', [24 * MiB, 24 * MiB, 24 * MiB, 24 * MiB]],
  ] as const) {
    const { blob } = await measure('Export ' + label, () => createDocumentArchive(sources(sizes)));
    const zip = new File([blob], label + '.zip');
    const expanded = await measure('Import ' + label, () =>
      expandDocumentArchives([zip], new AbortController().signal),
    );
    expect(expanded.pdfs.map(({ size }) => size)).toEqual([...sizes]);
    console.info(
      'AP02_BYTES',
      JSON.stringify({ label, zip: zip.size, pdf: sizes.reduce((a, b) => a + b, 0) }),
    );
    if (label === 'grenznah') {
      const interrupted = new AbortController();
      const timer = setTimeout(() => interrupted.abort(), 5);
      try {
        await expect(
          measure('Importabbruch', () => expandDocumentArchives([zip], interrupted.signal)),
        ).rejects.toThrow();
      } finally {
        clearTimeout(timer);
      }
    }
  }

  const interrupted = new AbortController();
  const inputs = sources([MiB, MiB]);
  const read = inputs[1].read;
  inputs[1] = {
    ...inputs[1],
    async read(remaining) {
      interrupted.abort();
      return read(remaining);
    },
  };
  await expect(
    measure('Exportabbruch nach erster PDF', () =>
      createDocumentArchive(inputs, interrupted.signal),
    ),
  ).rejects.toThrow();
  await expect(
    createDocumentArchive(sources([25 * MiB, 25 * MiB, 25 * MiB, 25 * MiB])),
  ).rejects.toThrow(/Gesamtgrößengrenze/);
  if (globalThis.gc) {
    for (let i = 0; i < 3; i++) {
      await new Promise<void>((resolve) => setImmediate(resolve));
      globalThis.gc();
    }
    const memory = process.memoryUsage();
    console.info(
      'AP02_AFTER_GC',
      JSON.stringify({
        rssMiB: Math.round(memory.rss / MiB),
        heapMiB: Math.round(memory.heapUsed / MiB),
        buffersMiB: Math.round(memory.arrayBuffers / MiB),
      }),
    );
  }
  const retry = await createDocumentArchive(sources([4096]));
  expect(
    (
      await expandDocumentArchives(
        [new File([retry.blob], 'retry.zip')],
        new AbortController().signal,
      )
    ).pdfs,
  ).toHaveLength(1);
}, 30000);
