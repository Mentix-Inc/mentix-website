import { useMemo, useState } from 'react';

const EMAIL = 'manoli@mentix.ai';

type PriorityKey = 'evidence' | 'compare' | 'monitor' | 'embed';
type MaterialKey = 'docs' | 'science' | 'tables' | 'code' | 'media';
type DeployKey = 'managed' | 'private' | 'onprem';

interface Option<T extends string> {
  key: T;
  label: string;
  short: string;
}

const PRIORITIES: (Option<PriorityKey> & {
  rec: { name: string; timeline: string; summary: (material: string) => string; steps: string[] };
})[] = [
  {
    key: 'evidence',
    label: 'Find the evidence behind an answer',
    short: 'find evidence faster',
    rec: {
      name: 'Mapping sprint',
      timeline: '2–3 weeks',
      summary: (material) =>
        `We recommend starting with a mapping sprint on your ${material}. We map a representative slice around one high-value question, name the clusters with your team, and deliver a live Space with an evidence-linked briefing.`,
      steps: [
        'We choose one high-value question and a representative slice of your material.',
        'We build the first live Space and name its clusters with your team.',
        'We deliver an evidence-linked briefing and show your team how to question the map.',
      ],
    },
  },
  {
    key: 'compare',
    label: 'Compare projects, assets, or candidates across silos',
    short: 'compare across silos',
    rec: {
      name: 'Mapping sprint, then a custom solution',
      timeline: '2–3 weeks, then 6–8 weeks',
      summary: (material) =>
        `We recommend a mapping sprint on your ${material}, followed by a custom solution. The sprint proves the map on one question, and the custom solution connects the rest of your data and builds the agents and workflows your team needs.`,
      steps: [
        'We prove the approach on one corpus and one comparison your team cares about.',
        'We connect the remaining sources and build the agents and workflows around your process.',
        'We measure the result on real questions and hand the system to your team.',
      ],
    },
  },
  {
    key: 'monitor',
    label: 'Watch a field or portfolio as new material arrives',
    short: 'watch a field or portfolio',
    rec: {
      name: 'Custom solution with a scheduled workflow',
      timeline: '6–8 weeks',
      summary: (material) =>
        `We recommend a custom solution built around a scheduled workflow on your ${material}. We map the corpus, build a workflow that runs on a schedule, and measure it on the questions your team tracks before rollout.`,
      steps: [
        'We map the current corpus and agree the questions the workflow must answer.',
        'We build and schedule the workflow, with every answer linked to its evidence.',
        'We run it alongside your team, measure it, and tune it before rollout.',
      ],
    },
  },
  {
    key: 'embed',
    label: 'Put live maps inside your own product',
    short: 'put maps inside a product',
    rec: {
      name: 'Embedded intelligence',
      timeline: '4–8 weeks',
      summary: (material) =>
        `We recommend an embedded intelligence engagement on your ${material}. We put living maps, semantic search, and Composer inside your product through the Mantis API, SDK, MCP server, and CLI.`,
      steps: [
        'We design the map, search, and agent experience around your product and users.',
        'We integrate through the Mantis API, SDK, MCP server, and CLI.',
        'We ship with your team and tune performance, access, and deployment together.',
      ],
    },
  },
];

const MATERIALS: (Option<MaterialKey> & { sources: string })[] = [
  { key: 'docs', label: 'Documents & reports', short: 'documents & reports', sources: 'Google Workspace, Microsoft 365, and shared drives' },
  { key: 'science', label: 'Scientific or clinical data', short: 'scientific or clinical data', sources: 'papers, datasets, and lab exports in CSV, H5AD, and PDF' },
  { key: 'tables', label: 'Tables & filings', short: 'tables & filings', sources: 'spreadsheets, CSV, and public filing data' },
  { key: 'code', label: 'Code & repositories', short: 'code & repositories', sources: 'Git repositories, docs, and issue trackers' },
  { key: 'media', label: 'Images, audio & video', short: 'images, audio & video', sources: 'media libraries and their attached metadata' },
];

const DEPLOYS: (Option<DeployKey> & { tagline: string; facts: string[] })[] = [
  {
    key: 'managed',
    label: 'Managed by Mentix',
    short: 'managed by Mentix',
    tagline: 'We host and operate Mantis so your team can start in days, not quarters.',
    facts: ['Fastest start', 'SSO and workspace connectors', 'Automatic updates'],
  },
  {
    key: 'private',
    label: 'Your private cloud',
    short: 'your private cloud',
    tagline: 'Mantis runs inside your cloud account. We deploy, tune, and support it with your team.',
    facts: ['Customer-managed keys', 'Private networking', 'You choose models'],
  },
  {
    key: 'onprem',
    label: 'On-premise or air-gapped',
    short: 'on-premise or air-gapped',
    tagline: 'Mantis runs on your infrastructure. Nothing leaves your network.',
    facts: ['Air-gap ready', 'GPU or CPU', 'Your model gateway'],
  },
];

const NEEDS = [
  'One representative dataset or corpus',
  'Five to ten real questions from your team',
  'A named owner on your side',
];

/**
 * Scope builder: three choices produce a plain-language engagement brief the
 * visitor can copy or send to Mentix by email.
 */
