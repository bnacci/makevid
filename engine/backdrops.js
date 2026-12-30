// Ready-made backdrops, drawn like the animations an agent writes: draw(ctx, s)
// depends on s alone. See guide/motion.md for what s has.
window.BACKDROPS = (() => {
  // A whole turn.
  const TAU = Math.PI * 2;
  /** The colour that a backdrop is drawn with. */
  const tint = s => (s.darkness ? s.colours.mark : s.colours.ink);
  /** How strong it is: what matters is in front of it. */
  const soft = s => (s.darkness ? 0.3 : 0.13);
  /** A #rrggbb colour with an opacity from 0 to 1. */
  const fade = (c, a) =>
    c +
    Math.round(Math.max(0, Math.min(1, a)) * 255)
      .toString(16)
      .padStart(2, "0");
  return {
    /** Three lights that drift. */
    glow(ctx, s) {
      const spots = [
        [0.2, 0.25, 0.75],
        [0.85, 0.6, 0.7],
        [0.35, 0.95, 0.6],
      ];
      spots.forEach(([x, y, r], i) => {
        const cx = (x + 0.12 * Math.sin(s.t * 0.5 + i * 2)) * s.width;
        const cy = (y + 0.08 * Math.cos(s.t * 0.4 + i)) * s.height;
        const size = r * Math.max(s.width, s.height * 0.7) * (1 + 0.08 * Math.sin(s.t + i));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size);
        const c = i === 1 ? s.colours.light : tint(s);
        g.addColorStop(0, fade(c, soft(s) * (i === 1 ? 0.35 : 1.3)));
        g.addColorStop(1, fade(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s.width, s.height);
      });
    },
    /** A floor that comes towards the viewer. */
    grid(ctx, s) {
      // A floor that comes towards the viewer.
      const horizon = s.height * 0.42;
      const cx = s.width / 2;
      ctx.strokeStyle = tint(s);
      ctx.lineWidth = 3;
      for (let i = -14; i <= 14; i++) {
        const g = ctx.createLinearGradient(0, horizon, 0, s.height);
        g.addColorStop(0, fade(tint(s), 0));
        g.addColorStop(1, fade(tint(s), soft(s)));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx + i * 40, horizon);
        ctx.lineTo(cx + i * s.width * 0.42, s.height);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const z = (i + ((s.t * 0.9) % 1)) / 12;
        const y = horizon + (s.height - horizon) * z ** 2.2;
        ctx.strokeStyle = fade(tint(s), soft(s) * z);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s.width, y);
        ctx.stroke();
      }
    },
    /** A grid of dots that swell in a wave. */
    dots(ctx, s) {
      const gap = 72;
      ctx.fillStyle = fade(tint(s), soft(s) * 1.2);
      for (let y = gap / 2; y < s.height; y += gap) {
        for (let x = gap / 2; x < s.width; x += gap) {
          const r = 4 + 9 * (0.5 + 0.5 * Math.sin(x * 0.006 + y * 0.004 - s.t * 2)) ** 3;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, TAU);
          ctx.fill();
        }
      }
    },
    /** Four layers of water at the bottom. */
    waves(ctx, s) {
      for (let i = 0; i < 4; i++) {
        const top = s.height * (0.6 + i * 0.1);
        const high = 46 + i * 12;
        ctx.fillStyle = fade(tint(s), soft(s) * (0.45 + i * 0.12));
        ctx.beginPath();
        ctx.moveTo(0, s.height);
        for (let x = 0; x <= s.width + 20; x += 20) {
          ctx.lineTo(
            x,
            top +
              Math.sin(x * 0.005 + s.t * (0.8 + i * 0.25) + i * 1.7) * high +
              Math.sin(x * 0.011 - s.t * 0.6 + i) * high * 0.35,
          );
        }
        ctx.lineTo(s.width, s.height);
        ctx.fill();
      }
    },
    /** Dust that rises, faster the nearer it is. */
    particles(ctx, s) {
      for (let i = 0; i < 70; i++) {
        const near = s.random(i);
        const size = 2 + near * 9;
        const H = s.height + 60;
        const y = ((((s.random(i + 100) * H - s.t * (25 + near * 90)) % H) + H) % H) - 30;
        const x = s.random(i + 200) * s.width + Math.sin(s.t * 0.8 + i) * 24;
        ctx.fillStyle = fade(
          tint(s),
          soft(s) * (0.6 + near) * (0.6 + 0.4 * Math.sin(s.t * 2.5 + i * 3)),
        );
        ctx.beginPath();
        ctx.arc(x, y, size, 0, TAU);
        ctx.fill();
      }
    },
    /** Beams that turn around the middle. */
    rays(ctx, s) {
      const cx = s.width / 2;
      const cy = s.height * 0.45;
      const r = Math.hypot(s.width, s.height);
      const n = 16;
      ctx.fillStyle = fade(tint(s), soft(s) * 0.5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + s.t * 0.12;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a, a + TAU / n / 2);
        ctx.fill();
      }
    },
    /** Circles that open, one every two beats. */
    rings(ctx, s) {
      const cx = s.width / 2;
      const cy = s.height * 0.46;
      const most = Math.hypot(s.width, s.height) * 0.6;
      for (let i = 0; i < 7; i++) {
        const k = (i + ((s.t / s.beat / 2) % 1)) / 7;
        ctx.strokeStyle = fade(tint(s), soft(s) * (1 - k));
        ctx.lineWidth = 4 + 26 * k;
        ctx.beginPath();
        ctx.arc(cx, cy, most * k + 40, 0, TAU);
        ctx.stroke();
      }
    },
    /** Slanted strokes that cross the frame at different speeds. */
    streaks(ctx, s) {
      const L = Math.hypot(s.width, s.height);
      ctx.save();
      ctx.translate(s.width / 2, s.height / 2);
      ctx.rotate(-0.5);
      ctx.lineCap = "round";
      for (let i = 0; i < 26; i++) {
        const long = 160 + s.random(i) * 420;
        const y = (s.random(i + 50) - 0.5) * L;
        const x =
          ((s.random(i + 90) * L * 1.6 + s.t * (260 + s.random(i + 130) * 520)) % (L * 1.6)) -
          L * 0.8;
        ctx.strokeStyle = fade(tint(s), soft(s) * (0.4 + s.random(i + 7) * 0.7));
        ctx.lineWidth = 4 + s.random(i + 170) * 16;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + long, y);
        ctx.stroke();
      }
      ctx.restore();
    },
    /** Darker edges and film grain, eight times a second. */
    grain(ctx, s) {
      const g = ctx.createRadialGradient(
        s.width / 2,
        s.height * 0.45,
        0,
        s.width / 2,
        s.height * 0.45,
        Math.hypot(s.width, s.height) * 0.6,
      );
      const step = Math.floor(s.t * 8);
      g.addColorStop(0, fade(s.colours.light, s.darkness ? 0.07 : 0.18));
      g.addColorStop(1, fade("#000000", s.darkness ? 0.35 : 0.1));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.width, s.height);
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = i % 2 ? "#ffffff16" : "#00000018";
        ctx.fillRect(
          s.random(i + step * 31) * s.width,
          s.random(i + step * 57 + 9000) * s.height,
          3,
          3,
        );
      }
    },
    /** Paper in the colours of the video. It falls from the start of the scene. */
    confetti(ctx, s) {
      const palette = [s.colours.accent, s.colours.light, s.colours.alert, s.colours.dark].filter(
        c => c !== s.colours.bg,
      );
      for (let i = 0; i < 80; i++) {
        const H = s.height + 120;
        const y = ((s.random(i) * H + s.u * (190 + s.random(i + 300) * 260)) % H) - 60;
        const x = s.random(i + 100) * s.width + Math.sin(s.t * 2 + i) * 40;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.t * (s.random(i + 400) * 6 - 3) + i);
        ctx.scale(1, Math.cos(s.t * 5 + i));
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = palette[i % palette.length];
        ctx.fillRect(-13, -8, 26, 16);
        ctx.restore();
      }
    },
  };
})();
