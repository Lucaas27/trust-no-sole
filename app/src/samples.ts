// Made-up trip for the sample screens, from design/screens/screens.js. The real game replaces it in Milestone 2.
import type { ShoeId } from '@trust-no-sole/art';

export type Player = { name: string; shoe: ShoeId; bot?: boolean };
const LENA: Player = { name: 'Lena', shoe: 'rufus' };
const OTHERS: Player[] = [
  { name: 'Sam', shoe: 'stan' },
  { name: 'Bramble', shoe: 'bramble', bot: true },
  { name: 'Pip', shoe: 'pip', bot: true },
  { name: 'Otto', shoe: 'otto', bot: true },
  { name: 'Magda', shoe: 'magda', bot: true },
];

export const trip = {
  everyone: [LENA, ...OTHERS],
  others: OTHERS,
  day: 'Day 2 of 5',
  headlineAt: 'Headline 9:00 pm',
  km: '1,160',
  goal: { share: 0.45, target: '4,340 steps', extra: '7,130' },
  newMessages: 3,
};

export const turn = {
  rule: "Your turn counts once you reach your goal. If you don't, you stay, and that's what everyone is told.",
  stay: 'Walk with the group. Reach your step goal to add 80 km.',
  slip: 'Follow one player. Reach your step goal to add 40 km.',
  second: 'Reach the extra mile to follow your second pick too, and add 80 km.',
  following: ['Magda', 'Pip'],
};

export const role = {
  title: 'You are innocent',
  onSole: 'Reach Rome. Find the mole.',
  goal: 'Reach Rome together, or name the mole. Either wins.',
  errand: 'Slip away and say you stayed. Finish by day 4 for a free extra mile.',
  rows: [
    ['No guess today', 'You never have to', ''],
    ['Sabotage', 'Destroys half the day, or all of it with an extra mile', '3 a trip'],
    ['Sabotage + False Trail', 'Someone else looks as if they slipped away', '1 a trip'],
    ['Sabotage + Cover Story', 'The mole looks as if they stayed', '1 a trip'],
  ],
} as const;

export const headline = {
  day: 2,
  covered: 440,
  slippedAway: 2,
  lied: 2,
  lost: 220,
  left: 940,
  saw: ['Magda slipped away', 'Pip stayed'],
  plan: ['Your plan: done in full', 'Errand done. You have a free extra mile.'],
};
