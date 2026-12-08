import type { BookChapter } from './pdfService.ts';

export interface CatalogBookSeed {
  id: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  description: string;
  book_type: string;
  publication_year: number;
  language: string;
  pages: number;
  cover_image: string;
  keywords: string;
  popularity_score: number;
  chapters_json: BookChapter[];
}

export const INITIAL_CATALOG_BOOKS: CatalogBookSeed[] = [
  {
    id: 'book-cs-algorithms',
    title: 'Principles of Computer Science & Algorithms',
    author: 'Eliza Vance & David Chen',
    subject: 'Algorithms & Data Structures',
    category: 'Programming',
    description:
      'A comprehensive university monograph covering asymptotic complexity, balanced search trees, graph traversal, dynamic programming, and amortized analysis with clear engineering proofs.',
    book_type: 'PDF Monograph',
    publication_year: 2025,
    language: 'English',
    pages: 8,
    cover_image: '/src/assets/images/cover_programming_systems_1796708392851.jpg',
    keywords: 'algorithms, data structures, graphs, complexity, software engineering, trees',
    popularity_score: 98,
    chapters_json: [
      {
        title: 'Foundations of Algorithmic Complexity',
        body:
          'Every resilient software system depends on predictable resource bounds. Before selecting a data structure or optimizing a loop, engineers formalize how execution time and auxiliary memory scale as input size grows toward production limits.\n\nAsymptotic notation provides a hardware-independent language for comparing algorithmic strategies. By isolating dominant growth terms under worst-case and amortized models, teams can evaluate whether an architecture will sustain tenfold user growth without latency collapse.\n\nIn practice, constant factors and memory locality remain equally vital. Modern CPU caches reward contiguous array layouts over pointer-heavy structures when sequential scans dominate the workload.',
      },
      {
        title: 'Balanced Trees and Priority Queues',
        body:
          'Ordered dictionaries power database indexes, event schedulers, and inverted search indices. While naive binary search trees degrade to linear chains on sorted insertions, self-balancing invariants maintain logarithmic height under adversarial workloads.\n\nRed-black trees and B+ trees strike distinct engineering compromises. Red-black trees minimize pointer rotations for in-memory maps, whereas B+ trees pack hundreds of keys per node to align with disk pages and SSD blocks.\n\nPriority queues built on binary or pairing heaps enable Dijkstra shortest-path routing and real-time task prioritization with O(log n) extraction cost.',
      },
      {
        title: 'Graph Traversal & Shortest Path Routing',
        body:
          'Graphs model dependency pipelines, citation networks, and transport logistics. Breadth-first search establishes unweighted shortest paths and connected layers, while depth-first search exposes cycle structure and topological ordering for build systems.\n\nWhen edges carry non-negative weights, Dijkstra’s algorithm expands the frontier monotonically. For graphs with negative weights or distributed routing constraints, Bellman-Ford relaxes edges iteratively across V minus 1 passes.\n\nUnderstanding strongly connected components allows compilers and package managers to detect circular dependencies before deployment.',
      },
      {
        title: 'Dynamic Programming & Memoization',
        body:
          'Problems exhibiting optimal substructure and overlapping subproblems yield dramatic speedups under dynamic programming. Rather than recomputing identical recursive states, results are cached in a top-down table or synthesized bottom-up.\n\nClassic applications span sequence alignment in bioinformatics, text diffing in version control systems, and knapsack resource allocation in cloud scheduling.\n\nFormulating a clear state transition equation and verifying base cases transforms exponential brute-force searches into polynomial-time guarantees.',
      },
      {
        title: 'Amortized Analysis & Hash Tables',
        body:
          'Dynamic arrays and open-addressed hash tables occasionally trigger expensive resizing operations, yet deliver constant-time performance on average across long sequences of operations.\n\nUsing the potential method, we charge each standard insertion a small constant credit that accumulates to pay for the eventual table doubling. This rigor reassures systems engineers that rare spikes remain bounded across total runtime.\n\nCareful load-factor thresholds and universal hash families protect web services against collision-based denial-of-service patterns.',
      },
      {
        title: 'Concurrent Data Structures & Lock-Free Design',
        body:
          'Multi-core processors demand synchronization primitives that avoid coarse global locks. Compare-and-swap instructions allow threads to update atomic pointers optimistically and retry only when contention occurs.\n\nImmutable persistent data structures simplify concurrency by eliminating shared mutable state altogether, allowing readers to traverse snapshots safely while writers construct updated paths.\n\nTogether, algorithmic discipline and concurrency awareness form the bedrock of scalable backend engineering.',
      },
    ],
  },
  {
    id: 'book-orbital-cosmos',
    title: 'Orbital Mechanics and the Cosmos',
    author: 'Dr. Eliza Vance',
    subject: 'Astrophysics & Celestial Mechanics',
    category: 'Science',
    description:
      'An accessible yet mathematically grounded study of Keplerian orbits, gravitational perturbations, Lagrange points, and deep-space trajectory planning.',
    book_type: 'Interactive PDF',
    publication_year: 2024,
    language: 'English',
    pages: 7,
    cover_image: '/src/assets/images/cover_science_cosmos_1796708393339.jpg',
    keywords: 'astrophysics, orbits, kepler, gravity, cosmos, spaceflight, physics',
    popularity_score: 95,
    chapters_json: [
      {
        title: 'The Two-Body Problem and Conic Sections',
        body:
          'The motion of a satellite around a primary body traces one of four conic sections: a circle, ellipse, parabola, or hyperbola. From Newton’s inverse-square law of gravitation emerges the conservation of specific angular momentum and orbital energy.\n\nElliptical orbits remain bound, characterized by semi-major axis and eccentricity, whereas hyperbolic trajectories allow interplanetary probes to escape a planet’s gravitational well.\n\nEvery mission profile begins with solving Kepler’s equation to translate mean anomaly into true orbital position over time.',
      },
      {
        title: 'Hohmann Transfers and Delta-V Budgets',
        body:
          'Propellant mass dominates spacecraft design. A Hohmann transfer uses two tangential impulses to bridge two coplanar circular orbits along the most fuel-efficient ellipse tangent to both.\n\nEngineers express maneuver costs in delta-v—the cumulative velocity change required across launches, orbital insertions, and station-keeping burns. Every kilogram saved in payload yields exponential reductions in launch mass through the Tsiolkovsky rocket equation.\n\nModern missions combine gravity assists with low-thrust solar electric propulsion to reach outer planetary systems.',
      },
      {
        title: 'Lagrange Points and Three-Body Stability',
        body:
          'Adding a third massive body dissolves closed-form analytical solutions, yet yields five remarkable equilibrium points discovered by Joseph-Louis Lagrange. At L1, L2, and L3, collinear forces balance orbital rotation; at L4 and L5, equilateral triangles create natural gravitational wells.\n\nSpace observatories stationed near the Sun-Earth L2 point enjoy uninterrupted thermal stability and continuous views of the deep sky away from Earth’s infrared glare.\n\nHalo and Lissajous orbits around these equilibrium points require minimal station-keeping thrusters.',
      },
      {
        title: 'Atmospheric Drag & Orbital Perturbations',
        body:
          'Real planets are neither perfectly spherical nor isolated in a vacuum. Earth’s equatorial bulge induces nodal precession, a subtle drift engineers harness deliberately to maintain sun-synchronous orbits for Earth-observation satellites.\n\nIn low Earth orbit, tenuous upper-atmospheric drag steadily extracts orbital energy, circularizing paths before eventual reentry.\n\nHigh-precision ephemeris models integrate solar radiation pressure and lunar tidal forces continuously to keep navigation constellations synchronized to nanosecond accuracy.',
      },
      {
        title: 'Interstellar Horizons & Exoplanet Dynamics',
        body:
          'Transit photometry and radial velocity spectroscopy have revealed thousands of exoplanetary systems whose orbital resonances challenge classical formation models.\n\nMean-motion resonances—where neighboring planets complete integer ratios of orbits—stabilize compact systems and sculpt protoplanetary dust disks.\n\nObserving these distant architectures deepens our understanding of how solar systems assemble and sustain habitable worlds.',
      },
    ],
  },
  {
    id: 'book-contours-history',
    title: 'The Contours of History',
    author: 'Dr. Elizabeth R. Vance',
    subject: 'World History & Cartography',
    category: 'History',
    description:
      'A global monograph examining how maritime cartography, overland trade corridors, and cultural exchange shaped ancient and early modern civilizations.',
    book_type: 'PDF Monograph',
    publication_year: 2023,
    language: 'English',
    pages: 7,
    cover_image: '/src/assets/images/cover_history_silkroad_1796708395886.jpg',
    keywords: 'world history, cartography, silk road, civilizations, maritime trade, maps',
    popularity_score: 91,
    chapters_json: [
      {
        title: 'Cartography as Civic Memory',
        body:
          'Maps are never neutral mirrors of terrain; they record what a society values, fears, and seeks to connect. Early portolan charts traced coastlines with rhumb lines radiating from compass roses, prioritizing safe harbor approaches over continental interiors.\n\nAcross Mediterranean, Indian Ocean, and East Asian workshops, mapmakers synthesized astronomical latitude with mariners’ dead-reckoning logs.\n\nEach surviving parchment reveals an evolving dialogue between empirical navigation and cosmological imagination.',
      },
      {
        title: 'Caravan Cities of the Silk Road',
        body:
          'From Chang’an across the Tarim Basin to Samarkand and Antioch, oasis cities thrived as bilingual clearinghouses of silk, paper, cobalt glass, and mathematical treatises.\n\nRather than a single highway, the Silk Road operated as a braided network of seasonal passes, caravanserais, and credit instruments that allowed merchants to settle accounts across thousands of miles.\n\nIdeas traveled alongside textiles: papermaking, hydraulic engineering, and astronomical tables transformed scholarship across Eurasia.',
      },
      {
        title: 'Monsoon Winds and the Indian Ocean',
        body:
          'Unlike the Atlantic, the Indian Ocean offered mariners a predictable seasonal clock. Winter northeast monsoons carried dhows and junks from Malabar to East Africa; summer southwest winds brought them home.\n\nCoastal city-states from Kilwa to Malacca flourished as cosmopolitan entrepots governed by maritime custom and multilingual merchant guilds.\n\nControl of straits and spice ports defined centuries of diplomatic alliances long before steam propulsion.',
      },
      {
        title: 'The Printing Press & Atlantic Encounters',
        body:
          'Movable type and woodblock copperplate engraving turned localized discoveries into standardized European and global atlases. For the first time, scholars in distant cities could annotate identical coordinates and debate coastlines.\n\nTransoceanic voyages reorganized global ecology, agriculture, and monetary flows at unprecedented speed.\n\nUnderstanding this era requires reading archival port ledgers alongside Indigenous accounts and shipboard logs.',
      },
      {
        title: 'Archives of the Modern World',
        body:
          'Contemporary historians pair satellite remote sensing with digitized manuscript archives to reconstruct vanished canals, caravan tracks, and urban neighborhoods.\n\nPreserving historical records in open digital libraries ensures that fragile primary sources remain accessible to students and researchers worldwide.\n\nHistory becomes richer when multiple geographic perspectives sit side by side on the same shelf.',
      },
    ],
  },
  {
    id: 'book-whispering-water',
    title: 'The Whispering Water',
    author: 'Eliza Reed',
    subject: 'Contemporary Literary Fiction',
    category: 'Stories',
    description:
      'Set along a mist-bound northern fjord, this quiet literary novella follows an archivist restoring waterlogged notebooks and uncovering a century-old maritime mystery.',
    book_type: 'E-Book PDF',
    publication_year: 2025,
    language: 'English',
    pages: 7,
    cover_image: '/src/assets/images/cover_literature_stories_1796708394619.jpg',
    keywords: 'fiction, novel, literary, stories, lake, archivist, mystery',
    popularity_score: 89,
    chapters_json: [
      {
        title: 'I. Fog Over the Boathouse',
        body:
          'Every autumn the morning mist settled so low across Mercer Lake that the pine islands seemed to float unmoored from the earth. Clara rowed out before dawn with a canvas satchel of blotting paper and brass calipers.\n\nInside the cedar boathouse, crate after crate of surveyor logs waited on pine trestles. Their ink had feathered into pale indigo clouds, yet beneath a raking lamp the steady handwriting of 1912 remained legible.\n\nShe opened the first leather ledger and found a pressed birch leaf beside a latitude entry that belonged to no charted cove.',
      },
      {
        title: 'II. The Watchmaker’s Sounding Line',
        body:
          'In town, the retired harbor master remembered Clara’s grandfather—the man who calibrated barometers for timber barges and kept a brass astrolabe beside his tea kettle.\n\nAccording to town memory, a winter storm in 1924 had shifted the underwater shelf near Heron Point, swallowing a wooden bell buoy that still chimed faintly during deep swells.\n\nClara mapped every depth sounding from the archive onto tracing vellum, watching an unfamiliar channel emerge along the western ridge.',
      },
      {
        title: 'III. Lanterns on the Still Shore',
        body:
          'By mid-November the water turned slate gray and glassy. Clara rowed toward Heron Point at dusk with an echo-sounder borrowed from the university field station.\n\nHalfway across the narrows, the mist parted briefly to reveal stone pilings submerged just beneath the surface—an abandoned ferry landing forgotten when the mountain highway opened.\n\nOn the shore stood a weathered stone cairn holding a sealed copper cylinder wrapped in waxed linen.',
      },
      {
        title: 'IV. Letters Kept Dry',
        body:
          'Inside the cylinder lay twelve letters written by the lighthouse keeper to his sister in Bergen, chronicling bird migrations, winter ice breakups, and the quiet solidarity of neighbors along the water.\n\nNone of them asked for rescue or fame; they simply bore witness to ordinary days lived with care.\n\nClara cataloged each sheet carefully, knowing that an archive’s truest work is returning forgotten voices to daylight.',
      },
      {
        title: 'V. Spring Thaw',
        body:
          'When April sun finally broke the cove ice, the university reading room hosted a small exhibition of the restored charts and letters.\n\nChildren leaned over the glass cases tracing the old ferry route with their fingers while elders recognized family names in the margins.\n\nWalking home beside the brightening lake, Clara felt the water no longer kept secrets—it held memory.',
      },
    ],
  },
  {
    id: 'book-geometry-structure',
    title: 'The Geometry of Structure',
    author: 'Elias Vogel',
    subject: 'Deep Work, Design & Focus',
    category: 'Self Help',
    description:
      'A practical guide to designing calm personal systems, architectural focus habits, and deliberate creative routines inspired by Bauhaus clarity.',
    book_type: 'PDF Handbook',
    publication_year: 2024,
    language: 'English',
    pages: 7,
    cover_image: '/src/assets/images/cover_selfhelp_focus_1796708394900.jpg',
    keywords: 'productivity, self help, focus, habits, design thinking, architecture',
    popularity_score: 93,
    chapters_json: [
      {
        title: 'Form Follows Attention',
        body:
          'Cluttered environments fracture sustained thought. Just as architectural form clarifies movement through a building, intentional daily structure eliminates micro-decisions that drain creative energy before real work begins.\n\nAudit the first ninety minutes of your morning. Protecting an unbroken block for deep synthesis before checking messages doubles both output quality and mental calm.\n\nSimplicity is not deprivation; it is removing everything that competes with what matters.',
      },
      {
        title: 'Building Load-Bearing Habits',
        body:
          'Ambitious goals fail when they rely solely on willpower. Load-bearing habits succeed because they attach to fixed environmental cues: a cleared desk, a physical notebook, and a bounded timer.\n\nStart with the smallest repeatable unit—twenty minutes of uninterrupted reading or writing every day—before expanding duration.\n\nConsistency compounds silently long before visible milestones arrive.',
      },
      {
        title: 'Modular Thinking & Weekly Reviews',
        body:
          'Every Friday afternoon, spend thirty minutes closing open loops. Capture unfinished obligations, archive completed notes, and choose three non-negotiable priorities for the coming week.\n\nSeparating planning from execution allows weekday work sessions to remain calm and absorbed.\n\nWhen your system remembers obligations reliably, your mind is free to invent.',
      },
      {
        title: 'Rest as Structural Tension',
        body:
          'A bridge collapses without expansion joints; human cognition likewise degrades without deliberate recovery. Walks without headphones, unhurried meals, and evening reading restore associative insight.\n\nNotice how breakthroughs frequently arrive after stepping away from a stubborn problem.\n\nTrue sustainable craft balances intense concentration with genuine rest.',
      },
      {
        title: 'Designing Your Personal Library',
        body:
          'Treat the books you read as long-term intellectual scaffolding. Keep brief margin notes in your own words and revisit foundational texts rather than chasing every fleeting headline.\n\nA curated personal shelf reflects who you are becoming over years, not afternoons.',
      },
    ],
  },
  {
    id: 'book-software-engineering',
    title: 'Software Engineering Requirements & Design',
    author: 'Prof. Tariq Mahmood',
    subject: 'Software Architecture & SDLC',
    category: 'Textbooks',
    description:
      'University-level textbook covering requirements elicitation, domain modeling, relational database normalization, automated testing, and maintainability metrics.',
    book_type: 'University Textbook',
    publication_year: 2025,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'software engineering, requirements, uml, testing, architecture, textbook',
    popularity_score: 87,
    chapters_json: [
      {
        title: 'Requirements Elicitation & Traceability',
        body:
          'Successful software projects begin with clear functional and non-functional requirements validated against real stakeholder workflows. Ambiguity discovered during requirement review costs ten times less to resolve than defects uncovered post-release.\n\nMaintain a bidirectional traceability matrix linking every user story to data schemas, security controls, and acceptance tests.',
      },
      {
        title: 'Modular Architecture & Clean Boundaries',
        body:
          'High cohesion and low coupling keep codebases adaptable as requirements evolve. Separating presentation components, domain services, and persistence repositories allows teams to test business invariants independently of transport protocols.\n\nWell-defined interfaces serve as living documentation across engineering teams.',
      },
      {
        title: 'Relational Schema Design & Normalization',
        body:
          'Data integrity rests on sound relational modeling. Applying Third Normal Form eliminates update anomalies while strategic indexing ensures sub-millisecond lookups on high-volume queries.\n\nAlways enforce foreign-key constraints and row-level ownership checks at the database and API layers.',
      },
      {
        title: 'Verification, Testing & Deployment',
        body:
          'Combine unit tests for domain logic, integration tests for API contracts, and accessibility audits for user interfaces. Automated CI pipelines guarantee every commit builds cleanly before reaching production.',
      },
    ],
  },
  {
    id: 'book-distributed-cloud',
    title: 'Distributed Systems & Cloud Architecture',
    author: 'Marcus Lindqvist',
    subject: 'Distributed Computing',
    category: 'Programming',
    description:
      'Practical architectural patterns for consensus protocols, idempotent APIs, message queues, observability, and fault-tolerant microservices.',
    book_type: 'Technical Manual',
    publication_year: 2024,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'distributed systems, cloud, consensus, raft, microservices, apis',
    popularity_score: 84,
    chapters_json: [
      {
        title: 'Clocks, Ordering & Consensus',
        body:
          'In distributed networks, physical clocks drift and packets arrive out of order. Logical Lamport timestamps and vector clocks establish causal ordering without relying on synchronized hardware.\n\nConsensus protocols such as Raft elect a single leader and replicate state-machine logs safely across minority node failures.',
      },
      {
        title: 'Idempotency & Graceful Degradation',
        body:
          'Networks inevitably drop acknowledgments. Designing API endpoints with idempotency keys guarantees that client retries never double-charge accounts or duplicate records.\n\nCircuit breakers and bounded timeouts isolate slow dependencies so partial outages never cascade across an entire platform.',
      },
      {
        title: 'Caching & Read Replicas',
        body:
          'Read-heavy workloads scale horizontally by pairing write-ahead primary databases with read replicas and explicit cache invalidation policies.\n\nMeasure p95 and p99 tail latencies rather than averages to catch lock contention early.',
      },
      {
        title: 'Observability & Incident Postmortems',
        body:
          'Structured logs, distributed trace IDs, and golden-signal dashboards turn mysterious production failures into diagnosable timelines.\n\nBlameless postmortems focus on systemic safeguards—never individual blame.',
      },
    ],
  },
  {
    id: 'book-linear-algebra',
    title: 'Linear Algebra for Data & Engineering',
    author: 'Dr. Priya Nair',
    subject: 'Applied Mathematics',
    category: 'Textbooks',
    description:
      'Vector spaces, matrix decompositions, eigenvalues, singular value decomposition, and principal component intuition for modern computing.',
    book_type: 'University Textbook',
    publication_year: 2024,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'linear algebra, matrices, eigenvalues, svd, mathematics, data science',
    popularity_score: 86,
    chapters_json: [
      {
        title: 'Vectors, Span & Linear Independence',
        body:
          'A vector space captures both geometric direction and high-dimensional feature representations. Understanding linear independence explains when columns of a dataset carry genuinely new information versus redundant combinations.\n\nOrthogonal projections form the geometric heart of least-squares regression.',
      },
      {
        title: 'Matrix Transformations & Factorizations',
        body:
          'Every matrix encodes a linear transformation—stretching, rotating, or projecting space. LU and QR factorizations allow numerical solvers to invert massive linear systems reliably without catastrophic rounding error.',
      },
      {
        title: 'Eigenvalues & Spectral Theory',
        body:
          'Eigenvectors reveal the invariant axes along which a transformation acts purely by scaling. From mechanical vibration analysis to PageRank graph centrality, spectral decomposition uncovers dominant system modes.',
      },
      {
        title: 'Singular Value Decomposition (SVD)',
        body:
          'Unlike eigendecomposition, SVD applies to any rectangular matrix, making it indispensable for recommender systems, image compression, and dimensionality reduction.',
      },
    ],
  },
  {
    id: 'book-sql-reference',
    title: 'Essential SQL & Relational Database Reference',
    author: 'Hannah Alverez',
    subject: 'Database Management Systems',
    category: 'Reference Books',
    description:
      'Desk reference covering PostgreSQL and SQLite query optimization, window functions, CTEs, transactions, and indexing strategies.',
    book_type: 'Reference Guide',
    publication_year: 2025,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'sql, postgres, sqlite, indexing, transactions, database reference',
    popularity_score: 90,
    chapters_json: [
      {
        title: 'Joins, Subqueries & CTEs',
        body:
          'Common Table Expressions (WITH clauses) turn multi-step analytical queries into readable, modular stages. Choosing between INNER, LEFT, and EXISTS semijoins dramatically alters query planner execution paths.\n\nAlways verify predicate pushdown when filtering across joined tables.',
      },
      {
        title: 'Window Functions for Analytics',
        body:
          'Window functions such as ROW_NUMBER(), RANK(), LAG(), and running SUM() OVER (...) compute cohort rankings and rolling metrics without collapsing row granularity.',
      },
      {
        title: 'B-Tree, Composite & Partial Indexes',
        body:
          'An index speeds up reads at the cost of write amplification. Place high-selectivity equality columns before range columns in composite B-Tree indexes, and inspect EXPLAIN ANALYZE output regularly.',
      },
      {
        title: 'ACID Transactions & Isolation Levels',
        body:
          'Understanding Read Committed versus Serializable isolation prevents subtle race conditions in inventory and financial ledgers.',
      },
    ],
  },
  {
    id: 'book-molecular-biology',
    title: 'Molecular Foundations of Cellular Biology',
    author: 'Dr. Kenji Takahashi',
    subject: 'Biochemistry & Genetics',
    category: 'Science',
    description:
      'Clear structural overview of cellular energetics, DNA replication fidelity, gene expression regulation, and membrane transport.',
    book_type: 'PDF Textbook',
    publication_year: 2023,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'biology, genetics, dna, biochemistry, cells, science',
    popularity_score: 81,
    chapters_json: [
      {
        title: 'Membrane Architecture & Transport',
        body:
          'Phospholipid bilayers establish selective boundaries between intracellular metabolism and the external environment. Ion channels and ATP-driven pumps sustain electrochemical gradients essential for signaling.',
      },
      {
        title: 'ATP Synthesis & Metabolic Pathways',
        body:
          'Glycolysis, the citric acid cycle, and oxidative phosphorylation convert chemical bond energy into ATP with remarkable thermodynamic efficiency.',
      },
      {
        title: 'Replication & Proofreading Fidelity',
        body:
          'DNA polymerases pair high-speed synthesis with exonuclease proofreading, keeping mutation rates low across billions of base pairs.',
      },
      {
        title: 'Transcriptional Regulation',
        body:
          'Chromatin remodeling, transcription factors, and post-transcriptional RNA processing allow identical genomes to differentiate into hundreds of specialized cell types.',
      },
    ],
  },
  {
    id: 'book-editorial-style',
    title: 'The Editorial Style & Citation Compendium',
    author: 'Claire Beaumont',
    subject: 'Academic Writing & Publishing',
    category: 'Reference Books',
    description:
      'Authoritative academic style manual detailing clarity in technical prose, IEEE and APA citations, typography standards, and peer-review preparation.',
    book_type: 'Reference Guide',
    publication_year: 2024,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'writing, citations, academic, reference, style guide, typography',
    popularity_score: 78,
    chapters_json: [
      {
        title: 'Clarity & Active Voice in Technical Prose',
        body:
          'Strong technical prose places the actor at the beginning of the sentence and selects concrete verbs over abstract noun chains. Every paragraph should advance one verifiable claim.',
      },
      {
        title: 'Citation Integrity & Archival Attribution',
        body:
          'Accurate citations honor prior scholarship and allow readers to verify primary evidence independently. Record persistent identifiers (DOIs and ISBNs) consistently.',
      },
      {
        title: 'Tables, Figures & Quantitative Reporting',
        body:
          'Present units explicitly, align decimal figures in tabular numerals, and write self-contained figure captions.',
      },
      {
        title: 'Preparing Manuscripts for Peer Review',
        body:
          'Structure abstracts concisely around problem, method, findings, and limitations before submission.',
      },
    ],
  },
  {
    id: 'book-civic-urbanism',
    title: 'Civic Urbanism & Public Spaces',
    author: 'Nadia Al-Mansoor',
    subject: 'Architecture & Urban Planning',
    category: 'Other Categories',
    description:
      'Essays on walkable neighborhoods, public libraries as civic anchors, climate-resilient transit plazas, and human-scale urban design.',
    book_type: 'Illustrated Essay',
    publication_year: 2025,
    language: 'English',
    pages: 6,
    cover_image: '',
    keywords: 'urbanism, architecture, public spaces, libraries, cities, design',
    popularity_score: 82,
    chapters_json: [
      {
        title: 'The Library as Civic Living Room',
        body:
          'Public and university libraries remain rare spaces where people gather without commercial expectation. Daylight, acoustic quiet, and generous reading tables transform solitary study into shared civic life.',
      },
      {
        title: 'Human-Scale Streets & Shade Canopies',
        body:
          'Neighborhood vitality thrives when streets prioritize pedestrians, mature tree canopies, and active ground-floor facades over high-speed arterial lanes.',
      },
      {
        title: 'Transit-Oriented Community Anchors',
        body:
          'Co-locating schools, clinics, and reading rooms near rapid transit stations reduces daily commute friction and strengthens local resilience.',
      },
      {
        title: 'Designing for Longevity',
        body:
          'Adaptable civic buildings outlast single-decade trends when constructed with durable local materials and flexible interior spans.',
      },
    ],
  },
];
