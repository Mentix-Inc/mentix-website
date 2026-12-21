/**
 * Scripts for the workspace demo: one investigation each, played in the same
 * choreography (see `frame.ts`). The Spaces, their cluster names and their
 * sources are real; the agent's counts, scores and record picks are
 * illustrative, and the window carries an "Illustrative data" tag.
 */

/** Answer text as runs and citation markers. */
export type AnswerPart = { text: string } | { cite: number };

export interface ScriptTool {
    /** What the step does, as the product titles it. */
    title: string;
    /** The call, in mono: kind, then detail. */
    kind: string;
    detail: string;
    /** Duration once done. */
    duration: string;
    /** The result line. */
    result: string;
}

export interface ScriptCitation {
    n: number;
    /** Cluster whose records the citation lights (name or its start). */
    cluster: string;
    /** The record card shown when the citation is opened. */
    record: string;
    meta: string;
}

export interface WorkspaceScript {
    /** Which Space the script runs in, matched by name prefix. */
    spaceMatch: string;
    space: string;
    thread: string;
    mapTitle: string;
    question: string;
    /** The agent's first note, before it calls tools. */
    opening: string;
    /** Context, search and command steps, in order. */
    tools: [ScriptTool, ScriptTool, ScriptTool];
    /** Text typed into the map's search bar during the search step. */
    search: string;
    /** Clusters the search lights. */
    searchClusters: string[];
    /** The agent's note after the command, before it selects. */
    finding: string;
    /** The cluster the agent outlines and saves as a bag. */
    focus: string;
    select: ScriptTool;
    compare: ScriptTool;
    bag: { name: string; count: number };
    answer: AnswerPart[];
    citations: ScriptCitation[];
    /** What the status chip shows while the command runs. */
    statusDetail: string;
}

export const PBMC_SCRIPT: WorkspaceScript = {
    spaceMatch: 'COVID-19 PBMC',
    space: 'COVID-19 PBMC',
    thread: 'Interferon response',
    mapTitle: 'Blood immune cells (expression UMAP)',
    question: 'Which immune cells carry the interferon response in severe COVID-19, and how does it compare with severe influenza?',
    opening:
        'I’ll read the space first, then find where the interferon signal concentrates on the map before running any statistics.',
    tools: [
        {
            title: 'Read space context',
            kind: 'get_space_context',
            detail: 'COVID-19 PBMC',
            duration: '1s',
            result: '59,572 cells · 15 clusters · 20 samples',
        },
        {
            title: 'Search this map',
            kind: 'search',
            detail: 'semantic "interferon-stimulated genes"',
            duration: '2s',
            result: '1,248 matches, 83% in two clusters',
        },
        {
            title: 'Run command',
            kind: 'commandExecution',
            detail: '/bin/bash -lc "python score_programs.py --program IFN --by cluster"',
            duration: '4s',
            result: '# IFN programme scores for 59,572 cells',
        },
    ],
    search: 'interferon-stimulated genes',
    searchClusters: ['Classical monocytes', 'Non-classical monocytes'],
    finding:
        'Interferon scores peak in the classical monocytes. I’m outlining that region, saving it as a bag and comparing the two diagnoses inside it.',
    focus: 'Classical monocytes',
    select: {
        title: 'Select region',
        kind: 'select',
        detail: 'Classical monocytes · IFN score > 0.6',
        duration: '1s',
        result: '2,931 cells saved to IFN-high monocytes',
    },
    compare: {
        title: 'Compare groups',
        kind: 'compare',
        detail: 'severe COVID-19 vs severe influenza',
        duration: '2s',
        result: '2 groups · 3 programmes',
    },
    bag: { name: 'IFN-high monocytes', count: 2931 },
    answer: [
        { text: 'The interferon response sits in the classical monocytes ' },
        { cite: 1 },
        { text: '. Inside the outline, severe COVID-19 carries both the interferon programme and a TNF/IL-1 inflammatory programme, while severe influenza shows the inflammatory programme far more weakly ' },
        { cite: 2 },
        { cite: 3 },
        { text: '.' },
    ],
    citations: [
        { n: 1, cluster: 'Classical monocytes', record: 'GTCTCGTTCTGTCTAT-1', meta: 'Classical monocyte · severe COVID-19 · IFN 0.82' },
        { n: 2, cluster: 'Classical monocytes', record: 'CTGCCTAGTCTCTTAT-1', meta: 'Classical monocyte · severe influenza · IFN 0.41' },
        { n: 3, cluster: 'Non-classical monocytes', record: 'Lee et al., Sci. Immunol. 2020', meta: 'Source study · CZ CELLxGENE Discover' },
    ],
    statusDetail: '/bin/bash -lc "python score_programs.py…',
};

export const SEA_AD_SCRIPT: WorkspaceScript = {
    spaceMatch: 'SEA-AD',
    space: 'SEA-AD brain',
    thread: 'Vulnerable neurons',
    mapTitle: 'Middle temporal gyrus nuclei (UMAP)',
    question: 'Which neurons are lost earliest in Alzheimer’s disease, and where do they sit on this map?',
    opening:
        'I’ll read the donors and their pathology stages first, then compare cell-type proportions along the disease continuum.',
    tools: [
        {
            title: 'Read space context',
            kind: 'get_space_context',
            detail: 'SEA-AD brain',
            duration: '1s',
            result: '80,000 nuclei · 24 types · 89 donors',
        },
        {
            title: 'Search this map',
            kind: 'search',
            detail: 'semantic "somatostatin interneurons"',
            duration: '2s',
            result: '3,412 matches, 91% in one cluster',
        },
        {
            title: 'Run command',
            kind: 'commandExecution',
            detail: '/bin/bash -lc "python proportions.py --by cps --types all"',
            duration: '5s',
            result: '# Cell-type proportions across pathology stages',
        },
    ],
    search: 'somatostatin interneurons',
    searchClusters: ['Sst'],
    finding:
        'Sst interneurons fall first as pathology rises, ahead of most excitatory types. I’m outlining them and saving the early-stage donors as a bag.',
    focus: 'Sst',
    select: {
        title: 'Select region',
        kind: 'select',
        detail: 'Sst · early pathology donors',
        duration: '1s',
        result: '1,126 nuclei saved to Early Sst loss',
    },
    compare: {
        title: 'Compare groups',
        kind: 'compare',
        detail: 'low vs high pathology donors',
        duration: '2s',
        result: '2 groups · 24 cell types',
    },
    bag: { name: 'Early Sst loss', count: 1126 },
    answer: [
        { text: 'Somatostatin (Sst) interneurons are lost earliest ' },
        { cite: 1 },
        { text: ', declining in the early phase of the disease continuum before the later loss of L2/3 IT excitatory neurons ' },
        { cite: 2 },
        { cite: 3 },
        { text: '.' },
    ],
    citations: [
        { n: 1, cluster: 'Sst', record: 'Sst nucleus · early-pathology donor', meta: 'Sst interneuron · early pathology' },
        { n: 2, cluster: 'L2/3 IT', record: 'L2/3 IT nucleus · late-pathology donor', meta: 'L2/3 IT neuron · late pathology' },
        { n: 3, cluster: 'L2/3 IT', record: 'Gabitto et al., Nat. Neurosci. 2024', meta: 'Source study · SEA-AD, Allen Institute' },
    ],
    statusDetail: '/bin/bash -lc "python proportions.py…',
};
