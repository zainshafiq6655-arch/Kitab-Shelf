import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Compass, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { DashboardPayload } from '../types.ts';
import { BookCard } from './BookCard.tsx';
import { BookCover } from './BookCover.tsx';

interface DashboardViewProps {
  onSelectBook: (bookId: string) => void;
  onOpenReader: (bookId: string) => void;
  onQuickSearch: (query: string) => void;
  onOpenMyBooks: () => void;
}

export function DashboardView({
  onSelectBook,
  onOpenReader,
  onQuickSearch,
  onOpenMyBooks,
}: DashboardViewProps) {
  const { user, apiFetch } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<DashboardPayload>('/api/dashboard')
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(quickQuery.trim());
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-32 rounded-xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Welcome & Quick Search Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
              Personal Reading Sanctuary
            </p>
            <h1 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[#123B65]">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {user?.interests && user.interests.length > 0
                ? `Personalized around your focus areas: ${user.interests.join(', ')}.`
                : 'Explore curated academic textbooks, monographs, and authorized PDF editions.'}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full lg:w-[400px] shrink-0">
            <label htmlFor="dashboard-quick-search" className="sr-only">
              Quick search books
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="dashboard-quick-search"
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search title, author, subject..."
                  className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] py-2.5 pl-10 pr-3 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </div>
          </form>
        </div>

        {/* 4-Column Metric Strip */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <button
            type="button"
            onClick={onOpenMyBooks}
            className="text-left group focus:outline-none"
          >
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Currently Reading</span>
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums group-hover:text-[#2563EB] transition-colors">
              {data.stats.currentlyReadingCount}
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenMyBooks}
            className="text-left group focus:outline-none"
          >
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" />
              <span>Completed Books</span>
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums group-hover:text-[#2563EB] transition-colors">
              {data.stats.completedBooksCount}
            </p>
          </button>

          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              <span>Saved to Shelf</span>
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {data.stats.savedBooksCount}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-slate-400" />
              <span>Library Volumes</span>
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {data.stats.totalCatalogCount}
            </p>
          </div>
        </div>
      </section>

      {/* Continue Reading Section */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Continue Reading</h2>
            <p className="text-xs text-slate-500 mt-0.5">Pick up right where you left off</p>
          </div>
          {data.continueReading.length > 0 && (
            <button
              type="button"
              onClick={onOpenMyBooks}
              className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              View Reading History
            </button>
          )}
        </div>

        {data.continueReading.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#172B4D]">No books currently in progress</p>
              <p className="text-xs text-slate-500 mt-1">
                Open any book below and select Read Book to track your page-by-page progress automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickSearch('')}
              className="rounded-lg bg-[#123B65] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D2B4A] whitespace-nowrap shrink-0"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.continueReading.map((item) => (
              <div
                key={item.bookId}
                className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectBook(item.bookId)}
                  className="w-20 shrink-0 focus:outline-none"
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
                  <p className="text-xs font-medium text-slate-500 truncate">
                    {item.subject} · {item.bookType}
                  </p>
                  <h3 className="mt-0.5 font-editorial text-base font-semibold text-[#172B4D] truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 truncate">{item.author}</p>

                  <div className="mt-3">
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
                        className="h-full rounded-full bg-[#14B8A6]"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReader(item.bookId)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                    >
                      <span>Resume Reading</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectBook(item.bookId)}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommended / Personalized Suggestions */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Recommended For You</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Curated from your reading interest profile
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickSearch('')}
            className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            Explore All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {data.recommendedBooks.slice(0, 4).map((book) => (
            <BookCard key={book.id} book={book} onSelect={onSelectBook} />
          ))}
        </div>
      </section>

      {/* Recently Added Books */}
      <section>
        <div className="mb-4">
          <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Recently Added Books</h2>
          <p className="text-xs text-slate-500 mt-0.5">Latest volumes published to the digital shelf</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {data.recentlyAddedBooks.slice(0, 4).map((book) => (
            <BookCard key={book.id} book={book} onSelect={onSelectBook} />
          ))}
        </div>
      </section>

      {/* Popular Books */}
      <section>
        <div className="mb-4">
          <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Popular Books</h2>
          <p className="text-xs text-slate-500 mt-0.5">Most-read references and textbooks across the library</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {data.popularBooks.slice(0, 4).map((book) => (
            <BookCard key={book.id} book={book} onSelect={onSelectBook} />
          ))}
        </div>
      </section>
    </div>
  );
}
