import { useState, type CSSProperties } from 'react';

const SERVICES = [
  {
    id: 'sprint',
    sheets: ['#183efa', '#5a3fd6', '#0e8f84'],
    title: 'We map your corpus.',
    kicker: 'Mapping sprint',
    desc: 'We take a representative slice of your documents, data, and media and build your first shared Mantis Space. Your team leaves with a working map, a named cluster taxonomy, and an evidence-linked briefing on the questions that matter most.',
    outcomes: ['First live Space', 'Cluster taxonomy', 'Executive readout'],
    meta: ['2–3 weeks', 'Fixed-scope sprint'],
    image: '/media/research.webp',
    caption: 'We build the first map on your real material.',
    chips: ['Ingest', 'Embed', 'Map'],
  },
  {
    id: 'deploy',
    sheets: ['#0e8f84', '#0f6fd8', '#183efa'],
    title: 'We deploy Mantis inside your environment.',
    kicker: 'Enterprise deployment',
    desc: 'Run Mantis privately with single sign-on, role-based access, audit trails, and connectors for Google Workspace and Microsoft 365. Choose managed OpenAI models or serve open models with vLLM on infrastructure you control.',
    outcomes: ['Private cloud or VPC', 'SSO and audit trails', 'Google Workspace + Microsoft 365'],
    meta: ['8–12 weeks', 'Enterprise rollout'],
    image: '/media/geospatial.webp',
    caption: 'Mantis runs in your cloud with your identity and your models.',
    chips: ['Private vLLM', 'Connectors', 'Governance'],
  },
  {
    id: 'agents',
    sheets: ['#5a3fd6', '#c25a2e', '#183efa'],
    title: 'We co-build an agent with your team.',
    kicker: 'Agents and workflows',
    desc: 'We design and build Composer tools, scheduled workflows, and review loops around your highest-value questions. Every agent stays grounded in your map and shows the records behind each answer.',
    outcomes: ['Custom Composer tools', 'Scheduled workflows', 'Evaluation harness'],
    meta: ['6–8 weeks', 'Pilot program'],
    image: '/media/agent-inspector.jpg',
    caption: 'Agents show the evidence behind every answer.',
    chips: ['Composer', 'Workflows', 'Evals'],
  },
  {
    id: 'embed',
    sheets: ['#c25a2e', '#b07a12', '#5a3fd6'],
    title: 'We embed Mantis in your product.',
    kicker: 'Embedded intelligence',
    desc: 'Put living maps, semantic search, and Composer inside your own application through the Mantis API, SDK, MCP server, and CLI. Ship a differentiated research or knowledge experience without building a representation stack from scratch.',
    outcomes: ['API and SDK access', 'Embedded Spaces', 'MCP server + CLI'],
    meta: ['4–8 weeks', 'Integration'],
    image: '/media/multimodal-space.jpg',
    caption: 'Mantis gives your product a representation layer.',
    chips: ['API', 'SDK', 'MCP'],
  },
  {
    id: 'research',
    sheets: ['#b07a12', '#0e8f84', '#c25a2e'],
    title: 'We run joint research with your team.',
    kicker: 'Joint research',
    desc: 'Work with our team on representation-learning pilots and evaluation in your domain, from life sciences and chemistry to finance and national-scale open data. Publish together or keep it proprietary.',
    outcomes: ['Domain pilots', 'Custom benchmarks', 'Joint publication optional'],
    meta: ['Ongoing', 'Joint program'],
    image: '/media/genomics.webp',
    caption: 'Test the method on your hardest data.',
    chips: ['Life sciences', 'Chemistry', 'Finance'],
  },
];

export default function Services() {
  const [active, setActive] = useState(0);
  const current = SERVICES[active];

  return (
    <div className="svcGrid">
      <div className="svcList">
        {SERVICES.map((s, i) => {
          const open = i === active;
          return (
            <article key={s.id} className={`svcItem${open ? ' is-active' : ''}`}>
              <button
                type="button"
                className="svcRow"
                aria-expanded={open}
                aria-controls={`svc-panel-${s.id}`}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <span className="svcNum">0{i + 1}</span>
                <span className="svcTitle">{s.title}</span>
                <span className="svcArrow" aria-hidden="true">
                  ↗
                </span>
              </button>
              <div className="svcDetail" id={`svc-panel-${s.id}`} hidden={!open}>
                <p className="svcKicker">{s.kicker}</p>
                <p className="svcDesc">{s.desc}</p>
                <ul className="svcOutcomes">
                  {s.outcomes.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
                <div className="svcMeta">
                  {s.meta.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
                <figure className="svcInlineMedia">
                  <img src={s.image} alt="" loading="lazy" />
                  <figcaption>{s.caption}</figcaption>
                </figure>
              </div>
            </article>
          );
        })}
        <div className="svcListFoot">
          <p>Not sure where to start? Bring one team, one dataset, or one question.</p>
          <a className="mxBtn mxBtn--lime" href="#contact">
            Scope a project <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <aside className="svcVisual" aria-hidden="true">
        <div
          className="svcDeck"
          key={current.id}
          style={
            {
              '--sheet-a': current.sheets[0],
              '--sheet-b': current.sheets[1],
              '--sheet-c': current.sheets[2],
            } as CSSProperties
          }
        >
          <span className="svcSheet svcSheet--3" />
          <span className="svcSheet svcSheet--2" />
          <span className="svcSheet svcSheet--1" />
          <div className="svcVisualFrame">
            <img src={current.image} alt="" loading="lazy" />
            <div className="svcVisualShade" />
            <span className="svcVisualNum">0{active + 1}</span>
            <div className="svcVisualCap">
              <p>{current.caption}</p>
              <div className="svcVisualChips">
                {current.chips.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="svcVisualRail">
          {SERVICES.map((s, i) => (
            <i key={s.id} className={i === active ? 'is-on' : ''} />
          ))}
        </div>
      </aside>
    </div>
  );
}
