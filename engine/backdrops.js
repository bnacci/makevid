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
    /** Curtains of light, as in the north. */
    aurora(ctx, s) {
      // Drawn very small and stretched: that is what makes it soft, without a filter.
      const small = 24;
      const W = Math.ceil(s.width / small);
      const H = Math.ceil(s.height / small);
      const sky = new OffscreenCanvas(W, H);
      const g = sky.getContext("2d");
      const hues = [tint(s), s.colours.accent, s.darkness ? s.colours.light : s.colours.ink];
      for (let i = 0; i < 3; i++) {
        for (let n = 0; n < W; n++) {
          const x = n * small;
          const wave =
            Math.sin(x * 0.0032 + s.t * (0.35 + i * 0.12) + i * 2) * 0.6 +
            Math.sin(x * 0.0061 - s.t * 0.28 + i) * 0.4;
          const low = H * (0.3 + i * 0.22 + wave * 0.1);
          const long = H * (0.3 + 0.07 * Math.sin(x * 0.006 + s.t * 0.7 + i));
          const a =
            soft(s) * (0.75 + 0.3 * Math.sin(x * 0.0075 + s.t * 0.9 + i * 3)) * (1.1 - i * 0.2);
          const light = g.createLinearGradient(0, low - long, 0, low + long * 0.35);
          light.addColorStop(0, fade(hues[i], 0));
          light.addColorStop(0.72, fade(hues[i], a));
          light.addColorStop(1, fade(hues[i], 0));
          g.fillStyle = light;
          g.fillRect(n, 0, 1, H);
        }
      }
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sky, 0, 0, W * small, H * small);
    },
    /** Paper: fibres, a fold and an uneven light. Still, as paper is. */
    paper(ctx, s) {
      const dark = s.darkness ? "#ffffff" : "#000000";
      for (let i = 0; i < 1500; i++) {
        const x = s.random(i) * s.width;
        const y = s.random(i + 5000) * s.height;
        const a = s.random(i + 9000) * TAU;
        const long = 6 + s.random(i + 12000) * 26;
        ctx.strokeStyle = fade(i % 3 ? dark : "#ffffff", 0.03 + 0.05 * s.random(i + 15000));
        ctx.lineWidth = 1 + s.random(i + 18000) * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
          x + Math.cos(a) * long,
          y + Math.sin(a) * long,
          x + Math.cos(a + 0.7) * long * 1.6,
          y + Math.sin(a + 0.7) * long * 1.6,
        );
        ctx.stroke();
      }
      const fold = s.height * 0.62;
      const g = ctx.createLinearGradient(0, fold - 90, 0, fold + 90);
      g.addColorStop(0, fade("#000000", 0));
      g.addColorStop(0.49, fade("#000000", 0.07));
      g.addColorStop(0.51, fade("#ffffff", 0.1));
      g.addColorStop(1, fade("#ffffff", 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, fold - 90, s.width, 180);
    },
    /** A grid of dots that answers each beat, from the middle out. */
    pulse(ctx, s) {
      const gap = 90;
      const far = Math.hypot(s.width, s.height) / 2;
      const now = s.t / s.beat;
      for (let y = gap / 2; y < s.height; y += gap) {
        for (let x = gap / 2; x < s.width; x += gap) {
          const d = Math.hypot(x - s.width / 2, y - s.height / 2) / far;
          // How long ago the wave of the last beat passed here.
          const v = (((now - d * 0.9) % 1) + 1) % 1;
          const hit = Math.exp(-v * 5);
          ctx.fillStyle = fade(tint(s), soft(s) * (0.45 + 0.9 * hit));
          ctx.beginPath();
          ctx.arc(x, y, 4 + 11 * hit, 0, TAU);
          ctx.fill();
        }
      }
    },
    /** One large shape that crosses the whole video and takes the colour of each scene. */
    orb(ctx, s) {
      // It follows the clock of the video and not of the scene, so a cut does not move it.
      const x = s.width * (0.5 + 0.42 * Math.sin(s.t * 0.31 + 0.6));
      const y = s.height * (0.5 + 0.36 * Math.cos(s.t * 0.23));
      const r = Math.min(s.width, s.height) * (0.44 + 0.05 * Math.sin(s.t * 0.8));
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * TAU;
        const q = r * (1 + 0.07 * Math.sin(a * 3 + s.t * 0.7) + 0.05 * Math.sin(a * 5 - s.t * 0.5));
        ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r * 1.2);
      g.addColorStop(0, fade(tint(s), soft(s) * 1.5));
      g.addColorStop(1, fade(tint(s), soft(s) * 0.6));
      ctx.fillStyle = g;
      ctx.fill();
    },
    /** The logo of the product, huge and out of focus. */
    logo(ctx, s) {
      if (!s.logo) return;
      const w = s.logo.naturalWidth || 1;
      const h = s.logo.naturalHeight || 1;
      const size = Math.max(s.width, s.height) * 0.95;
      const k = size / Math.max(w, h);
      ctx.translate(
        s.width * (0.5 + 0.1 * Math.sin(s.t * 0.25)),
        s.height * (0.5 + 0.06 * Math.cos(s.t * 0.2)),
      );
      ctx.rotate(0.18 * Math.sin(s.t * 0.17));
      ctx.globalAlpha = s.darkness ? 0.3 : 0.2;
      ctx.filter = "blur(38px)";
      ctx.drawImage(s.logo, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
    },
    /** A screen of the product, out of focus and in the colour of the scene. */
    screen(ctx, s) {
      if (!s.still) return;
      const w = s.still.naturalWidth || 1;
      const h = s.still.naturalHeight || 1;
      const k = Math.max(s.width / w, s.height / h) * (1.16 + 0.04 * Math.sin(s.t * 0.2));
      ctx.filter = "blur(44px)";
      ctx.drawImage(
        s.still,
        (s.width - w * k) / 2 + Math.sin(s.t * 0.23) * 30,
        (s.height - h * k) / 2 + Math.cos(s.t * 0.19) * 30,
        w * k,
        h * k,
      );
      ctx.filter = "none";
      // The text over it is read as on the plain background.
      ctx.fillStyle = fade(s.colours.bg, 0.78);
      ctx.fillRect(0, 0, s.width, s.height);
    },
    /** Commands of the product, typed one after the other. */
    terminal(ctx, s) {
      const lines = s.snippets;
      if (!lines.length) return;
      const size = 40;
      const high = 66;
      const rows = Math.ceil(s.height / high) + 1;
      // A line takes two beats: half of them typing.
      const each = s.beat * 2;
      const now = Math.floor(s.t / each);
      const typed = Math.min(1, (s.t / each - now) * 2);
      const slide = s.ease.out(Math.min(1, (s.t / each - now) * 5));
      ctx.font = `500 ${size}px ${s.fonts.mono}`;
      ctx.textBaseline = "middle";
      for (let i = 0; i < rows; i++) {
        const n = now - i;
        const text = lines[((n % lines.length) + lines.length) % lines.length];
        const y = s.height * 0.86 - i * high + (1 - slide) * high;
        const shown = i ? text : text.slice(0, Math.ceil(text.length * typed));
        ctx.fillStyle = fade(tint(s), soft(s) * (i ? 1.1 - i / rows : 1.9));
        ctx.fillText("$", 70, y);
        ctx.fillText(shown, 120, y);
        if (!i) ctx.fillRect(126 + ctx.measureText(shown).width, y - size * 0.5, 20, size);
      }
    },
    /** Messages that arrive, from one side and the other. */
    chat(ctx, s) {
      const lines = s.snippets;
      if (!lines.length) return;
      const size = 40;
      const high = 136;
      const each = s.beat * 2;
      const now = Math.floor(s.t / each);
      const k = s.ease.out(Math.min(1, (s.t / each - now) * 3));
      ctx.font = `560 ${size}px ${s.fonts.text}`;
      ctx.textBaseline = "middle";
      for (let i = 0; i < Math.ceil(s.height / high) + 1; i++) {
        const n = now - i;
        const text = lines[((n % lines.length) + lines.length) % lines.length];
        const mine = Math.abs(n) % 2 === 1;
        const w = Math.min(s.width - 140, ctx.measureText(text).width + 76);
        const x = mine ? s.width - 50 - w : 50;
        const y = s.height * 0.9 - i * high + (1 - k) * high;
        ctx.save();
        if (!i) {
          ctx.globalAlpha = k;
          ctx.translate(mine ? s.width : 0, y);
          ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
          ctx.translate(mine ? -s.width : 0, -y);
        }
        ctx.fillStyle = fade(tint(s), soft(s) * (mine ? 0.9 : 0.45));
        ctx.beginPath();
        ctx.roundRect(x, y - 48, w, 96, 44);
        ctx.fill();
        ctx.fillStyle = fade(s.colours.ink, 0.34);
        ctx.fillText(text, x + 38, y, w - 76);
        ctx.restore();
      }
    },
  };
})();
