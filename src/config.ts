// The game world and the screens are laid out in these units: 640x360 fills the screen.
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;
// The canvas has this many pixels per world unit, so it is 1280x720. Every camera zooms by it.
export const RENDER_SCALE = 2;
// All art is drawn at this many pixels per world unit and shown at 1/ART_SCALE size,
// so Mads is a 56x56 picture that is 28x28 in the world. See src/art.ts.
export const ART_SCALE = 2;

// Every tileset is 8 tiles in one row, with these meanings. Tiles 5-8 are decoration.
export const TILE = { top: 1, fill: 2, oneWay: 3, hazard: 4 };
export const TILESET_COLUMNS = 8;

// Tuning values for power-ups and Mads' abilities. Speeds are pixels per second.
export const POWERUPS = {
  // Tint on Mads while held, and the colour of placeholder pick-ups.
  colors: {
    // Lagkage: double jump and glide, and it takes one hit for Mads.
    lagkage: 0xffc2d1,
    // Boenner (beans): one big fart that stuns everything on screen, Kaos-Katten too.
    boenner: 0xc5e57a,
  },
  // Holding one of these, a hit costs the power-up instead of a heart.
  absorbsHit: ['lagkage'],
  // Lagkage: the second jump in the air, and the slow fall while jump is held.
  flapSpeed: 480,
  glideFallSpeed: 70,
  // Boenner: the green cloud.
  fartRingRadius: 380,
  fartRingMs: 600,
  fartPuffs: 9,
  fartCloudColor: 0x8fbf3a,
  // Sniff: the arrow that points the way home.
  sniffShowMs: 3000,
  sniffCooldownMs: 4000,
  sniffArrowDistance: 30,
};

export type PowerUpKind = keyof typeof POWERUPS.colors;

// Tuning values for how Mads moves. Speeds are pixels per second.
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
  // After a hit, further hits are ignored for this long. Generous, for young players.
  invulnerableMs: 1500,
  // The bark: a short "WUF" wave in front of Mads that stuns the enemy it hits.
  barkSpeed: 320,
  barkLifeMs: 300,
  barkCooldownMs: 450,
  // How long Mads shows the bark frame.
  barkPoseMs: 220,
};

// Tuning values for enemies and Kaos-Katten. Tuned "easy to medium", so a
// 10-year-old gets through: slow tells, long dizzy spells, few projectiles.
export const ENEMIES = {
  stompBounce: 380,
  // A falling Mads stomps when his feet are this far down the enemy, as a fraction of its height.
  stompReach: 0.65,
  stompReachMinPx: 14,
  // Stunned by a bark or a fart. A stunned enemy does no harm and can still be stomped.
  stunMs: 4000,
  // The hitbox is this much smaller than the picture on each side, so near misses miss.
  hitboxInsetX: 4,
  hitboxInsetTop: 6,
  kinds: {
    ansat: { color: 0x1f4e9c, width: 28, height: 40, speed: 40 },
    vogn: { color: 0xb8bcc4, width: 40, height: 32, speed: 45 },
    svane: { color: 0xf4f4f4, width: 32, height: 32, speed: 38 },
    maage: { color: 0xdfe6ee, width: 28, height: 20, speed: 55 },
    and: { color: 0x5b8c3a, width: 28, height: 20, speed: 85 },
  },
  // Enemies notice Mads when he is this close, sideways and up or down.
  noticeX: 170,
  noticeY: 56,
  // Wobbles for tellMs, then charges, but never off a ledge.
  vogn: { tellMs: 600, wobbleDegrees: 6, wobbleMs: 60, chargeSpeed: 160, loseInterestX: 260 },
  svane: { burstSpeed: 190, burstMs: 420, restMs: 1000 },
  // Maages place their feet where the map point is, and cruise around it.
  maage: {
    rangeX: 90,
    waveY: 8,
    waveMs: 1400,
    // Swoops at a Mads below it that is this close sideways, and this far down.
    swoopNoticeX: 100,
    swoopMinDropY: 36,
    swoopMaxDropY: 170,
    tellMs: 550,
    swoopMs: 1300,
    swoopCooldownMs: 2600,
  },
  // Kaos-Katten chasing Mads through a level.
  chase: {
    width: 40,
    height: 32,
    speed: 150,
    // On entering she sprints until she is this close, so Mads sees her.
    entranceSpeed: 260,
    entranceGapX: 220,
    // She is never further behind than this, or than the screen edge plus the margin.
    leashGapX: 300,
    leashScreenMargin: 40,
    jumpSpeed: 520,
    pitLeapSpeed: 880,
    jumpCooldownMs: 700,
    stuckCheckMs: 500,
    stuckMinMovePx: 12,
    phaseMs: 500,
    phaseRiseSpeed: 150,
    firstThrowMs: 2200,
    throwEveryMs: 2800,
    throwRangeX: 420,
    throwFlightMs: 1050,
    // Yarn aims ahead of a running Mads by this fraction of the flight.
    throwLead: 0.4,
    // A bark makes her stop and flinch for this long.
    flinchMs: 450,
    resumeChaseMs: 1500,
  },
  garnnoegle: { color: 0xd64545, size: 16, hitboxSize: 10, spinPerSecond: 720, lifeMs: 4000, fadeMs: 400 },
  // The Kaos-Katten fight at the playground.
  boss: {
    scale: 1.5,
    hitsToDefeat: 6,
    wakeDistanceX: 300,
    // Perches are tops of platforms this far from the boss point, sideways and up.
    perchRangeX: 400,
    perchMaxRiseTiles: 7,
    hopMs: 650,
    hopArcPx: 70,
    throwFlightMs: 1150,
    fanSpreadX: 70,
    // Two hits per phase. Every volley ends with her dizzy on the floor: the opening.
    phases: [
      { throws: 3, fan: 1, gapMs: 1250, dazedMs: 4200 },
      { throws: 3, fan: 2, gapMs: 1150, dazedMs: 3800 },
      { throws: 4, fan: 2, gapMs: 1050, dazedMs: 3400 },
    ],
    // She hops to another perch after this many throws.
    hopEveryThrows: 2,
    fallMs: 420,
    safeAfterStompMs: 1200,
    stompPushSpeed: 200,
    flinchMs: 350,
    firstDropMs: 6000,
    dropEveryMs: 12000,
    dropOffsetX: 110,
    // Beaten, she runs off the screen at this speed.
    fleeSpeed: 380,
    finishDelayMs: 1800,
  },
};
