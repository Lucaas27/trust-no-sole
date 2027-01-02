# Trust No Sole: gameplay rules

*Approved 29 December 2026, including all amendments. See also [PRODUCT.md](PRODUCT.md) and [ROADMAP.md](ROADMAP.md).*

**How to read the labels**

- **No label:** approved.
- **Provisional:** approved as a starting point. Real playtesting decides the final version.

## 1. The game in one minute

Four to eight players travel to Rome together over five days. One of them is secretly the mole.

Your movement carries the group. Reach your daily goal and you get a turn: **keep going** with the group, or **stop to spy** on someone. Go the **extra mile** and your turn counts double. Then you tell everyone what you did. You can lie.

Every night the **Headline** says how many stopped and how many lied, but never who.

- **The group wins** by reaching Rome **or** naming the mole.
- **The mole wins** if the group doesn't reach Rome **and** doesn't name the mole.

## 2. Setting up

| Topic | Rule | Status |
|---|---|---|
| Players | 4 to 8, any mix of people and bots, at least one person | Approved |
| Length | Five days | Approved |
| Mole | Exactly one, chosen evenly at random from everyone eligible, bots included | Approved |
| Opting out | Anyone can privately choose never to be the mole. Nobody is told | Approved |
| Too many opt-outs | The game can't start until at least two players could be the mole. Everyone sees the same message: "Not ready to start. Check your settings or add a bot." It never says who or how many, though a small group may guess | Approved |
| Role in solo | Choose Innocent, Mole or Surprise Me | Approved |
| Headline time | 9pm by default. The host can pick 6pm to 11pm before the start. Everyone uses the host's time zone, and it can't change mid-game | Approved |
| Start | Roles are revealed at Headline time the evening before day 1 | Approved |
| Late joiners | Allowed until roles are revealed, never after | Approved |

**A game day runs from one Headline to the next, not midnight to midnight.** Otherwise a walk at 10pm would count towards a day that had already been decided.

## 3. Movement

### Goals

Everything is measured against **your own usual day**: the middle value of your last 28 days.

| Level | What it takes | What you get |
|---|---|---|
| Below goal | Anything | Some distance for the group, but no turn |
| **Goal** | 70% of your usual day | Full distance, and your turn |
| **Extra mile** | 115% of your usual day | Double distance, and your turn counts double |

Nothing above the extra mile counts, so nobody is pushed to overdo it.

- **Not enough history?** Pick a usual day of 2,500, 5,000 or 7,500 steps.
- **Upper limit:** goals stop rising at 10,000 steps and the extra mile at 15,000.
- **Goals are fixed** once the game starts.
- **Ways to move:** steps, wheelchair pushes or active minutes. **Movement counts only if your phone or watch measured it.** *(Changed on 30 December 2026: you can no longer say for yourself that you moved.)*
- **Hand-typed steps don't count.**
- **Nothing to measure with?** Then you can't join a walking trip yet. Quick games work for everyone. How to include people fairly is an open question for Milestone 5.
- **Rest day:** once per game you can count as reaching your goal without moving. Nobody is told. It can't be combined with a free extra mile.
- **Late data:** movement counts if your phone reports it before the Headline. A finished day never changes.

### Distance

Rome is always **1,800 km** away. *(It was 1,680 km until 31 December 2026.)* One player reaching their goal and keeping going is worth **480 km divided by the number of players**.

| Players | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|
| One goal is worth | 120 km | 96 km | 80 km | about 69 km | 60 km |

If everyone just reached their goal every day, with no spying and no sabotage, they'd pass Rome with room to spare: Rome is 75% of that distance. **This 75% is the main balance dial.** *(Provisional. It was 70% until 31 December 2026.)*

### Working out a day

1. Take each player's level: 0 to 1 below goal (rounded down to the nearest tenth), 1 at goal, 2 for the extra mile.
2. Keep three quarters of it for anyone who stopped.
3. Add everyone up and multiply by the value of one goal.
4. Round to the nearest 10 km, with fives going up. This is the distance "covered" in the Headline.
5. Take off sabotage, rounding the loss down to the nearest 10 km. Add the rest to the journey.

**Example, six players.** Ana goes the extra mile and keeps going (2). Ben, Cat and Dev reach their goals and keep going (3). Eve gets halfway (0.5). Finn is the mole, reaches his goal and stops (0.75).
Total 6.25 × 80 = **500 km covered**. Finn's sabotage destroys three quarters, which is 375 km, rounded down to 370. **The group moves 130 km.**

**Changed on 31 December 2026:** stopping used to keep half of your distance, and a sabotage used to destroy half of the day. A game keeps the rules it started with, so one that was already going then still has half and half, and its Rome is 1,680 km away.

### Bots and movement

**In five-day solo, bots walk at a steady pace, so you make the difference.** They reach their goal almost every day and go the extra mile about one day in six. *(Provisional)*

**In mixed games, bots vary from day to day like people do.** If they were steady, any shortfall would point straight at a human who had moved less. Two people still make a big difference this way: moving 30% more instead of 30% less changes their chances by about 19 points.

*These figures are from before 31 December 2026, with Rome at 70% and half and half.* I compared five ways to make one person matter next to five bots in solo. The table shows how much the human's chance of winning changes between moving 30% less and 30% more.

| Model | You're innocent | You're the mole | Verdict |
|---|---|---|---|
| Bots vary like people | +9 points | +24 | Too weak for innocents |
| Bots copy your pace | +19 | **0** | Walking does nothing for the mole |
| Your distance counts double | +16 | +12 | Works, but it's an extra rule |
| Your distance counts triple | +20 | +8 | Uneven |
| **Steady bots** | **+16** | **+16** | **Chosen for solo: even, and nothing to learn** |

If playtests say your walking still feels small in solo, counting it double is the next thing to try. Combining both was strong for innocents (+24) but weak for the mole (+6).

## 4. Your turn

Choose one, at any time of day. It counts if you reach your goal by the Headline, and you can change it privately until then.

| | Goal | Extra mile |
|---|---|---|
| **Keep going** | Your full distance counts | Double distance |
| **Stop to spy** | Three quarters of your distance. Spy on one player | Three quarters of double distance. Spy on two different players |
| **Stop and sabotage** (mole only) | Destroy three quarters of the day | Destroy the whole day |

- **Spying on someone** is pretend. It tells you, and only you, whether that player stopped too. You learn at the Headline.
- **Anyone spied on** is told "Someone spied on you today", with no name and no number.
- **The mole does it too.** The mole picks someone to spy on like anybody else and gets a true answer, and is never fooled by their own False Trail. This keeps the screens identical and gives the mole something believable to say.
- **The mole can stop without sabotaging.**
- **Strength is decided at the Headline,** by how far you got that day. You can name a second person to spy on in case you make the extra mile. The first person you pick always comes first.
- **No turn, or no choice made?** You kept going, and your alibi says so.

