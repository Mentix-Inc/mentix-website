import { useRef, useState } from 'react';
import { leadSpace } from '../data/showcase';
import type { LandingPreview } from '../mantis/data/featuredSpaces';
import MapPoster from '../mantis/visuals/MapPoster';
import WorkspaceDemo from './WorkspaceDemo';
import '../mantis/visuals/workspace/workspace.css';

const MANTIS_URL = 'https://mantis.csail.mit.edu/';
const DOCS_URL = 'https://mantis.csail.mit.edu/docs/';
const DEV_URL = 'https://mantis.csail.mit.edu/developer/';

const FEATURES = [
  {
    id: 'spaces',
    index: '01',
    name: 'Spaces',
    kind: 'Semantic maps',
    title: 'Every corpus becomes a place you can walk through.',
    desc: 'Turn documents, tables, media, repositories, and scientific data into a shared map. Meaning becomes geography: clusters have names, outliers stand apart, and every point is a real record.',
    bullets: [
      'Multi-source ingestion across files, drives, repos and datasets',
      'Automated embedding, clustering and layout',
      'Bags, trees, floors, lasso and path exploration',
    ],
    link: { label: 'See seven live maps', href: '#spaces', external: false },
  },
  {
    id: 'composer',
    index: '02',
    name: 'Composer',
    kind: 'Agents on the map',
    title: 'An agent that reads the same map you do.',
    desc: 'Ask in plain language. Composer searches the Space, highlights the clusters it used, compares groups, and answers with citations pinned to the records behind every claim.',
    bullets: [
      'Map-grounded answers with evidence links',
      'Narration, summaries and group comparison',
      'Human-in-the-loop selection and reusable tools',
    ],
    link: { label: 'Open Mantis', href: MANTIS_URL, external: true },
  },
  {
    id: 'workflows',
    index: '03',
    name: 'Workflows',
    kind: 'Visual pipelines',
    title: 'Turn a question into a repeatable run.',
    desc: 'Compose node-based data workflows, connect reusable steps, and schedule them to run again. Mapped context and evidence carry through every step, so the pipeline explains itself.',
    bullets: [
      'Node-based builder with custom Python steps',
      'Journeys, waypoints and agent orchestration',
      'Scheduled and reusable runs',
    ],
    link: { label: 'Read the workflow docs', href: DOCS_URL, external: true },
  },
  {
    id: 'models',
    index: '04',
    name: 'Models',
    kind: 'Bring your own models',
    title: 'Your models. Your infrastructure. Your call.',
    desc: 'Choose OpenAI for a fast managed start, or serve open instruct and embedding models privately with vLLM. Pick the model service per Space and keep control of your data.',
    bullets: [
      'OpenAI chat and embeddings',
      'Private vLLM embeddings and instruct services',
      'Model selection for every Space',
    ],
    link: { label: 'See model options', href: DOCS_URL, external: true },
  },
  {
    id: 'developers',
    index: '05',
    name: 'Developers',
    kind: 'Built to extend',
    title: 'Built to be extended from day one.',
    desc: 'Mantis is more than an app. Use the MCP server, CLI, SDK, notebooks, custom panels, and developer API to put representation intelligence inside your own tools and products.',
    bullets: [
      'MCP server, CLI and SDK for agents and apps',
      'Custom panels, extensions and notebooks',
      'Developer API and agent skills',
    ],
    link: { label: 'Open developer docs', href: DEV_URL, external: true },
  },
];

const PROVIDERS = [
  {
    name: 'OpenAI',
    logo: '/media/openai.svg',
    kind: 'Managed frontier models',
    note: 'Chat, reasoning, and embeddings for teams that want the fastest path to a working map.',
    tags: ['Chat + embeddings', 'Managed infrastructure', 'Fastest start'],
    tone: '#5b7cff',
  },
  {
    name: 'vLLM',
    logo: '/media/vllm.svg',
    kind: 'Private model serving',
    note: 'Serve open instruct and embedding models inside your own network with vLLM.',
    tags: ['Private VPC', 'Open weights', 'Low-latency serving'],
    tone: '#c4ef55',
  },
  {
    name: 'Hugging Face',
    logo: '/media/hugging-face.svg',
    kind: 'Open model hub',
    note: 'Load open checkpoints from the Hugging Face Hub into any Space without leaving the map.',
    tags: ['Hub checkpoints', 'Community models', 'Bring any weight'],
    tone: '#ff9a4d',
  },
];

