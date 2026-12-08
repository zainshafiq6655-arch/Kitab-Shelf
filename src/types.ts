export const BOOK_CATEGORIES = [
  'All Books',
  'Programming',
  'Science',
  'History',
  'Textbooks',
  'Reference Books',
  'Stories',
  'Self Help',
  'Other Categories',
] as const;

export const ASSIGNABLE_CATEGORIES = BOOK_CATEGORIES.filter((c) => c !== 'All Books');

export type ReadingStatus = 'saved' | 'reading' | 'finished';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'reader' | 'admin';
  interests: string[];
  preferredLanguage: string;
  bio: string;
  createdAt: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  description: string;
  bookType: string;
  publicationYear: number;
  language: string;
  pages: number;
  coverImage: string;
  keywords: string;
  popularityScore: number;
  hasUploadedPdf: boolean;
  chaptersCount: number;
  createdAt: string;
  userStatus?: ReadingStatus | null;
  currentPage?: number;
  progressPercent?: number;
}

export interface BookChapter {
  title: string;
  body: string;
}

export interface BookDetail extends BookItem {
  chapters: BookChapter[];
}

export interface ReadingRecord {
  status: ReadingStatus;
  currentPage: number;
  totalPages: number;
  progressPercent: number;
  lastOpenedAt: string;
}

export interface ReadingHistoryItem {
  id: string;
  bookId: string;
  status: ReadingStatus;
  currentPage: number;
  totalPages: number;
  progressPercent: number;
  lastOpenedAt: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  bookType: string;
  coverImage: string;
  pages: number;
  publicationYear: number;
  language: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: string;
  category_filter: string;
  results_count: number;
  created_at: string;
}

export interface DashboardPayload {
  stats: {
    currentlyReadingCount: number;
    completedBooksCount: number;
    savedBooksCount: number;
    totalCatalogCount: number;
  };
  continueReading: {
    bookId: string;
    title: string;
    author: string;
    subject: string;
    category: string;
    bookType: string;
    coverImage: string;
    currentPage: number;
    totalPages: number;
    progressPercent: number;
    lastOpenedAt: string;
  }[];
  recommendedBooks: BookItem[];
  recentlyAddedBooks: BookItem[];
  popularBooks: BookItem[];
  recentSearches: SearchHistoryEntry[];
}

export interface SessionInfo {
  id: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export type AppView =
  | 'dashboard'
  | 'search'
  | 'book-detail'
  | 'reader'
  | 'my-books'
  | 'upload'
  | 'profile'
  | 'admin'
  | 'about'
  | 'contact'
  | 'blog';