### Planning ahead

You can choose before reaching your goal. *(Approved in Stage 1.)*

| By the Headline you reached | What happens to the plan |
|---|---|
| The extra mile | You spy on everyone you picked. A sabotage destroys the whole day |
| Your goal only | You spy on the first person you picked. A mole's sabotage goes ahead and destroys three quarters of the day, and uses one up, and a trick chosen with it works |
| Neither | **The whole plan is cancelled.** You kept going, and everyone is told "I kept going", whatever you had planned to say. So it's never a lie |

- **A cancelled plan uses nothing up:** no sabotage, no trick and no free extra mile. It doesn't count towards an errand either.
- **A free extra mile** (walking trips) is only used if you reach your goal and don't reach the extra mile by yourself.
- **A rest day** counts as reaching your goal, so the plan goes ahead.
- **A False Trail with nobody chosen** isn't used. The sabotage still happens.
- **A plan lasts one day.** It never carries over.
- **You're told privately at the Headline** how it went. *Done in full* means everything you chose happened. *Partly done* means you picked a second person but didn't reach the extra mile, so you only spied on the first. A sabotage works at whatever strength you reached, and the panel says which. *Cancelled* means you missed your goal. It also says why, and what you still have. *No sabotage* is only for a mole who reached their goal and chose a sabotage, but kept going. It says "You kept going, so the sabotage didn't happen and wasn't used up." The same goes for a trick chosen with it. If they missed their goal as well, the plan is *Cancelled* as usual. The panel is there for everyone, every night of a walking trip. Quick games have no goals to miss, so they leave this out, except for *No sabotage*.

### Your alibi

With your turn you tell the group "I kept going" or "I stopped". If you change your turn, the app asks for your alibi again, so nobody lies by accident. Choosing a sabotage never changes Keep going or the alibi, because someone nearby could notice. The mole's panel says "This only works if you stop." If the mole keeps going anyway, there is no sabotage, and neither the sabotage nor a trick chosen with it is used up. The mole is told so privately at the Headline. Alibis appear together at the Headline. A **lie** is an alibi that doesn't match what you did.

## 5. The mole's bag

| Item | Uses | Effect |
|---|---|---|
| **Sabotage** | 3 | Destroys three quarters of the day's distance, rounded down to the nearest 10 km, or all of it with the extra mile. Earlier days are safe |
| **False Trail** | 1 | Anyone spying on a chosen player today sees them stop |
| **Cover Story** | 1 | Anyone spying on the mole today sees them keep going |

- At most one sabotage a day.
- A trick can only be used with a sabotage, and only one trick at a time.
- Everyone knows what is in the bag. Nobody is told when a trick was used until the reveal.
- The Headline always says when there was a sabotage, and how many players could have done it: everyone who stopped.

## 6. The Headline

> *140 km closer today. 880 km left to Rome. 400 of 540 km lost. Two of you stopped. One of you is lying. The mole blew up the bridge.*

Order: distance, how many stopped, how many lied, sabotage, then the alibis. Then, privately, what you saw if you spied on someone, and what it means.

**What a careful player can work out**

- A sabotage means the mole stopped today.
- No sabotage suggests the people who stopped are innocent, but doesn't prove it.
- Someone caught lying isn't always the mole. They may have had an errand.
- What you saw could be a False Trail or a Cover Story. Each works on one day only.

### Sole Suspect

Optional. After the Headline, privately pick who you suspect. The next morning everyone sees who suspects whom: the picks turn over one at a time at a round table, and then each player shows how many suspect them. With friends, a trip can turn the names off, and then everyone sees only how many. If you skip a night, your last pick stands, and the table says it's from last night. *(Names decided on 1 January 2027.)*

## 7. Secret errands

- Everyone, mole included, gets one errand right after the first Headline, before the first Sole Suspect. No two players get the same one.
- It must be finished by the day 4 Headline.
- **Reward in a walking trip:** one free extra mile, to use on a later day when you've reached your goal.
- **Reward in a quick game** *(decided on 30 December 2026)*: your next Fast day uses 1 sole instead of 2. It's used by itself, once, and works with exactly 1 sole left. Bots get the same.
- **You can always see how it's going,** behind a cover: how far along it is, and "This can't be finished now" as soon as that's certain. Outside the cover everyone sees the same number of days left.
- Failing costs nothing. A reward nobody uses is simply lost.
- The app checks every errand itself, at the Headline or when picks are counted in the morning.

Starting set *(Provisional)*:

1. Stop to spy, and say you kept going.
2. Keep going, and say you stopped.
3. Be the top suspect after one night. A tie counts.
4. Suspect a different player on each of the first three nights.
5. Spy on the same person twice.
6. Suspect the same person as at least two others.
7. Have someone spy on you on a day you kept going.
8. Go the extra mile on a day you stop to spy. In a quick game: stop to spy on a Fast day.

Others see who suspects whom, so they can sometimes notice errands 4 and 6. The errands still work, but are less secret.

About half should give people a reason to lie or look guilty. That is what stops a perfectly honest group from winning every time.

## 8. Table Talk

Friends already have a group chat, but bots can't read WhatsApp. Solo and mixed games need somewhere to talk.

Table Talk is a feed of ready-made statements. You tap them; you don't type.

- **Claim:** "I spied on Pip today. Pip stopped too." It can be about any day so far: "I spied on Pip on day 2."
- **Ask:** one of two questions, depending on what they told everyone that day. If they said they kept going: "Magda, did you really keep going today?" If they said they stopped: "Magda, who did you spy on today?"
- **Accuse:** "I think it's Otto."
- **Defend:** "I trust Bramble."
- **Answer:** the choices depend on what was said to you. See below.

Why not free text: bots can understand every statement, nobody has to moderate messages, and it works in any language later. Claims made here are remembered. In the reveal, a claim is stamped **LIE** if it differs from what the speaker did or saw, and **FOOLED** if a trick took them in.

**Walking trips:** each player can make up to three statements from one Headline to the next, bots included, so nobody faces a wall of messages. Answering is free. *(Provisional)*

All-human groups can ignore it and use their own chat.

### In a quick game

*Decided on 30 December 2026.*

Table Talk comes right after the Headline, before Sole Suspect, so what you hear can change your pick. On the last night it comes before the votes.

- **You can say one thing a night, and up to three on the last night.** Nothing carries over. So can each bot.
- **At most three lines from the bots before you speak.** On the last night there are five instead: each bot names a suspect.
- **At most two lines in reply** to anything you say.
- **At most one line a night is to you.** It comes last, with your answers under it. On the last night several bots may name you, and the last of them is the one you can answer.
- **Answers are free,** and you don't have to give one. Nobody holds silence against you.
- **Nothing can be unsaid,** and closing the app changes nothing.

