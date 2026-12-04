import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { getPdfBlob } from "../engine/importedBankStore";
import type { PdfPageSpan } from "../types";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const pdfDocCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy | null>>();

function loadCachedPdfDoc(pdfKey: string): Promise<pdfjsLib.PDFDocumentProxy | null> {
  const existing = pdfDocCache.get(pdfKey);
  if (existing) return existing;

  const promise = (async () => {
    const buf = await getPdfBlob(pdfKey);
    if (!buf) return null;
    const task = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)), verbosity: 0 });
    return await task.promise;
  })().catch(() => {
    pdfDocCache.delete(pdfKey);
    return null;
  });

  pdfDocCache.set(pdfKey, promise);
  return promise;
}

interface PdfCropCanvasProps {
  pdfKey: string;
  spans: PdfPageSpan[];
  caption?: string;
}

export function PdfCropCanvas({ pdfKey, spans, caption }: PdfCropCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");

  const spansKey = spans.map((s) => `${s.page}:${Math.round(s.y0)}-${Math.round(s.y1)}`).join("|");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    if (!pdfKey || !spans || spans.length === 0) {
      setStatus("missing");
      return;
    }

    void (async () => {
      const pdf = await loadCachedPdfDoc(pdfKey);
      if (cancelled) return;
      if (!pdf) {
        setStatus("missing");
        return;
      }

      const dpr = typeof window !== "undefined" ? Math.min(2.2, Math.max(1.5, window.devicePixelRatio || 1.5)) : 1.75;
      const sliceCanvases: HTMLCanvasElement[] = [];

      for (const sp of spans) {
        const pageNum = sp.page + 1;
        if (pageNum < 1 || pageNum > pdf.numPages) continue;
        const page = await pdf.getPage(pageNum);
        if (cancelled) return;

        const baseVp = page.getViewport({ scale: 1.0 });
        const xPad = 12;
        const cropY0 = Math.max(0, sp.y0 - 8);
        const cropY1 = Math.min(baseVp.height, sp.y1 + 10);
        const cropW = Math.max(100, baseVp.width - xPad * 2);
        const cropH = Math.max(24, cropY1 - cropY0);

        const renderVp = page.getViewport({ scale: dpr });
        const fullCanvas = document.createElement("canvas");
        fullCanvas.width = Math.round(renderVp.width);
        fullCanvas.height = Math.round(renderVp.height);
        const fctx = fullCanvas.getContext("2d");
        if (!fctx) continue;

        fctx.fillStyle = "#ffffff";
        fctx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);

        const task = page.render({ canvasContext: fctx, canvas: fullCanvas, viewport: renderVp });
        await task.promise;
        if (cancelled) return;

        const sx = Math.round(xPad * dpr);
        const sy = Math.round(cropY0 * dpr);
        const sw = Math.round(cropW * dpr);
        const sh = Math.round(cropH * dpr);

        const slice = document.createElement("canvas");
        slice.width = sw;
        slice.height = sh;
        const sctx = slice.getContext("2d");
        if (sctx) {
          sctx.fillStyle = "#ffffff";
          sctx.fillRect(0, 0, sw, sh);
          sctx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
          sliceCanvases.push(slice);
        }
      }

      if (cancelled) return;
      const out = canvasRef.current;
      if (!out || sliceCanvases.length === 0) {
        setStatus("missing");
        return;
      }

      const maxW = Math.max(...sliceCanvases.map((c) => c.width));
      const dividerPx = 6;
      const totalH = sliceCanvases.reduce((acc, c, idx) => acc + c.height + (idx > 0 ? dividerPx : 0), 0);

      out.width = maxW;
      out.height = totalH;
      const octx = out.getContext("2d");
      if (octx) {
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, maxW, totalH);
        let yCursor = 0;
        sliceCanvases.forEach((sc, idx) => {
          if (idx > 0) {
            octx.fillStyle = "#e2e8f0";
            octx.fillRect(0, yCursor + 2, maxW, 2);
            yCursor += dividerPx;
          }
          octx.drawImage(sc, 0, yCursor);
          yCursor += sc.height;
        });
      }
      setStatus("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfKey, spansKey]);

  if (status === "missing") {
    return (
      <div
        style={{
          padding: "10px 12px",
          borderRadius: "var(--radius-sm)",
          background: "var(--bg-subtle)",
          border: "1px dashed var(--border-strong)",
          fontSize: "0.8rem",
          color: "var(--text-secondary)",
        }}
      >
        Original PDF page preview isn&apos;t cached in this browser session. Re-drop the source PDF in Question Bank or Test Tomorrow mode to restore equations/diagrams.
      </div>
    );
  }

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border-strong)",
        padding: "8px",
        overflow: "hidden",
      }}
    >
      {caption && (
        <div style={{ fontSize: "0.72rem", fontWeight: 650, color: "#475569", marginBottom: "4px" }}>
          {caption}
        </div>
      )}
      {status === "loading" && (
        <div style={{ fontSize: "0.78rem", color: "#64748b", padding: "8px 0" }}>
          Rendering official PDF view...
        </div>
      )}
      <canvas
        ref={canvasRef}
        style={{
          display: status === "ready" ? "block" : "none",
          width: "100%",
          height: "auto",
          maxWidth: "100%",
        }}
      />
    </div>
  );
}
