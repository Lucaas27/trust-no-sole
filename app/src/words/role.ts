// The mole's words on the role reveal. The innocent's are ROLE, in words.ts.
import { ROLE } from './words';

const MOLE = { title: 'You are the mole', onSole: "Stop them reaching Rome. Don't get named." } as const;

/** What is written on your sole. */
export const onYourSole = (mole: boolean) => (mole ? MOLE : ROLE);
