import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus, BookOpen, CheckCircle2, Clock, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { BookDetail, ReadingRecord, ReadingStatus } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface BookDetailViewProps {
  bookId: string;
  onBack: () => void;
  onReadBook: (bookId: string, startPage?: number) => void;
}

export function BookDetailView({ bookId, onBack, onReadBook }: BookDetailViewProps) {
  const { apiFetch } = useAuth();
  const [book, setBook] = useState<BookDetail | null>(null);
  const [record, setRecord] = useState<ReadingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<{ book: BookDetail; readingRecord: ReadingRecord | null }>(`/api/books/${bookId}`)
      .then((res) => {
        if (!active) return;
        setBook(res.book);
        setRecord(res.readingRecord);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load book details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookId, apiFetch]);

  const updateStatus = async (status: ReadingStatus, message: string, openAfter = false) => {
    if (!book) return;
    setSaving(true);
    setFeedback(null);
    try {
      const currentPage =
        status === 'finished'
          ? book.pages
          : record?.currentPage && record.currentPage > 0
          ? record.currentPage
          : 1;

      const res = await apiFetch<{ readingRecord: ReadingRecord }>(`/api/reading/${book.id}`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          currentPage,
          totalPages: book.pages,
        }),
      });
      setRecord(res.readingRecord);
      setFeedback(message);

      if (openAfter) {
        onReadBook(book.id, res.readingRecord.currentPage);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save status.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 animate-pulse space-y-6">
        <div className="h-6 w-32 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 aspect-[3/4] bg-slate-200 rounded-xl" />
          <div className="lg:col-span-8 space-y-4">
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
            <div className="h-5 w-1/3 bg-slate-200 rounded" />
            <div className="h-28 w-full bg-slate-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#123B65] hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error || 'Book not found.'}
        </div>
      </div>
    );
  }

  const handleReadNow = () => {
    const targetStatus: ReadingStatus = record?.status === 'finished' ? 'finished' : 'reading';
    updateStatus(targetStatus, 'Opened in reader.', true);
  };

  return (
    <div className="space-y-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#123B65] hover:text-[#2563EB] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Catalog</span>
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Book Cover Column */}
          <div className="lg:col-span-4 max-w-xs mx-auto lg:max-w-none w-full">
            <BookCover
              title={book.title}
              author={book.author}
              category={book.category}
              coverImage={book.coverImage}
              size="lg"
            />
          </div>

          {/* Metadata & Actions Column */}
          <div className="lg:col-span-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-slate-500">
                <span>{book.category}</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>{book.subject}</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>{book.bookType}</span>
              </p>

              <h1 className="mt-2 font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#123B65] leading-tight">
                {book.title}
              </h1>
              <p className="mt-2 text-base font-medium text-[#2563EB]">By {book.author}</p>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl">{book.description}</p>

            {/* Structured Specification Grid */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-slate-200">
              <div>
                <dt className="text-xs font-medium text-slate-500">Publication Year</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[#172B4D] tabular-nums">
                  {book.publicationYear}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Language</dt>
                <dd className="mt-1 text-sm font-semibold text-[#172B4D]">{book.language}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Number of Pages</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[#172B4D] tabular-nums">
                  {book.pages} pages
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Format</dt>
                <dd className="mt-1 text-sm font-semibold text-[#172B4D]">{book.bookType}</dd>
              </div>
            </dl>

            {/* Current Reading Progress Summary if present */}
            {record && (
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#123B65]">
                    Shelf Status:{' '}
                    {record.status === 'finished'
                      ? 'Finished'
                      : record.status === 'reading'
                      ? 'Currently Reading'
                      : 'Saved in My Books'}
                  </span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    Page {record.currentPage} of {record.totalPages} ({record.progressPercent}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#14B8A6]"
                    style={{ width: `${record.progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {feedback && (
              <p className="text-xs font-semibold text-[#14B8A6] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                <span>{feedback}</span>
              </p>
            )}

            {/* Primary & Shelf Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleReadNow}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" />
                <span>{record && record.currentPage > 1 && record.status === 'reading' ? 'Continue Reading' : 'Read Book'}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => updateStatus('saved', 'Added to My Books.')}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  record?.status === 'saved'
                    ? 'border-[#123B65] bg-[#123B65] text-white'
                    : 'border-slate-300 bg-white text-[#172B4D] hover:bg-slate-50'
                }`}
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>Add to My Books</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => updateStatus('reading', 'Marked as Currently Reading.')}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  record?.status === 'reading'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-slate-300 bg-white text-[#172B4D] hover:bg-slate-50'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>Mark as Currently Reading</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => updateStatus('finished', 'Marked as Finished (100%).')}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  record?.status === 'finished'
                    ? 'border-[#14B8A6] bg-teal-50 text-teal-800'
                    : 'border-slate-300 bg-white text-[#172B4D] hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark as Finished</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Table of Contents / Chapters Preview */}
      {book.chapters && book.chapters.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Chapters & Reading Guide</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Structured sections inside the authorized digital PDF edition
              </p>
            </div>
            <FileText className="h-5 w-5 text-[#14B8A6]" />
          </div>

          <div className="divide-y divide-slate-100">
            {book.chapters.map((chapter, idx) => (
              <div key={chapter.title} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#172B4D]">
                    <span className="font-mono text-xs text-slate-400 mr-2.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {chapter.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2 max-w-3xl">{chapter.body}</p>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">p. {idx + 3}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
