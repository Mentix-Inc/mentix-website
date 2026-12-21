import { useState } from 'react';
import { leadSpace } from '../data/showcase';
import type { LandingPreview } from '../mantis/data/featuredSpaces';
import { Icon } from '../mantis/visuals/workspace/icons';
import { ToolRow } from '../mantis/visuals/workspace/ComposerPane';
import MapPoster from '../mantis/visuals/MapPoster';
import '../mantis/visuals/workspace/workspace.css';

const MODELS = [
  { id: 'openai', name: 'OpenAI', logo: '/media/openai.svg', note: 'Frontier models, managed for your team.' },
  { id: 'vllm', name: 'vLLM', logo: '/media/vllm.svg', note: 'Open models served on infrastructure you control.' },
  { id: 'huggingface', name: 'Hugging Face', logo: '/media/hugging-face.svg', note: 'Open weights loaded from the Hugging Face Hub.' },
];

const MEDIA = [
  { src: '/media/single-cell.webp', label: 'Single-cell' },
  { src: '/media/genomics.webp', label: 'Genomics' },
  { src: '/media/molecular.webp', label: 'Molecules' },
  { src: '/media/research.webp', label: 'Research' },
  { src: '/media/finance.webp', label: 'Finance' },
  { src: '/media/geospatial.webp', label: 'Geospatial' },
];

const pbmc = leadSpace.preview;
const pbmcPreview: LandingPreview = {
  points: pbmc.points,
  palette: pbmc.palette,
  labels: pbmc.labels,
  sourcePointCount: pbmc.sourcePointCount,
};

