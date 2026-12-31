// Motion graphics: a like, a subscribe button, a counter. Each one is drawn on a canvas from the
// seconds since it came in, `u`, and nothing else. `size` says how much room it takes, and `draw`
// draws it around the point 0,0. Lengths are pixels of a frame of 1080.
window.GRAPHICS = (() => {
  const TAU = Math.PI * 2;
  /** Drawn in a box of 24 by 24. */
  const ICONS = {
    heart:
      "M12 21.2C5.4 15.6 2 12 2 8.1 2 5.1 4.3 3 7 3c2 0 3.8 1 5 3 1.2-2 3-3 5-3 2.7 0 5 2.1 5 5.1 0 3.9-3.4 7.5-10 13.1z",
    thumb:
      "M2 10.2h4.2V21.5H2zM8 21.5V10.2L12.2 2c1.9 0 3 1.5 2.7 3.3L14.2 9.2h5.6c1.5 0 2.6 1.4 2.2 2.8l-2.1 7.6c-.3 1.1-1.3 1.9-2.4 1.9z",
    comment:
      "M12 3C6.5 3 2 6.7 2 11.3c0 2.6 1.4 4.8 3.6 6.4L4.8 22l4.7-2.4c.8.1 1.6.2 2.5.2 5.5 0 10-3.8 10-8.5S17.5 3 12 3z",
    share: "M13.2 3.5v5C6.4 9.5 3.2 14.2 2 20.5c2.6-3.9 6.2-5.6 11.2-5.6v5L22 11.7z",
    save: "M5 2.5h14v19.3l-7-5.2-7 5.2z",
    bell: "M12 2a1.4 1.4 0 0 0-1.4 1.4v.6A6.4 6.4 0 0 0 5.7 10c0 4.7-1.6 6.3-2.6 7.6h17.8c-1-1.3-2.6-2.9-2.6-7.6A6.4 6.4 0 0 0 13.4 4v-.6A1.4 1.4 0 0 0 12 2zM9.4 19.2a2.7 2.7 0 0 0 5.2 0z",
    star: "M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z",
    arrow: "M4 2v17.4l4.8-4.3 3 6.9 3.6-1.6-3-6.8h6.5z",
  };
  const paths = {};
  /** An icon with its middle at x, y. */
  const icon = (g, name, x, y, size, fill, line) => {
    const p = (paths[name] ??= new Path2D(ICONS[name]));
    g.save();
    g.translate(x, y);
    g.scale(size / 24, size / 24);
    g.translate(-12, -12);
    g.lineJoin = "round";
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = 2;
      g.stroke(p);
    }
    g.restore();
  };
  /** A box with round corners, and a shadow when it floats. */
  const box = (g, x, y, w, h, r, fill, floats) => {
    g.save();
    if (floats) {
      g.shadowColor = "#00000047";
      g.shadowBlur = 50;
      g.shadowOffsetY = 18;
    }
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    g.fill();
    g.restore();
  };
  /** A picture that fills a circle, or the first letter of a name. */
  const face = (g, o, x, y, size, name) => {
    g.save();
    g.beginPath();
    g.arc(x, y, size / 2, 0, TAU);
    g.fillStyle = o.color;
    g.fill();
    g.clip();
    if (o.picture) {
      const {naturalWidth: w, naturalHeight: h} = o.picture;
      const k = size / Math.min(w, h);
      g.drawImage(o.picture, x - (w * k) / 2, y - (h * k) / 2, w * k, h * k);
    }
    g.restore();
    if (!o.picture) {
      const letter = [...(name ?? "?").replace(/^@/, "")][0]?.toUpperCase() ?? "?";
      o.say(letter, x, y, size * 0.5, {ink: o.on(o.color), weight: 700, quiet: true});
    }
  };
  /** Small pieces that fly from a point. */
  const burst = (g, o, u, x, y, far, count = 10) => {
    if (u <= 0 || u > 0.8) return;
    const k = o.ease.out(u / 0.8);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + 0.3;
      const d = far * (0.45 + 0.55 * k) * (i % 2 ? 1 : 0.78);
      g.fillStyle = i % 3 ? o.color : o.ink;
      g.globalAlpha = 1 - k ** 3;
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (i % 2 ? 11 : 7) * (1 - k * 0.6), 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  /** How pressed a button is, v seconds after the finger touched it. */
  const press = v => (v < -0.12 || v > 0.35 ? 1 : 1 - 0.1 * Math.exp(-(((v - 0.02) / 0.07) ** 2)));
  /** The arrow that comes from below, presses at `when` and goes away. */
  const pointer = (g, o, u, when, x, y) => {
    const come = o.ease.inOut(o.seg(u, when - 0.75, when - 0.08));
    const go = o.ease.in(o.seg(u, when + 0.45, when + 1));
    if (come <= 0 || go >= 1) return;
    g.save();
    g.globalAlpha = 1 - go;
    g.shadowColor = "#0007";
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    const size = 104 * press(u - when);
    icon(g, "arrow", x + (1 - come) * 330 + 34, y + (1 - come) * 380 + go * 60 + 44, size, "#fff");
    g.shadowColor = "transparent";
    icon(
      g,
      "arrow",
      x + (1 - come) * 330 + 34,
      y + (1 - come) * 380 + go * 60 + 44,
      size,
      null,
      "#111",
    );
    g.restore();
  };
  /** A number on its way from one value to another, with a rush at the start. */
  const roll = (o, u, long = 1.6) => {
    const from = o.from ?? 0;
    return o.mix(from, o.value, o.ease.out(o.seg(u, 0, long)));
  };
  /** As many decimals as the script wrote. */
  const digits = v => (String(v).split(".")[1] ?? "").length;
  /** The two colours of a card. */
  const PAPER = "#ffffff";
  const INK = "#17171b";

  window.GRAPHICS_KIT = {icon, box, face, burst, press, pointer, roll, digits, ICONS, PAPER, INK};

  return {
    /** A heart, or a thumb, that is pressed and counts. */
    like: {
      size: o => [o.value === undefined ? 260 : 300 + o.wide(o.number(o.value), 150, 700), 260],
      draw(g, o, u) {
        const [w] = this.size(o);
        const v = u - 0.45;
        const x = o.value === undefined ? 0 : -w / 2 + 130;
        const on = v >= 0;
        const k = on ? 0.72 + 0.28 * o.spring(v, 2.4, 7) : 1 - 0.28 * o.seg(v, -0.12, 0);
        burst(g, o, v, x, 0, 190);
        icon(g, o.icon ?? "heart", x, 0, 190 * k, on ? o.color : null, on ? null : o.ink);
        if (o.value !== undefined) {
          const from = o.from ?? Math.max(0, o.value - 1);
          const now = v < 0 ? from : roll({...o, from}, v, o.value - from > 1 ? 1.6 : 0.01);
          const hop = Math.exp(-Math.max(0, v) * 9) * (v >= 0 ? 18 : 0);
          o.say(o.number(now, digits(o.value)), x + 135, -hop, 150, {weight: 700, align: "left"});
        }
      },
    },
    /** The button is pressed, changes, and the bell rings. */
    subscribe: {
      size: o => [o.wide(o.title ?? o.words.subscribe, 74, 700) + 190, 170],
      draw(g, o, u) {
        const before = o.title ?? o.words.subscribe;
        const after = o.done ?? o.words.subscribed;
        const v = u - 1;
        const on = v >= 0;
        const wide = o.wide(before, 74, 700) + 190;
        const less = o.wide(after, 74, 700) + 250;
        const w = o.mix(wide, less, o.ease.out(o.seg(v, 0, 0.35)));
        const k = press(v);
        g.save();
        g.scale(k, k);
        box(g, -w / 2, -80, w, 160, 80, on ? "#e9e9ed" : o.color, true);
        if (!on) o.say(before, 0, 0, 74, {ink: o.on(o.color), weight: 700});
        else {
          const swing =
            Math.sin(Math.max(0, v - 0.15) * 26) * 0.45 * Math.exp(-Math.max(0, v - 0.15) * 2.6);
          g.save();
          g.translate(-w / 2 + 96, -30);
          g.rotate(swing);
          icon(g, "bell", 0, 30, 74 * o.spring(v, 2.4, 7), INK);
          g.restore();
          o.say(after, -w / 2 + 152, 0, 74, {ink: INK, weight: 700, align: "left"});
        }
        g.restore();
        burst(g, o, v, 0, 0, w * 0.62, 14);
        pointer(g, o, u, 1, w * 0.22, 26);
      },
    },
    /** Somebody's profile, and the button to follow it. */
    follow: {
      size: () => [900, 240],
      draw(g, o, u) {
        box(g, -450, -120, 900, 240, 60, PAPER, true);
        face(g, o, -330, 0, 164, o.title);
        const label = o.words.follow;
        const v = u - 1.1;
        const on = v >= 0;
        const text = on ? (o.done ?? o.words.following) : label;
        const w = Math.min(330, o.wide(text, 46, 700) + 84);
        const room = 900 - 226 - 40 - w - 40;
        o.say(o.title, -224, o.text ? -28 : 0, 56, {
          ink: INK,
          weight: 700,
          align: "left",
          most: room,
        });
        if (o.text) {
          o.say(o.text, -224, 38, 38, {ink: "#66666f", weight: 540, align: "left", most: room});
        }
        g.save();
        g.translate(410 - w / 2, 0);
        g.scale(press(v), press(v));
        box(g, -w / 2, -50, w, 100, 50, on ? "#e9e9ed" : o.color);
        o.say(text, 0, 0, 46, {ink: on ? INK : o.on(o.color), weight: 700, most: w - 40});
        g.restore();
        pointer(g, o, u, 1.1, 410 - w / 2, 10);
      },
    },
    /** Like, comment, share and save, one after the other on the half beat. */
    social: {
      own: true,
      size: () => [860, 190],
      draw(g, o, u) {
        ["heart", "comment", "share", "save"].forEach((name, i) => {
          const v = u - (i * o.beat) / 2;
          const x = (i - 1.5) * 215;
          const last = (o.icon === "thumb" ? "heart" : (o.icon ?? "save")) === name;
          // The one that is asked for is pressed once all of them are in.
          const hit = u - 2.5 * o.beat;
          const on = last && hit >= 0;
          const k = o.spring(v, 2.2, 7) * (on ? 0.8 + 0.2 * o.spring(hit, 2.4, 6) + 0.12 : 1);
          if (last) burst(g, o, hit, x, 0, 135);
          icon(g, name, x, 0, 128 * Math.max(0.001, k), on ? o.color : o.ink);
        });
      },
    },
    /** Hearts that go up without stopping. */
    reactions: {
      own: true,
      size: () => [340, 860],
      draw(g, o, u) {
        const every = 0.17;
        const long = 2.4;
        for (let i = Math.max(0, Math.ceil((u - long) / every)); i * every <= u; i++) {
          const k = (u - i * every) / long;
          const size = 54 + o.random(i) * 62;
          const x = (o.random(i + 50) - 0.5) * 180 + Math.sin(k * 7 + i) * 34;
          g.globalAlpha = Math.min(1, (1 - k) * 2.2);
          g.save();
          g.translate(x, 400 - k * 800);
          g.rotate(Math.sin(k * 6 + i * 2) * 0.25);
          const colour = [o.color, o.ink, o.color][i % 3];
          icon(g, o.icon ?? "heart", 0, 0, size * Math.min(1, k * 9), colour);
          g.restore();
        }
        g.globalAlpha = 1;
      },
    },
    /** A number that runs to its value. */
    counter: {
      size: o => [
        Math.max(
          o.even(o.amount(o.value, digits(o.value)), 250, 700),
          o.title ? o.wide(o.title, 58, 600) : 0,
        ),
        o.title ? 340 : 240,
      ],
      draw(g, o, u) {
        const y = o.title ? -45 : 0;
        const now = o.amount(roll(o, u), digits(o.value));
        const landed = u - 1.6;
        const k = 1 + (landed > 0 ? 0.07 * Math.exp(-landed * 8) : 0);
        g.save();
        g.translate(0, y);
        g.scale(k, k);
        // Every digit in a cell of the same width: a number that runs does not tremble.
        o.say(now, 0, 0, 250, {weight: 700, even: true});
        g.restore();
        if (o.title) {
          g.globalAlpha = o.seg(u, 0.25, 0.6);
          o.say(o.title, 0, 125, 58, {weight: 600});
          g.globalAlpha = 1;
        }
      },
    },
    /** What somebody wrote. */
    comment: {
      size: o => [900, 176 + o.lines(o.text, 48, 660, 560).length * 62],
      draw(g, o) {
        const rows = o.lines(o.text, 48, 660, 560);
        const h = 176 + rows.length * 62;
        box(g, -450, -h / 2, 900, h, 56, PAPER, true);
        face(g, o, -365, -h / 2 + 92, 104, o.title);
        o.say(o.title, -285, -h / 2 + 72, 42, {
          ink: "#66666f",
          weight: 660,
          align: "left",
          most: 660,
        });
        rows.forEach((row, i) =>
          o.say(row, -285, -h / 2 + 136 + i * 62, 48, {ink: INK, weight: 560, align: "left"}),
        );
      },
    },
    /** A notice of the phone. It falls from above. */
    notification: {
      from: "top",
      size: () => [920, 210],
      draw(g, o, u) {
        box(g, -460, -105, 920, 210, 56, PAPER, true);
        const shake = Math.sin(u * 46) * 5 * Math.exp(-u * 5);
        g.save();
        g.translate(-360 + shake, 0);
        if (o.picture || !o.logo) face(g, o, 0, 0, 124, o.title);
        else {
          const {naturalWidth: w, naturalHeight: h} = o.logo;
          const k = 124 / Math.max(w, h, 1);
          g.drawImage(o.logo, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
        }
        g.restore();
        o.say(o.title, -268, o.text ? -32 : 0, 48, {
          ink: INK,
          weight: 700,
          align: "left",
          most: 690,
        });
        if (o.text) {
          o.say(o.text, -268, 34, 42, {ink: "#55555e", weight: 540, align: "left", most: 690});
        }
      },
    },
    /** Five stars that fill up to the value. */
    rating: {
      own: true,
      size: () => [800, 330],
      draw(g, o, u) {
        for (let i = 0; i < 5; i++) {
          const v = u - i * 0.11;
          const k = Math.max(0.001, o.spring(v, 2.2, 7));
          const x = (i - 2) * 156;
          const part = Math.max(0, Math.min(1, o.value - i)) * o.ease.out(o.seg(v, 0.1, 0.5));
          g.save();
          g.globalAlpha = 0.25;
          icon(g, "star", x, -70, 140 * k, o.ink);
          g.globalAlpha = 1;
          g.beginPath();
          g.rect(x - 70, -150, 140 * part, 170);
          g.clip();
          icon(g, "star", x, -70, 140 * k, o.color);
          g.restore();
        }
        const text = o.number(roll(o, u, 0.9), Math.max(1, digits(o.value)));
        o.say(o.title ? `${text}  ${o.title}` : text, 0, 100, 84, {weight: 700, most: 800});
      },
    },
    /** A ring that closes up to a percentage. */
    progress: {
      size: o => [440, o.title ? 540 : 440],
      draw(g, o, u) {
        const y = o.title ? -50 : 0;
        const now = roll(o, u, 1.4);
        g.lineCap = "round";
        g.lineWidth = 46;
        g.strokeStyle = o.ink;
        g.globalAlpha = 0.16;
        g.beginPath();
        g.arc(0, y, 190, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
        g.strokeStyle = o.color;
        g.beginPath();
        g.arc(0, y, 190, -TAU / 4, -TAU / 4 + TAU * Math.min(0.9999, Math.max(0.001, now / 100)));
        g.stroke();
        o.say(`${o.number(now, digits(o.value))}%`, 0, y, 112, {weight: 700, most: 310});
        if (o.title) o.say(o.title, 0, 225, 54, {weight: 600});
      },
    },
    /** A small chart: one bar for each value. */
    bars: {
      own: true,
      size: () => [880, 640],
      draw(g, o, u) {
        const most = Math.max(...o.data.map(d => d.value), 1e-9);
        const step = 880 / o.data.length;
        const w = Math.min(150, step * 0.62);
        o.data.forEach((d, i) => {
          const k = o.ease.out(o.seg(u, 0.1 + i * 0.13, 0.9 + i * 0.13));
          const h = Math.max(6, 440 * (d.value / most) * k);
          const x = (i - (o.data.length - 1) / 2) * step;
          const top = d.value === most;
          g.globalAlpha = top ? 1 : 0.4;
          box(g, x - w / 2, 220 - h, w, h, 20, top ? o.color : o.ink);
          g.globalAlpha = Math.min(1, k * 1.5);
          const text = o.number(d.value * k, digits(d.value));
          o.say(text, x, 220 - h - 44, 54, {weight: 700, most: step - 10});
          o.say(d.label, x, 272, 42, {weight: 580, most: step - 10});
          g.globalAlpha = 1;
        });
      },
    },
    /** Three, two, one: a number on each beat. */
    countdown: {
      size: () => [440, 440],
      draw(g, o, u) {
        const from = Math.round(o.value ?? 3);
        const n = Math.min(from - 1, Math.floor(u / o.beat + 1e-6));
        const v = u - n * o.beat;
        const k = o.mix(1.5, 1, o.ease.out(o.seg(v, 0, 0.18)));
        g.lineCap = "round";
        g.lineWidth = 26;
        g.strokeStyle = o.color;
        g.beginPath();
        g.arc(0, 0, 200, -TAU / 4, -TAU / 4 + TAU * Math.max(0.001, 1 - o.seg(v, 0, o.beat)));
        g.stroke();
        g.save();
        g.scale(k, k);
        o.say(String(from - n), 0, 0, 240, {weight: 700});
        g.restore();
      },
    },
    /** Who is speaking, or where this is: a line that opens a name. */
    name: {
      own: true,
      size: o => [
        Math.max(o.wide(o.title, 74, 700), o.text ? o.wide(o.text, 44, 560) : 0) + 110,
        o.text ? 210 : 140,
      ],
      draw(g, o, u) {
        const [w, h] = this.size(o);
        const line = o.ease.out(o.seg(u, 0, 0.35));
        const open = o.ease.out(o.seg(u, 0.18, 0.7));
        g.save();
        g.beginPath();
        g.rect(-w / 2, -h / 2 - 40, w * open, h + 80);
        g.clip();
        box(g, -w / 2, -h / 2, w, h, 26, PAPER);
        const move = (1 - open) * -70;
        o.say(o.title, -w / 2 + 64 + move, o.text ? -34 : 0, 74, {
          ink: INK,
          weight: 700,
          align: "left",
        });
        if (o.text) {
          o.say(o.text, -w / 2 + 66 + move, 48, 44, {ink: "#55555e", weight: 560, align: "left"});
        }
        g.restore();
        box(g, -w / 2, (-h / 2) * line, 20, h * line, 10, o.color);
      },
    },
    /** A label with a line to the thing it speaks of. */
    callout: {
      size: o => [Math.min(820, o.wide(o.text, 54, 660) + 90), 120],
      draw(g, o, u) {
        const [w] = this.size(o);
        const [x, y] = o.to;
        const k = o.ease.inOut(o.seg(u, 0.25, 0.8));
        // It leaves from the side of the label that looks at the point.
        const fx = Math.max(-w / 2 + 50, Math.min(w / 2 - 50, x));
        const fy = y > 0 ? 58 : -58;
        g.strokeStyle = o.color;
        g.lineWidth = 9;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(fx, fy);
        const bend = [o.mix(fx, x, 0.15), o.mix(fy, y, 0.75)];
        for (let i = 1; i <= 30; i++) {
          const q = (i / 30) * k;
          const a = (1 - q) ** 2;
          const b = 2 * q * (1 - q);
          g.lineTo(a * fx + b * bend[0] + q * q * x, a * fy + b * bend[1] + q * q * y);
        }
        g.stroke();
        const hit = u - 0.8;
        if (hit > 0) {
          const wave = (hit / 0.9) % 1;
          g.fillStyle = o.color;
          g.beginPath();
          g.arc(x, y, 18 * o.spring(hit, 2.4, 7), 0, TAU);
          g.fill();
          g.globalAlpha = 1 - wave;
          g.lineWidth = 6;
          g.beginPath();
          g.arc(x, y, 18 + wave * 56, 0, TAU);
          g.stroke();
          g.globalAlpha = 1;
        }
        box(g, -w / 2, -60, w, 120, 32, PAPER, true);
        o.say(o.text, 0, 0, 54, {ink: INK, weight: 660, most: w - 60});
      },
    },
    /** A seal that turns slowly: new, free, 50 %. */
    sticker: {
      size: () => [400, 400],
      draw(g, o, u) {
        g.save();
        g.rotate(u * 0.35);
        g.shadowColor = "#0005";
        g.shadowBlur = 36;
        g.shadowOffsetY = 14;
        g.fillStyle = o.color;
        g.beginPath();
        for (let i = 0; i < 96; i++) {
          const a = (i / 96) * TAU;
          const r = 186 + 13 * Math.cos(a * 16);
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
        g.restore();
        g.save();
        g.rotate(-0.16 + 0.03 * Math.sin(u * 2.4));
        const rows = o.lines(o.text, 84, 290, 700);
        const size = Math.min(84, 250 / rows.length);
        rows.forEach((row, i) =>
          o.say(row, 0, (i - (rows.length - 1) / 2) * size * 1.08, size, {
            ink: o.on(o.color),
            weight: 700,
            most: 300,
          }),
        );
        g.restore();
      },
    },
    /** Arrows that go up, and what is there. */
    swipe: {
      own: true,
      size: o => [Math.max(200, o.text ? o.wide(o.text, 56, 680) : 0), o.text ? 330 : 230],
      draw(g, o, u) {
        g.strokeStyle = o.color;
        g.lineWidth = 20;
        g.lineCap = g.lineJoin = "round";
        const y = o.text ? -20 : 40;
        for (let i = 0; i < 3; i++) {
          const k = (((u * 0.9 - i * 0.16) % 1) + 1) % 1;
          g.globalAlpha = 0.25 + 0.75 * Math.sin(Math.PI * k);
          const top = y - i * 58 - 10 * Math.sin(Math.PI * k);
          g.beginPath();
          g.moveTo(-58, top + 44);
          g.lineTo(0, top);
          g.lineTo(58, top + 44);
          g.stroke();
        }
        g.globalAlpha = 1;
        if (o.text) o.say(o.text, 0, 120, 56, {weight: 680});
      },
    },
  };
})();
