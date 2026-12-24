import { showcaseSpaces } from './showcase';
import type { ShowcaseSpace } from './types';

/**
 * Scripted demo queries for the B2B demo workbench.
 *
 * Every Space, record count, cluster label and sampled count comes from the
 * public preview payloads in `src/data/spaces/*.json`. The questions and
 * answers are written to show the Mantis workflow (ask, focus, cite); they
 * describe what each public Space contains and are labelled as scripted on
 * the page.
 */
export interface DemoQuery {
  /** The question shown in the Composer bar. */
  q: string;
  /** Cluster indices to focus on the map. */
  focus: number[];
  /** The cited answer, grounded in the Space description and labels. */
  answer: string;
  /** Cluster labels shown as evidence chips. */
  cites: string[];
}

export interface DemoVertical {
  id: string;
  num: string;
  /** Short label for the tab. */
  tab: string;
  /** The team this solution speaks to. */
  team: string;
  /** A full-sentence heading for this vertical. */
  title: string;
  /** One sentence on what the map makes possible. */
  lede: string;
  /** Three outcomes the team can expect. */
  outcomes: string[];
  /** Exact Space name in `showcaseSpaces`. */
  spaceName: string;
  /** Used for the "Talk to us" mailto subject. */
  subject: string;
  queries: DemoQuery[];
}

