# The design against GAMEPLAY.md

*Made from rules.json by make.mjs. 72 rules: 58 fit, 0 conflict, 12 gaps, 2 have nothing to see. Checked by AI, by reading.*

## Five conflicts, settled

The recommended answer to all five was approved on 29 December 2026. Numbers 1, 4 and 5 are already in GAMEPLAY.md and the screens. Numbers 2 and 3 still need a small design before the milestone shown. The descriptions say how things were before.

1. **The mole's choice moves something everyone can see.** The rules say choosing a sabotage changes *Keep going* to *Stop to spy*. The approved phone doesn't. The rule is risky among friends: if someone beside you sees Keep going, watches you open your panel, then sees Stop to spy, they know. An innocent's panel never does that.
   **Answer:** Change the rule. Picking a sabotage changes nothing outside. Inside, the panel says "This only works if you stop." You change that yourself, like anyone else. *(Changes the rule. Needed by Milestone 3.)*
2. **The replay leaves things out.** The rules say the reveal shows errands, suspicions, everyone who was spied on and stamped claims. The approved replay shows the main events and the votes.
   **Answer:** Keep the short replay, because it's the funny part. Tapping a day opens the rest. That needs one small new design before Milestone 3. *(Changes the design. Needed by Milestone 3.)*
3. **Autopilot isn't marked everywhere.** The rules say it's always visible. The design says it once, on the main screen. On the Headline, in Your notes and when voting, Tom looks normal.
   **Answer:** Add an "Autopilot" tag wherever the "Bot" tag goes. Stage 1 had one. *(Changes the design. Needed by Milestone 6.)*
4. **Two lists of answers.** The rules say agree, disagree, explain or say nothing. The approved screen answers "Where were you?" with I kept going, I stopped, Why do you ask? or nothing.
   **Answer:** Keep the screen. Update the rule: the answers depend on the question. *(Changes the rule. Needed by Milestone 3.)*
5. **An innocent is warned about sabotage.** "No turn means no sabotage" is meant for the mole. The approved Choose a pace screen shows it to everyone who picks Slow.
   **Answer:** Follow the rule. It's a solo screen, so there's nobody to hide it from. *(Changes the design. Needed by Milestone 2.)*

## Faults in approved screens

Reported, not redrawn.

- **The Pisa postcard is signed by someone who wasn't there.** The sample back says Duchess. The trip was Lena, Sam, Bramble, Pip, Otto and Magda. **I recommend:** Always sign with someone on the trip. The drawing doesn't change.
- **Reaction names overlap at slightly larger text.** One step above normal text, "Suspicious" slides under the next face. Stage 4 only tested normal and largest. **I recommend:** Two columns above normal size. The small phone already does this.
- **Shoes keep hopping while they rest.** The evening says "Resting for the night" and the paused trip says "Everyone is waiting", but they walk on the spot. **I recommend:** Stand still on both.
- **A picture uses the wrong time of day.** Rome, early (9:01 pm) comes after the Headline, but is listed as daytime. **I recommend:** Use its night version, which already exists.
- **Some town distances aren't real.** I checked them online. Paris to Lyon is about 465 km by road, not 390. Milan to Pisa is about 280, not 230. The others are close, or I found no source. **I recommend:** Keep the numbers: they make the game work. Never describe them as real road distances.

## Every rule