| They say to you | You can answer |
|---|---|
| "I spied on you. You stopped too", but you said you kept going | "That's not true." "I stopped. It was my errand." *(days 2 to 4)* "It was a False Trail." *(only if there was a sabotage that day)* |
| "I spied on you. You kept going", but you said you stopped | "That's not true." "I kept going. It was my errand." *(days 2 to 4)* |
| "I think it's you" | "Not me." "I think it's you." |
| "Did you really keep going?" | "Yes, I kept going." "I stopped. It was my errand." *(days 2 to 4)* "Why do you ask?" |
| "Who did you spy on?" | "I spied on…" "I'd rather not say." |

The answers are the same whatever your role is and whatever you really did. Any of them can be a lie. Bots answer in the same way.

**"I believe you" is meant:** that bot really suspects you less from then on. "I don't believe you" means your answer changed nothing.

### Reactions

Players can react to any alibi or Table Talk statement with their shoe's face.

| Reaction | Says |
|---|---|
| Shocked | "What?!" |
| Suspicious | "Hmm." |
| Laughing | "Nice try." |
| Nervous | "Why are you looking at me?" |
| Smug | "I knew it." |
| Innocent | "Who, me?" |

- **One reaction per message,** which you can change. Reacting is free and doesn't use up a statement.
- **Everyone sees who reacted.** Reactions never send a notification.
- **Each character has its own version.** Pip's nervous face is panic. Duchess barely raises an eyebrow.
- **Reactions aren't evidence.** Bots react from personality and what they already suspect, never from hidden facts, and they ignore other players' reactions when working out who the mole is. Otherwise people would game the bots with faces.
- **They're never stamped as lies.** Pulling an innocent face while guilty is half the fun.

The set of six is provisional. How they look belongs to the visual design phase.

Against bots, only the bots pull faces for now. Your own reactions come with friends, in Milestone 6. *(Decided on 30 December 2026.)*

## 9. The final day and the Verdict

Day 5 ends an hour early, to leave time for the vote. With a 9pm Headline:

| Time | What happens |
|---|---|
| 8pm | Movement and turns lock. The Last Headline appears |
| 8pm to 9pm | Argue and vote |
| 9pm | The last stretch, the unmasking and the replay. Watch it later if you're busy |

1. **Last Headline:** alibis, **how many** stopped, how many lied, whether there was a sabotage, and your private sightings. It leaves out the **distance**, and the map is hidden by fog.
2. **Verdict:** everyone votes for who they think the mole is, mole included. You can't vote for yourself. If you play alone and you're innocent, only your vote counts.
3. **Last stretch:** the travellers run the final part of the map. They make it, or they don't.
4. **Unmasking.**
5. **The replay:** each day again. It says how much was lost, who blew up the bridge, which trick they used and whom it fooled, who spied on whom, who lied, and at the end who voted for whom. If only your vote counted, it shows only yours.

**Playing alone and innocent, your vote decides.** *(Decided on 1 January 2027.)* Name the mole and you win, even if you don't reach Rome. The bots' votes aren't counted or shown. Their Sole Suspects on nights 1 to 4, and the totals, stay as they are. A game that was already running keeps the rule it started with.

**In every other game, the mole is named only if they get more votes than anyone else.** That's every game with friends, and playing alone as the mole. A tie names nobody. If you miss the vote, your last Sole Suspect counts as your vote. If you never picked one, you have no vote.

| | Mole named | Mole not named |
|---|---|---|
| **Reached Rome** | Perfect win for the group | Group wins, but never learned who until the end |
| **Fell short** | Group wins | **Mole wins** |

**Reaching Rome is permanent.** Once the group arrives at a Headline, nothing can undo it: not sabotage, not a returning player. The game carries on to the Verdict, because a perfect win still needs the mole's name. This should be rare.

## 10. Who can see what

| Information | You | Other players | At the reveal |
|---|---|---|---|
| Your role | Yes | No | Yes |
| Your step count | Only on your phone | Never | Never |
| Whether you reached your goal | Yes | Never | Never stated. Stopping does imply it |
| Keep going or stop | Yes | Only someone who spies on you | Yes |
| Your alibi | Yes | Yes, at the Headline | Yes |
| Whom you spied on, and what you saw | Yes | Only if you say so | Yes |
| Being spied on | "Someone spied on you" | No | Yes |
| Your errand, how far along it is, and whether you have its reward | Yes | No | Yes |
| Your Sole Suspect | Yes | **Yes, the next morning** (only totals, if a trip turns names off) | Yes |
| That you opted out of being the mole | Yes | Never | Never |
| Mole's tricks used | Mole only | No | Yes |
| That a player is a bot or on autopilot | Yes | **Yes, always** | Yes |

During the day the map moves forward without showing numbers, and updates only a few times, so nobody can tell who just went for a walk. It shows movement only. Stopping and sabotage are taken off at the Headline.

**Turn screens look the same for everyone.** Each has a panel you hold to open. Inside are the player's role and four rows: nothing, a sabotage, a sabotage with a False Trail, and a sabotage with a Cover Story. The rows open with a tap for everyone, one at a time. The mole picks one to use it, and for a False Trail picks whom to frame.

**An innocent's panel never reacts to the game.** It shows the same four rows with the fixed rules ("3 uses", "1 use"), and is identical on every day of every trip. Opening a row only shows what it does. It never shows how many are left, and nothing in it is ever switched off, hidden or restyled. Only the mole sees what is left.

**On a Slow day the mole can't sabotage.** The panel says "You can't sabotage on a Slow day.", inside the cover. A sabotage chosen before picking Slow is dropped, and has to be chosen again if the pace changes back.

**Anything that gives away your turn is covered,** on every screen: your set turn, what you saw (in Your notes, on every page that has it), your errand, and in a walking trip your free extra mile. In a quick game nobody else is playing, so the day's page shows the errand's reward openly.

**A hint says who can't be the mole,** on Sole Suspect and the Verdict. It uses only the Headlines' numbers and what everyone said, so it's the same for every role and no trick can change it. It never names the last player left. *(Decided on 31 December 2026.)*

**Your notes adds what only you know:** your own days and what you saw. It works out what is certain even if a trick was used, says why, and never names the last player left. It's behind the green cover. The mole's own notes have only what everybody can work out. *(Decided on 31 December 2026.)* It names whoever you saw stop on a day with a sabotage while they said they kept going, and a day you saw them keep going never clears them. It says that someone looks the most suspicious only when others are ruled out for certain. It also keeps who suspected whom on every night, which everybody saw at the round table. *(Decided on 1 January 2027.)*

**An innocent has nothing to choose there.** *(Decided on 30 December 2026.)* Their four rows only explain, under "What the mole can do". An earlier version let them guess the mole's move, but the guess had no effect and nobody else saw it.

**A missed goal stays private, always.** Only the player sees it, and only on their own phone.

