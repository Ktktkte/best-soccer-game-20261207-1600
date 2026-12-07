/* Harbor Cup Soccer — score, clock and match states.
   start -> play -> goal (celebration) -> play ... -> fulltime. */
var HCS = HCS || {};

HCS.match = {
  state: 'start',       /* start | play | goal | paused | fulltime */
  homeScore: 0,
  awayScore: 0,
  elapsed: 0,           /* steps played, 60 per second */
  goalTimer: 0,
  goalSide: null,       /* 'home' | 'away', who just scored */
  prevState: 'play',
  flash: 0,             /* goal flash frames left */
  crowdExcite: 0,       /* crowd jump energy 0..1 */
  message: '',

  secondsLeft: function () {
    return Math.max(0, HCS.config.matchSeconds - Math.floor(this.elapsed / 60));
  },

  clockText: function () {
    var s = this.secondsLeft();
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  },

  isOver: function () {
    return this.secondsLeft() <= 0 ||
      this.homeScore >= HCS.config.winScore ||
      this.awayScore >= HCS.config.winScore;
  },

  resultText: function () {
    if (this.homeScore > this.awayScore) return 'TEAL STRIKERS WIN THE HARBOR CUP';
    if (this.awayScore > this.homeScore) return 'CORAL ROVERS WIN THE HARBOR CUP';
    return 'A HARBOR DERBY DRAW';
  },

  startMatch: function () {
    this.homeScore = 0;
    this.awayScore = 0;
    this.elapsed = 0;
    this.goalTimer = 0;
    this.goalSide = null;
    this.flash = 0;
    this.crowdExcite = 0;
    this.state = 'play';
    HCS.world.kickoff(null);
    HCS.audio.whistle(2);
  },

  onGoal: function (side) {
    if (side === 'home') this.homeScore++;
    else this.awayScore++;
    this.goalSide = side;
    this.state = 'goal';
    this.goalTimer = HCS.config.goalCelebrateSteps;
    this.flash = 26;
    this.crowdExcite = 1;
    this.message = 'GOAL!';
    HCS.audio.cheer();
    HCS.audio.whistle(1);
  },

  /* One fixed step of match logic. Called at 60 Hz while playing. */
  step: function () {
    var inp = HCS.input;
    if (this.state === 'start') {
      if (inp.startPressed) this.startMatch();
      return;
    }
    if (this.state === 'fulltime') {
      if (inp.restartPressed) this.startMatch();
      return;
    }
    if (this.state === 'paused') {
      if (inp.pausePressed) { this.state = this.prevState; }
      if (inp.restartPressed) this.startMatch();
      return;
    }
    if (inp.pausePressed && this.state === 'play') {
      this.prevState = 'play';
      this.state = 'paused';
      return;
    }
    if (this.state === 'goal') {
      this.goalTimer--;
      this.flash = Math.max(0, this.flash - 1);
      this.crowdExcite = Math.max(0.55, this.crowdExcite - 0.003);
      if (this.goalTimer <= 0) {
        if (this.isOver()) { this.state = 'fulltime'; HCS.audio.whistle(3); }
        else { HCS.world.kickoff(this.goalSide); this.state = 'play'; }
      }
      return;
    }
    /* state === 'play' */
    this.elapsed++;
    this.flash = Math.max(0, this.flash - 1);
    this.crowdExcite = Math.max(0, this.crowdExcite - 0.002);
    HCS.players.stepAll();
    var scored = HCS.ball.step();
    if (scored) { this.onGoal(scored); return; }
    if (this.isOver()) {
      this.state = 'fulltime';
      HCS.audio.whistle(3);
    }
  },

  /* Stage a scene for a screenshot: real game state, rendered by the
     game's own code, never a composited image. */
  stageScene: function (scene) {
    var p = HCS.world.pitch, cy = p.y + p.h / 2;
    if (scene === 'play') {
      this.state = 'play';
      this.homeScore = 1; this.awayScore = 0;
      this.elapsed = 47 * 60;
      this.crowdExcite = 0.25;
      var home = HCS.world.home.players, away = HCS.world.away.players;
      home[0].x = p.x + 24; home[0].y = cy;
      home[1].x = p.x + 250; home[1].y = p.y + 90;
      home[2].x = p.x + 260; home[2].y = p.y + 320;
      home[3].x = p.x + 470; home[3].y = cy - 40;
      home[4].x = p.x + 540; home[4].y = cy + 70;
      away[0].x = p.x + p.w - 24; away[0].y = cy;
      away[1].x = p.x + p.w - 260; away[1].y = p.y + 120;
      away[2].x = p.x + p.w - 300; away[2].y = p.y + 330;
      away[3].x = p.x + 430; away[3].y = cy + 90;
      away[4].x = p.x + 380; away[4].y = cy - 90;
      home[3].hasBall = true;
      HCS.ball.carrier = home[3];
      home[3].facing = 0.1;
      HCS.ball.x = home[3].x + 15; HCS.ball.y = home[3].y + 2;
      HCS.ball.trail = [];
      for (var i = 0; i < 14; i++) {
        HCS.ball.trail.push({ x: home[3].x + 15 - i * 9, y: home[3].y + 2 + i * 1.5 });
      }
      HCS.players.controlled = home[3];
    } else if (scene === 'goal') {
      this.state = 'goal';
      this.homeScore = 2; this.awayScore = 0;
      this.elapsed = 68 * 60;
      this.goalTimer = 110;
      this.goalSide = 'home';
      this.message = 'GOAL!';
      this.flash = 12;
      this.crowdExcite = 1;
      var hw = HCS.world.home.players, aw = HCS.world.away.players;
      HCS.ball.reset(p.x + p.w - 8, cy + 6);
      HCS.ball.trail = [];
      for (var j = 0; j < 14; j++) {
        HCS.ball.trail.push({ x: p.x + p.w - 8 - j * 14, y: cy + 6 - j * 2 });
      }
      hw[3].x = p.x + p.w - 90; hw[3].y = cy - 50;
      hw[4].x = p.x + p.w - 150; hw[4].y = cy + 60;
      hw[1].x = p.x + p.w - 260; hw[1].y = cy - 90;
      aw[0].x = p.x + p.w - 24; aw[0].y = cy + 30;
      aw[0].dive = 8; aw[0].diveVx = -2; aw[0].diveVy = 3;
      aw[3].x = p.x + p.w - 200; aw[3].y = cy + 110;
      HCS.players.controlled = hw[3];
    } else if (scene === 'fulltime') {
      this.state = 'fulltime';
      this.homeScore = 2; this.awayScore = 1;
      this.elapsed = HCS.config.matchSeconds * 60;
      this.crowdExcite = 0.6;
      HCS.players.controlled = HCS.world.home.players[3];
    }
    /* 'start' needs nothing: world.init already put everyone on kickoff. */
  }
};
