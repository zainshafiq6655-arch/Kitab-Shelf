import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, FileUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ASSIGNABLE_CATEGORIES, type BookItem } from '../types.ts';

interface UploadPdfViewProps {
  onUploaded: (bookId: string) => void;
}

export function UploadPdfView({ onUploaded }: UploadPdfViewProps) {
  const { apiFetch } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<string>('Textbooks');
  const [language, setLanguage] = useState('English');
  const [publicationYear, setPublicationYear] = useState(String(new Date().getFullYear()));
  const [description, setDescription] = useState('');

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleFilePick = (selected: File | null) => {
    setError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file (.pdf).');
      return;
    }
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }
    setUploading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const formData = new FormData();
      formData.append('pdf', file);
      formData.append('title', title.trim());
      formData.append('author', author.trim());
      formData.append('subject', subject.trim());
      formData.append('category', category);
      formData.append('language', language.trim());
      formData.append('publicationYear', publicationYear);
      formData.append('description', description.trim());

      const res = await apiFetch<{ book: BookItem }>('/api/books/upload-pdf', {
        method: 'POST',
        body: formData,
      });

      setSuccessMsg('PDF uploaded and indexed. Opening in reader...');
      onUploaded(res.book.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload PDF.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-editorial text-2xl font-semibold text-[#123B65]">Upload Authorized PDF</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add authorized lecture notes, open-access textbooks, or personal study manuscripts to read inside Kitab
          Shelf with full progress tracking.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#14B8A6]" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="pdf-file-input"
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center cursor-pointer hover:border-[#2563EB] transition-colors"
            >
              {file ? (
                <>
                  <FileText className="h-8 w-8 text-[#14B8A6]" />
                  <p className="mt-2 text-sm font-semibold text-[#123B65]">{file.name}</p>
                  <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB · Click to replace
                  </p>
                </>
              ) : (
                <>
                  <FileUp className="h-8 w-8 text-[#2563EB]" />
                  <p className="mt-2 text-sm font-semibold text-[#123B65]">Choose a PDF document</p>
                  <p className="mt-1 text-xs text-slate-500">Maximum file size 15 MB · Authorized content only</p>
                </>
              )}
              <input
                id="pdf-file-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="upload-title" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Book Title
              </label>
              <input
                id="upload-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Operating Systems Notes"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="upload-author" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Author / Publisher
              </label>
              <input
                id="upload-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Defaults to your name"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="upload-subject" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Subject
              </label>
              <input
                id="upload-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Systems Engineering"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="upload-category" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Category
              </label>
              <select
                id="upload-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              >
                {ASSIGNABLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-language" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Language
              </label>
              <input
                id="upload-language"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="upload-year" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Publication Year
              </label>
              <input
                id="upload-year"
                type="number"
                value={publicationYear}
                onChange={(e) => setPublicationYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="upload-description" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
              Description
            </label>
            <textarea
              id="upload-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of contents..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={uploading || !file}
            className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
          >
            {uploading ? 'Uploading & Indexing...' : 'Upload & Open in PDF Reader'}
          </button>
        </form>
      </section>
    </div>
  );
}
