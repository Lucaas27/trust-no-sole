import type { Seen, Step } from '@/game/flow';

import { Early } from './early';
import { Again, Replay, Unmask } from './end';
import { Energy } from './energy';
import { Headline } from './headline';
import { Errand, Morning } from './night';
import { Role } from './role';
import { Turn } from './turn';
import { Vote } from './vote';

/** The screen for each step. A clip goes in front of its step's screen, and the game is already saved by then. */
export function GameScreen({ step, game }: { step: Step; game: Seen }) {
  switch (step) {
    case 'role': return <Role game={game} />;
    case 'energy': return <Energy game={game} />;
    case 'turn': return <Turn game={game} />;
    case 'headline': return <Headline game={game} />;
    case 'last': return <Headline game={game} last />;
    case 'early': return <Early game={game} />;
    case 'suspect':
    case 'verdict': return <Vote step={step} game={game} />;
    case 'errand': return <Errand game={game} />;
    case 'morning': return <Morning game={game} />;
    case 'unmask': return <Unmask game={game} />;
    case 'replay': return <Replay game={game} />;
    case 'again': return <Again game={game} />;
  }
}
