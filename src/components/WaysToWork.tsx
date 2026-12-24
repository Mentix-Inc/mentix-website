import { useEffect, useState, type CSSProperties } from 'react';

type ModeKey = 'managed' | 'private' | 'onprem';

const ENGAGEMENTS = [
  {
    title: 'Custom solutions',
    meta: 'Scoped build · 4–8 weeks',
    text: 'We start from one high-value question. We map your sources, build the agents and workflows around how your team works, and prove it on your own questions.',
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

const STEPS = [
  {
    label: 'Question',
    tone: '#183efa',
    kicker: 'Start',
    title: 'We start with one hard question.',
    text: 'We start with one question your team needs to answer and the material that holds the answer.',
  },
  {
    label: 'Sources',
    tone: '#5a3fd6',
    kicker: 'Connect',
    title: 'Your sources come into the map.',
    text: 'Documents, data, and media come in from the systems you already use, and permissions stay intact.',
  },
  {
    label: 'Map',
    tone: '#0e8f84',
    kicker: 'Map',
    title: 'Mantis places every record on a shared map.',
    text: 'Mantis places every record on a shared map, so structure, clusters, and gaps become visible.',
  },
  {
    label: 'Agents',
    tone: '#0f6fd8',
    kicker: 'Agents',
    title: 'Composer and agents answer from the map.',
    text: 'Composer and agents work on the map and show the records behind every answer.',
  },
  {
    label: 'Workflows',
    tone: '#183efa',
    kicker: 'Workflows',
    title: 'Workflows repeat the analysis on a schedule.',
    text: 'Reusable workflows carry mapped evidence into scheduled, repeatable analysis.',
  },
  {
    label: 'Proof',
    tone: '#5a3fd6',
    kicker: 'Proof',
    title: 'We measure the system and hand it to your team.',
    text: 'We measure it on real questions, hand it to your team, and stay on for the rollout.',
  },
];

/* Node positions on the ring, clockwise from the top (loopsii stack_loop). */
const RING_R = 43;
const NODES = STEPS.map((_, i) => {
  const a = ((-90 + i * 60) * Math.PI) / 180;
  return {
    x: (Math.cos(a) * RING_R).toFixed(2),
    y: (Math.sin(a) * RING_R).toFixed(2),
  };
});

const CYCLE_MS = 3800;

type Mode = {
  key: ModeKey;
  label: string;
  tagline: string;
  facts: string[];
};

const MODES: Mode[] = [
  {
    key: 'managed',
    label: 'Managed',
    tagline: 'We host and operate Mantis so your team can start in days, not quarters.',
    facts: ['Fastest start', 'SSO and workspace connectors', 'Automatic updates', '99.9% uptime target'],
  },
  {
    key: 'private',
    label: 'Private cloud',
    tagline: 'Mantis runs inside your cloud account. We deploy, tune, and support it with your team.',
    facts: ['Customer-managed keys', 'Private networking', 'Audit logs and role controls', 'You choose models'],
  },
  {
    key: 'onprem',
    label: 'On-premise',
    tagline: 'Mantis runs on your infrastructure. Nothing leaves your network.',
    facts: ['Air-gap ready', 'GPU or CPU', 'Your model gateway', 'Hands-on runbooks and training'],
  },
];

export default function WaysToWork() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<ModeKey>('private');
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [tick, setTick] = useState(0);
  const active = STEPS[step];
  const deploy = MODES.find((m) => m.key === mode) ?? MODES[0];
  const hold = paused || hover;

  useEffect(() => {
    if (hold) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [hold, tick]);

  const select = (i: number) => {
    setStep(i);
    setTick((t) => t + 1);
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    if (!next && !hover) setTick((t) => t + 1);
  };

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
          <span className="wwPanelLabel">The engagement loop</span>
          <span className="lpCount" aria-hidden="true">
            <b>0{step + 1}</b> / 0{STEPS.length}
          </span>
        </div>

        <div
          className="lpBoard"
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => {
            setHover(false);
            setTick((t) => t + 1);
          }}
        >
          <div className={`lpLoop${hold ? ' is-paused' : ''}`}>
            <svg className="lpRingSvg" viewBox="0 0 478 478" fill="none" aria-hidden="true">
              <circle
                className="lpRingBase"
                cx="239"
                cy="239"
                r="215"
                pathLength="150"
                strokeDasharray="1 1"
              />
              <circle
                className="lpArc"
                key={`arc-${step}-${tick}`}
                cx="239"
                cy="239"
                r="215"
                pathLength="100"
                strokeDasharray="100"
                style={{ '--cycle': `${CYCLE_MS}ms` } as CSSProperties}
              />
              <g className="lpOrbitSpin">
                <circle className="lpOrbitDot" cx="239" cy="24" r="5" />
                <circle className="lpOrbitDot lpOrbitDot--tail" cx="239" cy="24" r="3" />
              </g>
            </svg>

            <div className="lpMark" key={`mark-${step}`} aria-hidden="true" />

            {STEPS.map((s, i) => (
              <button
                key={s.label}
                type="button"
                className={`lpNode${i === step ? ' is-on' : ''}`}
                style={{ '--x': `${NODES[i].x}%`, '--y': `${NODES[i].y}%` } as CSSProperties}
                aria-pressed={i === step}
                onClick={() => select(i)}
                onFocus={() => setHover(true)}
                onBlur={() => setHover(false)}
              >
                {s.label}
              </button>
            ))}

            <span className="lpHub">Running system</span>
          </div>

          <div className="lpUnder">
            <span className="lpStem" aria-hidden="true" />
            <span className="lpStemDot" aria-hidden="true" />
            <div className="lpTile" aria-hidden="true">
              <img src="/brand/mantis-mark-light.png" alt="" width={34} height={34} />
            </div>
            <div className="lpCard" key={`card-${step}-${tick}`}>
              <p className="lpCardKicker">
                <i style={{ background: active.tone }} aria-hidden="true" />
                0{step + 1} — {active.kicker}
              </p>
              <h3>{active.title}</h3>
              <p>{active.text}</p>
            </div>
          </div>

          <button
            type="button"
            className="lpToggle"
            onClick={togglePause}
            aria-label={paused ? 'Resume the loop animation' : 'Pause the loop animation'}
          >
            {paused ? (
              <span className="lpTogglePlay" aria-hidden="true" />
            ) : (
              <span className="lpTogglePause" aria-hidden="true">
                <i />
                <i />
              </span>
            )}
          </button>
        </div>

        <div className="lpDeploy">
          <div className="lpDeployHead">
            <span className="wwPanelLabel">Where the loop runs</span>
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
          <div className="lpDeployBody" aria-live="polite" key={deploy.key}>
            <p>{deploy.tagline}</p>
            <ul className="lpFacts">
              {deploy.facts.map((f) => (
                <li key={f}>
                  <i aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
