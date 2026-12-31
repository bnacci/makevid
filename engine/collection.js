// The rest of the motion graphics, by family. Like those of graphics.js, whose tools they use: drawn
// around 0,0 from `u`, the seconds since they came in. Those with `full` are drawn on the whole
// frame, in its own pixels.
(() => {
  const TAU = Math.PI * 2;
  const {icon, box, face, burst, press, pointer, roll, digits, ICONS, PAPER, INK} =
    window.GRAPHICS_KIT;
  const SOFT = "#66666f";
  const PALE = "#ececf0";
  Object.assign(ICONS, {
    eye: "M12 5C6.5 5 2.6 9 1 12c1.6 3 5.5 7 11 7s9.4-4 11-7c-1.6-3-5.5-7-11-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z",
    play: "M6 3.5v17a1 1 0 0 0 1.5.9l14-8.5a1 1 0 0 0 0-1.8l-14-8.5A1 1 0 0 0 6 3.5z",
    cart: "M1.5 3h3.2l.7 3H22l-2.2 9.5H7.3L5 5.5 1.5 5zM9 17.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm8.5 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
    check: "M9.3 19.3 2 12l2.7-2.7 4.6 4.6L19.3 4 22 6.7z",
    pin: "M12 1.5a7.7 7.7 0 0 0-7.7 7.7C4.3 15 12 22.5 12 22.5S19.7 15 19.7 9.2A7.7 7.7 0 0 0 12 1.5zm0 10.6a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8z",
    clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.3 10.6-.4.5-5 2.9-1-1.7 4.3-2.6V6h2.1z",
    lock: "M7 10V7a5 5 0 0 1 10 0v3h1.5A1.5 1.5 0 0 1 20 11.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20.5v-9A1.5 1.5 0 0 1 5.5 10zm2.3 0h5.4V7a2.7 2.7 0 0 0-5.4 0z",
    bolt: "M13.5 1.5 3.5 14h7l-1.5 8.5L20 9.5h-7.5z",
    gift: "M2 7.5h9.2V12H2zm10.8 0H22V12h-9.2zM3.5 13.5h7.7V22H3.5zm9.3 0h7.7V22h-7.7zM12 6.5C10 6.5 6 6 6 3.8 6 1 10.5 1 12 5c1.5-4 6-4 6-1.2C18 6 14 6.5 12 6.5z",
    phone:
      "M6.5 2 9.8 3l1 5-2.5 2c1 2.3 3.2 4.5 5.7 5.7l2-2.5 5 1 1 3.3c-.7 2.7-2.3 4.3-4.5 4.3C10 21.8 2.2 14 2.2 6.5 2.2 4.3 3.8 2.7 6.5 2z",
    mail: "M2 5h20l-10 8zm0 2.7V19h20V7.7l-10 8z",
    calendar: "M6 2h2.5v2h7V2H18v2h3v5H3V4h3zM3 10.5h18V22H3zm4 3v3h3v-3z",
    download: "M10.5 2h3v9.5H18l-6 6.5-6-6.5h4.5zM3 19.5h18V22H3z",
    globe:
      "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 2.3v6.5H8c.2-3 1.3-5.5 2.8-6.5zm2.4 0c1.5 1 2.6 3.5 2.8 6.5h-2.8zM5.7 10.8H4.2a8 8 0 0 1 3-5 15 15 0 0 0-1.5 5zm0 2.4a15 15 0 0 0 1.5 5 8 8 0 0 1-3-5zm2.3 0h2.8v6.5c-1.5-1-2.6-3.5-2.8-6.5zm5.2 6.5v-6.5H16c-.2 3-1.3 5.5-2.8 6.5z",
    fire: "M12.5 1.5c.5 4.5 6.5 6.5 6.5 13a7 7 0 0 1-14 0c0-3 1.5-4.8 3-6.3.2 1.8.8 2.8 1.8 3.3C9.5 8 10.5 4.5 12.5 1.5z",
    trophy:
      "M6 2h12v2h4v3.5c0 2.5-1.8 4.3-4.3 4.5a6 6 0 0 1-4.4 3.7V18H17v4H7v-4h3.7v-2.3A6 6 0 0 1 6.3 12C3.8 11.8 2 10 2 7.5V4h4zM4.2 6v1.5c0 1 .7 1.9 1.8 2.2V6zm15.6 0H18v3.7c1.1-.3 1.8-1.2 1.8-2.2z",
    music: "M9 3.5 21 1v15.5a3.5 3.5 0 1 1-2.5-3.3V6.5l-7 1.5v11a3.5 3.5 0 1 1-2.5-3.3z",
    plane: "M22.5 1.5 1 9.8l7.5 3.3zM22.5 1.5 14 22.5l-3.7-8z",
    shield: "M12 1.5 3 5v6.5c0 5.5 3.8 9.3 9 11 5.2-1.7 9-5.5 9-11V5z",
  });
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  /** A card with its middle at 0,0. */
  const card = (g, w, h, r = 56, fill = PAPER) => box(g, -w / 2, -h / 2, w, h, r, fill, true);
  /** The decimals of a price: none, or two. */
  const cents = v => (Number.isInteger(v) ? 0 : 2);
  /** A button that is pressed at `when`, and changes. */
  const key = (g, o, u, when, x, y, w, h, before, after) => {
    const on = u >= when;
    g.save();
    g.translate(x, y);
    const k = press(u - when);
    g.scale(k, k);
    box(g, -w / 2, -h / 2, w, h, h / 2, on && after ? PALE : o.color);
    o.say(on ? (after ?? before) : before, 0, 0, h * 0.46, {
      ink: on && after ? INK : o.on(o.color),
      weight: 700,
      most: w - 40,
    });
    g.restore();
  };
  /** Lines of a text, one under the other. */
  const lines = (o, rows, x, y, size, options) =>
    rows.forEach((r, i) => o.say(r, x, y + i * size * 1.28, size, options));
  /** A line that draws itself through some points. */
  const trace = (g, points, k) => {
    const far = [0];
    for (let i = 1; i < points.length; i++) {
      far.push(
        far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
      );
    }
    const end = far.at(-1) * clamp(k);
    g.beginPath();
    g.moveTo(...points[0]);
    let tip = points[0];
    for (let i = 1; i < points.length && far[i - 1] < end; i++) {
      const q = clamp((end - far[i - 1]) / (far[i] - far[i - 1] || 1));
      tip = [0, 1].map(n => points[i - 1][n] + (points[i][n] - points[i - 1][n]) * q);
      g.lineTo(...tip);
    }
    return tip;
  };
  /** Something for each item, one after the other. */
  const late = (u, i, step = 0.3) => u - 0.15 - i * step;
  const hue = (o, i) => [o.color, o.ink, o.color, "#ffffff"][i % 4];
  /** Pieces that fall over the whole frame, each from its own place and at its own pace. */
  const rain = (o, u, count, slow, fast, each) => {
    for (let i = 0; i < count; i++) {
      const speed = slow + o.random(i) * (fast - slow);
      const far = o.height + 200;
      const y = ((o.random(i + 300) * far + u * speed) % far) - 100;
      const x = o.random(i + 600) * o.width;
      each(i, x, y);
    }
  };

  Object.assign(window.GRAPHICS, {
    // ——— Social
    /** The heart of a double tap: it jumps in the middle and goes. */
    heart: {
      own: true,
      size: () => [420, 420],
      draw(g, o, u) {
        // Once: over a photo or a video, a heart that stays covers what was liked.
        const v = u;
        if (v > 1.4) return;
        const k = o.spring(v, 2.4, 8) * (1 - o.ease.in(o.seg(v, 1.05, 1.4)));
        burst(g, o, v - 0.12, 0, 0, 250, 12);
        g.save();
        g.rotate(-0.2 * Math.exp(-v * 5));
        g.shadowColor = "#0005";
        g.shadowBlur = 40;
        icon(g, o.icon ?? "heart", 0, 0, 330 * Math.max(0.001, k), o.color);
        g.restore();
      },
    },
    /** A whole profile, whose followers go up when it is followed. */
    profile: {
      size: o => [860, o.data ? 660 : o.text ? 545 : 480],
      draw(g, o, u) {
        const [, h] = this.size(o);
        card(g, 860, h);
        const top = -h / 2;
        g.lineWidth = 9;
        g.strokeStyle = o.color;
        g.beginPath();
        g.arc(0, top + 130, 102, -TAU / 4, -TAU / 4 + TAU * o.ease.out(o.seg(u, 0.2, 0.9)));
        g.stroke();
        face(g, o, 0, top + 130, 172, o.title);
        o.say(o.title, 0, top + 276, 58, {ink: INK, weight: 700, most: 760});
        if (o.text) o.say(o.text, 0, top + 340, 38, {ink: SOFT, weight: 540, most: 760});
        const when = 1.3;
        (o.data ?? []).slice(0, 3).forEach((d, i, all) => {
          const x = (i - (all.length - 1) / 2) * 260;
          const now = d.value * o.ease.out(o.seg(u, 0.2, 1.1)) + (i ? 0 : u >= when ? 1 : 0);
          o.say(o.number(now, digits(d.value)), x, top + 418, 54, {
            ink: INK,
            weight: 700,
            most: 240,
          });
          o.say(d.label, x, top + 472, 32, {ink: SOFT, weight: 540, most: 240});
        });
        key(g, o, u, when, 0, h / 2 - 90, 420, 108, o.words.follow, o.done ?? o.words.following);
        burst(g, o, u - when, 0, h / 2 - 90, 270, 14);
        pointer(g, o, u, when, 110, h / 2 - 76);
      },
    },
    /** Faces that join one by one, and how many they are. */
    people: {
      own: true,
      size: () => [820, 330],
      draw(g, o, u) {
        const all = o.pictures.length ? o.pictures.slice(0, 5) : Array(5).fill(null);
        all.forEach((p, i) => {
          const k = Math.max(0.001, o.spring(late(u, i, 0.14), 2.2, 7));
          g.save();
          g.translate((i - (all.length - 1) / 2) * 122, -70);
          g.scale(k, k);
          g.fillStyle = PAPER;
          g.beginPath();
          g.arc(0, 0, 90, 0, TAU);
          g.fill();
          const color = i % 2 ? INK : o.color;
          if (p) face(g, {...o, color, picture: p}, 0, 0, 160, "");
          else {
            // Nobody in particular: initials would be people that do not exist.
            g.beginPath();
            g.arc(0, 0, 80, 0, TAU);
            g.fillStyle = color;
            g.fill();
            g.clip();
            g.fillStyle = o.on(color);
            g.beginPath();
            g.arc(0, -18, 28, 0, TAU);
            g.ellipse(0, 70, 54, 52, 0, 0, TAU);
            g.fill();
          }
          g.restore();
        });
        const text = `${o.amount(roll(o, u, 1.5), digits(o.value))}${o.title ? ` ${o.title}` : ""}`;
        o.say(text, 0, 92, 78, {weight: 700, most: 820});
      },
    },
    /** A paper plane that takes it to somebody else. */
    send: {
      own: true,
      size: o => [760, o.text ? 420 : 330],
      draw(g, o, u) {
        const v = u % 2.4;
        const k = o.ease.inOut(o.seg(v, 0.15, 1.35));
        const at = q => [-330 + 660 * q, 90 - 230 * Math.sin(q * Math.PI * 0.72)];
        g.strokeStyle = o.ink;
        g.globalAlpha = 0.35 * (1 - o.seg(v, 1.8, 2.3));
        g.lineWidth = 8;
        g.lineCap = "round";
        g.setLineDash([4, 26]);
        g.beginPath();
        for (let i = 0; i <= 30; i++) g.lineTo(...at((i / 30) * k));
        g.stroke();
        g.setLineDash([]);
        const [x, y] = at(k);
        const [a, b] = at(Math.min(1, k + 0.02));
        g.globalAlpha = 1 - o.seg(v, 1.9, 2.3);
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(b - y || -1, a - x || 1) + 0.75);
        icon(g, "plane", 0, 0, 150, o.color);
        g.restore();
        g.globalAlpha = 1;
        if (o.text) o.say(o.text, 0, 175, 60, {weight: 680, most: 760});
      },
    },
    /** The bell rings, and its number goes up. */
    bell: {
      size: o => [340, o.text ? 440 : 340],
      draw(g, o, u) {
        const v = Math.max(0, (u % 2.2) - 0.35);
        const y = o.text ? -50 : 0;
        g.save();
        g.translate(0, y - 120);
        g.rotate(Math.sin(v * 24) * 0.38 * Math.exp(-v * 2.4));
        icon(g, "bell", 0, 120, 290, o.ink);
        g.restore();
        const k = Math.max(0.001, o.spring(u - 0.5, 2.4, 7));
        g.save();
        g.translate(98, y - 92);
        g.scale(k, k);
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(0, 0, 62, 0, TAU);
        g.fill();
        o.say(o.number(o.value ?? 1), 0, 0, 68, {ink: o.on(o.color), weight: 700, most: 100});
        g.restore();
        if (o.text) o.say(o.text, 0, 170, 58, {weight: 680});
      },
    },
    /** A question with two or more answers, that fill up. */
    poll: {
      size: o => [860, 170 + o.data.length * 132],
      draw(g, o, u) {
        const h = 170 + o.data.length * 132;
        card(g, 860, h);
        o.say(o.title, 0, -h / 2 + 82, 56, {ink: INK, weight: 700, most: 780});
        const sum = o.data.reduce((n, d) => n + d.value, 0) || 1;
        const most = Math.max(...o.data.map(d => d.value));
        o.data.forEach((d, i) => {
          const y = -h / 2 + 200 + i * 132;
          const k = o.ease.out(o.seg(u, 0.5 + i * 0.12, 1.5 + i * 0.12));
          box(g, -390, y - 52, 780, 104, 30, PALE);
          g.save();
          g.beginPath();
          g.roundRect(-390, y - 52, 780, 104, 30);
          g.clip();
          g.globalAlpha = d.value === most ? 1 : 0.35;
          g.fillStyle = o.color;
          g.fillRect(-390, y - 52, 780 * (d.value / sum) * k, 104);
          g.restore();
          // Over the bar or over the paper: a plate of its own keeps the letters legible.
          const text = `${Math.round((d.value / sum) * 100 * k)}%`;
          const w = o.wide(d.label, 44, 660) + 44;
          box(g, -374, y - 34, Math.min(w, 540), 68, 22, PAPER);
          o.say(d.label, -352, y, 44, {ink: INK, weight: 660, align: "left", most: 500});
          box(g, 374 - 136, y - 34, 136, 68, 22, PAPER);
          o.say(text, 374 - 68, y, 44, {ink: INK, weight: 700, most: 120});
        });
      },
    },
    /** A box to ask, and the question that is written in it. */
    ask: {
      size: () => [820, 400],
      draw(g, o, u) {
        box(g, -410, -200, 820, 400, 56, PAPER, true);
        box(g, -410, -200, 820, 170, 56, o.color);
        g.fillStyle = o.color;
        g.fillRect(-410, -100, 820, 70);
        o.say(o.title, 0, -115, 60, {ink: o.on(o.color), weight: 700, most: 740});
        box(g, -350, 15, 700, 130, 36, PALE);
        const text = o.text ?? "";
        const n = Math.ceil(text.length * o.seg(u, 0.6, 0.6 + text.length * 0.045));
        const shown = text.slice(0, n);
        if (shown) o.say(shown, 0, 80, 46, {ink: INK, weight: 600, most: 640});
        else if (u % 1 < 0.5) box(g, -3, 50, 6, 60, 3, SOFT);
      },
    },
    /** On air, with who is watching. */
    live: {
      size: o => [o.value === undefined ? 330 : 420 + o.wide(o.number(o.value), 62, 700), 130],
      draw(g, o, u) {
        const [w] = this.size(o);
        const label = o.text ?? o.words.live;
        box(g, -w / 2, -65, 330, 130, 34, o.color, true);
        g.fillStyle = o.on(o.color);
        g.globalAlpha = 0.45 + 0.55 * Math.abs(Math.cos(u * 3));
        g.beginPath();
        g.arc(-w / 2 + 48, 0, 16, 0, TAU);
        g.fill();
        g.globalAlpha = 1;
        o.say(label, -w / 2 + 194, 0, 60, {ink: o.on(o.color), weight: 700, most: 220});
        if (o.value !== undefined) {
          box(g, -w / 2 + 350, -65, w - 350, 130, 34, "#17171bd9");
          icon(g, "eye", -w / 2 + 405, 0, 58, PAPER);
          const now = o.number(roll(o, u, 1.4), 0);
          o.say(now, -w / 2 + 448, 0, 62, {ink: PAPER, weight: 700, align: "left", most: w - 465});
        }
      },
    },

    // ——— Messages
    /** A conversation, with the dots of who is writing. A line that starts with > is ours. */
    messages: {
      own: true,
      size: o => [
        860,
        o.items.reduce(
          (n, t) => n + 66 + o.lines(t.replace(/^>\s*/, ""), 48, 540, 560).length * 62,
          0,
        ),
      ],
      draw(g, o, u) {
        const [, all] = this.size(o);
        let y = -all / 2;
        o.items.forEach((raw, i) => {
          const mine = raw.startsWith(">");
          const rows = o.lines(raw.replace(/^>\s*/, ""), 48, 540, 560);
          const h = 40 + rows.length * 62;
          const v = u - i * 0.95;
          const w = Math.max(90, ...rows.map(r => o.wide(r, 48, 560))) + 80;
          if (v > 0) {
            const writes = v < 0.5 && !mine;
            const width = writes ? 170 : w;
            const x = mine ? 430 - width : -430;
            const k = o.spring(writes ? v : mine ? v : v - 0.5 + 0.12, 2.2, 8);
            g.save();
            g.translate(mine ? 430 : -430, y + h);
            g.scale(Math.max(0.001, k), Math.max(0.001, k));
            g.translate(mine ? -430 : 430, -(y + h));
            box(g, x, y, width, writes ? 102 : h, 46, mine ? o.color : PAPER, true);
            if (writes) {
              for (const d of [0, 1, 2]) {
                g.fillStyle = SOFT;
                g.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(v * 12 - d));
                g.beginPath();
                g.arc(x + 50 + d * 35, y + 51, 11, 0, TAU);
                g.fill();
              }
              g.globalAlpha = 1;
            } else {
              rows.forEach((r, n) =>
                o.say(r, x + 40, y + 51 + n * 62, 48, {
                  ink: mine ? o.on(o.color) : INK,
                  weight: 560,
                  align: "left",
                }),
              );
            }
            g.restore();
          }
          y += h + 26;
        });
      },
    },
    /** What somebody says, with the tail of the balloon. */
    speech: {
      size: o => {
        const rows = o.lines(o.text, 58, 640, 660);
        return [Math.max(...rows.map(r => o.wide(r, 58, 660))) + 120, rows.length * 74 + 150];
      },
      draw(g, o) {
        const [w, h] = this.size(o);
        const rows = o.lines(o.text, 58, 640, 660);
        box(g, -w / 2, -h / 2, w, h - 56, 56, PAPER, true);
        g.fillStyle = PAPER;
        g.beginPath();
        g.moveTo(-60, h / 2 - 70);
        g.lineTo(-90, h / 2);
        g.lineTo(20, h / 2 - 62);
        g.fill();
        lines(o, rows, 0, -28 - ((rows.length - 1) * 74) / 2, 58, {ink: INK, weight: 660});
      },
    },
    /** Somebody looks for something, and presses. */
    search: {
      size: () => [900, 150],
      draw(g, o, u) {
        box(g, -450, -75, 900, 150, 75, PAPER, true);
        g.strokeStyle = SOFT;
        g.lineWidth = 9;
        g.lineCap = "round";
        g.beginPath();
        g.arc(-372, -6, 24, 0, TAU);
        g.moveTo(-354, 13);
        g.lineTo(-338, 30);
        g.stroke();
        const long = 0.3 + o.text.length * 0.06;
        const shown = o.text.slice(0, Math.ceil(o.text.length * o.seg(u, 0.3, long)));
        const most = 560;
        if (shown) o.say(shown, -300, 0, 54, {ink: INK, weight: 580, align: "left", most});
        if (u < long + 0.3 && u % 0.8 < 0.45) {
          const x = -294 + (shown ? Math.min(most, o.wide(shown, 54, 580)) : 0);
          box(g, x, -34, 6, 68, 3, o.color);
        }
        const v = u - long - 0.35;
        const k = press(v);
        g.save();
        g.translate(372, 0);
        g.scale(k, k);
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(0, 0, 52, 0, TAU);
        g.fill();
        g.strokeStyle = o.on(o.color);
        g.beginPath();
        g.moveTo(-20, 0);
        g.lineTo(20, 0);
        g.moveTo(4, -17);
        g.lineTo(21, 0);
        g.lineTo(4, 17);
        g.stroke();
        g.restore();
      },
    },

    // ——— Calls to action
    /** Any button, pressed. */
    button: {
      size: o => [o.wide(o.text, 76, 700) + 170, 170],
      draw(g, o, u) {
        const w = o.wide(o.text, 76, 700) + 170;
        key(g, o, u, 1, 0, 0, w, 160, o.text, o.done);
        burst(g, o, u - 1, 0, 0, w * 0.6, 14);
        pointer(g, o, u, 1, w * 0.2, 22);
      },
    },
    /** An address that is written in its bar. */
    link: {
      size: o => [Math.max(560, o.wide(o.text, 60, 660) + 230), 150],
      draw(g, o, u) {
        const [w] = this.size(o);
        box(g, -w / 2, -75, w, 150, 75, PAPER, true);
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(-w / 2 + 75, 0, 50, 0, TAU);
        g.fill();
        icon(g, "globe", -w / 2 + 75, 0, 62, o.on(o.color));
        const n = Math.ceil(o.text.length * o.seg(u, 0.3, 0.3 + o.text.length * 0.05));
        if (n) {
          o.say(o.text.slice(0, n), -w / 2 + 155, 0, 60, {ink: INK, weight: 660, align: "left"});
        }
      },
    },
    /** An app that is downloaded and is ready to open. */
    install: {
      size: () => [900, 250],
      draw(g, o, u) {
        card(g, 900, 250);
        g.save();
        g.beginPath();
        g.roundRect(-410, -85, 170, 170, 40);
        g.clip();
        g.fillStyle = o.color;
        g.fillRect(-410, -85, 170, 170);
        const p = o.picture ?? o.logo;
        if (p) {
          const k = (o.picture ? 170 : 116) / Math.max(p.naturalWidth, p.naturalHeight, 1);
          const [w, h] = [p.naturalWidth * k, p.naturalHeight * k];
          g.drawImage(p, -325 - w / 2, -w / 2 + (w - h) / 2, w, h);
        } else o.say([...o.title][0], -325, 0, 96, {ink: o.on(o.color), weight: 700, quiet: true});
        g.restore();
        o.say(o.title, -205, o.text ? -30 : 0, 56, {
          ink: INK,
          weight: 700,
          align: "left",
          most: 360,
        });
        if (o.text) o.say(o.text, -205, 36, 38, {ink: SOFT, weight: 540, align: "left", most: 360});
        const k = o.seg(u, 1.05, 2.2);
        if (k > 0 && k < 1) {
          g.lineWidth = 11;
          g.strokeStyle = PALE;
          g.beginPath();
          g.arc(300, 0, 46, 0, TAU);
          g.stroke();
          g.strokeStyle = o.color;
          g.beginPath();
          g.arc(300, 0, 46, -TAU / 4, -TAU / 4 + TAU * o.ease.inOut(k));
          g.stroke();
          box(g, 284, -16, 32, 32, 8, o.color);
        } else
          key(
            g,
            o,
            k >= 1 ? 9 : u,
            1,
            300,
            0,
            230,
            96,
            o.words.get,
            k >= 1 ? (o.done ?? o.words.open) : undefined,
          );
        if (u < 1.9) pointer(g, o, u, 1, 320, 14);
      },
    },

    // ——— Selling
    /** What it cost is crossed out, and what it costs falls in. */
    price: {
      size: o => [
        Math.max(420, o.wide(o.amount(o.value, cents(o.value)), 190, 700) + 150),
        (o.from === undefined ? (o.title ? 350 : 300) : 410) +
          (o.title && o.from !== undefined ? 70 : 0),
      ],
      draw(g, o, u) {
        const [w, h] = this.size(o);
        const old = o.from !== undefined;
        card(g, w, h, 60);
        // The name goes first, then what it cost, then what it costs.
        const top = -h / 2 + (old && o.title ? 70 : 0);
        const y = old ? h / 2 - 150 : o.title ? 36 : 0;
        if (old) {
          const text = o.amount(o.from, cents(o.from));
          o.say(text, 0, top + 92, 84, {ink: SOFT, weight: 600});
          const long = o.wide(text, 84, 600) / 2 + 22;
          g.strokeStyle = o.color;
          g.lineWidth = 12;
          g.lineCap = "round";
          const k = o.ease.inOut(o.seg(u, 0.5, 0.85));
          if (k > 0) {
            g.beginPath();
            g.moveTo(-long, top + 106);
            g.lineTo(-long + 2 * long * k, top + 106 - 26 * k);
            g.stroke();
          }
        }
        const v = u - (old ? 0.85 : 0.1);
        if (v > 0) {
          const k = o.mix(1.9, 1, o.ease.out(o.seg(v, 0, 0.22)));
          g.save();
          g.translate(0, y);
          g.scale(k, k);
          g.globalAlpha = o.seg(v, 0, 0.1);
          o.say(o.amount(o.value, cents(o.value)), 0, 0, 190, {ink: INK, weight: 700});
          g.restore();
          burst(g, o, v - 0.15, 0, y, w * 0.62, 16);
        }
        if (o.title) o.say(o.title, 0, -h / 2 + 62, 46, {ink: SOFT, weight: 620, most: w - 60});
      },
    },
    /** A coupon with its code, that is cut. */
    coupon: {
      size: () => [880, 330],
      draw(g, o, u) {
        g.save();
        g.shadowColor = "#00000047";
        g.shadowBlur = 50;
        g.shadowOffsetY = 18;
        g.fillStyle = o.color;
        g.beginPath();
        g.roundRect(-440, -165, 880, 330, 44);
        // The two bites of a ticket.
        g.moveTo(180 + 34, -165);
        g.arc(180, -165, 34, 0, Math.PI, false);
        g.moveTo(180 + 34, 165);
        g.arc(180, 165, 34, 0, Math.PI, true);
        g.fill("evenodd");
        g.restore();
        const ink = o.on(o.color);
        g.strokeStyle = ink;
        g.lineWidth = 6;
        g.setLineDash([18, 16]);
        g.beginPath();
        g.moveTo(180, -120);
        g.lineTo(180, -120 + 240 * o.ease.inOut(o.seg(u, 0.35, 1)));
        g.stroke();
        g.setLineDash([]);
        if (o.title) o.say(o.title, -130, -72, 50, {ink, weight: 620, most: 540});
        o.say(o.text, -130, o.title ? 32 : 0, 108, {ink, weight: 700, most: 540});
        const k = Math.max(0.001, o.spring(u - 0.8, 2.2, 7));
        g.save();
        g.translate(310, 0);
        g.rotate(-0.12);
        g.scale(k, k);
        if (o.value === undefined) icon(g, "gift", 0, 0, 130, ink);
        else o.say(o.amount(o.value, digits(o.value)), 0, 0, 92, {ink, weight: 700, most: 210});
        g.restore();
      },
    },
    /** Something goes in the cart, and the number grows. */
    cart: {
      size: () => [420, 420],
      draw(g, o, u) {
        const hit = u - 1;
        const push = hit > 0 ? Math.exp(-hit * 7) * 18 : 0;
        icon(g, "cart", 0, 40 + push, 300, o.ink);
        const k = o.seg(u, 0.25, 1);
        if (k > 0 && k < 1) {
          g.save();
          g.translate(14, -190 + 190 * o.ease.in(k));
          g.rotate(k * 1.4);
          box(g, -48, -48, 96, 96, 20, o.color);
          g.restore();
        }
        const z = Math.max(0.001, o.spring(hit, 2.4, 7));
        g.save();
        g.translate(130, -90);
        g.scale(z, z);
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(0, 0, 64, 0, TAU);
        g.fill();
        o.say(o.number(o.value ?? 1), 0, 0, 70, {ink: o.on(o.color), weight: 700, most: 104});
        g.restore();
      },
    },

    // ——— Numbers
    /** A line that climbs, with its last value. */
    line: {
      own: true,
      size: () => [900, 620],
      draw(g, o, u) {
        const most = Math.max(...o.data.map(d => d.value), 1e-9);
        const points = o.data.map((d, i) => [
          -400 + (800 * i) / (o.data.length - 1),
          200 - 400 * (d.value / most),
        ]);
        const k = o.ease.inOut(o.seg(u, 0.1, 1.6));
        g.lineWidth = 3;
        g.strokeStyle = o.ink;
        g.globalAlpha = 0.16;
        for (const y of [-200, -67, 67, 200]) {
          g.beginPath();
          g.moveTo(-430, y);
          g.lineTo(430, y);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.lineWidth = 16;
        g.lineJoin = g.lineCap = "round";
        g.strokeStyle = o.color;
        const tip = trace(g, points, k);
        g.stroke();
        g.save();
        g.lineTo(tip[0], 210);
        g.lineTo(-400, 210);
        g.globalAlpha = 0.16;
        g.fillStyle = o.color;
        g.fill();
        g.restore();
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(...tip, 24, 0, TAU);
        g.fill();
        g.fillStyle = PAPER;
        g.beginPath();
        g.arc(...tip, 11, 0, TAU);
        g.fill();
        const now = o.data.at(-1).value;
        g.globalAlpha = o.seg(u, 1.4, 1.7);
        const text = o.amount(now, digits(now));
        const w = o.wide(text, 64, 700);
        o.say(text, Math.min(tip[0], 440 - w / 2), tip[1] - 70, 64, {weight: 700});
        g.globalAlpha = 1;
        o.data.forEach((d, i) =>
          o.say(d.label, points[i][0], 262, 38, {weight: 580, most: 800 / o.data.length - 8}),
        );
      },
    },
    /** A ring in parts, with the name of each. */
    pie: {
      own: true,
      size: o => [860, 480 + Math.ceil(o.data.length / 2) * 74],
      draw(g, o, u) {
        const h = 480 + Math.ceil(o.data.length / 2) * 74;
        const y = -h / 2 + 220;
        const sum = o.data.reduce((n, d) => n + d.value, 0) || 1;
        const shades = [1, 0.62, 0.4, 0.26, 0.17, 0.1];
        let from = 0;
        const k = o.ease.inOut(o.seg(u, 0.1, 1.3));
        o.data.forEach((d, i) => {
          const part = d.value / sum;
          const [a, b] = [from, from + part].map(x => -TAU / 4 + TAU * Math.min(x, k));
          from += part;
          g.globalAlpha = shades[i];
          g.strokeStyle = i ? o.ink : o.color;
          g.lineWidth = 88;
          if (b > a) {
            g.beginPath();
            g.arc(0, y, 160, a, b);
            g.stroke();
          }
          const x = i % 2 ? 40 : -400;
          const row = -h / 2 + 480 + Math.floor(i / 2) * 74;
          box(g, x, row - 18, 36, 36, 10, i ? o.ink : o.color);
          g.globalAlpha = o.seg(late(u, i, 0.12), 0, 0.3);
          o.say(`${d.label} ${Math.round(part * 100)}%`, x + 54, row, 44, {
            weight: 620,
            align: "left",
            most: 320,
          });
        });
        g.globalAlpha = 1;
        const first = o.data[0].value / sum;
        o.say(`${Math.round(first * 100 * o.seg(u, 0.1, 1.3))}%`, 0, y, 88, {
          weight: 700,
          most: 210,
        });
      },
    },
    /** Bars that lie down, the largest first. */
    ranking: {
      own: true,
      size: o => [900, o.data.length * 128],
      draw(g, o, u) {
        const list = [...o.data].sort((a, b) => b.value - a.value);
        const most = list[0].value || 1;
        list.forEach((d, i) => {
          const y = (i - (list.length - 1) / 2) * 128;
          const k = o.ease.out(o.seg(late(u, i, 0.13), 0, 0.8));
          o.say(d.label, -450, y - 32, 44, {weight: 640, align: "left", most: 620});
          const text = o.amount(d.value * k, digits(d.value));
          o.say(text, 450 - o.wide(text, 44, 700), y - 32, 44, {weight: 700, align: "left"});
          g.globalAlpha = 0.14;
          box(g, -450, y + 4, 900, 38, 19, o.ink);
          g.globalAlpha = 1;
          box(
            g,
            -450,
            y + 4,
            Math.max(38, 900 * (d.value / most) * k),
            38,
            19,
            i ? o.ink : o.color,
          );
        });
      },
    },
    /** Two values, one against the other. */
    versus: {
      own: true,
      size: () => [900, 520],
      draw(g, o, u) {
        const most = Math.max(...o.data.map(d => d.value), 1e-9);
        o.data.slice(0, 2).forEach((d, i) => {
          const k = o.ease.out(o.seg(late(u, i, 0.45), 0, 0.8));
          const x = i ? 235 : -235;
          const h = Math.max(110, 300 * (d.value / most)) * k;
          box(g, x - 190, 190 - h, 380, h, 34, i ? o.color : o.ink);
          g.globalAlpha = o.seg(k, 0.4, 0.8);
          o.say(o.amount(d.value * k, digits(d.value)), x, 190 - h - 58, 92, {
            weight: 700,
            most: 400,
          });
          o.say(d.label, x, 232, 46, {weight: 620, most: 400});
          g.globalAlpha = 1;
        });
      },
    },
    /** A needle that goes up to a value of 0 to 100. */
    gauge: {
      size: o => [620, o.title ? 470 : 400],
      draw(g, o, u) {
        const y = o.title ? 75 : 110;
        const now = clamp((roll(o, u, 1.5) / 100) * (1 + 0.04 * Math.sin(u * 9) * Math.exp(-u)));
        g.lineCap = "round";
        g.lineWidth = 50;
        g.strokeStyle = o.ink;
        g.globalAlpha = 0.16;
        g.beginPath();
        g.arc(0, y, 260, Math.PI, 0);
        g.stroke();
        g.globalAlpha = 1;
        g.strokeStyle = o.color;
        g.beginPath();
        g.arc(0, y, 260, Math.PI, Math.PI * (1 + Math.max(0.001, now)));
        g.stroke();
        g.save();
        g.translate(0, y);
        g.rotate(Math.PI * (now - 0.5));
        g.fillStyle = o.ink;
        g.beginPath();
        g.moveTo(-13, 0);
        g.lineTo(0, -200);
        g.lineTo(13, 0);
        g.arc(0, 0, 13, 0, Math.PI);
        g.fill();
        g.restore();
        o.say(o.amount(roll(o, u, 1.5), digits(o.value)), 0, y + 74, 92, {weight: 700});
        if (o.title) o.say(o.title, 0, y + 146, 46, {weight: 600, most: 600});
      },
    },
    /** How much it went up, or down. */
    trend: {
      size: o => [o.wide(o.amount(o.value, digits(o.value)), 200, 700) + 260, o.title ? 330 : 240],
      draw(g, o, u) {
        const [w] = this.size(o);
        const y = o.title ? -45 : 0;
        const up = o.value >= (o.from ?? 0);
        const k = o.spring(u - 0.2, 2, 6);
        g.save();
        g.translate(-w / 2 + 100, y + (up ? 1 : -1) * 90 * (1 - k));
        if (!up) g.rotate(Math.PI);
        g.fillStyle = o.color;
        g.beginPath();
        g.moveTo(0, -100);
        g.lineTo(92, 10);
        g.lineTo(38, 10);
        g.lineTo(38, 100);
        g.lineTo(-38, 100);
        g.lineTo(-38, 10);
        g.lineTo(-92, 10);
        g.fill();
        g.restore();
        const text = o.amount(roll(o, u, 1.3), digits(o.value));
        o.say(text, -w / 2 + 230, y, 200, {weight: 700, align: "left"});
        if (o.title) o.say(o.title, 0, 120, 54, {weight: 600, most: w});
      },
    },
    /** So many people out of ten. */
    crowd: {
      own: true,
      size: o => [860, o.title ? 470 : 380],
      draw(g, o, u) {
        const total = Math.min(10, Math.max(2, Math.round(o.total ?? 10)));
        const row = total > 5 ? Math.ceil(total / 2) : total;
        const top = o.title ? -45 : 0;
        for (let i = 0; i < total; i++) {
          const x = ((i % row) - (row - 1) / 2) * 164;
          const y = top + (total > row ? (Math.floor(i / row) - 0.5) * 190 : 0);
          const k = Math.max(0.001, o.spring(u - i * 0.05, 2.2, 8));
          const on = o.ease.out(o.seg(u, 0.6 + i * 0.09, 0.8 + i * 0.09)) * (i < o.value ? 1 : 0);
          const person = fill => {
            g.fillStyle = fill;
            g.beginPath();
            g.arc(x, y - 46, 33 * k, 0, TAU);
            g.fill();
            g.beginPath();
            g.roundRect(x - 48 * k, y - 4, 96 * k, 88 * k, [48 * k, 48 * k, 14, 14]);
            g.fill();
          };
          g.globalAlpha = 0.22;
          person(o.ink);
          g.globalAlpha = on;
          person(o.color);
          g.globalAlpha = 1;
        }
        if (o.title) o.say(o.title, 0, 185, 56, {weight: 660, most: 860});
      },
    },
    /** What happened, and when: "2024: Opened". */
    timeline: {
      own: true,
      size: o => [860, o.items.length * 150],
      draw(g, o, u) {
        const h = o.items.length * 150;
        const k = o.ease.inOut(o.seg(u, 0.1, 0.3 + o.items.length * 0.3));
        g.globalAlpha = 0.2;
        box(g, -396, -h / 2 + 75, 12, h - 150, 6, o.ink);
        g.globalAlpha = 1;
        box(g, -396, -h / 2 + 75, 12, (h - 150) * k, 6, o.color);
        o.items.forEach((t, i) => {
          const v = late(u, i);
          const y = -h / 2 + 75 + i * 150;
          const q = Math.max(0.001, o.spring(v, 2.4, 8));
          g.fillStyle = o.color;
          g.beginPath();
          g.arc(-390, y, 30 * q, 0, TAU);
          g.fill();
          const [, when, what] = /^([^:]{1,16}):\s*(.+)$/.exec(t) ?? [, "", t];
          g.globalAlpha = o.seg(v, 0, 0.25);
          const x = -320 + (1 - o.ease.out(o.seg(v, 0, 0.4))) * 60;
          if (when) o.say(when, x, y - 30, 40, {weight: 700, align: "left", most: 740});
          o.say(what, x, when ? y + 26 : y, 54, {weight: 640, align: "left", most: 740});
          g.globalAlpha = 1;
        });
      },
    },
    /** Where we are: some steps done, one now. */
    steps: {
      own: true,
      size: () => [900, 250],
      draw(g, o, u) {
        const n = o.items.length;
        const gap = 760 / Math.max(1, n - 1);
        const now = o.value ?? n;
        const k = (Math.min(now, n) - 1) * o.ease.inOut(o.seg(u, 0.2, 0.4 + now * 0.35));
        g.globalAlpha = 0.2;
        box(g, -380, -56, 760, 14, 7, o.ink);
        g.globalAlpha = 1;
        box(g, -380, -56, Math.max(14, gap * k), 14, 7, o.color);
        o.items.forEach((t, i) => {
          const x = -380 + i * gap;
          const on = k >= i - 0.02;
          const pop = on ? 1 + 0.25 * Math.sin(Math.PI * clamp((k - i) * 3)) : 1;
          g.fillStyle = on ? o.color : o.back;
          g.strokeStyle = on ? o.color : o.ink;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(x, -49, 46 * pop, 0, TAU);
          g.fill();
          g.stroke();
          if (on && i + 1 < now) icon(g, "check", x, -49, 48, o.on(o.color));
          else o.say(String(i + 1), x, -49, 48, {ink: on ? o.on(o.color) : o.ink, weight: 700});
          const rows = o.lines(t, 36, Math.min(gap - 16, 300), 620).slice(0, 2);
          lines(o, rows, x, 44, 36, {weight: 620, most: Math.min(gap - 10, 300)});
        });
      },
    },
    /** Things that get done, one by one. */
    checklist: {
      own: true,
      size: o => [860, o.items.length * 126 + 70],
      draw(g, o, u) {
        const h = o.items.length * 126 + 70;
        const come = o.spring(u, 2.1, 7);
        g.scale(Math.max(0.001, come), Math.max(0.001, come));
        card(g, 860, h);
        o.items.forEach((t, i) => {
          const y = -h / 2 + 98 + i * 126;
          const v = u - 0.5 - i * 0.45;
          box(g, -380, y - 38, 76, 76, 22, v > 0 ? o.color : PALE);
          if (v > 0) {
            g.save();
            g.beginPath();
            g.rect(-380, y - 38, 76 * o.ease.out(o.seg(v, 0, 0.25)), 76);
            g.clip();
            icon(g, "check", -342, y, 50, o.on(o.color));
            g.restore();
          }
          o.say(t, -276, y, 52, {ink: INK, weight: 620, align: "left", most: 650});
        });
      },
    },

    // ——— Things and places
    /** A pin that falls on the place. */
    pin: {
      own: true,
      size: o => [Math.max(420, o.wide(o.title, 72, 700)), o.text ? 560 : 490],
      draw(g, o, u) {
        const base = o.text ? 50 : 85;
        const k = o.seg(u, 0.05, 0.4);
        const hit = u - 0.4;
        const jump = hit > 0 ? Math.abs(Math.sin(hit * 9)) * 40 * Math.exp(-hit * 5) : 0;
        for (const d of [0, 0.5]) {
          const w = ((hit - d) / 1.4) % 1;
          if (hit < d) continue;
          g.globalAlpha = (1 - w) * 0.6;
          g.strokeStyle = o.color;
          g.lineWidth = 8;
          g.beginPath();
          g.ellipse(0, base, 40 + 170 * w, 14 + 52 * w, 0, 0, TAU);
          g.stroke();
        }
        g.globalAlpha = o.seg(u, 0, 0.12);
        icon(g, "pin", 0, base - 146 - jump - (1 - k * k) * 500, 300, o.color);
        g.globalAlpha = o.seg(u, 0.5, 0.8);
        o.say(o.title, 0, base + 118, 72, {weight: 700, most: 900});
        if (o.text) o.say(o.text, 0, base + 190, 44, {weight: 560, most: 900});
        g.globalAlpha = 1;
      },
    },
    /** A leaf of the calendar that turns to the day. "24" and "October". */
    date: {
      size: o => [430, o.text ? 570 : 470],
      draw(g, o, u) {
        const y = o.text ? -50 : 0;
        box(g, -215, y - 235, 430, 470, 52, PAPER, true);
        box(g, -215, y - 235, 430, 130, 52, o.color);
        g.fillStyle = o.color;
        g.fillRect(-215, y - 165, 430, 60);
        for (const x of [-100, 100]) box(g, x - 11, y - 268, 22, 76, 11, o.ink);
        const k = o.ease.inOut(o.seg(u, 0.3, 0.8));
        g.save();
        g.translate(0, y + 62);
        g.scale(1, Math.max(0.02, Math.abs(Math.cos(k * Math.PI))));
        const day = o.title.trim();
        if (k > 0.5) o.say(day, 0, 0, 230, {ink: INK, weight: 700, most: 370});
        g.restore();
        if (o.text) o.say(o.text, 0, y + 285, 54, {weight: 680, most: 700});
        for (let i = 0; i < 5; i++) {
          g.fillStyle = o.on(o.color);
          g.globalAlpha = 0.55;
          g.beginPath();
          g.arc((i - 2) * 58, y - 148, 9, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1;
      },
    },
    /** A stopwatch that runs to its seconds, or down from them. */
    timer: {
      size: () => [560, 460],
      draw(g, o, u) {
        const long = Math.min(2.2, Math.max(1, Math.abs(o.value - (o.from ?? 0)) / 4));
        const now = Math.round(roll({...o, from: o.from ?? 0}, u, long));
        g.lineWidth = 24;
        g.strokeStyle = o.ink;
        g.globalAlpha = 0.16;
        g.beginPath();
        g.arc(0, 20, 200, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
        g.strokeStyle = o.color;
        g.lineCap = "round";
        const k = o.ease.out(o.seg(u, 0, long));
        g.beginPath();
        g.arc(0, 20, 200, -TAU / 4, -TAU / 4 + TAU * Math.max(0.001, k * 0.9999));
        g.stroke();
        box(g, -34, -226, 68, 30, 10, o.ink);
        const two = n => String(Math.floor(n)).padStart(2, "0");
        o.say(`${two(now / 60)}:${two(now % 60)}`, 0, 20, 118, {weight: 700, even: true});
      },
    },
    /** A switch that is turned on. */
    toggle: {
      size: o => [o.wide(o.text, 64, 660) + 330, 170],
      draw(g, o, u) {
        const [w] = this.size(o);
        box(g, -w / 2, -85, w, 170, 60, PAPER, true);
        o.say(o.text, -w / 2 + 56, 0, 64, {ink: INK, weight: 660, align: "left"});
        const k = o.ease.inOut(o.seg(u, 0.9, 1.15));
        const x = w / 2 - 216;
        box(g, x, -46, 164, 92, 46, "#c9c9d1");
        g.globalAlpha = k;
        box(g, x, -46, 164, 92, 46, o.color);
        g.globalAlpha = 1;
        g.fillStyle = PAPER;
        g.beginPath();
        g.arc(x + 46 + 72 * k, 0, 36, 0, TAU);
        g.fill();
        pointer(g, o, u, 0.95, x + 80, 10);
      },
    },
    /** It loads, and it is ready. */
    loading: {
      size: () => [780, 250],
      draw(g, o, u) {
        const k = o.ease.inOut(o.seg(u, 0.2, 1.7));
        const ok = u - 1.75;
        g.globalAlpha = 0.18;
        box(g, -390, 20, 780, 56, 28, o.ink);
        g.globalAlpha = 1;
        box(g, -390, 20, Math.max(56, 780 * k), 56, 28, o.color);
        if (ok < 0) {
          o.say(o.title ?? "", -390, -50, 58, {weight: 660, align: "left", most: 560});
          const text = `${Math.round(k * 100)}%`;
          o.say(text, 390 - o.wide(text, 58, 700), -50, 58, {weight: 700, align: "left"});
        } else {
          const z = Math.max(0.001, o.spring(ok, 2.4, 7));
          const text = o.done ?? o.words.ready;
          const w = o.wide(text, 64, 700);
          icon(g, "check", -w / 2 - 20, -50, 74 * z, o.color);
          o.say(text, 40, -50, 64, {weight: 700, most: 700});
        }
      },
    },
    /** An award, with its ribbon. Only one that was really won. */
    award: {
      size: o => [Math.max(460, o.wide(o.title, 64, 700)), o.text ? 640 : 570],
      draw(g, o, u) {
        const y = o.text ? -110 : -75;
        g.fillStyle = o.color;
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(side * 20, y + 90);
          g.lineTo(side * 130, y + 270);
          g.lineTo(side * 72, y + 262);
          g.lineTo(side * 40, y + 300);
          g.lineTo(-side * 30, y + 110);
          g.fill();
        }
        g.save();
        g.translate(0, y);
        g.rotate(Math.sin(u * 1.2) * 0.05);
        g.beginPath();
        for (let i = 0; i < 80; i++) {
          const a = (i / 80) * TAU;
          const r = 164 + 10 * Math.cos(a * 20);
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
        g.fillStyle = PAPER;
        g.beginPath();
        g.arc(0, 0, 124, 0, TAU);
        g.fill();
        icon(g, o.icon ?? "trophy", 0, 0, 140 * Math.max(0.001, o.spring(u - 0.3, 2.2, 7)), INK);
        g.restore();
        o.say(o.title, 0, y + 352, 64, {weight: 700, most: 900});
        if (o.text) o.say(o.text, 0, y + 420, 44, {weight: 560, most: 900});
      },
    },
    /** One icon, large, with what it means. */
    icon: {
      size: o => [Math.max(330, o.title ? o.wide(o.title, 64, 700) : 0), o.title ? 440 : 330],
      draw(g, o, u) {
        const y = o.title ? -55 : 0;
        const k = Math.max(0.001, o.spring(u, 2, 6));
        box(g, -150, y - 150, 300, 300, 86, o.color, true);
        g.save();
        g.translate(0, y);
        g.rotate((1 - k) * -0.7);
        icon(g, o.icon ?? "bolt", 0, 0, 176 * k, o.on(o.color));
        g.restore();
        if (o.title) o.say(o.title, 0, 165, 64, {weight: 700, most: 860});
      },
    },
    /** Pictures or logos in rows, one after the other. */
    logos: {
      own: true,
      size: o => {
        const n = o.pictures.length;
        const row = n > 4 ? 3 : n > 2 ? 2 : n || 1;
        return [row * 290, Math.ceil(n / row) * 210];
      },
      draw(g, o, u) {
        const n = o.pictures.length;
        const row = n > 4 ? 3 : n > 2 ? 2 : n || 1;
        const rows = Math.ceil(n / row);
        o.pictures.forEach((p, i) => {
          const k = Math.max(0.001, o.spring(late(u, i, 0.12), 2.1, 7));
          const last = Math.floor(i / row) === rows - 1 ? n - row * (rows - 1) : row;
          g.save();
          g.translate(
            ((i % row) - (last - 1) / 2) * 290,
            (Math.floor(i / row) - (rows - 1) / 2) * 210,
          );
          g.scale(k, k);
          card(g, 264, 184, 34);
          const z = Math.min(204 / (p.naturalWidth || 1), 120 / (p.naturalHeight || 1));
          const [w, h] = [p.naturalWidth * z, p.naturalHeight * z];
          g.drawImage(p, -w / 2, -h / 2, w, h);
          g.restore();
        });
      },
    },
    /** The song that is playing: also a way to give its credit. */
    player: {
      size: () => [880, 230],
      draw(g, o, u) {
        card(g, 880, 230);
        g.save();
        g.translate(-325, 0);
        g.rotate(u * 1.1);
        g.fillStyle = INK;
        g.beginPath();
        g.arc(0, 0, 80, 0, TAU);
        g.fill();
        if (o.picture) face(g, o, 0, 0, 132, o.title);
        g.fillStyle = o.color;
        g.beginPath();
        g.arc(0, 0, 32, 0, TAU);
        g.fill();
        g.fillStyle = PAPER;
        g.fillRect(-4, -26, 8, 14);
        g.beginPath();
        g.arc(0, 0, 8, 0, TAU);
        g.fill();
        g.restore();
        o.say(o.title, -215, o.text ? -46 : -16, 52, {
          ink: INK,
          weight: 700,
          align: "left",
          most: 440,
        });
        if (o.text) o.say(o.text, -215, 14, 38, {ink: SOFT, weight: 540, align: "left", most: 440});
        box(g, -215, 62, 440, 10, 5, PALE);
        box(g, -215, 62, 440 * clamp(u / 12), 10, 5, o.color);
        for (let i = 0; i < 5; i++) {
          // They move with the beat, each in its own way.
          const wave = Math.abs(Math.sin((u / o.beat) * Math.PI * (0.5 + 0.18 * i) + i));
          const h = 26 + 90 * wave;
          box(g, 280 + i * 27, -h / 2, 16, h, 8, o.color);
        }
      },
    },
    /** Lines of code or commands that are typed. */
    code: {
      size: o => [920, 130 + o.items.length * 66],
      draw(g, o, u) {
        const h = 130 + o.items.length * 66;
        card(g, 920, h, 36, "#16181d");
        // On a dark background only its edge says that it is a window.
        g.strokeStyle = "#ffffff2e";
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(-460, -h / 2, 920, h, 36);
        g.stroke();
        ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
          g.fillStyle = c;
          g.beginPath();
          g.arc(-412 + i * 42, -h / 2 + 46, 13, 0, TAU);
          g.fill();
        });
        let left = Math.floor((u - 0.25) * 32);
        o.items.forEach((t, i) => {
          if (left <= 0) return;
          const shown = t.slice(0, left);
          left -= t.length + 4;
          const y = -h / 2 + 122 + i * 66;
          // A comment or an answer is quieter than what is typed.
          const ink = /^(#|\/\/|→|✓)/.test(t) ? "#9aa3b2" : "#f2f4f8";
          if (shown.trim())
            o.say(shown, -420, y, 44, {ink, weight: 500, align: "left", most: 840, mono: true});
          if (left <= 0)
            box(g, -410 + Math.min(830, o.wide(shown, 44, 500, true)), y - 26, 20, 52, 3, o.color);
        });
      },
    },

    // ——— Over the whole frame
    /** An arrow drawn by hand, to a point. */
    arrow: {
      full: true,
      draw(g, o, u) {
        const [x, y] = o.to;
        const side = x > o.width / 2 ? -1 : 1;
        const down = y > o.height / 2 ? -1 : 1;
        const from = [x + side * 330, y + down * 330];
        const bend = [x + side * 330, y + down * 40];
        const end = [x + side * 34, y + down * 12];
        const points = Array.from({length: 31}, (_, i) => {
          const k = i / 30;
          return [0, 1].map(
            n => (1 - k) ** 2 * from[n] + 2 * k * (1 - k) * bend[n] + k * k * end[n],
          );
        });
        g.lineCap = g.lineJoin = "round";
        for (const [w, c] of [
          [30, PAPER],
          [16, o.color],
        ]) {
          g.lineWidth = w;
          g.strokeStyle = c;
          trace(g, points, o.ease.inOut(o.seg(u, 0.05, 0.6)));
          g.stroke();
          const k = o.seg(u, 0.55, 0.75);
          if (k > 0) {
            for (const [dx, dy] of [
              [side * 74, -46],
              [side * 74, 58],
            ]) {
              g.beginPath();
              g.moveTo(...end);
              g.lineTo(end[0] + dx * k, end[1] + dy * k);
              g.stroke();
            }
          }
        }
        if (o.text) {
          const w = o.wide(o.text, 54, 680) + 70;
          const cx = clamp(from[0], w / 2 + 30, o.width - w / 2 - 30);
          const cy = from[1] + down * 62;
          box(g, cx - w / 2, cy - 54, w, 108, 32, PAPER, true);
          o.say(o.text, cx, cy, 54, {ink: INK, weight: 680});
        }
      },
    },
    /** A circle around a thing, drawn twice, as by hand. */
    ring: {
      full: true,
      draw(g, o, u) {
        const [x, y] = o.to;
        const r = 130 * (o.size ?? 1);
        g.lineCap = "round";
        for (const [w, c] of [
          [30, PAPER],
          [15, o.color],
        ]) {
          g.lineWidth = w;
          g.strokeStyle = c;
          const points = Array.from({length: 121}, (_, i) => {
            const a = -2.4 + (i / 120) * TAU * 1.9;
            const q = r * (1 + 0.05 * Math.sin(i * 0.11) + i * 0.0007);
            return [x + Math.cos(a) * q * 1.18, y + Math.sin(a) * q];
          });
          trace(g, points, o.ease.inOut(o.seg(u, 0.05, 0.85)));
          g.stroke();
        }
      },
    },
    /** Everything goes dark but one place. */
    spotlight: {
      full: true,
      draw(g, o, u, gone) {
        const [x, y] = o.to;
        const k = o.ease.out(o.seg(u, 0, 0.6)) * (1 - gone);
        const r = o.mix(o.height, 200 * (o.size ?? 1), k);
        g.fillStyle = `rgba(0,0,0,${0.66 * k})`;
        g.beginPath();
        g.rect(0, 0, o.width, o.height);
        g.arc(x, y, r, 0, TAU, true);
        g.fill();
        g.globalAlpha = k;
        g.strokeStyle = o.color;
        g.lineWidth = 10;
        g.beginPath();
        g.arc(x, y, r + 5 + 6 * Math.sin(u * 4), 0, TAU);
        g.stroke();
      },
    },
    /** The frame of a camera that is recording. */
    rec: {
      full: true,
      draw(g, o, u) {
        const [x, y, w, h] = o.zone;
        g.strokeStyle = o.ink;
        g.lineWidth = 9;
        g.lineCap = "round";
        const l = 110 * o.ease.out(o.seg(u, 0, 0.4));
        for (const [cx, cy, a, b] of [
          [x, y, 1, 1],
          [x + w, y, -1, 1],
          [x, y + h, 1, -1],
          [x + w, y + h, -1, -1],
        ]) {
          g.beginPath();
          g.moveTo(cx + a * l, cy);
          g.lineTo(cx, cy);
          g.lineTo(cx, cy + b * l);
          g.stroke();
        }
        if (u % 1 < 0.6) {
          g.fillStyle = "#ff2d2d";
          g.beginPath();
          g.arc(x + 74, y + 78, 21, 0, TAU);
          g.fill();
        }
        o.say("REC", x + 112, y + 78, 52, {weight: 700, align: "left"});
        const two = n => String(Math.floor(n)).padStart(2, "0");
        const text = `00:${two(u)}:${two((u % 1) * 24)}`;
        o.say(text, x + w - 50 - o.wide("00:00:00", 48, 600), y + 78, 48, {
          weight: 600,
          align: "left",
          even: true,
        });
      },
    },
    /** A band with a text that never stops. */
    ticker: {
      full: true,
      draw(g, o, u, gone) {
        const h = 118;
        const [, top, , tall] = o.zone;
        const come = o.ease.out(o.seg(u, 0, 0.4)) * (1 - gone);
        const y = (o.position ?? "bottom").startsWith("top") ? top + h / 2 : top + tall - h / 2;
        g.save();
        g.translate(-(1 - come) * o.width, 0);
        g.fillStyle = o.color;
        g.fillRect(0, y - h / 2, o.width, h);
        const text = `${o.text}   •   `;
        const w = Math.max(200, o.wide(text, 58, 700));
        for (let x = -((u * 230) % w); x < o.width; x += w) {
          // Told once: it is the same text again and again.
          o.say(text, x, y, 58, {ink: o.on(o.color), weight: 700, align: "left", quiet: true});
        }
        g.restore();
      },
    },
    /** How much of the video is left, in a line over everything. */
    timebar: {
      full: true,
      draw(g, o) {
        const top = !(o.position ?? "top").startsWith("bottom");
        const y = top ? 0 : o.height - 16;
        g.globalAlpha = 0.25;
        g.fillStyle = o.ink;
        g.fillRect(0, y, o.width, 16);
        g.globalAlpha = 1;
        g.fillStyle = o.color;
        g.fillRect(0, y, o.width * clamp(o.t / o.seconds), 16);
      },
    },
    /** Paper that is thrown from both sides. */
    confetti: {
      full: true,
      draw(g, o, u) {
        for (let i = 0; i < 130; i++) {
          const side = i % 2 ? 1 : -1;
          const v = u - o.random(i) * 0.25;
          if (v < 0) continue;
          const out = 500 + o.random(i + 200) * 900;
          const up = 1500 + o.random(i + 400) * 1300;
          const slow = 1 - Math.exp(-v * 1.6);
          const x = o.width / 2 + side * o.width * 0.55 - side * out * slow;
          const y = o.height * 0.82 - (up * slow) / 1.6 + 520 * v * v * 0.7;
          if (y > o.height + 60) continue;
          g.save();
          g.translate(x + Math.sin(v * 4 + i) * 26, y);
          g.rotate(v * (4 + (i % 5)) * side);
          g.scale(1, Math.cos(v * 9 + i));
          g.fillStyle = hue(o, i);
          g.fillRect(-15, -9, 30, 18);
          g.restore();
        }
      },
    },
    /** Rockets that open in the sky. */
    fireworks: {
      full: true,
      draw(g, o, u) {
        for (let n = 0; n < Math.ceil(u / 0.55) + 1; n++) {
          const v = u - n * 0.55;
          if (v < 0 || v > 2) continue;
          const x = o.width * (0.18 + 0.64 * o.random(n + 11));
          const y = o.height * (0.16 + 0.3 * o.random(n + 31));
          if (v < 0.4) {
            g.fillStyle = hue(o, n);
            g.beginPath();
            g.arc(x, o.mix(o.height, y, o.ease.out(v / 0.4)), 9, 0, TAU);
            g.fill();
            continue;
          }
          const k = (v - 0.4) / 1.6;
          for (let i = 0; i < 34; i++) {
            const a = (i / 34) * TAU;
            const r = (240 + 90 * o.random(i + n * 50)) * (1 - (1 - k) ** 3);
            g.globalAlpha = (1 - k) ** 1.4;
            g.fillStyle = hue(o, n + (i % 2));
            g.beginPath();
            g.arc(
              x + Math.cos(a) * r,
              y + Math.sin(a) * r + 150 * k * k,
              9 * (1 - k * 0.6),
              0,
              TAU,
            );
            g.fill();
          }
          g.globalAlpha = 1;
        }
      },
    },
    /** Points of light that come and go. */
    sparkle: {
      full: true,
      draw(g, o, u) {
        for (let i = 0; i < 26; i++) {
          const long = 0.9 + o.random(i) * 0.9;
          const v = u + o.random(i + 40) * long;
          const n = Math.floor(v / long);
          const k = Math.sin(Math.PI * ((v / long) % 1)) * Math.min(1, u * 3);
          const r = (26 + 44 * o.random(i + 80)) * k;
          g.save();
          g.translate(o.random(i + n * 97 + 5) * o.width, o.random(i + n * 57 + 9) * o.height);
          g.fillStyle = i % 3 ? o.color : o.ink;
          g.beginPath();
          for (let p = 0; p < 8; p++) {
            const a = (p / 8) * TAU;
            const q = p % 2 ? r * 0.2 : r;
            g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
          }
          g.fill();
          g.restore();
        }
      },
    },
    /** Snow, softer the farther it is. */
    snow: {
      full: true,
      draw(g, o, u) {
        g.fillStyle = PAPER;
        rain(o, u, 90, 70, 260, (i, x, y) => {
          const near = o.random(i);
          g.globalAlpha = 0.3 + 0.6 * near;
          g.beginPath();
          g.arc(x + Math.sin(u + i) * 34, y, 4 + near * 13, 0, TAU);
          g.fill();
        });
      },
    },
    /** Notes that fall from above. */
    money: {
      full: true,
      draw(g, o, u) {
        rain(o, u, 26, 300, 620, (i, x, y) => {
          g.save();
          g.translate(x + Math.sin(u * 2 + i) * 50, y);
          g.rotate(Math.sin(u * 1.7 + i * 2) * 0.7);
          g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(u * 2.4 + i)));
          box(g, -92, -46, 184, 92, 12, "#2f9e5b");
          g.strokeStyle = "#d8f5e3";
          g.lineWidth = 5;
          g.strokeRect(-78, -33, 156, 66);
          g.beginPath();
          g.arc(0, 0, 22, 0, TAU);
          g.stroke();
          g.restore();
        });
      },
    },
  });

  /** A round of pictures of the user: how the `photos` scene draws them. */
  window.PHOTOS = {
    /** One at a time over the whole frame, each on its beat, with a slow zoom. */
    cut(g, s, pics, o) {
      const each = s.length / pics.length;
      const i = Math.min(pics.length - 1, Math.floor(o.u / each + 1e-6));
      const v = o.u - i * each;
      const fill = (p, z, a) => {
        const k = Math.max(o.width / p.naturalWidth, o.height / p.naturalHeight) * z;
        const [w, h] = [p.naturalWidth * k, p.naturalHeight * k];
        g.globalAlpha = a;
        g.drawImage(p, (o.width - w) / 2, (o.height - h) / 2, w, h);
      };
      if (i && v < 0.12) fill(pics[i - 1], 1.1, 1);
      fill(pics[i], 1.02 + 0.08 * (v / each), i ? o.seg(v, 0, 0.12) : 1);
      g.globalAlpha = 1;
    },
    /** All of them, in a mosaic that builds itself. */
    grid(g, s, pics, o) {
      const [x, y, w, h] = o.zone;
      const n = pics.length;
      const gap = 24;
      // The columns that cut the least of these photos, without leaving a lone one in a row.
      const loss = c => {
        const r = Math.ceil(n / c);
        const ch = (h - gap * (r - 1)) / r;
        return pics.reduce((sum, p, i) => {
          const inRow = Math.floor(i / c) === r - 1 ? n - c * (r - 1) : c;
          const cell = (w - gap * (inRow - 1)) / inRow / ch;
          return sum + Math.abs(Math.log(cell / (p.naturalWidth / p.naturalHeight)));
        }, 0);
      };
      const columns = [1, 2, 3, 4]
        .filter(c => c <= n && !(c > 2 && n % c === 1))
        .reduce((best, c) => (loss(c) < loss(best) - 1e-6 ? c : best), 1);
      const rows = Math.ceil(n / columns);
      const ch = (h - gap * (rows - 1)) / rows;
      pics.forEach((p, i) => {
        const row = Math.floor(i / columns);
        const inRow = row === rows - 1 ? n - columns * (rows - 1) : columns;
        const cw = (w - gap * (inRow - 1)) / inRow;
        const k = Math.max(0.001, o.spring(o.u - 0.05 - i * 0.13, 2, 7));
        g.save();
        g.translate(x + (i % columns) * (cw + gap) + cw / 2, y + row * (ch + gap) + ch / 2);
        g.scale(k, k);
        g.beginPath();
        g.roundRect(-cw / 2, -ch / 2, cw, ch, 36);
        g.clip();
        const z = Math.max(cw / p.naturalWidth, ch / p.naturalHeight) * (1.03 + o.u * 0.012);
        g.drawImage(
          p,
          (-p.naturalWidth * z) / 2,
          (-p.naturalHeight * z) / 2,
          p.naturalWidth * z,
          p.naturalHeight * z,
        );
        g.restore();
      });
    },
    /** Printed photos thrown on a table, one over the other. */
    stack(g, s, pics, o) {
      const [x, y, w, h] = o.zone;
      const step = Math.min(0.9, (s.length * 0.75) / pics.length);
      pics.forEach((p, i) => {
        const v = o.u - 0.05 - i * step;
        if (v < 0) return;
        const k = o.ease.out(o.seg(v, 0, 0.45));
        const tilt = (o.random(i + 3) - 0.5) * 0.34;
        const ratio = Math.min(1.35, Math.max(0.74, p.naturalWidth / p.naturalHeight));
        // As large as fits, with room for its paper and for how it is turned.
        const pw = Math.min(w * 0.72, h * 0.68 * ratio);
        const ph = pw / ratio;
        g.save();
        g.translate(
          x + w / 2 + (o.random(i + 9) - 0.5) * w * 0.14 + (1 - k) * (i % 2 ? 1 : -1) * o.width,
          y + h / 2 + (o.random(i + 19) - 0.5) * h * 0.1,
        );
        g.rotate(tilt + (1 - k) * (i % 2 ? 1.2 : -1.2));
        g.scale(1 + 0.12 * (1 - k), 1 + 0.12 * (1 - k));
        box(g, -pw / 2 - 26, -ph / 2 - 26, pw + 52, ph + 120, 10, PAPER, true);
        g.beginPath();
        g.rect(-pw / 2, -ph / 2, pw, ph);
        g.clip();
        const z = Math.max(pw / p.naturalWidth, ph / p.naturalHeight);
        g.drawImage(
          p,
          (-p.naturalWidth * z) / 2,
          (-p.naturalHeight * z) / 2,
          p.naturalWidth * z,
          p.naturalHeight * z,
        );
        g.restore();
      });
    },
  };
})();
