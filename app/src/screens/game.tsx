import type { Seen, Step } from '@/game/flow';
import { Guides } from '@/ui/guide';

import { Day } from './day';
import { Early } from './early';
import { Again, Replay, Unmask } from './end';
import { Headline } from './headline';
import { Loss } from './loss';
import { NewDay } from './new-day';
import { Errand, Finished } from './night';
import { RoundTable } from './table';
import { Role } from './role';
import { Talk } from './talk';
import { MolesTricks } from './tricks';
import { Vote } from './vote';

/** The screen for each step. With `clip` its clip plays first. The game is already saved by then. */
export function GameScreen({ step, game, clip }: { step: Step; game: Seen; clip: boolean }) {
  return <Guides game={game}><Screen step={step} game={game} clip={clip} /></Guides>;
}
function Screen({ step, game, clip }: { step: Step; game: Seen; clip: boolean }) {
  switch (step) {
    case 'role': return <Role game={game} clip={clip} />;
    case 'energy': return <Day game={game} />;
    case 'headline': return <Headline game={game} clip={clip} />;
    case 'last': return <Headline game={game} clip={clip} last />;
    case 'tricks': return <MolesTricks />;
    case 'early': return <Early game={game} />;
    case 'talk': return <Talk game={game} />;
    case 'suspect':
    case 'verdict': return <Vote step={step} game={game} />;
    case 'errand': return <Errand game={game} />;
    case 'finished': return <Finished game={game} />;
    case 'morning': return <RoundTable game={game} clip={clip} />;
    case 'map': return <NewDay game={game} clip={clip} />;
    case 'loss': return <Loss game={game} />;
    case 'unmask': return <Unmask game={game} clip={clip} />;
    case 'replay': return <Replay game={game} />;
    case 'again': return <Again game={game} />;
  }
}
