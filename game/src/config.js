/* Harbor Cup Soccer — tuning constants.
   Every number the game balances on lives here so a tweak never
   means hunting through the physics or the AI. */
var HCS = HCS || {};

HCS.config = {
  canvasWidth: 960,
  canvasHeight: 600,

  /* Playable rectangle, in canvas pixels. The crowd ring lives outside it. */
  pitch: { x: 70, y: 92, w: 820, h: 418 },
  goalHalf: 62,          /* half the goal mouth height */
  goalDepth: 22,         /* how deep the net sticks out past the line */
  postRadius: 5,

  matchSeconds: 120,    /* two minutes of game clock */
  winScore: 3,          /* first to three ends the match early */

  playerRadius: 11,
  ballRadius: 7,

  walkSpeed: 2.7,       /* px per 60 Hz step */
  sprintSpeed: 4.4,
  accel: 0.55,          /* how fast a player reaches top speed */
  aiSpeed: 2.45,        /* outfield AI top speed */
  keeperSpeed: 2.9,

  staminaMax: 100,
  staminaDrain: 1.15,   /* per step while sprinting */
  staminaRefill: 0.55,  /* per step while not sprinting */

  ballFriction: 0.988,  /* velocity kept per step on the ground */
  ballStop: 0.12,       /* below this the ball is treated as still */
  ballMaxSpeed: 18,

  passSpeed: 7.6,
  passLead: 0.45,       /* how far ahead of a runner a pass is aimed */
  shootBase: 9.5,
  shootMax: 16.5,
  chargeRate: 0.022,    /* shot power gained per step held, 0..1 */
  shotLift: 7.5,        /* vertical velocity of a fully charged shot */

  dribbleOffset: 15,    /* ball sits this far ahead of its carrier */
  tackleRadius: 15,     /* opponent this close steals a loose dribble */

  goalCelebrateSteps: 150, /* ~2.5 s of GOAL! banner before kickoff */
  crowdRows: 3,
  crowdGap: 13
};
