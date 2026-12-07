/* Harbor Cup Soccer — keyboard + mouse state.
   One place owns every input so the game logic never touches the DOM. */
var HCS = HCS || {};

HCS.input = {
  keys: {},
  mouseX: 480,
  mouseY: 300,
  mouseDown: false,
  rightDown: false,
  /* edge-triggered actions, consumed once per press by match.js */
  passPressed: false,
  shootPressed: false,
  shootReleased: false,
  shootHeld: false,
  startPressed: false,
  pausePressed: false,
  restartPressed: false,

  init: function (canvas) {
    var self = this;
    window.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) >= 0) {
        e.preventDefault();
      }
      if (!self.keys[k]) {
        if (k === ' ') self.passPressed = true;
        if (k === 's' || k === 'S') self.shootPressed = true;
        if (k === 'Enter') self.startPressed = true;
        if (k === 'p' || k === 'P' || k === 'Escape') self.pausePressed = true;
        if (k === 'r' || k === 'R') self.restartPressed = true;
      }
      self.keys[k] = true;
      if (k === 's' || k === 'S') self.shootHeld = true;
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      self.keys[k] = false;
      if (k === 's' || k === 'S') {
        self.shootHeld = false;
        self.shootReleased = true;
      }
    });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 0) { self.mouseDown = true; self.passPressed = true; }
      if (e.button === 2) { self.rightDown = true; self.shootPressed = true; self.shootHeld = true; }
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) self.mouseDown = false;
      if (e.button === 2) {
        self.rightDown = false;
        self.shootHeld = false;
        self.shootReleased = true;
      }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('click', function () { self.startPressed = true; });
  },

  /* WASD or arrow keys as a unit movement vector. */
  moveVector: function () {
    var x = 0, y = 0;
    if (this.keys['a'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['d'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['w'] || this.keys['ArrowUp']) y -= 1;
    /* S is shoot, never down: down is ArrowDown only. */
    if (this.keys['ArrowDown']) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  },

  sprinting: function () {
    return !!(this.keys['Shift'] || this.keys['ShiftLeft'] || this.keys['ShiftRight']);
  },

  /* Aim direction from the controlled player toward the mouse. */
  aimAngle: function (px, py) {
    return Math.atan2(this.mouseY - py, this.mouseX - px);
  },

  /* Clear one-shot flags after the game step has read them. */
  endStep: function () {
    this.passPressed = false;
    this.shootPressed = false;
    this.shootReleased = false;
    this.startPressed = false;
    this.pausePressed = false;
    this.restartPressed = false;
  }
};