export default function ScopeBuilder() {
  const [priority, setPriority] = useState<PriorityKey>('evidence');
  const [material, setMaterial] = useState<MaterialKey>('docs');
  const [deploy, setDeploy] = useState<DeployKey>('private');
  const [copied, setCopied] = useState(false);

  const p = PRIORITIES.find((x) => x.key === priority) ?? PRIORITIES[0];
  const m = MATERIALS.find((x) => x.key === material) ?? MATERIALS[0];
  const d = DEPLOYS.find((x) => x.key === deploy) ?? DEPLOYS[0];

  const brief = useMemo(() => {
    const summary = p.rec.summary(m.short);
    const plain = [
      'Mentix engagement brief (draft)',
      '',
      `Priority: ${p.label}`,
      `Material: ${m.label} (${m.sources})`,
      `Deployment: ${d.label}`,
      '',
      `Recommended start: ${p.rec.name}`,
      `Typical timeline: ${p.rec.timeline}`,
      '',
      summary,
      '',
      `Where it runs: ${d.tagline}`,
      '',
      'What we need from you:',
      ...NEEDS.map((n) => `- ${n}`),
      '',
      'Next step: a 45-minute working session with the Mentix team.',
    ].join('\n');
    return { summary, plain };
  }, [p, m, d]);

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent('First map with Mentix: engagement brief')}&body=${encodeURIComponent(
    `Hello Mentix team,\n\n${brief.plain}\n\nThank you.`,
  )}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(brief.plain);
      setCopied(true);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = brief.plain;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="sc">
      <div className="scForm">
        <div className="scGroup">
          <div className="scGroupHead">
            <span className="scStep">01</span>
            <h3 id="sc-priority">What should your first map help your team do?</h3>
          </div>
          <div className="scOpts" role="group" aria-labelledby="sc-priority">
            {PRIORITIES.map((o) => (
              <button
                key={o.key}
                type="button"
                className={`scOpt${o.key === priority ? ' is-on' : ''}`}
                aria-pressed={o.key === priority}
                onClick={() => setPriority(o.key)}
              >
                <i aria-hidden="true" />
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="scGroup">
          <div className="scGroupHead">
            <span className="scStep">02</span>
            <h3 id="sc-material">What material should the map start with?</h3>
          </div>
          <div className="scOpts scOpts--wrap" role="group" aria-labelledby="sc-material">
            {MATERIALS.map((o) => (
              <button
                key={o.key}
                type="button"
                className={`scOpt${o.key === material ? ' is-on' : ''}`}
                aria-pressed={o.key === material}
                onClick={() => setMaterial(o.key)}
              >
                <i aria-hidden="true" />
                {o.label}
              </button>
            ))}
          </div>
          <p className="scHint">Typical sources: {m.sources}.</p>
        </div>

        <div className="scGroup">
          <div className="scGroupHead">
            <span className="scStep">03</span>
            <h3 id="sc-deploy">Where should Mantis run?</h3>
          </div>
          <div className="scOpts scOpts--wrap" role="group" aria-labelledby="sc-deploy">
            {DEPLOYS.map((o) => (
              <button
                key={o.key}
                type="button"
                className={`scOpt${o.key === deploy ? ' is-on' : ''}`}
                aria-pressed={o.key === deploy}
                onClick={() => setDeploy(o.key)}
              >
                <i aria-hidden="true" />
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="scPanel" aria-live="polite" aria-label="Your engagement brief">
        <span className="scPanelGlow" aria-hidden="true" />
        <div className="scPanelHead">
          <span className="scPanelKicker">
            <img src="/brand/mantis-mark-light.png" alt="" width={20} height={20} />
            Engagement brief · draft
          </span>
          <span className={`scOrbit scOrbit--${deploy}`} aria-hidden="true">
            <svg viewBox="0 0 88 88" fill="none">
              <circle cx="44" cy="44" r="38" />
              <circle cx="44" cy="44" r="27" />
              <circle cx="44" cy="44" r="16" />
              <g className="scOrbitSpin">
                <circle className="scOrbitDot" cx="44" cy="6" r="3.2" />
                <circle className="scOrbitDot scOrbitDot--b" cx="44" cy="17" r="2" />
              </g>
            </svg>
          </span>
        </div>

        <pre className="scCode" aria-hidden="true">
          <span><b>&gt;</b> priority = <em>&quot;{p.short}&quot;</em></span>
          <span><b>&gt;</b> material = <em>&quot;{m.short}&quot;</em></span>
          <span><b>&gt;</b> deploy&nbsp;&nbsp; = <em>&quot;{d.short}&quot;</em></span>
        </pre>

        <div className="scRec" key={`${priority}-${material}-${deploy}`}>
          <p className="scRecKicker">Recommended start</p>
          <h3 className="scRecTitle">{p.rec.name}</h3>
          <p className="scRecText">{brief.summary}</p>

          <dl className="scFacts">
            <div>
              <dt>Typical timeline</dt>
              <dd>{p.rec.timeline}</dd>
            </div>
            <div>
              <dt>Where it runs</dt>
              <dd>{d.tagline}</dd>
            </div>
          </dl>

          <ol className="scSteps">
            {p.rec.steps.map((s, i) => (
              <li key={s}>
                <span>0{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>

          <div className="scNeed">
            <span className="scNeedLabel">What we need from you</span>
            <ul>
              {NEEDS.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <div className="scFactsChips">
              {d.facts.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="scActions">
          <a className="mxBtn mxBtn--lime" href={mailto}>
            Send this brief <span aria-hidden="true">↗</span>
          </a>
          <button type="button" className="scCopy" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy brief'}
          </button>
        </div>
        <p className="scFine">
          This brief is a starting point. We refine the scope with you on the first call.
        </p>
      </aside>
    </div>
  );
}
