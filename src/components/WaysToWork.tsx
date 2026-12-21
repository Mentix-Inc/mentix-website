import { useState } from 'react';

type ModeKey = 'managed' | 'private' | 'onprem';

const ENGAGEMENTS = [
  {
    title: 'Custom solutions',
    meta: 'Scoped build · 4–8 weeks',
    text: 'One high-value question. We map your sources, build the agents and workflows around how your team works, and prove it on your own questions.',
    points: ['Discovery and solution design', 'Custom map, agents, and workflows', 'Measured proof on real work'],
  },
  {
    title: 'Optimized deployments',
    meta: 'Private cloud · on-premise · air-gapped',
    text: 'We install and tune Mantis inside your environment. You keep your data, your keys, and your model choices. We make it fast, secure, and reliable.',
    points: ['VPC, on-premise, or air-gapped install', 'Model routing and performance tuning', 'SSO, access controls, audit logs, backups'],
  },
  {
    title: 'Embedded partnership',
    meta: 'Ongoing · multi-team rollout',
    text: 'Our engineers and domain leads work inside your team. We expand from one map to the workflows and business units where the value compounds.',
    points: ['Shared roadmap and monthly releases', 'Training for teams and administrators', 'New use cases and integration work'],
  },
];

const MODES: {
  key: ModeKey;
  label: string;
  tagline: string;
  facts: string[];
  nodes: { label: string; note: string }[];
}[] = [
  {
    key: 'managed',
    label: 'Managed',
    tagline: 'We host and operate Mantis so your team can start in days, not quarters.',
    facts: ['Fastest start', 'SSO and workspace connectors', 'Automatic updates', '99.9% uptime target'],
    nodes: [
      { label: 'Your sources', note: 'Docs · data · media' },
      { label: 'Mentix cloud', note: 'We run the stack' },
      { label: 'Your team', note: 'Browser · API' },
      { label: 'Your tools', note: 'Workspace · 365' },
    ],
  },
  {
    key: 'private',
    label: 'Private cloud',
    tagline: 'Mantis runs inside your cloud account. We deploy, tune, and support it with your team.',
    facts: ['Customer-managed keys', 'Private networking', 'Audit logs and role controls', 'You choose models'],
    nodes: [
      { label: 'Your cloud', note: 'Your VPC · your keys' },
      { label: 'Your models', note: 'Your gateway' },
      { label: 'Your team', note: 'Your identity provider' },
      { label: 'Your network', note: 'Private peering' },
    ],
  },
  {
    key: 'onprem',
    label: 'On-premise',
    tagline: 'Installed on your infrastructure. Nothing leaves your network.',
    facts: ['Air-gap ready', 'GPU or CPU', 'Your model gateway', 'Hands-on runbooks and training'],
    nodes: [
      { label: 'Your data center', note: 'Local network' },
      { label: 'Your hardware', note: 'GPU or CPU' },
      { label: 'Your team', note: 'Internal access only' },
      { label: 'Your models', note: 'Local gateway' },
    ],
  },
];

export default function WaysToWork() {
  const [mode, setMode] = useState<ModeKey>('private');
  const active = MODES.find((m) => m.key === mode) ?? MODES[0];

  return (
    <div className="ww" data-reveal>
      <div className="wwList">
        {ENGAGEMENTS.map((e, i) => (
          <article className="wwRow" key={e.title}>
            <span className="wwNum">0{i + 1}</span>
            <div className="wwBody">
              <div className="wwTitleRow">
                <h3>{e.title}</h3>
                <span className="wwMeta">{e.meta}</span>
              </div>
              <p>{e.text}</p>
              <ul className="wwPoints">
                {e.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <div className="wwOrbitWrap">
        <div className="wwDeployHead">
          <span className="wwPanelLabel">Deployment</span>
          <div className="wwTabs" role="tablist" aria-label="Deployment options">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={mode === m.key}
                className={`wwTab${mode === m.key ? ' is-active' : ''}`}
                onClick={() => setMode(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="wwOrbitStage" aria-live="polite">
          <span className="wwRing wwRing--1" aria-hidden="true">
            <i />
          </span>
          <span className="wwRing wwRing--2" aria-hidden="true">
            <i />
          </span>
          <span className="wwRing wwRing--3" aria-hidden="true">
            <i />
          </span>
          <span className="wwOrbitHalo" aria-hidden="true" />

          <div className="wwCore">
            <img src="/brand/mantis-mark-light.png" alt="" width={72} height={72} />
            <span className="wwCoreLabel">Mantis</span>
          </div>

          {active.nodes.map((n, idx) => (
            <div className={`wwSat wwSat--${idx + 1}`} key={`${active.key}-${idx}`}>
              <i aria-hidden="true" />
              <b>{n.label}</b>
              <small>{n.note}</small>
            </div>
          ))}

          <span className="wwOrbitTag wwOrbitTag--a" aria-hidden="true">
            YOUR ENVIRONMENT
          </span>
          <span className="wwOrbitTag wwOrbitTag--b" aria-hidden="true">
            MENTIX / DEPLOYMENT
          </span>
        </div>

        <div className="wwDeployFoot" aria-live="polite">
          <span className="wwPanelLabel">{active.label}</span>
          <p>{active.tagline}</p>
          <ul>
            {active.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