- The turn screen says the same thing to everyone, whether or not they've reached their goal: "It counts once you reach your goal. If you don't, there's no time to stop, and that's what everyone is told."
- After the Headline, your result shows only inside the covered panel, never on the main screen.
- Your progress towards today's goal starts hidden on the main screen. You tap Show to see it, and it hides again when you leave the app.
- Notifications, shared cards, bots, Table Talk and the pictures never mention or hint at it.
- **The replay leaves out cancelled plans.** It shows that player as having kept going, like anybody else who kept going.
- The Headline never says how far the group *could* have gone, or that somebody fell short.

**Screenshots prove nothing.** Shared cards show what you *claim*, and the app will make one for any claim. Turns can be changed until the Headline, so watching someone choose proves nothing either.

## 11. Bots

### The golden rule

**A bot knows only what a person in the same seat would know.** Its own role, its own turns, what it saw, the Headlines, and what people said. Never anyone else's role, choice or movement.

This can be tested: change the hidden facts, keep what the bot can see the same, and the bot must behave the same.

### How a bot thinks

1. **Remember.** It keeps its own notes: alibis, claims, Headlines, what it saw, who accused it.
2. **Suspect.** Every player has a suspicion level, moved by the evidence below.
3. **Decide.** Keep going or stop to spy, whom to spy on, what to say.
4. **Slip up.** It sometimes misremembers a day, trusts a friend too long or clings to a hunch.

| Evidence | Effect on suspicion |
|---|---|
| I saw them stop on a sabotage day | Up a lot |
| I saw them stop and they said they kept going | Up a lot |
| I saw them keep going on a sabotage day | Down a lot |
| Someone I trust says one of these | Same direction, but weaker |
| They admitted stopping on a sabotage day | Up a little |
| They admitted stopping on a quiet day | Down a little |
| They changed their story | Up |
| They accused me and I'm innocent | Up a little |
| Everyone else suspects them | Up a little |

**No bot blames a player the Headlines prove innocent.** *(30 December 2026.)* On a sabotage day the mole stopped. The two counts and the alibis say how many of those who said "I kept going" really stopped, and how many of those who said "I stopped" really did. If the answer for either group is none, everyone in it is innocent. Bots never pick, accuse or vote for them. The mole goes by the same rule, so it can't give itself away.

Bots know that a False Trail or Cover Story may be in play, so no single sighting makes them certain. They vote for whoever they suspect most.

**Innocent bots sometimes say something untrue about what they saw.** *(Decided on 30 December 2026.)* Otherwise one caught lie would name the mole. What the mole says follows the same habits, a little more often.

**Nothing a bot says shows that its own story was a lie,** unless it admits it. *(30 December 2026.)* What it says aloud goes by the story it told, so it answers a true and a made-up story the same way, and blames people as if its story were true. Its Sole Suspect goes by what it told everyone, because everyone sees it. Its vote uses everything it knows. Asked whom she spied on, Magda always says she'd rather not say.

**As the mole,** a bot picks a loose plan at the start (strike early, spread out, wait, or react to the race) and adapts. It saves its Cover Story for when it feels suspected and aims its False Trail at someone people already doubt. It never knows if it was seen, only that someone spied on it.

### A starting cast

*Every player is a shoe with a face, and people can pick any of the eight. The eight and their personalities were approved on 29 December 2026. None of them is a mole: the mole hides inside whichever shoe it was given.*

| Working name | Personality | In play |
|---|---|---|
| **Bramble**, work boot | Stubborn, loyal, holds grudges | Picks a suspect early and clings on |
| **Pip**, wellington | Nervous, over-explains | Sounds guilty even when innocent |
| **Otto**, sandal | Friendly, trusting | Defends people, slow to accuse |
| **Magda**, ankle boot | Loves gossip | Repeats what others said. Never gets her own sighting wrong |
| **Rufus**, sneaker | Painfully honest and tired of the joke about sneaking | Tells the truth, notices contradictions |
| **Juno**, roller skate | Impulsive | Stops often, changes her mind |
| **Stan**, clog | Patient, dry | Goes the extra mile more than most, says little, votes well |
| **Duchess**, fluffy mule | Aloof | Avoids questions, hard to read |

- **No bot shares your name.** If you're called Otto, the bot Otto isn't in the game.
- **Personality must never give away the role.** Pip is nervous in every game. A bot's habits may shift slightly as the mole, but never reliably.
- **They remember you between games:** "Last time you framed me in Lyon." It only flavours what they say. It never changes whom a bot suspects, or who is the mole. *(Changed on 30 December 2026.)*
- **They speak in written lines** chosen to fit the situation, with recent lines avoided. No AI service is needed. AI-written dialogue is a later option.
- **Pace:** in five-day games bots talk at scattered, believable times and never reply instantly.

## 12. The three ways to play

### Solo, accelerated (about 10 to 15 minutes)

The same rules, with each day lasting about two to three minutes.

**Movement becomes soles.** You have **7 soles for five days**, and going faster wears out more of them. *(Provisional)* So does each bot, and it spends all 7, spread to suit its personality. Soles were called energy until 31 December 2026, and still are in the code and in saved games. The steady-pace rule doesn't apply here.

| Pace | Soles | Counts as |
|---|---|---|
| Slow | 0 | Half a goal, no turn |
| Steady | 1 | Goal |
| Fast | 2 | Extra mile |

**Walking trips will use the same names from Milestone 5** *(decided on 30 December 2026)*, with the steps you need in place of the soles.

The choice needs a cost, or everyone would go Fast every day. There is no rest day in this format. A finished errand makes your next Fast day use 1 sole instead of 2.

**The cost is always visible before you commit.**

- **Seven soles** show what's left, with the days still to come beside it.
- **Each pace shows how many soles it uses, how far it moves the group as a bar in proportion, and whether you can spy.** The distances in km are on *Keep going* and *Stop to spy*, because you add less if you spy. The seven soles show what the pace leaves.
- **No pace is chosen for you,** and the day asks one question at a time.
- **A plain warning** appears if a slower pace would leave more turns later: *"After this, only 1 more day of spying."*
- **If you're the mole,** *Your role* says so, inside its cover: *"You can't sabotage on a Slow day."* The page itself adds nothing.
- **It never blocks you.** Spending everything early is a real strategy.
- **Nothing is carried over.** If you have more soles than you can use and could go faster, it says so: *"Soles to spare. You can go Fast."*
- You can change your pace until you end the day.

You need 1 sole for every turn, so your later turns can't be more than the soles you have left:

| Your start | Soles left | What's left |
|---|---|---|
| Steady, Steady | 5 for 3 days | A turn every day, and up to two Fast days |
| Fast, Steady | 4 for 3 days | A turn every day, and up to one Fast day |
| Fast, Fast | 3 for 3 days | A turn every day, but no Fast day unless you skip a turn |
| Three Fast days | 1 for 2 days | **One turn at most** |
| Slow, Slow | 7 for 3 days | A Fast day every day, and 1 sole wasted |

