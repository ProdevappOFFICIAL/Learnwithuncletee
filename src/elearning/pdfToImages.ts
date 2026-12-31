/**
 * Rasterise PDF pages in the browser (pdfjs-dist + canvas) so the AI scanner
 * receives page images, exactly like an uploaded photo or scan.
 * The PDF worker is loaded lazily only when a PDF is actually selected.
 */
export const renderPdfToImages = async (
  file: File,
  opts: { maxPages?: number } = {},
): Promise<{ pages: Array<{ dataUrl: string; width: number; height: number }>; totalPages: number; truncated: boolean }> => {
  const maxPages = Math.max(1, opts.maxPages ?? 12);
  const pdfjs: any = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  try {
    const totalPages = Number(doc.numPages) || 0;
    const count = Math.min(totalPages, maxPages);
    const pages: Array<{ dataUrl: string; width: number; height: number }> = [];
    for (let index = 0; index < count; index += 1) {
      const page = await doc.getPage(index + 1);
      const base = page.getViewport({ scale: 1 });
      const longest = Math.max(base.width, base.height) || 1;
      const scale = Math.min(2.2, 1800 / longest);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not prepare a canvas for this PDF.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
      pages.push({
        dataUrl: canvas.toDataURL('image/jpeg', 0.86),
        width: canvas.width,
        height: canvas.height,
      });
    }
    return { pages, totalPages, truncated: totalPages > maxPages };
  } finally {
    try {
      await doc.destroy();
    } catch {
      /* ignore */
    }
  }
};
