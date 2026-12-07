/* Harbor Cup Soccer — everything the eye sees: pitch markings, goals,
   players in readable kits, ball with trail and shadow, the crowd,
   the scoreboard, banners and screens. */
var HCS = HCS || {};

HCS.render = {
  ctx: null,

  init: function (canvas) {
    this.ctx = canvas.getContext('2d');
  },

  frame: function (time) {
    var ctx = this.ctx, cfg = HCS.config;
    ctx.clearRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    this.drawStands(time);
    this.drawPitch();
    this.drawGoals();
    this.drawPlayers();
    this.drawBall();
    this.drawScoreboard();
    this.drawStamina();
    if (HCS.match.state === 'start') this.drawStartScreen();
    if (HCS.match.state === 'goal') this.drawGoalBanner();
    if (HCS.match.state === 'paused') this.drawPausedScreen();
    if (HCS.match.state === 'fulltime') this.drawFulltimeScreen();
    if (HCS.match.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (HCS.match.flash / 26 * 0.35) + ')';
      ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    }
  },

  drawStands: function (time) {
    var ctx = this.ctx;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, HCS.config.canvasWidth, HCS.config.canvasHeight);
    var excite = HCS.match.crowdExcite;
    var crowd = HCS.world.crowd;
    for (var i = 0; i < crowd.length; i++) {
      var c = crowd[i];
      var jump = excite * c.ex * Math.abs(Math.sin(time / 170 + c.ph)) * 7;
      ctx.fillStyle = c.c;
      ctx.beginPath();
      ctx.arc(c.x, c.y - jump, 3.4, 0, 6.2832);
      ctx.fill();
    }
  },

  drawPitch: function () {
    var ctx = this.ctx, p = HCS.world.pitch;
    /* mow stripes */
    for (var i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#22a06b' : '#1d8f5f';
      ctx.fillRect(p.x + i * p.w / 10, p.y, p.w / 10, p.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    /* halfway line + center circle + spot */
    ctx.beginPath(); ctx.moveTo(cx, p.y); ctx.lineTo(cx, p.y + p.h); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, 6.2832); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 6.2832); ctx.fill();
    /* penalty boxes, six-yard boxes, penalty spots and arcs */
    this.drawBox(p.x, cy, 1);
    this.drawBox(p.x + p.w, cy, -1);
    /* corner arcs */
    var corners = [
      [p.x, p.y, 0], [p.x + p.w, p.y, 90],
      [p.x + p.w, p.y + p.h, 180], [p.x, p.y + p.h, 270]
    ];
    for (var j = 0; j < corners.length; j++) {
      var c = corners[j];
      ctx.beginPath();
      ctx.arc(c[0], c[1], 14, c[2] * Math.PI / 180, (c[2] + 90) * Math.PI / 180);
      ctx.stroke();
    }
  },

  drawBox: function (edgeX, cy, dir) {
    var ctx = this.ctx, p = HCS.world.pitch;
    var bx = dir > 0 ? edgeX : edgeX - 118;
    ctx.strokeRect(bx, cy - 110, 118, 220);
    var sx = dir > 0 ? edgeX : edgeX - 52;
    ctx.strokeRect(sx, cy - 62, 52, 124);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(edgeX + dir * 82, cy, 3, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(edgeX + dir * 118, cy - 66, 52, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  },

  drawGoals: function () {
    var ctx = this.ctx, cfg = HCS.config, p = HCS.world.pitch;
    var cy = p.y + p.h / 2, gh = cfg.goalHalf;
    var goals = [
      { x0: p.x - cfg.goalDepth, x1: p.x },
      { x0: p.x + p.w, x1: p.x + p.w + cfg.goalDepth }
    ];
    for (var i = 0; i < goals.length; i++) {
      var g = goals[i];
      /* net, drawn as a fine mesh so a goal reads as a goal */
      ctx.fillStyle = 'rgba(226,232,240,0.16)';
      ctx.fillRect(g.x0, cy - gh, g.x1 - g.x0, gh * 2);
      ctx.strokeStyle = 'rgba(226,232,240,0.55)';
      ctx.lineWidth = 1;
      for (var ny = cy - gh; ny <= cy + gh; ny += 9) {
        ctx.beginPath(); ctx.moveTo(g.x0, ny); ctx.lineTo(g.x1, ny); ctx.stroke();
      }
      for (var nx = g.x0; nx <= g.x1; nx += 9) {
        ctx.beginPath(); ctx.moveTo(nx, cy - gh); ctx.lineTo(nx, cy + gh); ctx.stroke();
      }
      /* posts and crossbar */
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(g.x0, cy - gh); ctx.lineTo(g.x1, cy - gh); ctx.lineTo(g.x1, cy + gh); ctx.lineTo(g.x0, cy + gh);
      ctx.stroke();
    }
  },

  drawPlayers: function () {
    var ctx = this.ctx, cfg = HCS.config;
    var all = HCS.players.allPlayers();
    for (var i = 0; i < all.length; i++) {
      var pl = all[i];
      var isControlled = pl === HCS.players.controlled && HCS.match.state === 'play';
      /* shadow */
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(pl.x + 2, pl.y + cfg.playerRadius - 2, 10, 4, 0, 0, 6.2832); ctx.fill();
      /* kit: dark ring, light shirt, number */
      ctx.fillStyle = pl.dark;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, cfg.playerRadius, 0, 6.2832); ctx.fill();
      ctx.fillStyle = pl.light;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, cfg.playerRadius - 3, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(pl.num), pl.x, pl.y + 0.5);
      if (pl.role === 'GK') {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pl.x, pl.y, cfg.playerRadius + 2, 0, 6.2832); ctx.stroke();
      }
      if (isControlled) {
        /* ring + arrow so the eye finds its player at once */
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(pl.x, pl.y, cfg.playerRadius + 5, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(pl.x, pl.y - cfg.playerRadius - 16);
        ctx.lineTo(pl.x - 5, pl.y - cfg.playerRadius - 8);
        ctx.lineTo(pl.x + 5, pl.y - cfg.playerRadius - 8);
        ctx.closePath(); ctx.fill();
      }
    }
  },

  drawBall: function () {
    var ctx = this.ctx, cfg = HCS.config, b = HCS.ball;
    var speed = b.speed();
    /* trail: longer and fainter the faster the ball travels */
    if (speed > 1 || b.trail.length > 1) {
      var n = b.trail.length;
      for (var i = 0; i < n; i++) {
        var t = b.trail[i];
        var a = (i / n) * 0.4;
        ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(t.x, t.y, cfg.ballRadius * (0.35 + 0.55 * i / n), 0, 6.2832);
        ctx.fill();
      }
    }
    /* shadow on the ground, shrinking as the ball rises */
    var shScale = Math.max(0.35, 1 - b.z / 60);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 3, cfg.ballRadius * shScale, cfg.ballRadius * 0.55 * shScale, 0, 0, 6.2832);
    ctx.fill();
    /* the ball itself, lifted by z, with pentagon dots */
    var by = b.y - b.z;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(b.x, by, cfg.ballRadius, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(b.x, by, 2.2, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x - 4, by - 3, 1.4, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + 4, by + 3, 1.4, 0, 6.2832); ctx.fill();
  },

  drawScoreboard: function () {
    var ctx = this.ctx, m = HCS.match;
    var w = 420, x = (HCS.config.canvasWidth - w) / 2, y = 10, h = 46;
    ctx.fillStyle = 'rgba(15,23,42,0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#2dd4bf';
    ctx.textAlign = 'right';
    ctx.fillText('TEAL STRIKERS', x + 150, y + h / 2);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(m.homeScore + ' - ' + m.awayScore, x + w / 2, y + h / 2 + 1);
    ctx.fillStyle = '#fb7185';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('CORAL ROVERS', x + w - 150, y + h / 2);
    /* match clock, right of the board */
    ctx.fillStyle = 'rgba(15,23,42,0.92)';
    ctx.beginPath();
    ctx.roundRect(x + w + 10, y, 92, h, 9);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(m.clockText(), x + w + 56, y + h / 2 + 1);
    /* half / state label under the clock */
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    var label = m.state === 'fulltime' ? 'FULL TIME' : (m.state === 'goal' ? 'GOAL' : '1ST HALF');
    ctx.fillText(label, x + w + 56, y + h + 12);
  },

  drawStamina: function () {
    var ctx = this.ctx;
    if (HCS.match.state !== 'play') return;
    var pl = HCS.players.controlled;
    if (!pl) return;
    var x = 70, y = 566, w = 150, h = 10;
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fillRect(x - 4, y - 16, w + 8, h + 22);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = pl.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(x, y, w * pl.stamina / 100, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('SPRINT (hold Shift)', x, y - 4);
    if (HCS.players.charge > 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x, y + 16, w * HCS.players.charge, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('SHOT POWER', x, y + 14);
    }
  },

  overlay: function (alpha) {
    var ctx = this.ctx;
    ctx.fillStyle = 'rgba(2,6,23,' + alpha + ')';
    ctx.fillRect(0, 0, HCS.config.canvasWidth, HCS.config.canvasHeight);
  },

  drawStartScreen: function () {
    var ctx = this.ctx, W = HCS.config.canvasWidth;
    this.overlay(0.55);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('HARBOR CUP SOCCER', W / 2, 210);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#2dd4bf';
    ctx.fillText('Teal Strikers  vs  Coral Rovers', W / 2, 248);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px sans-serif';
    ctx.fillText('Move  WASD / Arrows      Sprint  Shift (drains stamina)', W / 2, 300);
    ctx.fillText('Pass  Space / Left-click (aim with mouse)      Shoot  S / Right-click (hold to charge)', W / 2, 328);
    ctx.fillText('Pause  P / Esc      Restart  R      First to 3, or best after 2:00', W / 2, 356);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press Enter or click to kick off', W / 2, 410);
  },

  drawGoalBanner: function () {
    var ctx = this.ctx, W = HCS.config.canvasWidth;
    ctx.textAlign = 'center';
    ctx.fillStyle = HCS.match.goalSide === 'home' ? '#2dd4bf' : '#fb7185';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GOAL!', W / 2, 250);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px sans-serif';
    var scorer = HCS.match.goalSide === 'home' ? 'Teal Strikers' : 'Coral Rovers';
    ctx.fillText(scorer + ' score  —  ' + HCS.match.homeScore + ' : ' + HCS.match.awayScore, W / 2, 292);
  },

  drawPausedScreen: function () {
    var ctx = this.ctx, W = HCS.config.canvasWidth;
    this.overlay(0.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('PAUSED', W / 2, 280);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Press P to resume — R to restart the match', W / 2, 320);
  },

  drawFulltimeScreen: function () {
    var ctx = this.ctx, W = HCS.config.canvasWidth, m = HCS.match;
    this.overlay(0.62);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('FULL TIME', W / 2, 220);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(m.homeScore + '  —  ' + m.awayScore, W / 2, 280);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#2dd4bf';
    ctx.fillText(m.resultText(), W / 2, 322);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px sans-serif';
    ctx.fillText('Teal Strikers ' + m.homeScore + ' : ' + m.awayScore + ' Coral Rovers', W / 2, 352);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Press R to play again', W / 2, 400);
  }
};