export default function PlatformMosaic() {
  const [model, setModel] = useState(0);
  const current = MODELS[model];

  return (
    <div className="mosaic">
      <article className="card cardSpaces" data-reveal>
        <div className="cardHead">
          <span className="cardIcon iconBlue" aria-hidden="true"><Icon name="layers" /></span>
          <div>
            <h3 className="cardTitle">Spaces</h3>
            <p className="cardText">Map and inspect complex, multi-source data.</p>
          </div>
        </div>
        <div className="cardMap">
          <MapPoster
            geometry={undefined}
            preview={pbmcPreview}
            title={`Map of ${leadSpace.name}`}
            spotlight
            dot={9}
            labelSets={[
              { key: 'narrow', size: 34, budget: 5 },
              { key: 'wide', size: 29, budget: 5 },
            ]}
          />
        </div>
        <div className="cardFoot">
          <span className="cardMono">COVID-19 PBMC · {leadSpace.points.toLocaleString('en-US')} records</span>
          <span className="cardMono">Public previews · 295,292 records</span>
        </div>
      </article>

      <article className="card cardComposer" data-reveal style={{ '--d': '70ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconLime" aria-hidden="true"><Icon name="thread" /></span>
          <div>
            <h3 className="cardTitle">Composer</h3>
            <p className="cardText">Agents grounded in map context.</p>
          </div>
        </div>
        <div className="wsSnippet composerSnippet">
          <div className="wsUser">Where does the platelet cluster sit?</div>
          <div className="wsCard">
            Platelets form a compact, separate cluster on the right side of the map.<span className="wsCite">1</span>
          </div>
          <div className="wsCardActions" aria-hidden="true">
            <Icon name="copy" /><Icon name="thumbUp" /><Icon name="thumbDown" />
          </div>
        </div>
        <div className="cardFoot">
          <span className="cardMono">Reads the map</span>
          <span className="cardMono">Cites clusters</span>
        </div>
      </article>

      <article className="card cardConnectors" data-reveal style={{ '--d': '100ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconSoft" aria-hidden="true"><Icon name="library" /></span>
          <div>
            <h3 className="cardTitle">Workspace connectors</h3>
            <p className="cardText">Bring your documents and files into the map.</p>
          </div>
        </div>
        <ul className="connList">
          <li className="connRow">
            <img src="/brand/google-logo.svg" alt="" width={22} height={22} />
            <div>
              <strong>Google Workspace</strong>
              <span>Drive files into maps; answers out as Google Docs.</span>
            </div>
          </li>
          <li className="connRow">
            <svg className="msLogo" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2" y="2" width="9" height="9" fill="#f25022" />
              <rect x="13" y="2" width="9" height="9" fill="#7fba00" />
              <rect x="2" y="13" width="9" height="9" fill="#00a4ef" />
              <rect x="13" y="13" width="9" height="9" fill="#ffb900" />
            </svg>
            <div>
              <strong>Microsoft 365</strong>
              <span>OneDrive and SharePoint libraries into the same maps.</span>
            </div>
          </li>
        </ul>
        <div className="cardFoot">
          <span className="cardMono">Google Workspace</span>
          <span className="cardMono">Microsoft 365</span>
        </div>
      </article>

      <article className="card cardModels" data-reveal style={{ '--d': '140ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconBlue" aria-hidden="true"><Icon name="sparkle" /></span>
          <div>
            <h3 className="cardTitle">Models &amp; services</h3>
            <p className="cardText">Choose managed, open, or private models for each Space.</p>
          </div>
        </div>
        <div className="modelGrid" role="group" aria-label="Model provider">
          {MODELS.map((m, i) => (
            <button
              key={m.id}
              type="button"
              className={`modelTile${i === model ? ' is-on' : ''}`}
              aria-pressed={i === model}
              onClick={() => setModel(i)}
            >
              <img src={m.logo} alt="" width={26} height={26} />
              <span>{m.name}</span>
            </button>
          ))}
        </div>
        <p className="modelNote"><i aria-hidden="true" />{current.name} — {current.note}</p>
      </article>

      <article className="card cardMulti" data-reveal style={{ '--d': '180ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconNavy" aria-hidden="true"><Icon name="shapes" /></span>
          <div>
            <h3 className="cardTitle">Multimodal</h3>
            <p className="cardText">Text, PDFs, tables, media, molecules, and biological data.</p>
          </div>
        </div>
        <div className="mediaGrid">
          {MEDIA.map((m) => (
            <figure key={m.label}>
              <img src={m.src} alt="" loading="lazy" width={320} height={200} />
              <figcaption>{m.label}</figcaption>
            </figure>
          ))}
        </div>
      </article>

      <article className="card cardFlow" data-reveal style={{ '--d': '220ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconLime" aria-hidden="true"><Icon name="flow" /></span>
          <div>
            <h3 className="cardTitle">Workflows</h3>
            <p className="cardText">Reusable, node-based data workflows.</p>
          </div>
        </div>
        <div className="wsSnippet flowSnippet">
          <ToolRow
            shown
            title="Read space context"
            duration="1s"
            kind="get_space_context"
            detail="COVID-19 PBMC"
            result="59,572 records"
            resulted
          />
          <ToolRow
            shown
            title="Search this map"
            duration="2s"
            kind="search"
            detail="platelets"
            result="Platelets cluster in focus"
            resulted
          />
          <ToolRow
            shown
            title="Compare groups"
            duration="2s"
            kind="compare"
            detail="severe COVID-19 vs severe influenza"
            result="Comparison ready"
            resulted
          />
        </div>
      </article>

      <article className="card cardDev" data-reveal style={{ '--d': '260ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconBlue" aria-hidden="true"><Icon name="note" /></span>
          <div>
            <h3 className="cardTitle">Developer tools</h3>
            <p className="cardText">MCP server, CLI, SDK, notebooks, and agent skills.</p>
          </div>
        </div>
        <div className="cliMock" aria-hidden="true">
          <div className="cliLine"><span className="cliPrompt">$</span> mantis spaces list</div>
          <div className="cliLine cliOut">COVID-19 PBMC <span>59,572 records</span></div>
          <div className="cliLine cliOut">Kinase inhibitors <span>26,970 records</span></div>
          <div className="cliLine"><span className="cliPrompt">$</span> mantis composer run \</div>
          <div className="cliLine cliOS">&quot;Where do platelets sit?&quot; --wait</div>
          <div className="cliLine cliOk">✓ 1 cluster in focus · evidence linked</div>
        </div>
        <div className="cardFoot">
          <span className="cardMono">mantis-cli</span>
          <span className="cardMono">MCP · SDK</span>
        </div>
      </article>

      <article className="card cardDark" data-reveal style={{ '--d': '300ms' } as React.CSSProperties}>
        <p className="cardDarkEyebrow">Bring your own data</p>
        <h3 className="cardDarkTitle">See it on your corpus.</h3>
        <p className="cardDarkText">Bring one team, one dataset, or one question. We will map it with you and show you the evidence.</p>
        <a className="btn btnLight btnSmall" href="#contact">Talk to us <span className="btnArrow" aria-hidden="true">›</span></a>
      </article>
    </div>
  );
}
