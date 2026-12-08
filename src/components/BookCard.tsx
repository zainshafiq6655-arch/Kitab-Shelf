import { ArrowUpRight } from 'lucide-react';
import type { BookItem } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface BookCardProps {
  book: BookItem;
  onSelect: (bookId: string) => void;
}

export function BookCard({ book, onSelect }: BookCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
      <div>
        <button
          type="button"
          onClick={() => onSelect(book.id)}
          className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
        >
          <BookCover
            title={book.title}
            author={book.author}
            category={book.category}
            coverImage={book.coverImage}
          />
        </button>

        <div className="mt-3.5">
          <p className="text-xs font-medium text-slate-500 truncate">
            <span>{book.subject}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{book.bookType}</span>
          </p>
          <h3 className="mt-1 font-editorial text-base font-semibold text-[#172B4D] leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => onSelect(book.id)}
              className="text-left hover:text-[#2563EB] transition-colors"
            >
              {book.title}
            </button>
          </h3>
          <p className="mt-1 text-xs text-slate-600 truncate">{book.author}</p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        {book.userStatus ? (
          <span className="text-xs font-medium text-[#14B8A6] tabular-nums">
            {book.userStatus === 'finished'
              ? 'Finished · 100%'
              : book.userStatus === 'reading'
              ? `Reading · ${book.progressPercent || 0}%`
              : 'Saved'}
          </span>
        ) : (
          <span className="font-mono text-xs text-slate-400 tabular-nums">{book.pages} pp.</span>
        )}

        <button
          type="button"
          onClick={() => onSelect(book.id)}
          className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#123B65] hover:bg-[#123B65] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span>View Details</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
