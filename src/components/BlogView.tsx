import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Search } from 'lucide-react';

interface BlogArticle {
  id: string;
  title: string;
  subtitle: string;
  category: 'Reading Science' | 'Digital Archives' | 'Engineering' | 'Curator Notes';
  author: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  coverImage?: string;
  excerpt: string;
  sections: { heading: string; paragraphs: string[] }[];
}

const BLOG_CATEGORIES = ['All Articles', 'Reading Science', 'Digital Archives', 'Engineering', 'Curator Notes'] as const;

const ARTICLES: BlogArticle[] = [
  {
    id: 'deep-reading-in-digital-libraries',
    title: 'Designing Calm Digital Spaces for Deep Academic Reading',
    subtitle: 'Why typography, page pacing, and distraction-free PDF viewports shape comprehension.',
    category: 'Reading Science',
    author: 'Dr. Eliza Vance',
    authorRole: 'Chief Editorial Curator',
    publishedAt: 'November 18, 2026',
    readTime: '5 min read',
    coverImage: '/src/assets/images/kitab_hero_library_1796708392972.jpg',
    excerpt:
      'Skimming feeds trains restless attention, whereas structured library reading rooms invite sustained inquiry. Here is how interface restraint supports memory retention.',
    sections: [
      {
        heading: 'Why Spatial Quiet Matters on Screen',
        paragraphs:
          [
            'Research in cognitive ergonomics consistently shows that cluttered sidebars, blinking alerts, and fragmented scrollbars raise extraneous cognitive load before a reader finishes the opening paragraph.',
            'When building Kitab Shelf, we treated screen space with the same respect architects give university reading rooms: muted off-white paper surfaces, measured line widths, and zero competing animations inside the reading viewport.',
          ],
      },
      {
        heading: 'Page Anchors and Mental Maps',
        paragraphs:
          [
            'Physical books give readers subtle spatial landmarks—roughly how far through a chapter a theorem appeared. Continuous infinite scrolling erases those anchors.',
            'By rendering authentic paginated PDFs alongside explicit page counters and automatic Continue Reading checkpoints, readers preserve spatial orientation across multi-week study sessions.',
          ],
      },
    ],
  },
  {
    id: 'personal-knowledge-shelves',
    title: 'How to Organize a Semester Reading Shelf Without Folder Chaos',
    subtitle: 'Separating active study texts from finished references using three clear reading states.',
    category: 'Curator Notes',
    author: 'Prof. Tariq Mahmood',
    authorRole: 'Academic Systems Advisor',
    publishedAt: 'November 4, 2026',
    readTime: '4 min read',
    coverImage: '/src/assets/images/cover_programming_systems_1796708392851.jpg',
    excerpt:
      'Most students accumulate dozens of unnamed PDF files across downloads folders. Moving to a three-state shelf turns passive files into an active study workflow.',
    sections: [
      {
        heading: 'Saved, Reading, Finished',
        paragraphs:
          [
            'A useful personal library relies on lightweight frictionless status rather than complex twenty-tag taxonomies. Keeping an explicit distinction between Saved references, Currently Reading coursework, and Finished volumes gives immediate clarity every Monday morning.',
            'Tracking last-opened timestamps ensures neglected textbooks surface naturally when exam revision begins.',
          ],
      },
      {
        heading: 'Pairing Textbooks with Reference Guides',
        paragraphs:
          [
            'Keep one conceptual textbook in Currently Reading alongside a concise syntax or citation reference in Saved. Switching deliberately between theory and quick lookup prevents distraction.',
          ],
      },
    ],
  },
  {
    id: 'building-fast-catalog-search',
    title: 'Inside Kitab Shelf: Indexing Metadata, Keywords, and Personal Search Logs',
    subtitle: 'Architectural notes on fast SQLite catalog queries and strict per-user data boundaries.',
    category: 'Engineering',
    author: 'Marcus Lindqvist',
    authorRole: 'Principal Systems Architect',
    publishedAt: 'October 22, 2026',
    readTime: '6 min read',
    coverImage: '/src/assets/images/cover_science_cosmos_1796708393339.jpg',
    excerpt:
      'Search feels effortless when queries span title, author, subject, and keywords simultaneously—while keeping every reader’s search history strictly private.',
    sections: [
      {
        heading: 'Multi-Field Parameterized Search',
        paragraphs:
          [
            'Students rarely remember exact titles; they recall a subject area, an author surname, or a technical keyword. Our search endpoint evaluates normalized predicates across all five descriptive fields together with category filters.',
            'Every query uses parameterized bindings so special characters and punctuation behave predictably without risking injection.',
          ],
      },
      {
        heading: 'Private Search History Isolation',
        paragraphs:
          [
            'A learner’s recent search trail is personal intellectual property. Every search history record is bound to the authenticated user identifier and filtered server-side, giving readers quick one-click recall and full deletion control.',
          ],
      },
    ],
  },
  {
    id: 'open-educational-monographs',
    title: 'The Quiet Rise of Open-Access University Monographs',
    subtitle: 'Why faculty-authored digital editions are expanding global access to foundational textbooks.',
    category: 'Digital Archives',
    author: 'Dr. Elizabeth R. Vance',
    authorRole: 'Historical Archives Fellow',
    publishedAt: 'October 9, 2026',
    readTime: '5 min read',
    coverImage: '/src/assets/images/cover_history_silkroad_1796708395886.jpg',
    excerpt:
      'Open-licensed textbooks eliminate cost barriers without sacrificing editorial rigor, peer review, or clean typographic presentation.',
    sections: [
      {
        heading: 'Rigorous Review Meets Open Distribution',
        paragraphs:
          [
            'For decades, foundational textbooks in algorithms, linear algebra, and world history sat behind prohibitive print prices. Open-access university presses have demonstrated that transparent peer review and sustainable digital stewardship belong together.',
          ],
      },
      {
        heading: 'Preserving Format Fidelity',
        paragraphs:
          [
            'Standardizing digital monographs in clean PDF editions guarantees mathematical notation, diagrams, and page citations remain identical across laptops, tablets, and campus workstations.',
          ],
      },
    ],
  },
  {
    id: 'in-browser-pdf-security',
    title: 'Handling Uploaded Study PDFs Safely on the Web',
    subtitle: 'Magic-byte validation, path confinement, and authenticated binary streaming explained.',
    category: 'Engineering',
    author: 'Hannah Alverez',
    authorRole: 'Application Security Lead',
    publishedAt: 'September 27, 2026',
    readTime: '5 min read',
    coverImage: '/src/assets/images/cover_selfhelp_focus_1796708394900.jpg',
    excerpt:
      'Accepting user-uploaded documents requires verifying file signatures on the server and confining storage paths strictly within authorized directories.',
    sections: [
      {
        heading: 'Never Trust File Extensions Alone',
        paragraphs:
          [
            'Renaming a script to end in .pdf does not make it a valid document. On upload, Kitab Shelf inspects raw %PDF- header signatures, parses the document structure to extract accurate page counts, and assigns an opaque UUID filename.',
          ],
      },
      {
        heading: 'Authenticated Streaming to Canvas',
        paragraphs:
          [
            'Rather than exposing raw upload directories publicly, documents stream through an authenticated API endpoint verified with per-session Bearer tokens and rendered safely inside an isolated PDF.js canvas.',
          ],
      },
    ],
  },
  {
    id: 'art-of-archival-notebooks',
    title: 'Restoring Century-Old Field Notebooks in Northern Maritime Archives',
    subtitle: 'Behind the literary inspiration for The Whispering Water and community archival work.',
    category: 'Curator Notes',
    author: 'Eliza Reed',
    authorRole: 'Visiting Literary Fellow',
    publishedAt: 'September 12, 2026',
    readTime: '4 min read',
    coverImage: '/src/assets/images/cover_literature_stories_1796708394619.jpg',
    excerpt:
      'What water-stained harbour logs and lighthouse letters teach us about preserving everyday memory inside digital collections.',
    sections: [
      {
        heading: 'Ordinary Voices in Marginalia',
        paragraphs:
          [
            'The richest historical discoveries rarely announce themselves in grand proclamations. They survive in tide tables, birch leaves pressed between ledger sheets, and careful notes left by harbour watchkeepers.',
          ],
      },
      {
        heading: 'Digitization as Continuation',
        paragraphs:
          [
            'Digitizing fragile notebooks does not replace physical preservation; it lets a student half a world away read the same handwriting without damaging the original ink.',
          ],
      },
    ],
  },
];

