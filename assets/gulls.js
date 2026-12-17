(() => {
  'use strict';

  const { sin, cos, hypot, atan2, PI } = Math;
  const turn = 2 * PI;

  // Coordinates on the wing run from shoulder to tip, then towards the beak.
  // Project two linked bones so the primaries can trail the wrist on each beat.
  function wing(ctx, side, yaw, elevation, bank, lift, flex, detail) {
    const forwardX = sin(yaw);
    const forwardY = cos(yaw) * sin(elevation);
    const upper = lift + side * bank;
    const hand = flex + side * bank;
    const armX = side * cos(yaw) * cos(upper);
    const armY = -side * forwardX * sin(elevation) * cos(upper) - cos(elevation) * sin(upper);
    const bendX = side * cos(yaw) * cos(hand) - armX;
    const bendY = -side * forwardX * sin(elevation) * cos(hand) - cos(elevation) * sin(hand) - armY;
    const x = (s, f) => armX * s + forwardX * f + Math.max(0, s - 47) * bendX;
    const y = (s, f) => armY * s + forwardY * f + Math.max(0, s - 47) * bendY;
    const start = (s, f) => {
      ctx.beginPath();
      ctx.moveTo(x(s, f), y(s, f));
    };
    const line = (s, f) => ctx.lineTo(x(s, f), y(s, f));
    const arc = (a, b, c, d, e, f) =>
      ctx.bezierCurveTo(x(a, b), y(a, b), x(c, d), y(c, d), x(e, f), y(e, f));
    const paint = color => {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const near = side < 0;
    const shade = near ? '#91afd5' : '#b5cce4';
    const sun = '#fffdf1';
    start(1, 10);
    arc(19, 10, 34, 18, 46, 17);
    arc(61, 16, 92, -12, 100, -32);
    arc(96, -32, 91, -29, 86, -26);
    line(87, -28);
    arc(70, -19, 60, -14, 47, -11);
    arc(31, -9, 12, -15, 1, -17);
    paint(near ? '#e4effa' : '#fffdf5');
    ctx.strokeStyle = 'rgba(59,86,138,.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    start(2, -15);
    arc(26, -10, 36, -6, 48, -9);
    arc(63, -12, 74, -22, 87, -26);
    line(76, -14);
    arc(67, -10, 61, -7, 54, -2);
    line(60, -4);
    arc(52, 2, 46, 5, 40, 5);
    line(43, 7);
    arc(26, 3, 16, 2, 2, 9);
    paint(shade);

    start(2, 10);
    arc(19, 10, 34, 18, 46, 17);
    arc(59, 16, 67, 6, 79, -5);
    arc(62, 7, 53, 12, 44, 12);
    arc(34, 13, 18, 5, 2, 5);
    paint(sun);

    // Separate dark flight feathers, with a small white mirror near the tip.
    start(69, 4);
    arc(82, -5, 97, -22, 101, -32);
    arc(98, -33, 91, -27, 86, -24);
    line(95, -32);
    arc(90, -31, 80, -24, 75, -20);
    line(87, -28);
    arc(82, -28, 70, -20, 65, -17);
    line(78, -19);
    line(69, -12);
    line(81, -12);
    paint(near ? '#33486b' : '#465d7d');
    if (detail) {
      start(86, -16);
      arc(88, -15, 92, -19, 94, -23);
      line(88, -20);
      paint(sun);
      start(7, -15);
      arc(20, -12, 35, -7, 47, -10);
      line(51, -6);
      line(42, -8);
      line(45, -5);
      arc(28, -4, 23, -9, 7, -15);
      paint('#fbfcfd');
    }
  }

  // The keel, head and tail follow the foreshortened line of flight.
  function body(ctx, yaw, elevation, detail) {
    ctx.save();
    const dx = sin(yaw), dy = cos(yaw) * sin(elevation);
    ctx.rotate(atan2(dy, dx));
    ctx.scale(hypot(dx, dy), 1);
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.quadraticCurveTo(-30, -5, -42, -12);
    ctx.quadraticCurveTo(-47, -2, -42, 8);
    ctx.lineTo(-38, 6);
    ctx.lineTo(-38, 8);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fillStyle = '#ebf4ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(55,82,138,.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#98b6de';
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-40, -5);
    ctx.lineTo(-35, -2);
    ctx.lineTo(-42, 4);
    ctx.lineTo(-14, 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-29, -3);
    ctx.bezierCurveTo(-6, -11, 7, -10, 15, -7);
    ctx.bezierCurveTo(22, -6, 23, -11, 30, -10);
    ctx.quadraticCurveTo(37, -9, 37, -4);
    ctx.quadraticCurveTo(36, 1, 29, 2);
    ctx.bezierCurveTo(21, 2, 17, 10, 4, 9);
    ctx.quadraticCurveTo(-8, 9, -29, -3);
    ctx.fillStyle = '#fffef5';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-28, -3);
    ctx.quadraticCurveTo(4, -5, 15, 2);
    ctx.lineTo(12, 3);
    ctx.quadraticCurveTo(20, 4, 30, -1);
    ctx.bezierCurveTo(20, 3, 17, 9, 4, 9);
    ctx.quadraticCurveTo(-8, 9, -28, -3);
    ctx.fillStyle = '#abc4e2';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(35, -6);
    ctx.quadraticCurveTo(47, -6, 50, -2);
    ctx.lineTo(35, -2);
    ctx.fillStyle = '#ffbd5d';
    ctx.fill();
    if (detail) {
      ctx.fillStyle = '#2c4066';
      ctx.beginPath();
      ctx.arc(31, -5.6, 1.45, 0, turn);
      ctx.fill();
    }
    ctx.restore();
  }

  // Start x, cruising altitude, descent over the open sky, wingspan, signed
  // seconds per crossing, phase. Draw distant birds first.
  const landscape = [
    [.478, .166, .203, 30, -55, 2.7],
    [.318, .155, .038, 35,  41, 4.7],
    [.432, .186, .242, 43, -47, 1.7],
    [.072, .186, .076, 53, -55, 5.4],
    [.383, .164, .089, 66,  36, 3.9],
    [.934, .164, .108, 76,  41, 1.2],
    [.449, .166, .131, 119, 29, .3],
  ];
  const portrait = [
    [.679, .136, .006, 25,  24, 2.7],
    [.132, .127, .008, 31, -33, 4.7],
    [.488, .456,-.059, 46, -33, 1.7],
    [.267, .138, .006, 61,  24, .3],
  ];

  window.drawGulls = function (ctx, width, height, seconds, pointerX = .5, pointerY = .5) {
    const narrow = width <= height * .9 || (width <= 760 && width <= height);
    const scale = narrow ? Math.min(1.35, width / 390, height / 790)
      : Math.min(1.6, width / 1380, height / 740);
    const flock = narrow ? portrait : landscape;
    for (const [start, level, drop, span, period, phase] of flock) {
      const direction = Math.sign(period);
      const drift = seconds * .39 + phase;
      const u = (start + .14) / 1.28 + seconds / period;
      const x = 1.28 * (u - Math.floor(u)) - .14 + .009 * sin(drift);
      if (x < -.1 || x > 1.1) continue;
      const bow = (x - (narrow ? .57 : .491)) / (narrow ? .155 : .090);
      const descent = drop * Math.exp(-bow * bow);
      const y = level + descent + (narrow ? .004 : .016) * cos(drift * 1.19);
      const size = scale * span * (1 + .09 * sin(.27 * seconds + 2 * phase));
      const yaw = .71 + .24 * sin(drift * .8);
      const elevation = .45 + .09 * sin(drift);
      const bank = .33 * sin(.57 * seconds + phase) + .13 * cos(drift * 1.3);
      const pitch = -.21 - .24 * direction * Math.tanh(12 * bow * descent);
      const cycle = (seconds + phase * 3 + 2) % (9 + phase);
      const beat = sin(PI * Math.min(1, cycle / 1.45)) ** 2;
      const lift = .20 + .06 * sin(drift * 2) + .59 * beat * sin(11 * cycle);
      const flex = -.18 + .08 * sin(drift * 2 - .6) + .86 * beat * sin(11 * cycle - .8);
      const detail = size > 44;

      ctx.save();
      ctx.translate(width * x + size * (pointerX - .5) * .21,
        height * y + size * ((pointerY - .5) * .13 + .035 * beat * sin(11 * cycle)));
      ctx.scale(direction * size / 200, size / 200);
      ctx.rotate(pitch);
      ctx.lineJoin = 'round';
      ctx.globalAlpha *= Math.min(1, .64 + span / (narrow ? 150 : 245));
      wing(ctx, 1, yaw, elevation, bank, lift, flex, detail);
      body(ctx, yaw, elevation, detail);
      wing(ctx, -1, yaw, elevation, bank, lift, flex, detail);
      ctx.restore();
    }
  };
})();
