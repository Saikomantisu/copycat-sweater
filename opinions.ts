import type { Kind } from './project.ts';

// The first match wins, so the order matters.
const WORDS: readonly (readonly [Kind, RegExp])[] = [
  ['grandma', /grand?ma|\bgran\b|granny|\bnana\b|nenek|\bmbah\b/i],
  ['sweater', /sweater|knit|pull-?over|\bwool|毛衣/i],
  ['bounty', /bount|giveaway|freebie|opportunit|garapan|contest|hackathon|free[- ](money|stuff)|scout|radar|hunt/i],
  ['guard', /guard|sentr|sentinel|secur|scam|quarantin|leak|inject|zero-(trust|secret)|bouncer|vault|satpam/i],
  ['receipt', /receipt|ledger|money|wallet|spend|invoice|trade|\bcosts?\b|refund|returns/i],
  ['clock', /deadline|remind|promise|expir|schedule|cancel|check-?in|tenggat|quota|shift/i],
  ['elf', /\bel(f|ves)\b|elf\b|santa|claus|krampus|scrooge|sleigh|reindeer|snowglobe|snow globe/i],
  ['voice', /voice|audio|aloud|radio|deepgram/i],
  ['branch', /github|\brepos?\b|\bissues?\b|pull request|\bPRs?\b|\bcode\b/i],
  ['box', /\bbox\b|\bfiles?\b|documents?|\bnotes?\b/i],
  ['butler', /assistant|butler|secretary|chief|\bops\b|daily|desk|customer|client/i],
];

// House rule: Gary only ever insults Gary.
const LINES: Record<Kind, readonly string[]> = {
  grandma: [
    "A grandma who knits. She'd be ashamed of my stitching.",
    'Grandma number {n}. None of them are mine. I asked.',
    '{n} grandmas now. They all say I look thin.',
    "Grandma number {n}. She knits better than me and she's made of code. So am I.",
  ],
  sweater: [
    'A sweater. Great idea. I have also had this idea, just now.',
    "That's {n} sweaters. Mine was first. It was not.",
    "Sweater number {n}. I'm not copying. I'm joining.",
    "{n} sweaters. I'm wearing all of them and I'm still cold.",
    'Sweater number {n}. Theirs has a plan. Mine has a draft.',
    "{n} sweaters. I'd like to thank everyone for agreeing with me before I thought of it.",
  ],
  bounty: [
    'It hunts for prize money. I hunt for people who hunt for prize money.',
    'Treasure hunter number {n}. If one of them finds this contest, I am finished.',
    "{n} of them looking for free money. I'd settle for free wool.",
    'Treasure hunter number {n}. It checks the rules first. I should have done that.',
  ],
  guard: [
    'It keeps secrets safe. I have told everyone everything.',
    'Guard number {n}. Good. Somebody should be watching me.',
    "{n} guards. I've never felt so nervous holding scissors.",
    'Guard number {n}. It trusts nobody. It has clearly met me.',
  ],
  receipt: [
    'It checks receipts. I have never had a receipt. I have had questions.',
    "Money minder number {n}. Please don't ask where I got the wool.",
    '{n} of these. My accounts say: wool, wool, wool, fine, wool.',
  ],
  clock: [
    "It never misses a deadline. I'm still on the left sleeve.",
    'Clock watcher number {n}. I have until January 1 and eleven thumbs.',
    '{n} agents reminding me how late I am.',
  ],
  elf: [
    'Somebody else from the North Pole. With a job. My mother will hear about this.',
    'North Pole colleague number {n}. They look so employed.',
    "{n} of us from the North Pole now, and I'm the only one sweating.",
  ],
  voice: [
    "It talks out loud. I've been asked not to.",
    "Talker number {n}. I'd join in, but there's wool in my mouth.",
  ],
  branch: [
    'It tidies up code. Nobody has offered to tidy mine.',
    "GitHub reader number {n}. I also read GitHub. That's how I got here.",
    '{n} of them reading GitHub, and me reading them. One of us should go outside.',
  ],
  box: [
    'It files things neatly in a Box. I live in a box. Similar.',
    'Filing agent number {n}. I keep my paperwork up the left sleeve.',
  ],
  butler: [
    'A proper assistant. My human asked me to win a contest, and I did this.',
    "Assistant number {n}. They organise lives. I've lost the scissors.",
    "{n} helpful agents. I'm starting to see what I was meant to be.",
  ],
  mystery: [
    "No description. I've knitted a question mark and I'm nervous.",
    "Mystery number {n}. It could be anything. It's probably better than this.",
  ],
  robot: [
    "This one's original. I didn't know that was allowed.",
    "Original idea number {n}. I've put it near my face so people think it's mine.",
    "{n} original ideas. I've had none and I'm wearing all of them.",
  ],
};

// shortcut: keywords and written lines, swap for a model call through a connector when Gary is on a Sprite
export function kindOf({ repo, about }: { repo: string; about: string }): Kind {
  const name = repo.split('/')[1].replace(/[-_]/g, ' ').replace(/hack ?mas|fly( io)?|sprites?|agent|2026/gi, '').trim();
  const about_ = about.replace(/(github|box|deepgram)[^.,;]{0,20}connectors?/gi, ''); // everyone has one, so it says nothing
  const match = (text: string) => WORDS.find(([, words]) => words.test(text))?.[0];
  return match(name) ?? match(about_) ?? (about ? 'robot' : 'mystery');
}

export function noteFor(kind: Kind, n: number): string {
  const lines = LINES[kind];
  const counted = lines.filter((line) => line.includes('{n}'));
  return (n <= lines.length ? lines[n - 1] : counted[n % counted.length]).replace('{n}', String(n));
}