export const demoVerticals: DemoVertical[] = [
  {
    id: 'healthcare',
    num: '01',
    tab: 'Healthcare & life sciences',
    team: 'Healthcare providers and research hospitals',
    title: 'Research and clinical teams see which cell populations carry a signal and keep every finding tied to the record.',
    lede: 'Mantis maps 80,000 nuclei from 89 donors across the Alzheimer\u2019s continuum, in 24 cell subclasses, so teams can compare cell types, pathology, and APOE4 status on one shared map.',
    outcomes: [
      'Compare cell subclasses across donors and pathology',
      'Keep donor measurements attached to every nucleus',
      'Share a citable map with clinical and research teams',
    ],
    spaceName: 'SEA-AD brain',
    subject: 'Mantis for healthcare and life sciences',
    queries: [
      {
        q: 'Which cell types form separate regions on this map?',
        focus: [0, 1, 2, 3, 5, 7, 9],
        answer:
          'Excitatory neurons (L2/3 IT, L4 IT and L5 IT) and inhibitory interneurons (Vip, Pvalb, Sst and Lamp5) form separate regions, while glia sit apart from the neurons.',
        cites: ['L2/3 IT', 'Sst', 'Pvalb'],
      },
      {
        q: 'Where do the glia sit relative to the neurons?',
        focus: [4, 6, 8],
        answer:
          'Oligodendrocytes, astrocytes and microglia sit apart from the neurons, so glial responses can be selected without lassoing neurons by mistake.',
        cites: ['Oligodendrocyte', 'Astrocyte', 'Microglia-PVM'],
      },
      {
        q: 'Which cluster is the largest sampled population?',
        focus: [0],
        answer:
          'L2/3 IT neurons form the largest sampled cluster in this preview, with 685 of the 3,072 plotted points.',
        cites: ['L2/3 IT'],
      },
    ],
  },
  {
    id: 'pharma',
    num: '02',
    tab: 'Pharma & biotech',
    team: 'Pharmaceutical and biotechnology discovery teams',
    title: 'Discovery teams triage compounds by structure and target while they see approved drugs beside their analogues.',
    lede: 'Mantis maps 26,970 potent human kinase inhibitors from ChEMBL 37, grouped by the kinase family each compound hits hardest, with 145 approved drugs in place.',
    outcomes: [
      'Read chemical structure and kinase family on one map',
      'See approved drugs next to their structural neighbours',
      'Give chemists a shared, evidence-linked view',
    ],
    spaceName: 'Kinase inhibitors',
    subject: 'Mantis for pharma and biotech',
    queries: [
      {
        q: 'Where do the approved kinase drugs sit?',
        focus: [1, 5, 6],
        answer:
          'The 145 approved drugs sit among their structural neighbours, so a drug and its analogues appear side by side within the kinase families they hit hardest.',
        cites: ['JAK', 'VEGFR \u00b7 PDGFR \u00b7 KIT \u00b7 FLT3', 'EGFR / HER2'],
      },
      {
        q: 'Which kinase families hold the largest clusters here?',
        focus: [0, 1, 2],
        answer:
          'Multi-kinase scaffolds, JAK and MAPKs hold the largest sampled clusters in this preview, with multi-kinase chemistry at the centre of the map.',
        cites: ['Multi-kinase scaffolds', 'JAK', 'MAPKs (ERK \u00b7 p38 \u00b7 JNK)'],
      },
      {
        q: 'Where do compounds that hit several families sit?',
        focus: [0, 3, 5],
        answer:
          'Multi-kinase scaffolds sit at the centre, between the MET, ALK, RET and TRK group and the VEGFR, PDGFR, KIT and FLT3 group, so cross-family chemistry is visible in one glance.',
        cites: ['Multi-kinase scaffolds', 'MET \u00b7 ALK \u00b7 RET \u00b7 TRK', 'VEGFR \u00b7 PDGFR \u00b7 KIT \u00b7 FLT3'],
      },
    ],
  },
  {
    id: 'finance',
    num: '03',
    tab: 'Financial services',
    team: 'Financial services and private capital teams',
    title: 'Analysts compare companies by how they make money, not only by their sector label.',
    lede: 'Mantis maps all 492 S&P 500 companies by margins, R&D, capital intensity, leverage, growth and payouts from their SEC filings, in 10 business models that cut across sectors.',
    outcomes: [
      'Find peers that sector lists miss',
      'Trace every peer group back to the filing data',
      'Give investment and research teams one screen',
    ],
    spaceName: 'The S&P 500 by business model',
    subject: 'Mantis for financial services',
    queries: [
      {
        q: 'Which companies share a business model with large software firms?',
        focus: [7, 6, 8],
        answer:
          'Software and platforms sit beside R&D-heavy semiconductor and pharma companies, and beside leveraged brands that return cash through buybacks, because their margins, growth and capital intensity line up.',
        cites: ['Software & platforms', 'R&D-heavy: semiconductors & pharma', 'Leveraged brands & buybacks'],
      },
      {
        q: 'Where do banks and insurers sit?',
        focus: [2],
        answer:
          'Banks, insurers and asset managers form their own region, apart from industrial and capital-intensive businesses with very different balance sheets.',
        cites: ['Banks, insurers & asset managers'],
      },
      {
        q: 'Which business models hold the most companies?',
        focus: [0, 1, 2],
        answer:
          'Branded health care and industrials, services and logistics, and banks, insurers and asset managers are the three largest named groups in this preview.',
        cites: ['Branded health care & industrials', 'Services & logistics, thin margins', 'Banks, insurers & asset managers'],
      },
    ],
  },
  {
    id: 'research',
    num: '04',
    tab: 'Research & advisory',
    team: 'Research institutes and advisory teams',
    title: 'Research teams see how a field has moved and can open the papers behind every topic.',
    lede: 'Mantis maps 41,673 highly cited Alzheimer\u2019s disease papers from 2000 to 2026 into 19 topics, with year, journal, citations and MeSH terms attached to each paper.',
    outcomes: [
      'Read a field by topic instead of by keyword',
      'Compare topics over time, journals and citations',
      'Give analysts a shared map they can question',
    ],
    spaceName: "Alzheimer's disease research since 2000",
    subject: 'Mantis for research and advisory teams',
    queries: [
      {
        q: 'How has Alzheimer\u2019s research moved since 2000?',
        focus: [3, 5, 6, 4],
        answer:
          'Papers are placed by what their abstracts say and grouped into 19 research topics. Tau and neuropathology, fluid biomarkers, amyloid and immunotherapy, and genetics and APOE each form a distinct topic, so you can select them and compare them by year, journal and citations.',
        cites: ['Tau & neuropathology', 'Fluid biomarkers', 'Amyloid & immunotherapy'],
      },
      {
        q: 'Where does amyloid research sit beside related work?',
        focus: [6, 1, 9],
        answer:
          'Amyloid and immunotherapy sits beside synapses, models and neuroprotection and beside microglia and neuroinflammation on the right side of the map, so you can select the three topics and compare them by year, journal and citations.',
        cites: ['Amyloid & immunotherapy', 'Synapses, models & neuroprotection', 'Microglia & neuroinflammation'],
      },
      {
        q: 'Which topics are largest in this preview?',
        focus: [0, 1, 2],
        answer:
          'Clinical diagnosis, cognition and care; synapses, models and neuroprotection; and brain imaging have the largest sampled clusters in this preview.',
        cites: ['Clinical diagnosis, cognition & care', 'Synapses, models & neuroprotection', 'Brain imaging (MRI, PET, EEG)'],
      },
    ],
  },
  {
    id: 'technology',
    num: '05',
    tab: 'Technology & engineering',
    team: 'Engineering and platform teams',
    title: 'Engineering teams map a large technical library by what each result says and does.',
    lede: 'Mantis maps 66,154 theorems of Lean\u2019s Mathlib by what their statements say, in 24 areas, with docstrings and usage counts attached to each theorem.',
    outcomes: [
      'Find the results and modules others rely on most',
      'See where two areas meet on one shared map',
      'Give engineers a map of their own knowledge base',
    ],
    spaceName: 'A map of Mathlib',
    subject: 'Mantis for engineering and platform teams',
    queries: [
      {
        q: 'Which areas does the library lean on most?',
        focus: [0, 3, 4, 2],
        answer:
          'Theorems sit by what their statements say, in 24 areas. Usage counts ride along with each theorem, so the most-used results in topology, category theory, order and lattices, and sets and filters can be read directly from the map.',
        cites: ['Topology', 'Category theory', 'Order & lattices'],
      },
      {
        q: 'Where does commutative algebra sit beside related areas?',
        focus: [1, 5, 9],
        answer:
          'Commutative algebra and algebraic geometry sits beside groups, rings and modules and beside polynomials, so shared structures are easy to select and compare.',
        cites: ['Commutative algebra & algebraic geometry', 'Groups, rings & modules', 'Polynomials'],
      },
      {
        q: 'Which areas are largest in this preview?',
        focus: [0, 1, 2],
        answer:
          'Topology, commutative algebra and algebraic geometry, and sets, functions and filters hold the largest sampled clusters in this preview.',
        cites: ['Topology', 'Commutative algebra & algebraic geometry', 'Sets, functions & filters'],
      },
    ],
  },
];

