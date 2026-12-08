import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Mail, MapPin, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

const INQUIRY_TOPICS = [
  'Catalog & Book Request',
  'Technical & Reader Support',
  'Copyright & Permissions',
  'University & Institutional Partnership',
  'General Feedback',
];

export function ContactView() {
  const { user, token } = useAuth();

  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ referenceId: string; submittedAt: string; message: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setReceipt(null);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name, email, topic, subject, message }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to send your message.');
      }

      setReceipt({
        referenceId: data.referenceId,
        submittedAt: data.submittedAt,
        message: data.message,
      });
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">Library Support Desk</p>
        <h1 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[#123B65]">
          Contact Kitab Shelf
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
          Have a question about adding an academic textbook, reporting a PDF rendering issue, or partnering with your
          university department? Send a message directly to our curatorial and engineering team.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Directory Details */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="font-editorial text-lg font-semibold text-[#123B65]">Direct Channels</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-[#2563EB] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#172B4D]">Catalog & Editorial Desk</p>
                  <p className="text-slate-600">Acquisitions, open-access submissions, and metadata corrections.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
                <Clock className="h-4 w-4 text-[#14B8A6] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#172B4D]">Response Hours</p>
                  <p className="text-slate-600">Monday – Friday · 09:00 to 18:00 (Academic Calendar)</p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
                <MapPin className="h-4 w-4 text-[#123B65] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#172B4D]">Software Engineering Project Office</p>
                  <p className="text-slate-600">Faculty of Computing & Digital Information Systems</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-editorial text-base font-semibold text-[#123B65]">Before Submitting</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              When requesting a new volume for the shared catalog, please include the book title, author, subject area,
              and confirm whether it carries an open educational or institutional license.
            </p>
          </div>
        </aside>

        {/* Right Inquiry Form */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="font-editorial text-xl font-semibold text-[#123B65]">Send an Inquiry</h2>
          <p className="mt-1 text-xs text-slate-500">
            All inquiries are logged securely with a tracking reference number.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {receipt && (
            <div className="mt-5 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#14B8A6]" />
                <div>
                  <p className="font-semibold">{receipt.message}</p>
                  <p className="mt-1 font-mono text-xs text-[#123B65] tabular-nums">
                    Reference: {receipt.referenceId} · Received{' '}
                    {new Date(receipt.submittedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                >
                  {INQUIRY_TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief inquiry title"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details of your book request, technical feedback, or question..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