const WORKFLOW_NODES = [
  { kind: 'get_space_context', title: 'Read Space context', detail: 'COVID-19 PBMC', result: '59,572 records', tone: '#7fe6ff', delay: '0s' },
  { kind: 'search', title: 'Search this map', detail: '“platelets”', result: 'Cluster in focus', tone: '#c4ef55', delay: '0.9s' },
  { kind: 'compare', title: 'Compare groups', detail: 'Severe COVID-19 vs influenza', result: 'Comparison ready', tone: '#ff9a4d', delay: '1.8s' },
  { kind: 'compose', title: 'Draft the briefing', detail: 'Answer with citations', result: '6 sources linked', tone: '#8ea4ff', delay: '2.7s' },
];

const DEV_LINES = [
  { type: 'cmd', text: '$ mantis spaces list' },
  { type: 'out', text: 'COVID-19 PBMC          59,572 records' },
  { type: 'out', text: 'SEA-AD                156,313 records' },
  { type: 'out', text: 'Kinase inhibitors      26,970 records' },
  { type: 'cmd', text: '$ mantis composer run "Where do platelets sit?" --wait' },
  { type: 'ok', text: '✓ 1 cluster in focus · 3 sources cited' },
  { type: 'cmd', text: '$ mantis workflows run weekly-scan --space covid-pbmc' },
  { type: 'ok', text: '✓ Run 142 complete · 4 steps · 6 sources cited' },
];

const pbmc = leadSpace.preview;
const pbmcPreview: LandingPreview = {
  points: pbmc.points,
  palette: pbmc.palette,
  labels: pbmc.labels,
  sourcePointCount: pbmc.sourcePointCount,
};

function labelColor(preview: typeof pbmc, lx: number, ly: number) {
  let best = 0;
  let bestD = Infinity;
  for (const pt of preview.points) {
    const dx = pt[0] - lx;
    const dy = pt[1] - ly;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = pt[2];
    }
  }
  return preview.palette[best % preview.palette.length];
}

function SpacesVisual() {
  const labels = leadSpace.preview.labels.slice(0, 7);
  return (
    <div className="tv tvMap">
      <div className="tvBar">
        <img src="/brand/mantis-mark.png" alt="" width={22} height={22} />
        <span className="tvCrumb">Spaces /</span>
        <strong>COVID-19 PBMC</strong>
        <span className="tvBarPill">59,572 records</span>
        <span className="tvBarTools" aria-hidden="true">
          <i>2D</i>
          <i>Clusters</i>
          <i>Search</i>
        </span>
      </div>
      <div className="tvMapBody">
        <div className="tvMapPane">
          <MapPoster
            geometry={undefined}
            preview={pbmcPreview}
            title="Map of COVID-19 PBMC"
            spotlight
            dot={8}
            labelSets={[
              { key: 'narrow', size: 32, budget: 4 },
              { key: 'wide', size: 27, budget: 5 },
            ]}
          />
          <span className="tvMapBadge">
            <i aria-hidden="true" />
            Live map · public preview
          </span>
        </div>
        <aside className="tvInspector">
          <p className="tvMiniLabel">Inspector</p>
          <h4>{leadSpace.name}</h4>
          <p className="tvMiniText">{leadSpace.description}</p>
          <div className="tvStatsRow">
            <div>
              <b>59,572</b>
              <span>records</span>
            </div>
            <div>
              <b>{leadSpace.preview.labels.length}</b>
              <span>clusters</span>
            </div>
            <div>
              <b>{leadSpace.preview.sourcePointCount.toLocaleString('en-US')}</b>
              <span>sampled</span>
            </div>
          </div>
          <p className="tvMiniLabel">Cluster labels</p>
          <ul className="tvClusters">
            {labels.map((lb) => (
              <li key={lb.label}>
                <i style={{ background: labelColor(leadSpace.preview, lb.x, lb.y) }} aria-hidden="true" />
                <span>{lb.label}</span>
                <em>{lb.sampled_point_count.toLocaleString('en-US')}</em>
              </li>
            ))}
          </ul>
          <p className="tvSource">
            <span>Source</span> {leadSpace.source}
          </p>
        </aside>
      </div>
    </div>
  );
}

