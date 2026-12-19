export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;

// Every tileset is 8 tiles in one row, with these meanings. Tiles 5-8 are decoration.
export const TILE = { top: 1, fill: 2, oneWay: 3, hazard: 4 };
export const TILESET_COLUMNS = 8;

// Tuning values for power-ups. Speeds are pixels per second.
export const POWERUPS = {
  // Tint on Mads while held, and the colour of placeholder pick-ups.
  colors: {
    // Lagkage: double jump and glide, and it takes one hit for Mads.
    lagkage: 0xff9eb5,
    // Boenner (beans): one big fart that stuns everything on screen, Kaos-Katten too.
    boenner: 0x9bc53d,
  },
  // Holding one of these, a hit costs the power-up instead of a heart.
  absorbsHit: ['lagkage'],
  flapSpeed: 460,
  glideFallSpeed: 70,
  fartRingRadius: 380,
  fartRingMs: 500,
};

export type PowerUpKind = keyof typeof POWERUPS.colors;

// Tuning values for how the mads moves. Speeds are pixels per second.
export const MADS = {
  gravity: 1200,
  maxFallSpeed: 620,
  runSpeed: 200,
  groundAcceleration: 1400,
  groundDrag: 1800,
  airAcceleration: 900,
  jumpSpeed: 560,
  // Releasing jump early multiplies upward speed by this, for short hops.
  jumpCutFactor: 0.45,
  // Jump still works this long after running off a ledge.
  coyoteTimeMs: 90,
  // A jump pressed this long before landing still fires on landing.
  jumpBufferMs: 110,
  maxHearts: 3,
  // After a hit, further hits are ignored for this long.
  invulnerableMs: 1200,
  // The bark: a short wave in front of Mads that stuns the enemy it hits.
  barkSpeed: 300,
  barkLifeMs: 260,
  barkCooldownMs: 500,
};

// Tuning values for enemies, the butcher and the boss.
export const ENEMIES = {
  stompBounce: 380,
  // A falling mads stomps when its feet are this far down the enemy, as a fraction of its height.
  stompReach: 0.6,
  stompReachMinPx: 12,
  stunMs: 4000,
  kinds: {
    ansat: { color: 0x7f8fa6, width: 28, height: 40, speed: 45 },
    and: { color: 0x6d6875, width: 28, height: 16, speed: 80 },
    vogn: { color: 0xa9713f, width: 40, height: 24, speed: 50 },
    svane: { color: 0xf1f1e6, width: 28, height: 32, speed: 40 },
    fox: { color: 0xe07b39, width: 40, height: 24, speed: 60 },
    maage: { color: 0x9aa3b5, width: 28, height: 20, speed: 55 },
    cat: { color: 0x4a4a5a, width: 32, height: 24, speed: 45 },
    crab: { color: 0xe0553d, width: 32, height: 20, speed: 45 },
  },
  // Enemies notice the mads when it is this close, sideways and up or down.
  noticeX: 180,
  noticeY: 56,
  vogn: { tellMs: 350, chargeSpeed: 185, loseInterestX: 280 },
  svane: { burstSpeed: 230, burstMs: 450, restMs: 750 },
  fox: { hopSpeed: 430, hopRunSpeed: 110, hopEveryMs: 1500, hopLandingX: 80 },
  // Maages place their feet where the map point is, and cruise around it.
  maage: {
    rangeX: 90,
    waveY: 8,
    waveMs: 1400,
    // Swoops at a mads below it that is this close sideways, and this far down.
    swoopNoticeX: 110,
    swoopMinDropY: 36,
    swoopMaxDropY: 170,
    tellMs: 350,
    swoopMs: 1200,
    swoopCooldownMs: 1800,
  },
  // Waits crouched, wiggles for tellMs, then pounces in an arc of up to maxPounceX.
  cat: { noticeX: 150, noticeY: 72, tellMs: 450, pounceSpeed: 400, minPounceX: 48, maxPounceX: 170, restMs: 1100 },
  butcher: {
    color: 0xc0392b,
    width: 40,
    height: 56,
    speed: 165,
    // On entering he sprints until he is this close, so the mads sees him.
    entranceSpeed: 270,
    entranceGapX: 220,
    // He is never further behind than this, or than the screen edge plus the margin.
    leashGapX: 300,
    leashScreenMargin: 40,
    jumpSpeed: 520,
    pitLeapSpeed: 880,
    jumpCooldownMs: 700,
    stuckCheckMs: 500,
    stuckMinMovePx: 12,
    phaseMs: 500,
    phaseRiseSpeed: 150,
    firstThrowMs: 1800,
    throwEveryMs: 2300,
    throwRangeX: 460,
    throwFlightMs: 1000,
    // Cleavers aim ahead of a moving mads by this fraction of the flight.
    throwLead: 0.5,
    resumeChaseMs: 1500,
  },
  garnnoegle: { color: 0xd64545, size: 16, hitboxSize: 10, spinPerSecond: 720, lifeMs: 4000, fadeMs: 300 },
  boss: {
    color: 0xc0392b,
    scale: 1.5,
    hitsToDefeat: 6,
    wakeDistanceX: 300,
    throwFlightMs: 1100,
    fanSpreadX: 70,
    // A phase lasts two hits. Every volley ends with him tired out: the opening.
    phases: [
      { throws: 3, fan: 1, gapMs: 1100, tiredMs: 3400 },
      { throws: 4, fan: 2, gapMs: 950, tiredMs: 3000 },
      { throws: 5, fan: 3, gapMs: 850, tiredMs: 2600 },
    ],
    safeAfterStompMs: 1000,
    eggProofMs: 2200,
    stompPushSpeed: 200,
    firstDropMs: 1500,
    dropEveryMs: 9000,
    dropOffsetX: 110,
    penColor: 0x8a5a33,
    penWidth: 120,
    penHeight: 40,
    penOffsetX: 210,
    knockedAwayMs: 1100,
    knockedArcHeight: 170,
    finishDelayMs: 1600,
  },
};