export function spaceForVertical(v: DemoVertical): ShowcaseSpace {
  const found = showcaseSpaces.find((s) => s.name === v.spaceName);
  if (!found) throw new Error(`Missing showcase Space: ${v.spaceName}`);
  return found;
}

/** The short, scripted scenes that run in the opening hero. */
export interface HeroScene {
  tab: string;
  spaceName: string;
  q: string;
  focus: number[];
  answer: string;
  cites: string[];
}

export const heroScenes: HeroScene[] = [
  {
    tab: 'Neuroscience',
    spaceName: 'SEA-AD brain',
    q: 'Which cell types form separate regions on this map?',
    focus: [0, 1, 2, 3, 7],
    answer: 'Excitatory neurons and inhibitory interneurons form separate regions, while glia sit apart from the neurons.',
    cites: ['L2/3 IT', 'Sst'],
  },
  {
    tab: 'Pharma',
    spaceName: 'Kinase inhibitors',
    q: 'Where do approved kinase drugs sit on this map?',
    focus: [1, 6, 5],
    answer: 'Approved drugs sit among their structural neighbours, grouped by the kinase family they hit hardest.',
    cites: ['JAK', 'EGFR / HER2'],
  },
  {
    tab: 'Finance',
    spaceName: 'The S&P 500 by business model',
    q: 'Which companies share a business model with large software firms?',
    focus: [7, 6, 8],
    answer: 'Software and platforms sit beside R&D-heavy companies and leveraged brands, because their margins and growth line up.',
    cites: ['Software & platforms', 'Leveraged brands & buybacks'],
  },
  {
    tab: 'Immunology',
    spaceName: 'COVID-19 PBMC',
    q: 'Where does the platelet cluster sit?',
    focus: [4],
    answer: 'Platelets form a compact, separate cluster on the right side of the map.',
    cites: ['Platelets'],
  },
];

export function spaceForScene(s: HeroScene): ShowcaseSpace {
  const found = showcaseSpaces.find((x) => x.name === s.spaceName);
  if (!found) throw new Error(`Missing showcase Space: ${s.spaceName}`);
  return found;
}
