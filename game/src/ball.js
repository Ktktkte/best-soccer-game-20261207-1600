/* Harbor Cup Soccer — the ball: friction, bounce, posts, goals.
   The ball also remembers where it has been so the render can draw
   a speed trail, and how high it is so a shot can rise and fall. */
var HCS = HCS || {};

HCS.ball = {
  x: 480, y: 300, z: 0,
  vx: 0, vy: 0, vz: 0,
  carrier: null,   /* player dribbling it, or null when loose */
  trail: [],       /* recent {x, y} positions, newest last */
  lastTouch: 'TEA',

  reset: function (x, y) {
    this.x = x; this.y = y; this.z = 0;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.carrier = null;
    this.trail = [];
  },

  /* Kick it loose in a direction. speed in px/step, lift for a rising shot. */
  kick: function (angle, speed, lift) {
    this.carrier = null;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.vz = lift || 0;
    HCS.audio.kick();
  },

  speed: function () { return Math.hypot(this.vx, this.vy); },

  /* One 60 Hz step. Returns 'home' | 'away' when a goal is scored, else null. */
  step: function () {
    var cfg = HCS.config, p = HCS.world.pitch;
    if (this.carrier) {
      var c = this.carrier;
      this.x = c.x + Math.cos(c.facing || 0) * cfg.dribbleOffset;
      this.y = c.y + Math.sin(c.facing || 0) * cfg.dribbleOffset;
      this.z = 0;
      this.vx = 0; this.vy = 0;
    } else {
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= cfg.ballFriction;
      this.vy *= cfg.ballFriction;
      if (Math.abs(this.vx) < cfg.ballStop) this.vx = 0;
      if (Math.abs(this.vy) < cfg.ballStop) this.vy = 0;
      /* height: gravity pulls a rising shot back down */
      if (this.z > 0 || this.vz > 0) {
        this.z += this.vz;
        this.vz -= 0.45;
        if (this.z <= 0) { this.z = 0; this.vz = 0; }
      }
    }

    /* trail, newest last, capped */
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.shift();

    var r = cfg.ballRadius, cy = p.y + p.h / 2, gh = cfg.goalHalf;
    var inMouth = this.y > cy - gh + 2 && this.y < cy + gh - 2;

    /* left / right edges: a goal when inside the mouth and low enough,
       a wall bounce otherwise (a high ball over the bar bounces back) */
    if (this.x - r < p.x) {
      if (inMouth && this.z < 26) return 'away'; /* coral score in teal's goal */
      this.x = p.x + r; this.vx = Math.abs(this.vx) * 0.72;
    }
    if (this.x + r > p.x + p.w) {
      if (inMouth && this.z < 26) return 'home'; /* teal score in coral's goal */
      this.x = p.x + p.w - r; this.vx = -Math.abs(this.vx) * 0.72;
    }
    /* top / bottom touchlines always bounce */
    if (this.y - r < p.y) { this.y = p.y + r; this.vy = Math.abs(this.vy) * 0.72; }
    if (this.y + r > p.y + p.h) { this.y = p.y + p.h - r; this.vy = -Math.abs(this.vy) * 0.72; }

    /* post bounce: the two posts of each goal */
    var posts = [
      { x: p.x, y: cy - gh }, { x: p.x, y: cy + gh },
      { x: p.x + p.w, y: cy - gh }, { x: p.x + p.w, y: cy + gh }
    ];
    for (var i = 0; i < posts.length; i++) {
      var dx = this.x - posts[i].x, dy = this.y - posts[i].y;
      var d = Math.hypot(dx, dy), min = r + cfg.postRadius;
      if (d > 0 && d < min) {
        var nx = dx / d, ny = dy / d;
        this.x = posts[i].x + nx * min;
        this.y = posts[i].y + ny * min;
        var dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx -= 2 * dot * nx;
          this.vy -= 2 * dot * ny;
          this.vx *= 0.8; this.vy *= 0.8;
        }
      }
    }
    return null;
  }
};
