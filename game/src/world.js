/* Harbor Cup Soccer — pitch geometry, teams and kickoff setup.
   World state: the pitch, the two squads and where everybody stands. */
var HCS = HCS || {};

HCS.world = {
  pitch: null,
  home: null,   /* Teal Strikers, attack right */
  away: null,   /* Coral Rovers, attack left */
  crowd: [],

  init: function () {
    var cfg = HCS.config;
    this.pitch = cfg.pitch;
    this.home = this.makeTeam('Teal Strikers', 'TEA', '#0e7490', '#14b8a6', 1);
    this.away = this.makeTeam('Coral Rovers', 'COR', '#9f1239', '#fb7185', -1);
    this.buildCrowd();
    this.kickoff('home');
  },

  makeTeam: function (name, tag, dark, light, dir) {
    var players = [];
    var roles = ['GK', 'DF', 'DF', 'FW', 'FW'];
    for (var i = 0; i < 5; i++) {
      players.push({
        team: tag, role: roles[i], num: i + 1,
        x: 0, y: 0, vx: 0, vy: 0,
        homeX: 0, homeY: 0,        /* formation anchor */
        stamina: 100, sprinting: false,
        hasBall: false, dive: 0, diveVx: 0, diveVy: 0,
        dark: dark, light: light
      });
    }
    return { name: name, tag: tag, dir: dir, dark: dark, light: light, players: players };
  },

  /* Formation anchors, as fractions of the pitch from the team's own goal. */
  formation: function () {
    return [
      { fx: 0.06, fy: 0.50 },  /* keeper */
      { fx: 0.28, fy: 0.24 },  /* left back */
      { fx: 0.28, fy: 0.76 },  /* right back */
      { fx: 0.55, fy: 0.32 },  /* forward */
      { fx: 0.55, fy: 0.68 }   /* forward */
    ];
  },

  placeTeam: function (team) {
    var p = this.pitch, spots = this.formation();
    for (var i = 0; i < team.players.length; i++) {
      var pl = team.players[i], s = spots[i];
      var fx = team.dir === 1 ? s.fx : 1 - s.fx;
      pl.homeX = p.x + fx * p.w;
      pl.homeY = p.y + s.fy * p.h;
      pl.x = pl.homeX; pl.y = pl.homeY;
      pl.vx = 0; pl.vy = 0; pl.hasBall = false; pl.dive = 0;
      pl.stamina = 100;
    }
  },

  kickoff: function (scoringSide) {
    var p = this.pitch;
    this.placeTeam(this.home);
    this.placeTeam(this.away);
    /* the conceding team takes the kickoff, its forward on the ball */
    var kickTeam = scoringSide === 'home' ? this.away : this.home;
    kickTeam.players[3].x = p.x + p.w / 2 - 14;
    kickTeam.players[3].y = p.y + p.h / 2;
    kickTeam.players[4].x = p.x + p.w / 2 - 42;
    kickTeam.players[4].y = p.y + p.h / 2 + 28;
    HCS.ball.reset(p.x + p.w / 2, p.y + p.h / 2);
    HCS.ball.carrier = kickTeam.players[3];
    kickTeam.players[3].hasBall = true;
  },

  /* A dot of crowd for every seat around the pitch, each with its own
     colour, phase and excitement so the stand can jump on a goal. */
  buildCrowd: function () {
    var cfg = HCS.config, p = this.pitch, crowd = [];
    var palette = ['#f8fafc', '#fde68a', '#fca5a5', '#93c5fd', '#86efac', '#f0abfc', '#fdba74'];
    var seed = 1234567;
    var rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    function ring(x0, y0, x1, y1, horizontal) {
      for (var x = x0; x <= x1; x += cfg.crowdGap) {
        for (var r = 0; r < cfg.crowdRows; r++) {
          var cx = horizontal ? x : x0 + r * cfg.crowdGap;
          var cy = horizontal ? y0 + r * cfg.crowdGap : y0 + (x - x0);
          crowd.push({ x: cx, y: cy, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28, ex: 0.5 + rnd() });
        }
      }
    }
    ring(p.x - 46, 30, p.x + p.w + 46, 30, true);            /* north stand */
    ring(p.x - 46, 566, p.x + p.w + 46, 566, true);          /* south stand */
    ring(18, p.y - 20, 18, p.y + p.h + 20, false);           /* west stand */
    ring(928, p.y - 20, 928, p.y + p.h + 20, false);         /* east stand */
    this.crowd = crowd;
  },

  pitchCenterY: function () { return this.pitch.y + this.pitch.h / 2; },

  goalMouth: function (side) {
    /* side: -1 is the home (left) goal, +1 the away (right) goal */
    var p = this.pitch, cy = this.pitchCenterY(), gh = HCS.config.goalHalf;
    if (side < 0) return { x: p.x, y0: cy - gh, y1: cy + gh };
    return { x: p.x + p.w, y0: cy - gh, y1: cy + gh };
  }
};
