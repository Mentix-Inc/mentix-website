import { useRef, useState } from 'react';
import { leadSpace } from '../data/showcase';
import { useMotionAllowed, useOnScreen } from '../mantis/visuals/usePlayback';
import { workspaceBeatStart } from '../mantis/workspaceDemo/frame';
import { PBMC_SCRIPT } from '../mantis/workspaceDemo/scripts';
import WorkspacePlayer from '../mantis/workspaceDemo/WorkspacePlayer';

/**
 * The Mantis workspace demo, using the same window, Composer pane, map tools,
 * cluster panel, and choreography as the Mantis product site. The map draws
 * the real COVID-19 PBMC preview from the local snapshot.
 */
export default function WorkspaceDemo() {
  const rootRef = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(rootRef, 0.12);
  const motion = useMotionAllowed();
  const [paused, setPaused] = useState(false);

  return (
    <div className="mantisWorkspace" ref={rootRef}>
      <WorkspacePlayer
        script={PBMC_SCRIPT}
        spaceId={leadSpace.id}
        playing={onScreen && !paused}
        motion={motion}
        startAt={workspaceBeatStart('arrive')}
        label="Mantis workspace running an investigation in the COVID-19 PBMC Space"
      />
      {motion ? (
        <button
          type="button"
          className="wsControlBtn wsStagePause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? 'Play demo' : 'Pause demo'}
        </button>
      ) : null}
    </div>
  );
}
