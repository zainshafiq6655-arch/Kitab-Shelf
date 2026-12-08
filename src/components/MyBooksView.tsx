import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Bookmark, BookOpen, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { ReadingHistoryItem, ReadingStatus } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface MyBooksViewProps {
  onSelectBook: (bookId: string) => void;
  onOpenReader: (bookId: string, startPage: number) => void;
  onBrowseCatalog: () => void;
}

type ShelfTab = 'reading' | 'finished' | 'saved';

export function MyBooksView({ onSelectBook, onOpenReader, onBrowseCatalog }: MyBooksViewProps) {
  const { apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState<ShelfTab>('reading');
  const [currentlyReading, setCurrentlyReading] = useState<ReadingHistoryItem[]>([]);
  const [finishedBooks, setFinishedBooks] = useState<ReadingHistoryItem[]>([]);
  const [savedBooks, setSavedBooks] = useState<ReadingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        currentlyReading: ReadingHistoryItem[];
        finishedBooks: ReadingHistoryItem[];
        savedBooks: ReadingHistoryItem[];
      }>('/api/reading');
      setCurrentlyReading(res.currentlyReading);
      setFinishedBooks(res.finishedBooks);
      setSavedBooks(res.savedBooks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reading history.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleStatusChange = async (item: ReadingHistoryItem, nextStatus: ReadingStatus) => {
    try {
      await apiFetch(`/api/reading/${item.bookId}`, {
        method: 'POST',
        body: JSON.stringify({
          status: nextStatus,
          currentPage: nextStatus === 'finished' ? item.totalPages : item.currentPage,
          totalPages: item.totalPages,
        }),
      });
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update book status.');
    }
  };

  const handleRemove = async (bookId: string) => {
    try {
      await apiFetch(`/api/reading/${bookId}`, { method: 'DELETE' });
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove book.');
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const activeItems =
    activeTab === 'reading' ? currentlyReading : activeTab === 'finished' ? finishedBooks : savedBooks;

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#123B65]">My Books & Reading History</h1>
            <p className="mt-1 text-sm text-slate-600">
              Your personal reading progress, active study sessions, and completed library volumes.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('reading')}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'reading' ? 'bg-white text-[#123B65] shadow-sm' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              Currently Reading ({currentlyReading.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('finished')}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'finished' ? 'bg-white text-[#123B65] shadow-sm' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              Finished Books ({finishedBooks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'saved' ? 'bg-white text-[#123B65] shadow-sm' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              Saved ({savedBooks.length})
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : activeItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-4 font-editorial text-xl font-semibold text-[#123B65]">
            {activeTab === 'reading'
              ? 'No books currently in progress'
              : activeTab === 'finished'
              ? 'No finished books yet'
              : 'No saved books on your shelf'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Browse the library catalog and open any volume to track your reading progress here.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            Browse Library
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {activeItems.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onSelectBook(item.bookId)}
                  className="w-20 sm:w-24 shrink-0 focus:outline-none"
                >
                  <BookCover
                    title={item.title}
                    author={item.author}
                    category={item.category}
                    coverImage={item.coverImage}
                    size="sm"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.bookType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#123B65]">
                      {item.status === 'finished' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                          <span>Finished</span>
                        </>
                      ) : item.status === 'reading' ? (
                        <>
                          <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                          <span>Currently Reading</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5 text-slate-500" />
                          <span>Saved</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-1 font-editorial text-lg font-semibold text-[#172B4D]">
                    <button
                      type="button"
                      onClick={() => onSelectBook(item.bookId)}
                      className="text-left hover:text-[#2563EB] transition-colors"
                    >
                      {item.title}
                    </button>
                  </h3>
                  <p className="text-sm text-slate-600">{item.author}</p>

                  <div className="mt-3 max-w-md">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono text-slate-500 tabular-nums">
                        Page {item.currentPage} of {item.totalPages}
                      </span>
                      <span className="font-mono font-semibold text-[#123B65] tabular-nums">
                        {item.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.status === 'finished' ? 'bg-[#14B8A6]' : 'bg-[#2563EB]'
                        }`}
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-500">
                    Last opened: <span className="font-mono tabular-nums">{formatDate(item.lastOpenedAt)}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenReader(item.bookId, item.status === 'finished' ? 1 : item.currentPage)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  <span>{item.status === 'finished' ? 'Read Again' : 'Continue Reading'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                {item.status !== 'finished' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(item, 'finished')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#172B4D] hover:bg-slate-50 whitespace-nowrap"
                  >
                    Mark Finished
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(item, 'reading')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#172B4D] hover:bg-slate-50 whitespace-nowrap"
                  >
                    Reopen Reading
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(item.bookId)}
                  aria-label={`Remove ${item.title} from history`}
                  className="rounded-lg border border-slate-200 p-2 text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