A mole who wants three full-strength sabotages needs 6 of the 7. It's possible, but it leaves almost nothing for blending in.

**First game:** the tutorial. You're innocent. After that, play either role.

#### The first game's script

*Approved on 1 January 2027.* The rules, numbers and 7 soles are those of any quick game, and your vote decides. Your choices are real from day 1, also whether you tell the truth, and the distances are worked out from them. The pages are those of any quick game, with guides that show what to tap. These things are different:

- **The bots follow a script.** They never spy on you, and react to you only in what they answer at Table Talk.
- **The five parts are dealt to the five bots by chance,** so the mole can be any of them, and playing it again isn't spoiled.
- **Your errand is always "Spy on the same person twice",** with its usual reward. The bots get others, which change nothing they do.
- **Each bot's Sole Suspect is written down,** and the round table shows it the next morning. Nobody suspects you, and the mole isn't the top choice every night.
- **There are no tricks.** The mole has only sabotages, so what you see is always true.
- **The bots' first lines at Table Talk are written down,** and what they say they saw is what the script made happen. Their answers to you follow the ordinary rules, except that no bot gets wrong what it saw.

| Part | Day 1 | Day 2 | Day 3 | Day 4 | Day 5 |
|---|---|---|---|---|---|
| **Mole** | Fast, keeps going | Steady, keeps going | Steady, spies on C, **says they kept going** | Fast, spies on B, says so, **sabotage** | Steady, spies on A, **says they kept going**, **sabotage** |
| **A** | Steady, keeps going | Steady, spies on D, says so | Steady, keeps going | Fast, keeps going | Fast, keeps going |
| **B** | Steady, keeps going | Steady, keeps going | Steady, spies on A, says so | Fast, keeps going | Fast, keeps going |
| **C** | Steady, keeps going | Steady, keeps going | Steady, keeps going | Fast, spies on A, says so | Fast, keeps going |
| **D** | Steady, keeps going | Steady, keeps going | Steady, keeps going | Fast, keeps going | Fast, keeps going |
| **Together** | 480 km | 380 km | 360 km | 720 km | 700 km |

What the bots open Table Talk with:

| Day | Who says what |
|---|---|
| 1 | A accuses B. C accuses D. The mole trusts C. |
| 2 | A: "D kept going." |
| 3 | B: "A kept going." |
| 4 | C: "A kept going." The mole: "B kept going." |
| 5 | The mole accuses C. C accuses the mole. |

Anyone who keeps going says so. Each bot uses exactly 7 soles.

Each bot's Sole Suspect, where A to D are the four innocent bots:

| Night | Mole | A | B | C | D |
|---|---|---|---|---|---|
| 1 | A | B | C | D | Mole |
| 2 | A | C | A | A | B |
| 3 | B | B | A | Mole | B |
| 4 | C | Mole | C | Mole | C |

**How you find the mole.** On day 4 two bots say they stopped, the mole and C, and the numbers clear the other three. On day 5 only the mole stops, so spying on either of the two settles it. Spying on the mole on day 3 catches them lying, which is a hint and not proof.

**Checked:** every way to play was tried, 60 million of them for each of the five bots as the mole. The mole is never ruled out, and at most two players are left at the Verdict. You end from 270 km short of Rome to 100 km past it, errand reward and all, so both ways to win are real.

### Solo, five days

The full game with real movement. If you don't open it for two days it **pauses** and waits, because nobody else is waiting for you. The only other thing that pauses it is choosing to join someone else's trip.

### One walking trip at a time

*(Approved for the first version.)* Quick games are always available as well.

| You're on | You accept another trip | What happens |
|---|---|---|
| A solo trip | It leaves later | Your solo trip pauses **when the new one leaves**, not before. Opening or closing an invitation changes nothing |
| A trip with friends | It leaves after yours ends | No clash. You're simply in both |
| A trip with friends | It leaves while yours is still going | You're told you'll leave the first trip when the second one starts. Your character there goes on autopilot |

**Going back to the first trip** is possible until it ends. You leave the second trip, where your character goes on autopilot instead, and take over the first again at once with the same role. Finished days don't change. Once a trip has ended, only its replay is left.

Resuming a paused solo trip while you're in a friends' trip works the same way: you leave that trip, after a clear question.

Movement counts for a trip only while you're in it. On the day you switch, only what you walk afterwards counts for the new one, so nothing is counted twice, even when the two Headlines are at different times.

### With friends, and mixed

- Everyone joins by link. The host can fill empty places with bots.
- Bots are always clearly marked as bots.
- People and bots can both be the mole. With two people and four bots, the mole is a person one time in three.
- Two people sharing a sofa can swap secrets that bots never hear. That's an advantage we accept, and part of the fun.

## 13. When someone stops playing

*This whole section is provisional.*

**After two days in a row without opening the app, your character goes on autopilot.** Missing your goal never triggers it. Others see "Tom is on autopilot", but never your role.

| Autopilot will | Autopilot won't |
|---|---|
| Keep going with the group, if innocent | Walk any distance |
| Use one remaining sabotage each day, if the mole. Always three quarters of the day, never all of it, with no goal needed | Use tricks, talk, react, accuse or vote, even by an earlier Sole Suspect |
| Always say "I kept going", which counts as a lie if it isn't true | Give itself away: anyone spying on it learns only "on autopilot" |

An autopilot character adds nothing to the round table: the pick it made before it left isn't shown there.

### Making up the distance

**Rome comes closer one finished day at a time.** Nothing is adjusted in advance.

| Players | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|
| Rome comes closer by, for each day | 80 km | 70 km | 60 km | 50 km | 40 km |

1. When autopilot begins, the group gets this for each of the two missed days.
2. After that, it's added at each Headline while the character is still on autopilot.
3. **Come back before a Headline** and that day is an ordinary one again, with no adjustment.
4. **Rome never moves further away.** Days already adjusted stay adjusted.
5. **Sabotage only touches distance walked,** never an adjustment. Autopilot takes its first turn the day after it begins.

So a returning player can't undo an arrival, and nobody needs to recalculate the whole journey. On day 5 the adjustment is part of the last stretch.

**Worked example.** Six players, no spying or sabotage, everyone reaching their goal. Tom is innocent, disappears after day 1 and comes back on day 5.

| Day | Tom | Walked | Adjustment | Left to Rome |
|---|---|---|---|---|
| 1 | Plays | 480 | 0 | 1,320 |
| 2 | Missing | 400 | 0 | 920 |
| 3 | Missing. Autopilot begins at the Headline | 400 | 120, for days 2 and 3 | 400 |
| 4 | On autopilot | 400 | 60 | **0. Rome reached** |
| 5 | Back | 480 | 0 | **Still reached** |

### Other cases

