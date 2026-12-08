import { useState } from 'react';
import { BookOpenCheck, Menu, Search } from 'lucide-react';
import { AboutView } from './components/AboutView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { AuthScreen } from './components/AuthScreen.tsx';
import { BlogView } from './components/BlogView.tsx';
import { BookDetailView } from './components/BookDetailView.tsx';
import { ContactView } from './components/ContactView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { MyBooksView } from './components/MyBooksView.tsx';
import { PdfReaderView } from './components/PdfReaderView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { SearchView } from './components/SearchView.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { UploadPdfView } from './components/UploadPdfView.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import type { AppView } from './types.ts';

type PublicPage = 'auth' | 'about' | 'blog' | 'contact';

function KitabShelfShell() {
  const { isAuthenticated, authLoading, recoveryMode, user, clearSession } = useAuth();
  const [publicPage, setPublicPage] = useState<PublicPage>('auth');
  const [view, setView] = useState<AppView>('dashboard');
  const [previousView, setPreviousView] = useState<AppView>('dashboard');
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [readerStartPage, setReaderStartPage] = useState<number | undefined>(undefined);
  const [searchSeed, setSearchSeed] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center space-y-3">
          <div className="mx-auto h-9 w-9 rounded-full border-2 border-[#123B65] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500">Connecting to Kitab Shelf...</p>
        </div>
      </div>
    );
  }

  if (recoveryMode || !isAuthenticated || !user) {
    if (publicPage === 'auth' || recoveryMode) {
      return <AuthScreen onNavigatePublic={(page) => setPublicPage(page)} />;
    }

    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#172B4D]">
        {/* Clean 3-zone Top Bar Contract for public pages */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-6 lg:px-10 py-4">
          <button
            type="button"
            onClick={() => setPublicPage('auth')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#123B65] text-[#14B8A6]">
              <BookOpenCheck className="h-4 w-4" />
            </div>
            <span className="font-editorial text-lg font-semibold text-[#123B65] whitespace-nowrap shrink-0">
              Kitab Shelf
            </span>
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setPublicPage('about')}
              className={`hover:text-[#123B65] whitespace-nowrap shrink-0 ${
                publicPage === 'about' ? 'text-[#123B65] font-semibold underline underline-offset-4' : ''
              }`}
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => setPublicPage('blog')}
              className={`hover:text-[#123B65] whitespace-nowrap shrink-0 ${
                publicPage === 'blog' ? 'text-[#123B65] font-semibold underline underline-offset-4' : ''
              }`}
            >
              Blog
            </button>
            <button
              type="button"
              onClick={() => setPublicPage('contact')}
              className={`hover:text-[#123B65] whitespace-nowrap shrink-0 ${
                publicPage === 'contact' ? 'text-[#123B65] font-semibold underline underline-offset-4' : ''
              }`}
            >
              Contact Us
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setPublicPage('auth')}
              className="rounded-lg bg-[#123B65] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D2B4A] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-10 max-w-[1200px] w-full mx-auto">
          {publicPage === 'about' && (
            <AboutView
              isAuthenticated={false}
              onExploreCatalog={() => setPublicPage('auth')}
              onOpenContact={() => setPublicPage('contact')}
              onOpenBlog={() => setPublicPage('blog')}
            />
          )}
          {publicPage === 'blog' && <BlogView />}
          {publicPage === 'contact' && <ContactView />}
        </main>
      </div>
    );
  }

  const navigateTo = (next: AppView) => {
    if (next === 'admin' && user.role !== 'admin') {
      setView('dashboard');
      return;
    }
    if (next !== 'book-detail' && next !== 'reader') {
      setPreviousView(next);
    }
    setView(next);
  };

  const openBookDetails = (bookId: string) => {
    if (view !== 'book-detail' && view !== 'reader') {
      setPreviousView(view);
    }
    setSelectedBookId(bookId);
    setView('book-detail');
  };

  const openBookReader = (bookId: string, startPage?: number) => {
    setSelectedBookId(bookId);
    setReaderStartPage(startPage);
    setView('reader');
  };

  const handleQuickSearch = (q: string) => {
    setSearchSeed(q);
    navigateTo('search');
  };

  const handleLogout = async () => {
    await clearSession();
    setView('dashboard');
    setPublicPage('auth');
  };

  const viewTitles: Record<AppView, string> = {
    dashboard: 'Home / Dashboard',
    search: 'Catalog / Discover & Search',
    'book-detail': 'Catalog / Volume Details',
    reader: 'Reader / PDF Edition',
    'my-books': 'Library / My Books & Reading History',
    upload: 'Library / Upload Authorized PDF',
    profile: 'Account / Profile & Sessions',
    admin: 'Administration / Library Console',
    about: 'Library / About Us',
    blog: 'Library / Journal & Blog',
    contact: 'Support / Contact Us',
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#172B4D]">
      <Sidebar
        currentView={view}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-[#123B65] hover:bg-slate-50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium text-slate-600 truncate">{viewTitles[view]}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('search')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#123B65] hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Search Books</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              onSelectBook={openBookDetails}
              onOpenReader={(bookId) => openBookReader(bookId)}
              onQuickSearch={handleQuickSearch}
              onOpenMyBooks={() => navigateTo('my-books')}
            />
          )}

          {view === 'search' && (
            <SearchView initialQuery={searchSeed} onSelectBook={openBookDetails} />
          )}

          {view === 'book-detail' && selectedBookId && (
            <BookDetailView
              bookId={selectedBookId}
              onBack={() => navigateTo(previousView === 'book-detail' ? 'search' : previousView)}
              onReadBook={openBookReader}
            />
          )}

          {view === 'reader' && selectedBookId && (
            <PdfReaderView
              bookId={selectedBookId}
              initialPage={readerStartPage}
              onBack={() => setView('book-detail')}
            />
          )}

          {view === 'my-books' && (
            <MyBooksView
              onSelectBook={openBookDetails}
              onOpenReader={openBookReader}
              onBrowseCatalog={() => navigateTo('search')}
            />
          )}

          {view === 'upload' && (
            <UploadPdfView onUploaded={(bookId) => openBookReader(bookId, 1)} />
          )}

          {view === 'profile' && <ProfileView />}

          {view === 'admin' && <AdminView onSelectBook={openBookDetails} />}

          {view === 'about' && (
            <AboutView
              isAuthenticated={true}
              onExploreCatalog={() => navigateTo('search')}
              onOpenContact={() => navigateTo('contact')}
              onOpenBlog={() => navigateTo('blog')}
            />
          )}

          {view === 'blog' && <BlogView />}

          {view === 'contact' && <ContactView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <KitabShelfShell />
    </AuthProvider>
  );
}