export function BlogView() {
  const [activeCategory, setActiveCategory] = useState<string>('All Articles');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  const selectedArticle = useMemo(
    () => ARTICLES.find((a) => a.id === selectedArticleId) || null,
    [selectedArticleId]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((article) => {
      const matchesCat = activeCategory === 'All Articles' || article.category === activeCategory;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.subtitle.toLowerCase().includes(q) ||
        article.author.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeCategory, searchQuery]);

  if (selectedArticle) {
    return (
      <article className="max-w-4xl mx-auto space-y-6">
        <div>
          <button
            type="button"
            onClick={() => setSelectedArticleId(null)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#123B65] hover:text-[#2563EB] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Journal</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {selectedArticle.coverImage && (
            <div className="h-64 sm:h-80 w-full overflow-hidden bg-[#123B65]">
              <img
                src={selectedArticle.coverImage}
                alt={selectedArticle.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-10 lg:p-12">
            <p className="text-xs font-medium text-slate-500">
              <span className="font-semibold text-[#14B8A6]">{selectedArticle.category}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{selectedArticle.publishedAt}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="font-mono tabular-nums">{selectedArticle.readTime}</span>
            </p>

            <h1 className="mt-3 font-editorial text-2xl sm:text-4xl font-semibold text-[#123B65] leading-tight">
              {selectedArticle.title}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {selectedArticle.subtitle}
            </p>

            <div className="mt-6 py-4 border-y border-slate-100 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#172B4D]">{selectedArticle.author}</p>
                <p className="text-slate-500">{selectedArticle.authorRole}</p>
              </div>
              <span className="text-slate-400">Kitab Shelf Journal</span>
            </div>

            <div className="mt-8 space-y-8 max-w-2xl">
              <p className="text-base text-[#172B4D] leading-relaxed first-letter:font-editorial first-letter:text-5xl first-letter:font-semibold first-letter:text-[#123B65] first-letter:float-left first-letter:mr-3 first-letter:leading-none">
                {selectedArticle.excerpt}
              </p>

              {selectedArticle.sections.map((section) => (
                <section key={section.heading} className="space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#123B65]">{section.heading}</h2>
                  {section.paragraphs.map((para, idx) => (
                    <p key={idx} className="text-sm sm:text-base text-slate-700 leading-relaxed">
                      {para}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      {/* Journal Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
              Kitab Shelf Journal
            </p>
            <h1 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-[#123B65]">
              Essays on Reading, Archives & Library Systems
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Curatorial notes, study guides, and engineering perspectives from the Kitab Shelf editorial team.
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter articles..."
              aria-label="Filter blog articles"
              className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-1.5">
          {BLOG_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'bg-[#123B65] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-4 font-editorial text-xl font-semibold text-[#123B65]">No Matching Articles</h2>
          <p className="mt-2 text-sm text-slate-600">
            Try clearing your filter or selecting All Articles.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All Articles');
              setSearchQuery('');
            }}
            className="mt-5 rounded-lg bg-[#123B65] px-5 py-2 text-xs font-semibold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden transition-all duration-150 hover:border-slate-300 hover:shadow-sm"
            >
              <div>
                {article.coverImage && (
                  <button
                    type="button"
                    onClick={() => setSelectedArticleId(article.id)}
                    className="block w-full aspect-[16/10] overflow-hidden bg-slate-100 focus:outline-none"
                  >
                    <img
                      src={article.coverImage}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </button>
                )}

                <div className="p-5">
                  <p className="text-xs font-medium text-slate-500">
                    <span className="text-[#14B8A6] font-semibold">{article.category}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">{article.readTime}</span>
                  </p>

                  <h2 className="mt-2 font-editorial text-lg font-semibold text-[#172B4D] leading-snug">
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId(article.id)}
                      className="text-left hover:text-[#2563EB] transition-colors"
                    >
                      {article.title}
                    </button>
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#172B4D] truncate">{article.author}</p>
                  <p className="text-[11px] text-slate-500 truncate">{article.publishedAt}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedArticleId(article.id)}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#123B65] hover:bg-[#123B65] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Read</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
