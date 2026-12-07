/* Harbor Cup Soccer — players: the controlled player, sprint + stamina,
   teammate runs, opponent pressing and marking, keeper dives. */
var HCS = HCS || {};

HCS.players = {
  controlled: null,   /* the teal outfielder the human drives */
  charge: 0,          /* shot charge 0..1 while S / right button is held */

  allPlayers: function () {
    return HCS.world.home.players.concat(HCS.world.away.players);
  },

  /* The nearest teal outfielder to the ball takes control. */
  pickControlled: function () {
    var b = HCS.ball, best = null, bestD = 1e9;
    var squad = HCS.world.home.players;
    for (var i = 1; i < squad.length; i++) {
      var d = Math.hypot(squad[i].x - b.x, squad[i].y - b.y);
      if (d < bestD) { bestD = d; best = squad[i]; }
    }
    this.controlled = best;
  },

  clampToPitch: function (pl) {
    var p = HCS.world.pitch, r = HCS.config.playerRadius;
    pl.x = Math.max(p.x + r, Math.min(p.x + p.w - r, pl.x));
    pl.y = Math.max(p.y + r, Math.min(p.y + p.h - r, pl.y));
  },

  moveToward: function (pl, tx, ty, topSpeed) {
    var dx = tx - pl.x, dy = ty - pl.y;
    var d = Math.hypot(dx, dy);
    if (d < 2) { pl.vx *= 0.8; pl.vy *= 0.8; return; }
    var a = HCS.config.accel;
    pl.vx += (dx / d) * a;
    pl.vy += (dy / d) * a;
    var s = Math.hypot(pl.vx, pl.vy);
    if (s > topSpeed) { pl.vx *= topSpeed / s; pl.vy *= topSpeed / s; }
    if (s > 0.4) pl.facing = Math.atan2(pl.vy, pl.vx);
  },

  /* Human-controlled player: move, sprint on stamina, pass, charge a shot. */
  stepControlled: function () {
    var cfg = HCS.config, inp = HCS.input, pl = this.controlled;
    if (!pl) return;
    var mv = inp.moveVector();
    var wantSprint = inp.sprinting() && pl.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    pl.sprinting = wantSprint;
    if (wantSprint) pl.stamina = Math.max(0, pl.stamina - cfg.staminaDrain);
    else pl.stamina = Math.min(cfg.staminaMax, pl.stamina + cfg.staminaRefill);
    var top = wantSprint ? cfg.sprintSpeed : cfg.walkSpeed;
    pl.vx += mv.x * cfg.accel;
    pl.vy += mv.y * cfg.accel;
    var s = Math.hypot(pl.vx, pl.vy);
    if (s > top) { pl.vx *= top / s; pl.vy *= top / s; }
    if (mv.x !== 0 || mv.y !== 0) pl.facing = Math.atan2(mv.y, mv.x);
    else { pl.vx *= 0.82; pl.vy *= 0.82; }
    pl.x += pl.vx; pl.y += pl.vy;
    this.clampToPitch(pl);

    /* pass: Space or left click, to the teammate best aligned with the aim */
    if (inp.passPressed && HCS.ball.carrier === pl) this.pass(pl);
    /* shoot: hold S / right button to charge, release to fire */
    if (inp.shootPressed && HCS.ball.carrier === pl) this.charge = 0;
    if (inp.shootHeld && HCS.ball.carrier === pl) {
      this.charge = Math.min(1, this.charge + cfg.chargeRate);
    }
    if (inp.shootReleased && HCS.ball.carrier === pl) this.shoot(pl);
    if (HCS.ball.carrier !== pl) this.charge = 0;
  },

  pass: function (pl) {
    var cfg = HCS.config;
    var aim = HCS.input.aimAngle(pl.x, pl.y);
    var best = null, bestScore = -2;
    var squad = HCS.world.home.players;
    for (var i = 0; i < squad.length; i++) {
      var mate = squad[i];
      if (mate === pl || mate.role === 'GK') continue;
      var dx = mate.x - pl.x, dy = mate.y - pl.y;
      var d = Math.hypot(dx, dy);
      if (d < 30) continue;
      var align = (dx * Math.cos(aim) + dy * Math.sin(aim)) / d;
      var score = align - d / 900;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (!best) return;
    var tx = best.x + best.vx * 12, ty = best.y + best.vy * 12;
    var ang = Math.atan2(ty - pl.y, tx - pl.x);
    pl.hasBall = false;
    HCS.ball.kick(ang, cfg.passSpeed, 0);
    HCS.ball.lastTouch = 'TEA';
  },

  shoot: function (pl) {
    var cfg = HCS.config;
    var goal = HCS.world.goalMouth(1); /* coral's goal, on the right */
    var gy = HCS.world.pitchCenterY() + (HCS.input.mouseY < HCS.world.pitchCenterY() ? -34 : 34);
    var ang = Math.atan2(gy - pl.y, goal.x - pl.x);
    var power = cfg.shootBase + this.charge * (cfg.shootMax - cfg.shootBase);
    pl.hasBall = false;
    HCS.ball.kick(ang, power, this.charge * cfg.shotLift);
    HCS.ball.lastTouch = 'TEA';
    this.charge = 0;
  },

  /* Teammates hold shape around their anchor, shifting toward the ball,
     and the furthest forward makes a run when teal have possession. */
  stepTeammate: function (pl) {
    var cfg = HCS.config, b = HCS.ball;
    var p = HCS.world.pitch;
    var shift = (b.x - (p.x + p.w / 2)) / p.w * 130;
    var tx = pl.homeX + shift;
    var ty = pl.homeY + (b.y - (p.y + p.h / 2)) * 0.25;
    if (b.carrier && b.carrier.team === 'TEA' && pl.role === 'FW') {
      /* make a run toward the coral box */
      tx = p.x + p.w * 0.82;
      ty = pl.num === 4 ? p.y + p.h * 0.30 : p.y + p.h * 0.70;
    }
    this.moveToward(pl, tx, ty, cfg.aiSpeed);
    pl.x += pl.vx; pl.y += pl.vy;
    this.clampToPitch(pl);
  },

  /* Opponents: the two nearest press the carrier, the rest mark a man
     or fall back to shape; keepers guard their line and dive at danger. */
  stepOpponent: function (pl) {
    var cfg = HCS.config, b = HCS.ball;
    var p = HCS.world.pitch;
    if (pl.role === 'GK') { this.stepKeeper(pl, 1); return; }
    var carrier = b.carrier;
    var dBall = Math.hypot(pl.x - b.x, pl.y - b.y);
    var squad = HCS.world.away.players;
    var rank = 0;
    for (var i = 1; i < squad.length; i++) {
      if (Math.hypot(squad[i].x - b.x, squad[i].y - b.y) < dBall) rank++;
    }
    var tx, ty;
    if (carrier && carrier.team === 'TEA' && rank < 2) {
      /* press the ball carrier */
      tx = b.x; ty = b.y;
      this.moveToward(pl, tx, ty, cfg.aiSpeed + 0.35);
    } else if (carrier && carrier.team === 'TEA') {
      /* mark the nearest teal outfielder */
      var mark = null, md = 1e9;
      var home = HCS.world.home.players;
      for (var j = 1; j < home.length; j++) {
        var dd = Math.hypot(home[j].x - pl.homeX, home[j].y - pl.homeY);
        if (dd < md) { md = dd; mark = home[j]; }
      }
      tx = mark.x - 18; ty = mark.y;
      this.moveToward(pl, tx, ty, cfg.aiSpeed);
    } else {
      /* we have the ball: push up in shape toward teal's goal */
      tx = pl.homeX - 60; ty = pl.homeY;
      this.moveToward(pl, tx, ty, cfg.aiSpeed);
    }
    pl.x += pl.vx; pl.y += pl.vy;
    this.clampToPitch(pl);
  },

  stepKeeper: function (pl, side) {
    var cfg = HCS.config, b = HCS.ball, p = HCS.world.pitch;
    var cy = p.y + p.h / 2;
    var gx = side < 0 ? p.x + 16 : p.x + p.w - 16;
    /* track the ball along the line, clamped to the mouth */
    var ty = Math.max(cy - cfg.goalHalf + 8, Math.min(cy + cfg.goalHalf - 8, b.y));
    if (pl.dive > 0) {
      pl.dive--;
      pl.x += pl.diveVx; pl.y += pl.diveVy;
      this.clampToPitch(pl);
      return;
    }
    var closing = b.carrier === null && Math.hypot(b.vx, b.vy) > 6 &&
      ((side < 0 && b.vx < 0 && b.x < p.x + 260) || (side > 0 && b.vx > 0 && b.x > p.x + p.w - 260));
    if (closing && Math.abs(b.y - cy) < cfg.goalHalf + 30) {
      /* dive at the ball */
      pl.dive = 14;
      var d = Math.hypot(b.x - pl.x, b.y - pl.y) || 1;
      pl.diveVx = (b.x - pl.x) / d * 5.2;
      pl.diveVy = (b.y - pl.y) / d * 5.2;
      return;
    }
    this.moveToward(pl, gx, ty, cfg.keeperSpeed);
    pl.x += pl.vx; pl.y += pl.vy;
    this.clampToPitch(pl);
  },

  /* Coral with the ball: dribble at teal's goal, shoot when in range. */
  stepAwayCarrier: function (pl) {
    var cfg = HCS.config, b = HCS.ball, p = HCS.world.pitch;
    var goalX = p.x, cy = p.y + p.h / 2;
    var dGoal = Math.hypot(pl.x - goalX, pl.y - cy);
    if (dGoal < 210) {
      var ang = Math.atan2(cy + (pl.y < cy ? -20 : 20) - pl.y, goalX - pl.x);
      pl.hasBall = false;
      HCS.ball.kick(ang, 12 + Math.random() * 2, 2);
      HCS.ball.lastTouch = 'COR';
      return;
    }
    /* dribble toward goal, veering away from the nearest teal player */
    var near = null, nd = 1e9;
    var home = HCS.world.home.players;
    for (var i = 0; i < home.length; i++) {
      var dd = Math.hypot(home[i].x - pl.x, home[i].y - pl.y);
      if (dd < nd) { nd = dd; near = home[i]; }
    }
    var tx = goalX + 40, ty = cy;
    if (near && nd < 70) { tx = pl.x - 30; ty = pl.y + (near.y > pl.y ? -60 : 60); }
    this.moveToward(pl, tx, ty, cfg.aiSpeed + 0.15);
    pl.x += pl.vx; pl.y += pl.vy;
    pl.facing = Math.atan2(cy - pl.y, goalX - pl.x);
    this.clampToPitch(pl);
  },

  /* Steal a dribble when an opponent gets tight on the carrier. */
  tryTackles: function () {
    var b = HCS.ball, cfg = HCS.config;
    if (!b.carrier || b.z > 0) return;
    var carrier = b.carrier;
    var foes = carrier.team === 'TEA' ? HCS.world.away.players : HCS.world.home.players;
    for (var i = 0; i < foes.length; i++) {
      var f = foes[i];
      if (f.role === 'GK') continue;
      var d = Math.hypot(f.x - b.x, f.y - b.y);
      if (d < cfg.tackleRadius && Math.hypot(f.vx, f.vy) > 1.2) {
        carrier.hasBall = false;
        b.carrier = f;
        f.hasBall = true;
        b.lastTouch = f.team;
        HCS.audio.kick();
        return;
      }
    }
    /* a loose ball is picked up by whoever reaches it first */
    if (!b.carrier && b.z === 0 && b.speed() < 3.5) {
      var all = this.allPlayers();
      for (var j = 0; j < all.length; j++) {
        var pl = all[j];
        if (Math.hypot(pl.x - b.x, pl.y - b.y) < cfg.playerRadius + cfg.ballRadius - 2) {
          b.carrier = pl;
          pl.hasBall = true;
          b.lastTouch = pl.team;
          b.vx = 0; b.vy = 0;
          return;
        }
      }
    }
  },

  /* One step for every player, then tackles and control switching. */
  stepAll: function () {
    var home = HCS.world.home.players, away = HCS.world.away.players;
    this.pickControlled();
    this.stepControlled();
    for (var i = 1; i < home.length; i++) {
      if (home[i] !== this.controlled) this.stepTeammate(home[i]);
    }
    this.stepKeeper(home[0], -1);
    for (var j = 1; j < away.length; j++) {
      if (HCS.ball.carrier === away[j]) this.stepAwayCarrier(away[j]);
      else this.stepOpponent(away[j]);
    }
    this.stepKeeper(away[0], 1);
    this.tryTackles();
    if (HCS.ball.carrier && HCS.ball.carrier.team === 'TEA' && HCS.ball.carrier !== this.controlled) {
      this.pickControlled();
    }
  }
};
