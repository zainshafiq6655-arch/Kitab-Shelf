import React, { useCallback, useEffect, useState } from 'react';
import { History, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { BOOK_CATEGORIES, type BookItem, type SearchHistoryEntry } from '../types.ts';
import { BookCard } from './BookCard.tsx';

interface SearchViewProps {
  initialQuery?: string;
  onSelectBook: (bookId: string) => void;
}

export function SearchView({ initialQuery = '', onSelectBook }: SearchViewProps) {
  const { apiFetch } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState<string>('All Books');
  const [books, setBooks] = useState<BookItem[]>([]);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await apiFetch<{ history: SearchHistoryEntry[] }>('/api/search-history');
      setHistory(res.history);
    } catch {
      // Non-blocking
    }
  }, [apiFetch]);

  const executeSearch = useCallback(
    async (q: string, category: string, recordSearch: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        params.set('category', category);
        if (recordSearch) params.set('recordSearch', '1');

        const res = await apiFetch<{ books: BookItem[] }>(`/api/books?${params.toString()}`);
        setBooks(res.books);
        if (recordSearch) {
          fetchHistory();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to search books.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, fetchHistory]
  );

  useEffect(() => {
    setQuery(initialQuery);
    executeSearch(initialQuery, 'All Books', Boolean(initialQuery.trim()));
    fetchHistory();
  }, [initialQuery, executeSearch, fetchHistory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query, activeCategory, true);
  };

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    executeSearch(query, cat, cat !== 'All Books' || Boolean(query.trim()));
  };

  const handleClearSearch = () => {
    setQuery('');
    setActiveCategory('All Books');
    executeSearch('', 'All Books', false);
  };

  const handleClearHistory = async () => {
    try {
      await apiFetch('/api/search-history', { method: 'DELETE' });
      setHistory([]);
    } catch {
      // Ignore
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    try {
      await apiFetch(`/api/search-history/${id}`, { method: 'DELETE' });
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Ignore
    }
  };

  const handleHistoryClick = (entry: SearchHistoryEntry) => {
    setQuery(entry.query);
    setActiveCategory(entry.category_filter || 'All Books');
    executeSearch(entry.query, entry.category_filter || 'All Books', false);
  };

  return (
    <div className="space-y-8">
      {/* Search Bar & Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="max-w-3xl">
          <h1 className="font-editorial text-2xl font-semibold text-[#123B65]">Discover & Search Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search across book titles, authors, academic subjects, and keywords.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, author, subject, or keyword..."
              aria-label="Search library books"
              className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] py-2.5 pl-10 pr-10 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              Search Library
            </button>
            {(query || activeCategory !== 'All Books') && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Clear Search
              </button>
            )}
          </div>
        </form>

        {/* Category Filter Buttons */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter books by category">
            {BOOK_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryChange(category)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#123B65] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personal Search History */}
      {history.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-4 mb-3">
            <h2 className="text-sm font-semibold text-[#123B65] flex items-center gap-2">
              <History className="h-4 w-4 text-[#14B8A6]" />
              <span>Your Recent Searches</span>
            </h2>
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear History</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {history.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] pl-3 pr-1.5 py-1.5 text-xs text-[#172B4D]"
              >
                <button
                  type="button"
                  onClick={() => handleHistoryClick(entry)}
                  className="hover:text-[#2563EB] font-medium truncate max-w-[220px]"
                >
                  {entry.query ? `"${entry.query}"` : entry.category_filter}
                  {entry.query && entry.category_filter !== 'All Books' ? ` · ${entry.category_filter}` : ''}
                </button>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  ({entry.results_count})
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteHistoryItem(entry.id)}
                  aria-label="Remove search entry"
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Results Header & Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium text-slate-600">
            Showing <span className="font-mono font-semibold text-[#123B65] tabular-nums">{books.length}</span>{' '}
            {books.length === 1 ? 'volume' : 'volumes'}
            {activeCategory !== 'All Books' ? ` in ${activeCategory}` : ''}
            {query ? ` matching "${query}"` : ''}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <Search className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-4 font-editorial text-xl font-semibold text-[#123B65]">No Results Found</h3>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              No books matched your current search terms or category filter. Try broader keywords or reset your filters.
            </p>
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-5 rounded-lg bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors"
            >
              Reset Search & Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {books.map((book) => (
              <BookCard key={book.id} book={book} onSelect={onSelectBook} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
