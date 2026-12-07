/* Harbor Cup Soccer — synthesized sound. WebAudio only, no audio files:
   a referee whistle, a kick thump and a crowd cheer made of noise. */
var HCS = HCS || {};

HCS.audio = {
  ctx: null,
  enabled: true,

  ensure: function () {
    if (this.ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    } catch (e) { return false; }
    return true;
  },

  unlock: function () {
    if (this.ensure() && this.ctx.state === 'suspended') {
      var p = this.ctx.resume();
      if (p && p.catch) p.catch(function () {});
    }
  },

  /* The referee's whistle: two or three short blasts of a bright tone. */
  whistle: function (blasts) {
    if (!this.enabled || !this.ensure()) return;
    try {
      var ctx = this.ctx, t0 = ctx.currentTime;
      for (var i = 0; i < blasts; i++) {
        var t = t0 + i * 0.28;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2350, t);
        osc.frequency.setValueAtTime(2150, t + 0.09);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
        gain.gain.setValueAtTime(0.08, t + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      }
    } catch (e) {}
  },

  /* A kick: a low sine thump that decays fast. */
  kick: function () {
    if (!this.enabled || !this.ensure()) return;
    try {
      var ctx = this.ctx, t = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    } catch (e) {}
  },

  /* A crowd cheer: filtered noise swelling up and fading out. */
  cheer: function () {
    if (!this.enabled || !this.ensure()) return;
    try {
      var ctx = this.ctx, t = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * 1.6);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.6;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.28, t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
    } catch (e) {}
  }
};