- **You come back:** you take over at once, and the app tells you privately what autopilot did, including any sabotages it used.
- **The mole never turns up:** if a human mole hasn't opened the game by the first Headline, the role moves to another eligible player who has. If there isn't one, autopilot plays the mole from then on.
- **The host leaves:** the next person who joined becomes host.
- **Leaving on purpose or deleting an account** starts autopilot at once, and adjustments begin with that day.
- **Nearly empty:** if every person has gone, the game ends quietly.

**What the tests say.** *(Measured before 31 December 2026, with Rome at 70% and half and half.)* Losing an innocent player lowers the group's chances by about 6 to 10 points. Losing the mole raises them by about 12 to 17, because the mole misses two days before autopilot steps in. That is still too kind to the group. If it happens often in real games, start autopilot after one missed day instead, which roughly halves the effect when the mole leaves late, but barely helps when they leave early.

**A clue to watch for in playtesting.** An autopilot mole sabotages every day until the uses run out. So if a player is on autopilot, sabotages remain and a day passes without one, that player can't be the mole. Simply being absent clears them. Things to try if players notice and it spoils games:

- let an autopilot mole skip some days at random, at the cost of a weaker mole
- leave it, and treat it as a fair deduction

This doesn't hold anything up.

## 14. Complete example games

I checked the arithmetic in all three against the rules above. *(Worked out again on 31 December 2026, for the rules changed that day. In Games 2 and 3 a few more people go the extra mile, so that both still end within 10 km of Rome.)* All have six players, so one goal is worth 80 km. Every action, alibi, target, trick, reward and vote is listed in [the test data](#16-test-data) at the end, so each game can be replayed exactly.

### Game 1: accelerated solo. You are the mole

*Against Bramble, Pip, Otto, Juno and Magda.*

| Day | Your move | Headline | To Rome |
|---|---|---|---|
| 1 | Steady. Keep going and look innocent | 600 km. One stopped. Nobody lied | 1,200 |
| 2 | **Fast. Sabotage.** Say you kept going | 580 km. Two stopped. One lied. **All 580 lost** | 1,200 |
| 3 | Steady. Keep going | 640 km. One stopped. One lied. No sabotage | 560 |
| 4 | **Fast. Sabotage, with a False Trail on Pip** | 660 km. Two stopped. One lied. **All 660 lost** | 560 |
| 5 | Steady. Last sabotage, behind your Cover Story | Two stopped. One lied. Sabotage | hidden |

On day 3 the liar was Pip, doing an errand and sweating about it. On day 4 Bramble spied on Pip, "saw" Pip stop, and never let it go. On day 5 Otto spied on both you and Pip. Both seemed to keep going, and Otto said so. Bramble ignored it, because Bramble always does.

**Verdict:** you're the mole, so the most votes decide. Pip gets four. **Last stretch:** 390 km short. **You win.**

Pip, next game: "I'm not sitting next to you."

### Game 2: Lena, Sam and four bots, five days. Magda is the mole

| Day | What really happened | Headline | To Rome |
|---|---|---|---|
| 1 | Sam, Bramble, Pip and Magda go the extra mile. Otto spies on Lena | 780 km. One stopped. Nobody lied | 1,020 |
| 2 | Lena's errand: stop and lie. She goes the extra mile and spies on Magda and Pip. **Magda stopped.** Magda sabotages | 580 km. Two stopped. **Two lied.** 430 lost | 870 |
| 3 | Busy day: Lena gets 60% of the way. Sam spies on Lena and says so | 590 km. One stopped. Nobody lied | 280 |
| 4 | Sam goes the extra mile. Magda sabotages with a False Trail on Pip. Bramble falls for it | 520 km. Two stopped. One lied. 390 lost | 150 |
| 5 | Lena spends her errand reward. Magda sabotages behind her Cover Story | One stopped. One lied. Sabotage | hidden |

Lena has a problem. She knows about Magda but lied to Sam about where she was. At 7pm on day 5, an hour before turns lock, Sam is short of the extra mile and goes round the block twice. When he comes back, she confesses.

**Verdict:** Lena, Sam and Otto vote for Magda. Pip gets two votes and Bramble one. **Magda is named.**
**Last stretch:** they needed 150 km and made 160. **A perfect win, by 10 km.** Without Sam's walk they would have been 10 km short.

### Game 3: six friends, five days. Tom is the mole

| Day | What really happened | Headline | To Rome |
|---|---|---|---|
| 1 | Maya, Priya, Gus and Elif go the extra mile. Jonah spies on Gus and says so | 780 km. One stopped. Nobody lied | 1,020 |
| 2 | Priya goes the extra mile and spies on Gus and Maya. Tom sabotages | 540 km. Two stopped. One lied. 400 lost | 880 |
| 3 | Gus's errand is to lie. Maya spies on Tom, who kept going | 680 km. Two stopped. One lied. No sabotage | 200 |
| 4 | Tom goes the extra mile, wipes out the day and lays a False Trail on Elif. Jonah falls for it | 580 km. Two stopped. One lied. **All 580 lost** | 200 |
| 5 | Gus uses his reward to spy on Elif and Tom. Tom sabotages behind his Cover Story | Two stopped. One lied. Sabotage | hidden |

**Verdict:** three votes for Elif, three for Tom. **A tie names nobody.**
**Last stretch:** they needed 200 km and made 190. **10 km short. Tom wins.**

The replay ends: "One more extra mile on day 1 would have reached Rome."

## 15. Balance: what we think and what we must test

**Everything in this section is provisional.** These figures come from a throwaway calculator, not real players. Use them to compare rules. Gaps of 3 or 4 points are noise.

### With today's rules

*Decided on 31 December 2026, for quick games: stopping keeps three quarters of your distance, a sabotage destroys three quarters of the day, and Rome is 1,800 km away.* The aim is that a careful innocent player's group wins about half of its games, whether or not they spy. Before, that group won 57 to 68% of the time, and spying made it worse.

Measured on the finished rules, not the calculator: 1,500 quick games for each row, six players, you're innocent. You never go Slow, always tell the truth about stopping, weigh up everything you know, and vote for whoever is most likely to be the mole. Nobody uses Table Talk. Give or take about 3 points.

| You | Group wins | Rome reached | Mole named |
|---|---|---|---|
| Never spy | 54% | 21% | 39% |
| Spy on about half the days | 50% | 19% | 37% |
| Spy every day | 50% | 17% | 40% |

**With Table Talk,** where you say what you saw on sabotage days, the group wins 59%, 57% and 51%.

**Since 1 January 2027 your vote decides** when you play alone and innocent, and no number changed with it. Measured again on that rule: 12,000 quick games for each row, without Table Talk. Give or take about 1 point.

| You | Group wins | Rome reached | Mole named | Group won when the most votes decided |
|---|---|---|---|---|
| Guess | 35% | 19% | 21% | 47% |
| Go by what you saw | 60% | 19% | 48% | 48% |
| Weigh up everything | 65% | 19% | 54% | 49% |

So playing well now matters, and careful play wins more than the half we aimed for. With Table Talk the three are 35%, 60% and 64%. Whether to change a number is still open.

**Table Talk has had its screens since 1 January 2027,** and no number changed. Measured again with `node packages/engine/odds.mjs 12000`, whose player goes by what the Headlines and the talk make likely and never stops unless the row says so:

| You | Group wins without talk | With talk |
|---|---|---|
| Say nothing | 58% | 60% |
| Say what you saw, spying every day | 56% (saying nothing) | 57% |
| Accuse at random | 36% | 36% |
| Play the mole and say nothing (group wins) | 51% | 50% |

**Walking trips have the same three rules, but weren't measured.** Do that before Milestone 5.

### With the rules until 31 December 2026

Everything from here to "Things to watch" was measured with the old rules: stopping kept half, a sabotage destroyed half, and Rome was 1,680 km away, which is 70%. "Approved" means approved then.

| Six friends, at the approved starting settings | Result |
|---|---|
| Group wins | about 70% |
| Reaches Rome | about 37% |
| Names the mole | about 51% |
| Mole wins | about 30% |

**Each way of playing is balanced on its own.** They share the rules, but the Rome distance and bot behaviour can be set separately for each.

| Way of playing | Starting point | Group wins | Rome reached |
|---|---|---|---|
| Accelerated solo, you're innocent | 7 soles, Rome at 70% | about 63% | about 25% |
| Five-day solo, you're innocent | Steady bots, Rome at 70% | about 69% | about 30% |
| Five-day solo, you're the mole | Steady bots, Rome at 70% | about 57% | about 11% |
| Two people and four bots | Varied bots, Rome at 70% | about 69% | about 41% |
| Six friends | Rome at 70% | about 70% | about 37% |

**The 35 to 45% idea for the mole**

| Option | Mole wins | Rome reached | Catch |
|---|---|---|---|
| **Rome at 70% (approved start)** | about 30% | about 37% | The mole may feel weak |
| **Move Rome to 75% (try next)** | about 37% | about 21 to 25% | Walking wins fewer games |
| Move Rome to 80% | about 46% | about 10% | Walking hardly wins games |
| Extra-mile sabotage destroys three quarters, not all, with Rome at 78% | about 36% | about 24% | A group that never spies on anyone wins about 80% |

There is a real trade-off: **a stronger mole means a Rome that's harder to reach.** I'd start at 70% and judge by whether moles say they had fun, not by the percentage. When a person is the mole against steady bots, they already win about 41 to 44%, though the bots then reach Rome only about one game in ten. That needs checking early in solo play.

**Things to watch**

| Concern | What would worry us | First thing to try |
|---|---|---|
| Mole wins too rarely | People groan when they get the role | Rome further away than today's 75% |
| Never spying on anyone works | Groups stop spying on anyone | More errands that involve spying on someone, then a Rome further away |
| Losing a whole day feels cruel | People stop walking after it happens | Three quarters after an extra mile too, instead of all, **together with** a Rome further away |
| Autopilot feels unfair | Complaints after a dropout | Start it after one missed day |
| Autopilot clears someone | Players rule out an absent player because no sabotage happened | Let an autopilot mole skip some days at random |
| Soles run out unnoticed | People surprised to lose a turn | A clearer warning before more soles |
| Bots are predictable | Players beat them the same way each time | More plans and more mistakes, before more cleverness |
| Solo gets stale | People stop after a few games | New errands and lines first, then new characters |
| Mixed games feel uneven | Bots always blamed, or always right | Adjust how much bots trust claims |

**What the calculator can't tell us:** whether anyone laughs.

## 16. Test data

For automatic checks later. Each game lists everything that was chosen, then what the rules must produce. **The choices are given, not generated**, so these check the rules and not how clever the bots are.

**How to read it**

- **Levels:** 1 is goal, 2 is the extra mile, anything lower has no turn. In Game 1, a quick game, 1 is Steady, 2 is Fast and 0.5 is a Slow day using no soles.
- **Errand numbers** are from section 7.
- **Distances** are in km. One goal is worth 80.
- **Sole Suspects** are the picks made after each Headline.
- **Day 5's distance** is worked out as usual but only shown in the last stretch.
- Nobody opts out, uses a rest day or goes on autopilot. Section 13 has its own worked example for autopilot.
- **Finished errands:** Lena and Gus use their reward on day 5. Pip never uses his.
- **Reactions** change nothing, so they aren't listed.

#### Game 1 test data

**Movement and errands**

| Player | Levels, days 1 to 5 | Errand | Finished |
|---|---|---|---|
| You (mole) | 1, 2, 1, 2, 1 | 2 | No |
| Bramble | 1, 1, 2, 1, 2 | 4 | No |
| Pip | 1, 1, 2, 2, 1 | 1 | Day 3 |
| Otto | 2, 1, 1, 1, 2 | 5 | No |
| Juno | 2, 2, 0.5, 1, 2 | 3 | No |
| Magda | 1, 1, 2, 2, 1 | 8 | No |

**Turns.** Anyone not listed kept going and said so.

| Day | Stopped | Spies on, and what they're told | Alibi | Mole's action |
|---|---|---|---|---|
| 1 | Juno | Otto: kept going; You: kept going | I stopped | None |
| 2 | You | Otto: kept going; Juno: kept going | I kept going (**lie**) | Sabotage |
| 2 | Magda | Juno: kept going | I stopped | None |
| 3 | Pip | Bramble: kept going; Juno: kept going | I kept going (**lie**) | None |
| 4 | You | Otto: kept going; Magda: kept going | I kept going (**lie**) | Sabotage, False Trail on Pip |
| 4 | Bramble | Pip: stopped | I stopped | None |
| 5 | You | Bramble: kept going | I kept going (**lie**) | Sabotage, Cover Story |
| 5 | Otto | You: kept going; Pip: kept going | I stopped | None |

**Sole Suspects and votes**

| Player | Night 1 | Night 2 | Night 3 | Night 4 | Verdict |
|---|---|---|---|---|---|
| You | Magda | Magda | Pip | Pip | Pip |
| Bramble | Magda | Magda | Magda | Pip | Pip |
| Pip | Juno | Juno | Magda | You | You |
| Otto | Juno | Magda | Pip | Pip | Juno |
| Juno | Magda | Magda | Magda | Pip | Pip |
| Magda | Pip | You | Pip | Pip | Pip |

**Table Talk claims and their stamps**

| Said after | Claim | Stamp |
|---|---|---|
| Day 4 | Bramble: "I spied on Pip on day 4. Pip stopped too." | FOOLED |
| Day 5 | Otto: "I spied on You on day 5. You kept going." | FOOLED |
| Day 5 | Otto: "I spied on Pip on day 5. Pip kept going." | None |

**Expected results**

| Day | Covered | Stopped | Lied | Lost | Left to Rome | Told "Someone spied on you" |
|---|---|---|---|---|---|---|
| 1 | 600 | 1 | 0 | 0 | 1200 | You, Otto |
| 2 | 580 | 2 | 1 | 580 | 1200 | Otto, Juno |
| 3 | 640 | 1 | 1 | 0 | 560 | Bramble, Juno |
| 4 | 660 | 2 | 1 | 660 | 560 | Pip, Otto, Magda |
| 5 | 660 | 2 | 1 | 490 | 390 | You, Bramble, Pip |

Votes: Pip 4, You 1, Juno 1. Named: **Pip**. Journey: **390 km short**. Result: **the mole wins**.

#### Game 2 test data

**Movement and errands**

| Player | Levels, days 1 to 5 | Errand | Finished |
|---|---|---|---|
| Lena | 1, 2, 0.6, 1, 2* | 1 | Day 2 |
| Sam | 2, 1, 1, 2, 2 | 8 | No |
| Bramble | 2, 1, 2, 1, 1 | 4 | No |
| Pip | 2, 1, 1, 1, 1 | 2 | No |
| Otto | 1, 2, 2, 1, 1 | 5 | No |
| Magda (mole) | 2, 1, 1, 1, 1 | 7 | No |

\* Reached goal, then used the errand reward for the extra mile.

**Turns.** Anyone not listed kept going and said so.

| Day | Stopped | Spies on, and what they're told | Alibi | Mole's action |
|---|---|---|---|---|
| 1 | Otto | Lena: kept going | I stopped | None |
| 2 | Lena | Magda: stopped; Pip: kept going | I kept going (**lie**) | None |
| 2 | Magda | Sam: kept going | I kept going (**lie**) | Sabotage |
| 3 | Sam | Lena: kept going | I stopped | None |
| 4 | Bramble | Pip: stopped | I stopped | None |
| 4 | Magda | Otto: kept going | I kept going (**lie**) | Sabotage, False Trail on Pip |
| 5 | Magda | Lena: kept going | I kept going (**lie**) | Sabotage, Cover Story |

**Sole Suspects and votes**

| Player | Night 1 | Night 2 | Night 3 | Night 4 | Verdict |
|---|---|---|---|---|---|
| Lena | Otto | Magda | Magda | Magda | Magda |
| Sam | Pip | Pip | Pip | Pip | Magda |
| Bramble | Otto | Pip | Pip | Pip | Pip |
| Pip | Bramble | Bramble | Bramble | Bramble | Bramble |
| Otto | Pip | Pip | Pip | Pip | Magda |
| Magda | Otto | Pip | Pip | Pip | Pip |

**Table Talk claims and their stamps**

| Said after | Claim | Stamp |
|---|---|---|
| Day 3 | Sam: "I spied on Lena on day 3. Lena kept going." | None |
| Day 4 | Bramble: "I spied on Pip on day 4. Pip stopped too." | FOOLED |
| Day 5 | Lena: "I spied on Magda on day 2. Magda stopped too." | None |

**Expected results**

| Day | Covered | Stopped | Lied | Lost | Left to Rome | Told "Someone spied on you" |
|---|---|---|---|---|---|---|
| 1 | 780 | 1 | 0 | 0 | 1020 | Lena |
| 2 | 580 | 2 | 2 | 430 | 870 | Sam, Pip, Magda |
| 3 | 590 | 1 | 0 | 0 | 280 | Lena |
| 4 | 520 | 2 | 1 | 390 | 150 | Pip, Otto |
| 5 | 620 | 1 | 1 | 460 | 0 | Lena |

Votes: Magda 3, Pip 2, Bramble 1. Named: **Magda**. Journey: **Rome reached with 10 km to spare**. Result: **perfect win for the group**.

#### Game 3 test data

**Movement and errands**

| Player | Levels, days 1 to 5 | Errand | Finished |
|---|---|---|---|
| Maya | 2, 1, 1, 1, 2 | 5 | No |
| Tom (mole) | 1, 1, 2, 2, 1 | 2 | No |
| Priya | 2, 2, 1, 2, 2 | 4 | No |
| Gus | 2, 0.5, 1, 1, 2* | 1 | Day 3 |
| Elif | 2, 1, 2, 1, 2 | 3 | No |
| Jonah | 1, 2, 2, 1, 1 | 7 | No |

\* Reached goal, then used the errand reward for the extra mile.

**Turns.** Anyone not listed kept going and said so.

| Day | Stopped | Spies on, and what they're told | Alibi | Mole's action |
|---|---|---|---|---|
| 1 | Jonah | Gus: kept going | I stopped | None |
| 2 | Priya | Gus: kept going; Maya: kept going | I stopped | None |
| 2 | Tom | Maya: kept going | I kept going (**lie**) | Sabotage |
| 3 | Maya | Tom: kept going | I stopped | None |
| 3 | Gus | Elif: kept going | I kept going (**lie**) | None |
| 4 | Tom | Priya: kept going; Jonah: stopped | I kept going (**lie**) | Sabotage, False Trail on Elif |
| 4 | Jonah | Elif: stopped | I stopped | None |
| 5 | Gus | Elif: kept going; Tom: kept going | I stopped | None |
| 5 | Tom | Maya: kept going | I kept going (**lie**) | Sabotage, Cover Story |

**Sole Suspects and votes**

| Player | Night 1 | Night 2 | Night 3 | Night 4 | Verdict |
|---|---|---|---|---|---|
| Maya | Jonah | Gus | Gus | Tom | Tom |
| Tom | Priya | Priya | Priya | Elif | Elif |
| Priya | Gus | Tom | Tom | Elif | Elif |
| Gus | Jonah | Priya | Priya | Elif | Tom |
| Elif | Tom | Priya | Priya | Tom | Tom |
| Jonah | Gus | Gus | Gus | Elif | Elif |

**Table Talk claims and their stamps**

| Said after | Claim | Stamp |
|---|---|---|
| Day 3 | Maya: "I spied on Tom on day 3. Tom kept going." | None |
| Day 4 | Jonah: "I spied on Elif on day 4. Elif stopped too." | FOOLED |
| Day 5 | Gus: "I spied on Elif on day 5. Elif kept going." | None |
| Day 5 | Gus: "I spied on Tom on day 5. Tom kept going." | FOOLED |

**Expected results**

| Day | Covered | Stopped | Lied | Lost | Left to Rome | Told "Someone spied on you" |
|---|---|---|---|---|---|---|
| 1 | 780 | 1 | 0 | 0 | 1020 | Gus |
| 2 | 540 | 2 | 1 | 400 | 880 | Maya, Gus |
| 3 | 680 | 2 | 1 | 0 | 200 | Tom, Elif |
| 4 | 580 | 2 | 1 | 580 | 200 | Priya, Elif, Jonah |
| 5 | 740 | 2 | 1 | 550 | 10 | Maya, Tom, Elif |

Votes: Tom 3, Elif 3. Named: **nobody (tie)**. Journey: **10 km short**. Result: **the mole wins**.