function WorkflowsVisual() {
  return (
    <div className="tv tvFlow">
      <div className="tvBar">
        <img src="/brand/mantis-mark.png" alt="" width={22} height={22} />
        <span className="tvCrumb">Workflows /</span>
        <strong>Weekly literature scan</strong>
        <span className="tvBarPill tvBarPill--live">
          <i aria-hidden="true" />
          Scheduled · Mondays 09:00
        </span>
      </div>
      <div className="tvFlowBody">
        <aside className="tvFlowSide">
          <p className="tvMiniLabel">Templates</p>
          <ul>
            <li className="is-on">Weekly scan</li>
            <li>Literature review</li>
            <li>Clinical comparison</li>
            <li>Deal room brief</li>
          </ul>
          <div className="tvFlowNote">
            <b>4 steps</b>
            <span>Reads the map, compares groups, writes a cited brief.</span>
          </div>
        </aside>
        <div className="tvFlowCanvas">
          <div className="tvFlowRun">
            <span className="tvFlowRunDot" aria-hidden="true" />
            Run 142 · last finished 2 min ago
          </div>
          <div className="tvFlowNodes">
            {WORKFLOW_NODES.map((n, i) => (
              <div className="tvFlowStep" key={n.title}>
                <div className="tvNode" style={{ '--tone': n.tone, '--delay': n.delay } as React.CSSProperties}>
                  <div className="tvNodeTop">
                    <span className="tvNodeIcon" aria-hidden="true" />
                    <span className="tvNodeKind">{n.kind}</span>
                    <span className="tvNodeDur">{i + 1}s</span>
                  </div>
                  <strong>{n.title}</strong>
                  <p>{n.detail}</p>
                  <span className="tvNodeResult">{n.result}</span>
                </div>
                {i < WORKFLOW_NODES.length - 1 ? (
                  <span className="tvFlowArrow" aria-hidden="true">
                    →
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="tvFlowSchedule" aria-hidden="true">
            <span>Next run</span>
            <b>Mon 09:00</b>
            <span className="tvFlowDays">
              <i className="is-on" />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModelsVisual() {
  const [provider, setProvider] = useState(0);
  const current = PROVIDERS[provider];
  return (
    <div className="tv tvModels">
      <div className="tvModelsGrid">
        <div className="tvOrbStage" style={{ '--tone': current.tone } as React.CSSProperties}>
          <span className="tvOrbGlow" aria-hidden="true" />
          <span className="tvOrb tvOrbA" aria-hidden="true" />
          <span className="tvOrb tvOrbB" aria-hidden="true" />
          <span className="tvOrbBadge">
            <img key={current.logo} src={current.logo} alt="" width={54} height={54} />
          </span>
          <span className="tvOrbTag">Model service · {current.name}</span>
        </div>
        <div className="tvModelPanel">
          <p className="tvMiniLabel tvMiniLabel--dark">Model provider</p>
          <div className="tvProviderTabs" role="group" aria-label="Model provider">
            {PROVIDERS.map((p, i) => (
              <button
                key={p.name}
                type="button"
                className={i === provider ? 'is-on' : ''}
                aria-pressed={i === provider}
                onClick={() => setProvider(i)}
              >
                <span className="tvProviderLogo">
                  <img src={p.logo} alt="" width={20} height={20} />
                </span>
                {p.name}
              </button>
            ))}
          </div>
          <h4 key={current.kind}>{current.kind}</h4>
          <p key={current.note}>{current.note}</p>
          <ul className="tvTags">
            {current.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="tvModelFoot">
            <span>Chosen per Space</span>
            <span>Swap models without moving your data</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DevelopersVisual() {
  return (
    <div className="tv tvDev">
      <div className="tvTerm">
        <div className="tvTermBar">
          <span className="tvTermDots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>mantis — zsh</span>
        </div>
        <div className="tvTermBody">
          {DEV_LINES.map((l, i) => (
            <div
              key={l.text}
              className={`tvTermLine tvTermLine--${l.type}`}
              style={{ animationDelay: `${0.15 + i * 0.34}s` }}
            >
              {l.text}
            </div>
          ))}
          <div className="tvTermLine tvTermCarets" style={{ animationDelay: `${0.15 + DEV_LINES.length * 0.34}s` }}>
            <span className="tvTermPrompt">$</span>
            <span className="tvTermCaret" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="tvDevSide">
        <p className="tvMiniLabel tvMiniLabel--dark">Developer surface</p>
        <div className="tvDevCards">
          <div>
            <b>MCP</b>
            <span>Tools for Claude Code, Codex and OpenCode</span>
          </div>
          <div>
            <b>CLI</b>
            <span>Spaces, Composer and workflow runs</span>
          </div>
          <div>
            <b>SDK</b>
            <span>Python and TypeScript clients</span>
          </div>
          <div>
            <b>API</b>
            <span>REST endpoints for every Space</span>
          </div>
        </div>
        <div className="tvCode">
          <pre>
            <code>
              <span className="c1">from</span> mantis <span className="c1">import</span> Client{'\n'}
              {'\n'}
              client = Client(){'\n'}
              space = client.spaces.get(<span className="c2">"covid-pbmc"</span>){'\n'}
              hits = space.search(<span className="c2">"platelets"</span>, k=<span className="c3">5</span>){'\n'}
              print(hits.evidence)
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}

export default function ProductTour() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const feature = FEATURES[active];

  const select = (i: number, focus = false) => {
    const next = (i + FEATURES.length) % FEATURES.length;
    setActive(next);
    if (focus) tabRefs.current[next]?.focus();
  };

  const onTabKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (e.key === 'ArrowRight') select(active + 1, true);
    else if (e.key === 'ArrowLeft') select(active - 1, true);
    else if (e.key === 'Home') select(0, true);
    else select(FEATURES.length - 1, true);
  };

  return (
    <div className="tour">
      <div className="tourTabs" role="tablist" aria-label="Platform features" onKeyDown={onTabKey}>
        {FEATURES.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tour-tab-${f.id}`}
            aria-selected={i === active}
            aria-controls="tour-panel"
            tabIndex={i === active ? 0 : -1}
            className={`tourTab${i === active ? ' is-active' : ''}`}
            onClick={() => select(i)}
          >
            <span className="tourTabNum">{f.index}</span>
            <span>{f.name}</span>
          </button>
        ))}
      </div>

      <div className="tourHead" key={feature.id}>
        <div className="tourHeadLeft">
          <p className="tourKicker">
            {feature.index} — {feature.kind}
          </p>
          <h3>{feature.title}</h3>
        </div>
        <div className="tourHeadRight">
          <p className="tourDesc">{feature.desc}</p>
          <ul className="tourBullets">
            {feature.bullets.map((b) => (
              <li key={b}>
                <i aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
          <a
            className="tourLink"
            href={feature.link.href}
            target={feature.link.external ? '_blank' : undefined}
            rel={feature.link.external ? 'noopener noreferrer' : undefined}
          >
            {feature.link.label} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <div
        className="tourStage"
        id="tour-panel"
        role="tabpanel"
        aria-labelledby={`tour-tab-${feature.id}`}
        data-reveal
      >
        <span className="tourStageGlow tourStageGlow--a" aria-hidden="true" />
        <span className="tourStageGlow tourStageGlow--b" aria-hidden="true" />
        <span className="tourStageNum" aria-hidden="true">
          {feature.index}
        </span>
        <div className="tourStageInner" key={feature.id}>
          {feature.id === 'spaces' ? <SpacesVisual /> : null}
          {feature.id === 'composer' ? (
            <div className="tourWorkspace">
              <WorkspaceDemo />
            </div>
          ) : null}
          {feature.id === 'workflows' ? <WorkflowsVisual /> : null}
          {feature.id === 'models' ? <ModelsVisual /> : null}
          {feature.id === 'developers' ? <DevelopersVisual /> : null}
        </div>
      </div>
    </div>
  );
}
