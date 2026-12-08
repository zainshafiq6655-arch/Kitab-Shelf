import React, { useCallback, useEffect, useState } from 'react';
import { BookPlus, CheckCircle2, Edit3, Mail, Shield, Trash2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ASSIGNABLE_CATEGORIES, type BookItem } from '../types.ts';

interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  topic: string;
  subject: string;
  message: string;
  created_at: string;
}

interface AdminOverview {
  metrics: {
    totalBooks: number;
    totalUsers: number;
    totalReads: number;
    totalSearches: number;
  };
  users: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    preferredLanguage: string;
    createdAt: string;
  }[];
  books: BookItem[];
}

interface AdminViewProps {
  onSelectBook: (bookId: string) => void;
}

export function AdminView({ onSelectBook }: AdminViewProps) {
  const { user, apiFetch } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Book Form
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<string>('Programming');
  const [bookType, setBookType] = useState('Digital Textbook');
  const [publicationYear, setPublicationYear] = useState(String(new Date().getFullYear()));
  const [language, setLanguage] = useState('English');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Edit Book State
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, msgRes] = await Promise.all([
        apiFetch<AdminOverview>('/api/admin/overview'),
        apiFetch<{ messages: ContactMessageItem[] }>('/api/admin/messages'),
      ]);
      setOverview(data);
      setMessages(msgRes.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        Administrator privileges are required to view this portal.
      </div>
    );
  }

  const handlePublishBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('author', author);
      formData.append('subject', subject);
      formData.append('category', category);
      formData.append('bookType', bookType);
      formData.append('publicationYear', publicationYear);
      formData.append('language', language);
      formData.append('description', description);
      formData.append('content', content);
      if (pdfFile) {
        formData.append('pdf', pdfFile);
      }

      await apiFetch('/api/admin/books', {
        method: 'POST',
        body: formData,
      });

      setTitle('');
      setAuthor('');
      setSubject('');
      setDescription('');
      setContent('');
      setPdfFile(null);
      setNotice('New volume published to catalog.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish book.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    try {
      await apiFetch(`/api/admin/books/${editingBook.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingBook.title,
          author: editingBook.author,
          subject: editingBook.subject,
          category: editingBook.category,
          description: editingBook.description,
          publicationYear: editingBook.publicationYear,
          language: editingBook.language,
        }),
      });
      setEditingBook(null);
      setNotice('Catalog volume updated.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update book.');
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    try {
      await apiFetch(`/api/admin/books/${bookId}`, { method: 'DELETE' });
      setNotice('Volume removed from catalog.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete book.');
    }
  };

  const handleRoleToggle = async (targetUserId: string, currentRole: string) => {
    const nextRole = currentRole === 'admin' ? 'reader' : 'admin';
    try {
      await apiFetch(`/api/admin/users/${targetUserId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setNotice('User role updated.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  if (loading || !overview) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & KPI Strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#123B65] flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#14B8A6]" />
              <span>Library Administration Portal</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Publish catalog books, manage PDF editions, and administer user roles.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500">Catalog Volumes</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {overview.metrics.totalBooks}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Registered Accounts</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {overview.metrics.totalUsers}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Reading Records</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {overview.metrics.totalReads}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Logged Searches</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">
              {overview.metrics.totalSearches}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#14B8A6]" />
          <span>{notice}</span>
        </div>
      )}

      {/* Publish New Book */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-editorial text-xl font-semibold text-[#123B65] flex items-center gap-2 mb-5">
          <BookPlus className="h-5 w-5 text-[#2563EB]" />
          <span>Publish New Book to Catalog</span>
        </h2>

        <form onSubmit={handlePublishBook} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Author</label>
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {ASSIGNABLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Book Type</label>
            <input
              type="text"
              value={bookType}
              onChange={(e) => setBookType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Year</label>
              <input
                type="number"
                value={publicationYear}
                onChange={(e) => setPublicationYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Language</label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Description</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">
              Authorized Text Content (optional if uploading PDF)
            </label>
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste authorized reading prose to auto-generate PDF chapters..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Upload PDF (optional)</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish to Library'}
            </button>
          </div>
        </form>
      </section>

      {/* Edit Modal */}
      {editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleUpdateBook}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-editorial text-xl font-semibold text-[#123B65]">Edit Catalog Volume</h3>
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Title</label>
              <input
                type="text"
                required
                value={editingBook.title}
                onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#172B4D] mb-1">Author</label>
                <input
                  type="text"
                  required
                  value={editingBook.author}
                  onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B4D] mb-1">Category</label>
                <select
                  value={editingBook.category}
                  onChange={(e) => setEditingBook({ ...editingBook, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {ASSIGNABLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Description</label>
              <textarea
                rows={3}
                value={editingBook.description}
                onChange={(e) => setEditingBook({ ...editingBook, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#123B65] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Catalog Management Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-editorial text-lg font-semibold text-[#123B65]">Catalog Inventory</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Author</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Pages</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.books.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-[#172B4D]">
                    <button
                      type="button"
                      onClick={() => onSelectBook(b.id)}
                      className="text-left hover:text-[#2563EB]"
                    >
                      {b.title}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{b.author}</td>
                  <td className="py-3 px-4 text-slate-600">{b.category}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600">{b.pages}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingBook(b)}
                        aria-label={`Edit ${b.title}`}
                        className="p-1.5 text-slate-500 hover:text-[#2563EB]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBook(b.id)}
                        aria-label={`Delete ${b.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Registered Users Directory */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="h-4 w-4 text-[#14B8A6]" />
          <h2 className="font-editorial text-lg font-semibold text-[#123B65]">User Accounts</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-[#172B4D]">{u.fullName}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4 font-mono text-xs uppercase text-[#123B65]">{u.role}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleRoleToggle(u.id, u.role)}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-[#172B4D] hover:bg-slate-100"
                    >
                      {u.role === 'admin' ? 'Set Reader' : 'Grant Admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Contact Inquiries */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#2563EB]" />
          <h2 className="font-editorial text-lg font-semibold text-[#123B65]">Contact Inquiries ({messages.length})</h2>
        </div>
        {messages.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No contact inquiries have been submitted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {messages.map((msg) => (
              <div key={msg.id} className="p-5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#123B65]">
                    {msg.name} · {msg.email}
                  </span>
                  <span className="font-mono tabular-nums">
                    {msg.id} · {new Date(msg.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#172B4D]">
                  {msg.topic}: {msg.subject}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">{msg.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
