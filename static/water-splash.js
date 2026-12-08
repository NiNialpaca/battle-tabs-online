const playWaterSplash = (() => {
  const burstPoints = Array.from({ length: 24 }, (_, i) => ({
    angle: i * Math.PI * 2 / 24 + (i % 3 - 1) * .08,
    speed: 96 + i * 47 % 128,
    size: 1.8 + i * 37 % 24 / 8
  }));

  const origin = { x: 270, y: 205 };

  const clamp = value => Math.max(0, Math.min(1, value));

  function ring(ctx, x, y, radius, color, width, yScale = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * yScale, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function glow(ctx, x, y, radius, core, edge, opacity) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, core);
    gradient.addColorStop(.30, core);
    gradient.addColorStop(.63, edge);
    gradient.addColorStop(1, edge + "00");
    ctx.globalAlpha = opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }

  function sparks(ctx, t, color, count, gravity = 65) {
    const { x, y } = origin;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    for (const { angle, speed, size } of burstPoints.slice(0, count)) {
      const distance = speed * (1 - (1 - t) ** 2);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const tail = Math.max(9, 30 * (1 - t));
      ctx.globalAlpha = (1 - t) * .92;
      ctx.lineWidth = size * (1 - t * .7);
      ctx.beginPath();
      ctx.moveTo(x + dx * distance, y + dy * distance + gravity * t * t);
      ctx.lineTo(x + dx * (distance - tail), y + dy * (distance - tail) + gravity * t * t);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function splash(ctx, t) {
    const { x, y } = origin;
    for (const delay of [0, .15, .28]) {
      if (t < delay) continue;
      const p = clamp((t - delay) / (1 - delay));
      ctx.globalAlpha = .73 * (1 - p);
      ring(ctx, x, y + 12, 16 + p * 168, "#8ceeff", 3.5, .33);
    }
    ctx.globalAlpha = 1;
    glow(ctx, x, y, 62 + t * 47, "#e6fcff", "#39c9ff", clamp(1 - t * 2.9));
    const height = 127 * Math.sin(Math.PI * t ** .77);
    for (let i = -4; i <= 4; i++) {
      const space = i * (8 + t * 13);
      const rise = height * (1 - Math.abs(i) * .12);
      ctx.globalAlpha = (1 - t) * .94;
      ctx.strokeStyle = i % 2 ? "#e6fcff" : "#58dbff";
      ctx.lineWidth = 4 + (4 - Math.abs(i)) * 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + space * .36, y + 10);
      ctx.quadraticCurveTo(x + space * .46, y - rise * .84, x + space, y - rise);
      ctx.stroke();
      glow(ctx, x + space * 1.16, y - rise + 86 * t * t, 4 + (i + 4) % 3,
        "#e6fcff", "#6bdfff", (1 - t) * .88);
    }
    ctx.globalAlpha = 1;
    sparks(ctx, t, "#9ff4ff", 15, 120);
  }

  return (canvas, duration, onComplete) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      onComplete();
      return;
    }

    let start;
    requestAnimationFrame(function draw(now) {
      if (!canvas.isConnected) return;
      start ??= now;
      const progress = clamp((now - start) / duration);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (progress >= 1) {
        onComplete();
        return;
      }
      splash(ctx, progress);
      requestAnimationFrame(draw);
    });
  };
})();
