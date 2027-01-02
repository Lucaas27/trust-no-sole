import type { GuideId } from '@/game/flow';

/** What each guide says, its first sentence in bold. The same for everyone: it names no player and repeats nothing from under a cover. */
export const GUIDE_WORDS: Record<GuideId, { bold: string; text: string }> = {
  pace: { bold: 'Choose how far you go today.', text: 'Going faster uses more soles. Make them last all 5 days.' },
  stop: { bold: 'Stop to spy on a player, or keep going.', text: 'If you stop, you see if they stopped too, but you travel less.' },
  say: { bold: 'Tonight everyone says if they stopped or kept going.', text: 'Anyone can lie, even you. Tap what you\'ll say.' },
  numbers: { bold: 'These numbers are always true.', text: 'What the players say below might not be.' },
  talk: { bold: 'Here the players talk about the day.', text: 'Any of them can lie. You can say something too, or just listen.' },
  notes: { bold: 'What you found out by spying is in here.', text: 'Nobody else sees it. Tap twice to open.' },
  tabs: { bold: 'Everything so far is kept here.', text: 'What everyone said, your own days, and who the group suspects.' },
  sabotage: { bold: 'The mole had to stop to do this.', text: 'But innocent players stop too, so anyone who stopped is only a suspect.' },
};

/** Answering finishes these, so they have no Next. */
export const ANSWERED: readonly GuideId[] = ['stop', 'say'];