| Section | Rule | Result | Notes |
|---|---|---|---|
| 2 | Four to eight players, any mix of people and bots | Fits | New trip, lobby. The Headline makes room for eight. The clips are drawn for six, enough for quick games |
| 2 | One mole, chosen evenly from everyone eligible | Nothing to see |  |
| 2 | Anyone can privately refuse to be the mole, and nobody is told | Fits | Everyone is asked. Settings says only "Private" |
| 2 | Not enough possible moles: one shared message, never who or how many | Fits | Exact approved words |
| 2 | Solo: Innocent, Mole or Surprise me | Fits | "One chance in six" is right for six travellers |
| 2 | Headline from 6 to 11 pm, in the host's time zone, fixed once started | Fits | The row is there. The time picker is in Stage 1 only |
| 2 | Roles are revealed at Headline time the evening before day 1 | Fits | Setting off, then the role reveal |
| 2 | A game day runs from one Headline to the next | Fits | Night starts at the Headline, not midnight |
| 3 | Goal 70% and extra mile 115% of your usual day | Fits | 6,200 gives 4,340 and 7,130. Correct |
| 3 | No history: choose 2,500, 5,000 or 7,500 | Gap | Words in Stage 1. No Stage 4 picture. Milestone 5 |
| 3 | Steps, wheelchair pushes or active minutes, only if the phone or a watch measured them | Fits | Android needs "Health Connect" in place of "Apple Health" |
| 3 | Nothing counts above the extra mile | Fits | The goal lace ends there |
| 3 | One rest day, private, never with a free extra mile | Gap | Private, yes. The screen doesn't say the two can't be combined. Milestone 5 |
| 3 | Distances rounded to 10 km | Fits | Every number on every screen |
| 3 | Example numbers match the example games | Fits | Checked against Game 2 and Game 3 |
| 4 | Keep going or stop, then an alibi, true or not | Fits | Your turn |
| 3 | What one player adds depends on the number of travellers | Fits | The approved wording, with the km from the table in the build notes |
| 4 | Changing your turn asks for the alibi again | Fits | In a quick game nothing is chosen for you, and changing between Keep going and Stop to spy clears the alibi. The walking screens follow before Milestone 5 |
| 4 | Choosing a sabotage never changes Keep going. The panel says it only works if you stop | Fits | Settled, see 1 |
| 4 | The second pick needs the extra mile | Fits | Said under the picker |
| 4 | "Someone spied on you today", with no name and no number | Fits | Inside the cover |
| 4 | A missed goal cancels the plan, tells everyone "I kept going", and uses nothing up | Fits | A plan that didn't happen |
| 4 | Told privately how the plan went, every night of a walking trip | Fits | Only for you |
| 4 | Quick games leave out how the plan went | Gap | Written into the build notes |
| 5 | Three sabotages, one False Trail, one Cover Story, one a day, tricks only with a sabotage | Fits | One choice from four rows makes a wrong mix impossible |
| 5 | Nobody is told when a trick was used until the reveal | Fits |  |
| 6 | Order: distance, stopped, lied, sabotage, alibis, then private | Fits | Screen and clip both |
| 6 | The Headline always says when there was a sabotage | Fits | Except days 1 to 3 of the first game, which never have one |
| 6 | Suspicion: totals only, never who picked whom | Fits | Sole Suspect, morning |
| 6 | If you skip, your last pick stands | Gap | True, but the screen doesn't say so. The picker opens on your last pick |
| 7 | An errand each, after the first Headline, done by day 4 | Fits | Inside the panel. Left out before the first Headline. Its page comes before the first Sole Suspect |
| 8 | Statements: claim, ask, accuse, defend | Fits | Say something |
| 8 | Answers depend on the question | Fits | Settled, see 4 |
| 8 | Three statements a day. Answers and reactions are free | Fits |  |
| 8 | Six reactions, one for each message, everyone sees who | Fits | Reacting to an alibi on the Headline uses the same bar, with no picture |
| 8 | Claims stamped LIE or FOOLED in the replay | Gap | Settled, see 2. To design before Milestone 3. The replay says what each player told everyone, not what they claimed in Table Talk |
| 9 | Last day locks an hour early, then an hour to talk and vote | Fits |  |
| 9 | The Last Headline hides the distance, and fog hides the map | Fits | The Headline clip counts a distance up, so the build notes remove it on the last night |
| 9 | Everyone votes. You can't vote for yourself. A tie names nobody | Fits | Said on the screen |
| 9 | Alone and innocent, only your vote counts | Fits | Said on the screen |
| 9 | No vote: your last suspect counts | Gap | No screen says so. A quick game always asks for a vote. To design before Milestone 6 |
| 9 | Last stretch, then the unmasking, then the replay | Fits | One clip, then a page |
| 9 | Four possible results | Gap | Two were drawn. All are worded in the build notes, some of them new |
| 9 | Reaching Rome can't be undone | Fits | Rome, early |
| 10 | Your role: only you, until the reveal | Fits | Known limit: an open panel can be read from about a metre |
| 10 | Step count never leaves your phone | Fits | Said before permission is asked |
| 10 | A missed goal is never shown to anyone else | Fits | No screen, clip, message or postcard hints at it |
| 10 | Goal progress starts hidden and hides again | Fits | Both goal numbers too. |
| 10 | Turn screens look the same for everyone | Fits | Same size, words and order when closed |
| 10 | An innocent's four rows never change | Fits | "3 uses" on every day |
| 7 | In a quick game, a finished errand makes the next Fast day use 1 sole | Fits | On its card, until it's used |
| 7 | How far along your errand is, only for you | Fits | Inside every cover that has the days left on its button |
| 10 | Set turn, what you saw and a walking trip's free extra mile are covered everywhere | Fits | Your notes included |
| 10 | Bots and autopilot are always marked | Gap | Bots: yes, an antenna everywhere. Autopilot: settled, see 3. To design before Milestone 6 |
| 10 | At the reveal: errands, suspicions, who spied on whom | Gap | Settled, see 2. To design before Milestone 3 |
| 10 | The replay leaves out cancelled plans | Fits | Lena's missed day 3 isn't mentioned |
| 10 | By day the map moves without numbers | Fits | The number shown is last night's |
| 10 | Shared cards show what you claim | Gap | No card has been drawn. Listed as missing artwork |
| 10 | Nothing seen, heard or felt depends on a role | Fits | I ran the clips' cue lists for every choice: one list for the role, one for the plan. The mole's name never changes a cue |
| 11 | Bots know only what a player would | Nothing to see | The bots page promises it |
| 11 | Personality never gives away the role | Fits | Walks and faces take no role |
| 11 | No shoe is the mole | Fits | The mole climbs out of any of the eight |
| 12 | Seven soles. What a pace uses and what it leaves are always shown, and a warning only when a different pace helps | Fits | The sums match every example in the rules |
| 12 | "You can't sabotage on a Slow day" is added if you're the mole | Fits | Settled, see 5 |
| 12 | Running low on soles never blocks you, except for what you can't afford | Gap | Written into the build notes |
| 12 | No rest day in a quick game | Fits |  |
| 12 | Joining another trip pauses a solo trip only when it leaves | Fits |  |
| 12 | Leaving one friends' trip for another | Gap | Words in Stage 1. No Stage 4 picture. Milestone 6 |
| 13 | Others see "Tom is on autopilot", never the role | Fits | On the main screen |
| 13 | Rome comes closer for each missed day | Fits | 120 km, then 60. Correct |
| 13 | You're told privately what autopilot did | Fits | Same cover either way |
| 13 | A new mole gets the same page as everyone | Fits | It arrives with everyone's errand |
