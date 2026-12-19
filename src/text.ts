// All player-facing text lives here, in Danish.

export interface IntroPanel {
  caption: string;
  // Speech bubbles, by who says them.
  bubbles?: { who: 'mads' | 'kat' | 'william' | 'frederik' | 'mor' | 'far'; text: string }[];
}

export const TEXT = {
  title: 'Mads Finder Hjem',
  tagline: 'Mads er stukket af! Hjælp ham hjem til sin fødselsdag.',
  start: 'Tryk MELLEMRUM eller vælg en bane',
  startTouch: 'Tryk på en bane for at starte',
  levelNumber: (n: number) => `Bane ${n}`,
  bossNumber: 'Slutbane',
  controlsKeys: 'Gå: ← → / A D   Hop: MELLEMRUM   Gø: X   Prut: C   Snus: S   Pause: P   Lyd: M',
  controlsTouch: '◄ ► gå   ▲ hop   WUF gø (eller prut med bønner)   ? snus',
  levelNames: {
    'level-1': 'Rema 1000',
    'level-2': 'Søen',
    'level-3': 'Legepladsen',
    boss: 'Kaos-Katten',
  } as Record<string, string>,

  intro: {
    next: 'Tryk for at fortsætte ►',
    nextKeys: 'MELLEMRUM: videre   ESC: spring over',
    skip: 'Spring over »',
    start: 'Kom så, Mads! ►',
    goal: 'Hjælp Mads med at finde hjem til sin fødselsdag!',
    panels: [
      {
        caption: 'Det er dagen før Mads\' fødselsdag. Hele familien er i Rema 1000 i Solbjerg for at handle ind til festen.',
        bubbles: [
          { who: 'frederik', text: 'Husk lagkagen!' },
          { who: 'william', text: 'Og hundekiks!' },
        ],
      },
      {
        caption: 'Mads skal vente pænt ved døren. Han er en MEGET artig hund... næsten altid.',
        bubbles: [{ who: 'mads', text: 'Jeg er så artig.' }],
      },
      {
        caption: 'Men hvem lister dér forbi? Det er Kaos-Katten! Hun rækker tunge ad Mads.',
        bubbles: [
          { who: 'kat', text: 'Bæææh! Du fanger mig aldrig!' },
          { who: 'mads', text: 'WUF?!' },
        ],
      },
      {
        caption: 'Det finder Mads sig ikke i! Han spurter efter katten, ud af døren og langt, langt væk...',
        bubbles: [{ who: 'mads', text: 'WUF WUF WUF!' }],
      },
      {
        caption: 'Nu er katten væk. Og Mads aner ikke, hvor han er. Øv!',
        bubbles: [{ who: 'mads', text: 'Hvor er mit hjem?' }],
      },
    ] as IntroPanel[],
  },

  hud: {
    levelBanner: (n: number, name: string) => `Bane ${n}: ${name}`,
    bossBanner: 'Slutbane: Kaos-Katten',
    bossHint: 'Hop på katten, når hun er svimmel!',
  },

  levelComplete: 'Godt klaret, Mads!',
  // What Mads finds out on the way home, after each level.
  levelClue: {
    'level-1': 'Mads slap ud af Rema 1000! Udenfor kan han lugte søen... og den vej plejer familien at gå tur.',
    'level-2': 'Ved søen fandt Mads en pind, der lugter af William. Han er på rette spor!',
    'level-3': 'Mads kan høre William og Frederik råbe "MADS!". Men hvem sidder dér i klatrestativet? KAOS-KATTEN!',
    boss: 'Kaos-Katten løb hvæsende væk! Nu er der fri bane hjem til fødselsdagen.',
  } as Record<string, string>,
  starsHint: 'Find alle 3 gaver for at få 3 stjerner',
  kiks: 'Kiks',
  gaver: 'Gaver',
  continueGame: 'Videre ►',
  goHome: 'Løb hjem! ►',
  paused: 'Pause',
  resume: 'Fortsæt',
  quit: 'Til menuen',
  ending: {
    title: 'Tillykke med fødselsdagen, Mads!',
    body: 'Mads fandt hjem til William, Frederik, mor og far.',
    stars: (stars: number, max: number) => `Stjerner i alt: ${stars} af ${max}`,
  },
  backToMenu: 'Til menuen',
  sniffHint: 'Snus (S) viser vejen hjem',
  sniffHintTouch: 'Tryk ? for at snuse dig hjem',
  rotate: 'Vend skærmen på langs for at spille',
};
