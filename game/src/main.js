/* Harbor Cup Soccer — game loop and wiring.
   A fixed 60 Hz step keeps physics identical on every machine;
   rendering runs on requestAnimationFrame between steps. */
var HCS = HCS || {};

HCS.main = {
  canvas: null,
  lastTime: 0,
  accumulator: 0,
  STEP: 1000 / 60,

  boot: function () {
    this.canvas = document.getElementById('game');
    HCS.input.init(this.canvas);
    HCS.world.init();
    HCS.render.init(this.canvas);
    HCS.players.pickControlled();
    var self = this;
    this.canvas.addEventListener('pointerdown', function () { HCS.audio.unlock(); });
    window.addEventListener('keydown', function () { HCS.audio.unlock(); });
    /* ?scene=start|play|goal|fulltime stages a real frame of the game
       for screenshots; it is the game's own code rendering, nothing else. */
    var scene = null;
    try {
      scene = new URLSearchParams(window.location.search).get('scene');
    } catch (e) { scene = null; }
    if (scene === 'play' || scene === 'goal' || scene === 'fulltime') {
      HCS.match.stageScene(scene);
    }
    requestAnimationFrame(function (t) { self.loop(t); });
  },

  loop: function (t) {
    var self = this;
    requestAnimationFrame(function (n) { self.loop(n); });
    if (!this.lastTime) this.lastTime = t;
    var elapsed = t - this.lastTime;
    this.lastTime = t;
    if (elapsed > 250) elapsed = 250; /* tab was hidden: don't spiral */
    this.accumulator += elapsed;
    while (this.accumulator >= this.STEP) {
      this.accumulator -= this.STEP;
      HCS.match.step();
      HCS.input.endStep();
    }
    HCS.render.frame(t);
  }
};

window.addEventListener('DOMContentLoaded', function () { HCS.main.boot(); });
