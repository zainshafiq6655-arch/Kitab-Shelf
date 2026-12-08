import { ArrowRight, BookOpenCheck, Compass, Lock, ShieldCheck } from 'lucide-react';

interface AboutViewProps {
  isAuthenticated: boolean;
  onExploreCatalog: () => void;
  onOpenContact: () => void;
  onOpenBlog: () => void;
}

export function AboutView({
  isAuthenticated,
  onExploreCatalog,
  onOpenContact,
  onOpenBlog,
}: AboutViewProps) {
  const pillars = [
    {
      index: '01',
      title: 'Curated & Authorized Scholarship',
      description:
        'Every volume in the Kitab Shelf catalog is either an authorized open-educational monograph, a curated university reference, or a personal study PDF uploaded directly by its reader.',
      icon: BookOpenCheck,
    },
    {
      index: '02',
      title: 'Distraction-Free In-Browser Reading',
      description:
        'Our integrated PDF reader lets students and researchers navigate chapters, adjust zoom scale, and resume at the exact page they closed—without installing third-party viewers.',
      icon: Compass,
    },
    {
      index: '03',
      title: 'Isolated Personal Archives',
      description:
        'Each member holds a dedicated account with private search history, personalized subject recommendations, and a structured reading log separated into active and completed shelves.',
      icon: Lock,
    },
    {
      index: '04',
      title: 'Structured Library Governance',
      description:
        'Dedicated administrator workflows ensure catalog metadata remains accurate, uploaded manuscripts are verified, and academic categories stay consistently organized.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Editorial Hero Split */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
                About Kitab Shelf
              </p>
              <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-[#123B65] leading-tight">
                A calm digital reading room built for serious study and personal discovery.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Kitab Shelf was engineered to bridge the gap between institutional university repositories and modern
                personal reading tools. Instead of scattering PDFs across downloads folders and browser tabs, learners
                organize textbooks, technical references, historical monographs, and essays inside one cohesive digital
                shelf.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 rounded-lg bg-[#123B65] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Explore Catalog' : 'Sign In to Library'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenBlog}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#172B4D] hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Read Library Journal
              </button>
              <button
                type="button"
                onClick={onOpenContact}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
              >
                Contact Team
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-[#123B65]">
            <img
              src="/src/assets/images/kitab_hero_library_1796708392972.jpg"
              alt="Kitab Shelf architectural study hall"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Core Architectural Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Subject Categories</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">8+</p>
          <p className="mt-1 text-xs text-slate-600">From Programming to World History</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Reading Experience</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">PDF.js</p>
          <p className="mt-1 text-xs text-slate-600">Native zoom, pagination & sync</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Data Isolation</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">100%</p>
          <p className="mt-1 text-xs text-slate-600">Private reading & search logs</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Upload Capacity</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#123B65] tabular-nums">15 MB</p>
          <p className="mt-1 text-xs text-slate-600">Verified PDF document ingestion</p>
        </div>
      </section>

      {/* Four Design & Library Principles */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#123B65]">
            How Kitab Shelf Is Built
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Four foundational commitments guiding our catalog, reader interface, and security architecture.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.index}
                className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-[#14B8A6] tabular-nums">
                      {pillar.index}.
                    </span>
                    <Icon className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <h3 className="mt-3 font-editorial text-lg font-semibold text-[#172B4D]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Editorial Stewardship Notice */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-xl font-semibold text-[#123B65]">
            Copyright Stewardship & Open Knowledge
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Kitab Shelf respects authors, academic presses, and copyright holders. All preloaded catalog books are
            original or open-licensed educational works, and user PDF uploads are restricted to authorized materials
            for personal study.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenContact}
          className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
        >
          Reach Editorial Desk
        </button>
      </section>
    </div>
  );
}
