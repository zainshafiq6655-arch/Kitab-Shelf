import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { BookDetail, ReadingRecord } from '../types.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfReaderViewProps {
  bookId: string;
  initialPage?: number;
  onBack: () => void;
}

export function PdfReaderView({ bookId, initialPage, onBack }: PdfReaderViewProps) {
  const { apiFetch, apiFetchBinary } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [book, setBook] = useState<BookDetail | null>(null);
  const [currentPage, setCurrentPage] = useState(initialPage || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoom, setZoom] = useState(1.15);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<'reading' | 'finished'>('reading');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Load book metadata + saved reading record + PDF binary
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const meta = await apiFetch<{ book: BookDetail; readingRecord: ReadingRecord | null }>(
          `/api/books/${bookId}`
        );
        if (!active) return;
        setBook(meta.book);

        const pdfBytes = await apiFetchBinary(`/api/books/${bookId}/pdf`);
        if (!active) return;

        const loadingTask = pdfjsLib.getDocument({ data: pdfBytes });
        loadingTaskRef.current = loadingTask;
        const pdfDoc = await loadingTask.promise;
        if (!active) {
          loadingTask.destroy();
          return;
        }

        pdfDocRef.current = pdfDoc;
        const numPages = pdfDoc.numPages;
        setTotalPages(numPages);

        const startPage = Math.max(
          1,
          Math.min(numPages, initialPage || meta.readingRecord?.currentPage || 1)
        );
        setCurrentPage(startPage);
        setStatusLabel(meta.readingRecord?.status === 'finished' ? 'finished' : 'reading');
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to open PDF reader.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
      if (loadingTaskRef.current) {
        loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
    };
  }, [bookId, initialPage, apiFetch, apiFetchBinary]);

  // Render active page to canvas
  useEffect(() => {
    const pdfDoc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas || loading) return;

    let cancelled = false;
    setRendering(true);

    (async () => {
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: zoom });
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') {
          console.error('PDF page render error:', err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentPage, zoom, loading]);

  // Persist reading progress whenever page changes
  const persistProgress = useCallback(
    async (pageNum: number, pagesTotal: number, explicitStatus?: 'reading' | 'finished') => {
      const nextStatus = explicitStatus || (pageNum >= pagesTotal ? 'finished' : 'reading');
      setStatusLabel(nextStatus);
      try {
        await apiFetch(`/api/reading/${bookId}`, {
          method: 'POST',
          body: JSON.stringify({
            status: nextStatus,
            currentPage: pageNum,
            totalPages: pagesTotal,
          }),
        });
        setSaveNotice('Progress saved');
        setTimeout(() => setSaveNotice(null), 1800);
      } catch {
        // Non-blocking background sync
      }
    },
    [apiFetch, bookId]
  );

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(totalPages, target));
      setCurrentPage(clamped);
      persistProgress(clamped, totalPages);
    },
    [totalPages, persistProgress]
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') {
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft') {
        goToPage(currentPage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, goToPage]);

  const progressPercent = Math.min(100, Math.round((currentPage / Math.max(1, totalPages)) * 100));

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-[#123B65] border-t-transparent animate-spin" />
        <p className="mt-4 text-sm font-medium text-slate-600">Loading PDF reader and restoring your page...</p>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#123B65]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error || 'Unable to display book.'}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-4">
      {/* Reader Top Control Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#123B65] hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-editorial text-sm sm:text-base font-semibold text-[#123B65] truncate">
              {book.title}
            </h1>
            <p className="text-xs text-slate-500 truncate">{book.author}</p>
          </div>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172B4D] hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="flex items-center gap-1.5 px-2 text-xs font-mono text-[#172B4D] tabular-nums">
            <span>Page</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val >= 1 && val <= totalPages) goToPage(val);
              }}
              aria-label="Current page number"
              className="w-12 rounded border border-slate-300 bg-[#F8FAFC] py-1 text-center font-mono text-xs font-semibold focus:border-[#2563EB] focus:outline-none"
            />
            <span className="text-slate-500">of {totalPages}</span>
          </div>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => goToPage(currentPage + 1)}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172B4D] hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom & Completion Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 text-slate-600 hover:text-[#123B65]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="px-2 font-mono text-xs font-medium text-[#172B4D] tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 text-slate-600 hover:text-[#123B65]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1.15)}
              aria-label="Reset zoom"
              className="p-1.5 text-slate-500 hover:text-[#123B65]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => persistProgress(totalPages, totalPages, 'finished')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              statusLabel === 'finished'
                ? 'bg-teal-50 text-teal-800 border border-[#14B8A6]'
                : 'bg-[#123B65] text-white hover:bg-[#0D2B4A]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{statusLabel === 'finished' ? 'Finished' : 'Mark Finished'}</span>
          </button>
        </div>
      </div>

      {/* Reading Progress Strip */}
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          <span className="text-xs font-semibold text-[#123B65] whitespace-nowrap">Reading Progress</span>
          <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#14B8A6] transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="font-mono text-xs font-semibold text-[#123B65] tabular-nums whitespace-nowrap">
            {progressPercent}%
          </span>
        </div>
        {saveNotice && <span className="text-xs font-medium text-[#14B8A6] whitespace-nowrap">{saveNotice}</span>}
      </div>

      {/* PDF Document Canvas Viewport */}
      <div className="rounded-xl border border-slate-200 bg-slate-200/70 p-4 sm:p-8 overflow-auto flex justify-center min-h-[580px]">
        <div className="relative bg-white shadow-md border border-slate-300 self-start">
          {rendering && (
            <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
              <div className="h-6 w-6 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin" />
            </div>
          )}
          <canvas ref={canvasRef} className="block" />
        </div>
      </div>
    </div>
  );
}
