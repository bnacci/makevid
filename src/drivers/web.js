// Websites and web apps, Electron programs and anything that already runs with
// a Chromium debugging port, all through Playwright.
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {join, resolve} from "node:path";
import {_electron, chromium, devices} from "playwright";
import {colour, hex, home, Name} from "../spec.js";
import {luminance} from "../timeline.js";
import {launchBrowser, withBrowser} from "../tools.js";

/**
 * Size of the window by device, in CSS pixels. The desktop one is tall: it fills a vertical
 * video.
 */
const SIZES = {desktop: [1040, 1160], phone: [390, 844], tablet: [1024, 768]};

/**
 * Opens an address in a browser of its own.
 * @param {any} options The ones of the `open` tool
 * @returns {Promise<Web>}
 */
export async function openWeb({
  url,
  device = "desktop",
  width,
  height,
  dark = false,
  language,
  visible = false,
  profile,
}) {
  const [w, h] = SIZES[device];
  const phone = device === "phone";
  const {userAgent} = devices["Pixel 7"];
  const context = {
    viewport: {width: width ?? w, height: height ?? h},
    deviceScaleFactor: phone ? 3 : 2.5,
    colorScheme: dark ? "dark" : "light",
    reducedMotion: "reduce",
    ...(language && {locale: language}),
    ...(phone && {isMobile: true, hasTouch: true, userAgent}),
  };
  let browser;
  let ctx;
  if (profile) {
    // Logins stay outside the project, so they are never shared with it.
    const folder = join(home(), ".profiles", Name.parse(profile));
    mkdirSync(folder, {recursive: true, mode: 0o700});
    ctx = await withBrowser(found =>
      chromium.launchPersistentContext(folder, {...context, ...found, headless: !visible}),
    );
  } else {
    browser = await launchBrowser({headless: !visible});
    ctx = await browser.newContext(context);
  }
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const driver = new Web(ctx, page, phone ? "phone" : "window", async () => {
    await ctx.close();
    await browser?.close();
  });
  try {
    await driver.go(url);
  } catch (error) {
    await driver.close();
    throw error;
  }
  return driver;
}

/**
 * What the page showed, as the `theme` of a video. Only what is clear: a guess would pass for the
 * brand.
 * @param {any} found From `brand`
 * @param {string} [logo]
 */
export function themeOf({buttonColours, linkColours, themeColor, background, text}, logo) {
  // Grey, black and white are not an accent.
  const vivid = c => {
    const n = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    return Math.max(...n) - Math.min(...n) > 40;
  };
  const own = [background, text].filter(Boolean);
  const accent = [
    ...buttonColours,
    ...(colour.safeParse(themeColor).success ? [hex(themeColor)] : []),
    ...linkColours,
  ].find(vivid);
  const dark = own.find(c => luminance(c) < 0.1);
  const light = own.find(c => luminance(c) > 0.7);
  return {...(accent && {accent}), ...(dark && {dark}), ...(light && {light}), ...(logo && {logo})};
}

/**
 * Opens an Electron program: the app, or the folder of its source.
 * @param {any} options {app, args, width, height}
 * @returns {Promise<Web>}
 */
export async function openElectron({app, args = [], width, height}) {
  if (!app) throw new Error("electron needs app: the executable, or the folder of its source");
  const path = resolve(app);
  if (!existsSync(path)) throw new Error(`${path} does not exist`);
  let executablePath = path;
  // On macOS an .app is a folder too, with the program inside.
  if (/\.app$/.test(path)) {
    executablePath = join(path, "Contents/MacOS", readdirSync(join(path, "Contents/MacOS"))[0]);
  } else if (statSync(path).isDirectory() || /\.[cm]?js$/.test(path)) {
    // From source, with the Electron that the project itself installed.
    try {
      executablePath = createRequire(join(path, "package.json"))("electron");
    } catch {
      throw new Error(`Electron is not installed in ${path}: install its dependencies first`);
    }
    args = [path, ...args];
  }
  const program = await _electron.launch({executablePath, args});
  const page = await program.firstWindow();
  await page.waitForLoadState("domcontentloaded");
  if (width && height) {
    await program.evaluate(
      ({BrowserWindow}, [w, h]) => BrowserWindow.getAllWindows()[0]?.setContentSize(w, h),
      [width, height],
    );
  }
  const driver = new Web(program.context(), page, "window", () => program.close());
  driver.kind = "electron";
  await driver.sharpen();
  return driver;
}

/**
 * Connects to a program that is already running with a Chromium debugging port.
 * @param {any} options {port, title}
 * @returns {Promise<Web>}
 */
export async function openPort({port, title}) {
  const browser = await chromium.connectOverCDP(
    /^\d+$/.test(String(port)) ? `http://127.0.0.1:${port}` : port,
  );
  const pages = browser.contexts().flatMap(c => c.pages());
  const titles = await Promise.all(pages.map(p => p.title().catch(() => "")));
  const i = title ? titles.findIndex(t => t.toLowerCase().includes(title.toLowerCase())) : 0;
  if (i < 0 || !pages.length) {
    await browser.close();
    throw new Error(
      `No page ${title ? `titled "${title}"` : "is open"} there. Open: ${titles.join(" | ") || "none"}`,
    );
  }
  // Closing only disconnects: the program is the user's.
  const driver = new Web(pages[i].context(), pages[i], "window", async () => {
    await driver.soften();
    await browser.close();
  });
  driver.kind = "port";
  await driver.sharpen();
  return driver;
}

/** A page, whoever opened it. */
class Web {
  kind = "web";
  /** @type {import("playwright").BrowserContext} */
  context;
  /** @type {import("playwright").Page} */
  page;
  /** @type {string} */
  device;
  /** Ends whatever was opened to show the page. @type {() => Promise<any>} */
  shutdown;
  constructor(context, page, device, close) {
    Object.assign(this, {context, page, device, shutdown: close});
    page.on("dialog", d => d.dismiss().catch(() => {}));
    context.on("page", p => {
      p.waitForLoadState("domcontentloaded").catch(() => {});
      this.page = p;
    });
    page.setDefaultTimeout(8000);
  }

  /** Goes to an address. Without a protocol, it is https, or http for this computer. */
  async go(url) {
    const target =
      /^[a-z][a-z0-9+.-]*:/i.test(url) && !/^localhost:/i.test(url)
        ? url
        : `${/^(localhost|127\.|\[::1\])/i.test(url) ? "http" : "https"}://${url}`;
    if (!/^(https?|file):/i.test(target)) {
      throw new Error("Only http, https and file addresses can be opened");
    }
    await this.page.goto(target, {waitUntil: "domcontentloaded", timeout: 45000});
    await this.page.waitForLoadState("networkidle", {timeout: 6000}).catch(() => {});
  }

  /** Programs already running keep their size but are captured at twice the detail. */
  async sharpen() {
    try {
      this.cdp = await this.context.newCDPSession(this.page);
      const [width, height] = await this.size();
      await this.cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 2.5,
        mobile: false,
      });
    } catch {
      this.cdp = null;
    }
  }
  /** Undoes `sharpen`, before leaving a program that is the user's. */
  soften() {
    return this.cdp?.send("Emulation.clearDeviceMetricsOverride").catch(() => {});
  }

  /** Width and height of the page, in CSS pixels. */
  async size() {
    const v = this.page.viewportSize();
    return v ? [v.width, v.height] : this.page.evaluate(() => [innerWidth, innerHeight]);
  }

  async screen(file, {quick}) {
    // Motion is finished and the caret hidden, so a state is always a clean still.
    await this.page.screenshot({
      path: file,
      type: "jpeg",
      quality: quick ? 40 : 88,
      animations: "disabled",
      caret: "hide",
      scale: quick ? "css" : "device",
      style: ":focus-visible:not(input,textarea,select,[contenteditable]){outline:none!important}",
    });
    const [width, height] = await this.size();
    return {width, height};
  }

  /** Title, address, scroll and the elements in view, each with a ref to act on it. */
  async look() {
    const {page} = this;
    const [width, height] = await this.size();
    const tree = await page.ariaSnapshot({mode: "ai", boxes: true}).then(
      t => visible(t, width, height),
      error => `(no element list: ${error.message.split("\n")[0]})`,
    );
    const at = await page
      .evaluate(
        () =>
          `${Math.round(scrollY)} of ${Math.max(0, document.documentElement.scrollHeight - innerHeight)} px`,
      )
      .catch(() => "?");
    const most = 14000;
    return `${await page.title()}\n${page.url()}\nScrolled: ${at}\n\n${tree.length > most ? `${tree.slice(0, most)}\n… (${tree.length - most} characters more: scroll or use text to find what is not listed)` : tree}`;
  }

  /**
   * The texts in view and where they are. Without what was hidden, and without what was written in
   * the fields: only their labels.
   * @returns {Promise<{text: string, box: number[]}[]>}
   */
  words() {
    return this.page.evaluate(() => {
      const list = [];
      const q = "button,a,h1,h2,h3,h4,label,p,li,td,th,span,div,input,textarea,[role],[aria-label]";
      for (const e of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll(q))) {
        const field = e.matches("input,textarea,select,[contenteditable]");
        // The words of its own, unless it is something to click, which counts whole.
        const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        const whole = e.matches("button,a,[role=button],[role=link],[role=tab],[role=menuitem]");
        const text = (
          e.getAttribute("aria-label") ??
          (field ? e.getAttribute("placeholder") : own || whole ? e.innerText : "") ??
          ""
        )
          .replace(/\s+/g, " ")
          .trim();
        if (!text || text.length > 80) continue;
        const b = e.getBoundingClientRect();
        if (b.width < 4 || b.height < 4 || b.right <= 0 || b.bottom <= 0) continue;
        if (b.left >= innerWidth || b.top >= innerHeight) continue;
        if (!e.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
        // Something blurred on it, inside it or around it.
        const blurred = x => /blur/.test(getComputedStyle(x).filter);
        let up = e;
        while (up && !blurred(up)) up = up.parentElement;
        if (up || [...e.querySelectorAll("*")].some(blurred)) continue;
        const box = [b.left, b.top, b.width, b.height].map(Math.round);
        if (!list.some(x => x.text === text && x.box.every((v, i) => Math.abs(v - box[i]) < 8))) {
          list.push({text, box});
        }
        if (list.length === 80) break;
      }
      return list;
    });
  }

  /**
   * The element with a ref or a text. Among several, what is meant to be clicked wins; with
   * `field`, only what can be written in.
   */
  target({ref, text}, field) {
    if (ref) return this.page.getByRef(ref);
    const {page} = this;
    if (field) {
      return page
        .getByLabel(text)
        .or(page.getByPlaceholder(text))
        .or(page.getByRole("textbox", {name: text}))
        .or(page.getByRole("searchbox", {name: text}))
        .filter({visible: true})
        .and(
          page.locator(
            "input,textarea,select,[contenteditable],[role=textbox],[role=searchbox],[role=combobox]",
          ),
        )
        .first();
    }
    return page
      .getByRole("button", {name: text})
      .or(page.getByRole("link", {name: text}))
      .or(page.getByRole("tab", {name: text}))
      .or(page.getByLabel(text))
      .or(page.getByPlaceholder(text))
      .or(page.getByText(text))
      .filter({visible: true})
      .first();
  }

  /**
   * Does one action.
   * @param {any} a {action, ref, text, x, y, value, submit}
   * @param {any} hooks `before` is told where it will happen, and `frame` keeps a state in the
   *   middle of it
   */
  async act(a, {recording, before, frame}) {
    const {page} = this;
    // Finds the target, brings it into view and says where it is, before anything moves.
    const aim = async kind => {
      if (a.x !== undefined && a.y !== undefined) {
        await before({kind, click: [a.x, a.y]});
        return null;
      }
      if (!a.ref && !a.text) throw new Error(`${a.action} needs ref, text or x and y`);
      const el = this.target(a, kind === "type" || a.action === "select");
      await el.waitFor({timeout: 4000}).catch(() => {
        throw new Error(
          `${a.ref ?? `"${a.text}"`} was not found on the page. Look again: refs change when the page does`,
        );
      });
      const from = await page.evaluate(() => scrollY);
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      if (!box) throw new Error("That element is not visible");
      const [w, h] = await this.size();
      const x = Math.min(
        w - 4,
        box.x + (kind === "type" ? Math.min(60, box.width / 2) : box.width / 2),
      );
      if (Math.abs((await page.evaluate(() => scrollY)) - from) > 2) await wait(250);
      await before({
        kind,
        click: [x, Math.min(h - 4, box.y + box.height / 2)],
        box: [box.x, box.y, box.width, box.height],
        scrolled: Math.abs((await page.evaluate(() => scrollY)) - from) > 2,
      });
      return el;
    };
    switch (a.action) {
      case "click": {
        const el = await aim("click");
        if (el) await el.click();
        else if (this.device === "phone") await page.touchscreen.tap(a.x, a.y);
        else await page.mouse.click(a.x, a.y);
        await wait(150);
        await this.page.waitForLoadState("domcontentloaded").catch(() => {});
        return;
      }
      case "hover": {
        const el = await aim("hover");
        if (el) await el.hover();
        else await page.mouse.move(a.x, a.y);
        return;
      }
      case "type": {
        const value = a.value ?? "";
        const focused = !a.ref && !a.text && a.x === undefined;
        const el = focused ? page.locator(":focus") : await aim("type");
        if (focused) {
          if (!(await el.count())) {
            throw new Error("No field has the focus: give ref, text or x and y");
          }
          await before({kind: "press"});
        }
        if (el) {
          if (!focused) await el.click();
        } else await page.mouse.click(a.x, a.y);
        // Asked of the field that really has the focus, in any frame, however it was found.
        const secret = async f =>
          f
            .evaluate(() => {
              /** @type {any} */
              let e = document.activeElement;
              while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement;
              return e?.type === "password";
            })
            .catch(() => false);
        if (recording && (await Promise.all(page.frames().map(secret))).includes(true)) {
          throw new Error(
            "A password field is never recorded. Stop the recording, log in, then record",
          );
        }
        if (el) await el.fill("").catch(() => {});
        const chars = [...value];
        const step = recording ? Math.max(1, Math.ceil(chars.length / 24)) : chars.length || 1;
        for (let i = 0; i < chars.length; i += step) {
          await page.keyboard.type(chars.slice(i, i + step).join(""));
          if (recording) await frame();
        }
        if (a.submit) await page.keyboard.press("Enter");
        return;
      }
      case "press":
        await before({kind: "press"});
        await page.keyboard.press(a.value);
        return;
      case "select": {
        const el = await aim("click");
        if (!el) throw new Error("select needs ref or text");
        await el.selectOption(a.value);
        return;
      }
      case "scroll": {
        const from = await page.evaluate(() => scrollY);
        let to;
        if (a.ref || a.text) {
          to = await this.target(a).evaluate(
            e => e.getBoundingClientRect().top + scrollY - innerHeight * 0.18,
          );
        } else if (a.value === "top") to = 0;
        else if (a.value === "bottom") to = 1e7;
        else to = from + (Number(a.value) || (await this.size())[1] * 0.8);
        to = await page.evaluate(
          y => Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)),
          to,
        );
        if (Math.abs(to - from) < 2) {
          // The page itself does not scroll: something inside it does.
          const [w, h] = await this.size();
          await page.mouse.move(a.x ?? w / 2, a.y ?? h / 2);
          await page.mouse.wheel(0, Number(a.value) || h * 0.6);
          return void (await wait(300));
        }
        await before({kind: "scroll"});
        const height = (await this.size())[1];
        const steps = recording
          ? Math.max(3, Math.min(14, Math.ceil(Math.abs(to - from) / (height * 0.6))))
          : 1;
        let last = from;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          const eased = k * k * (3 - 2 * k);
          const y = await page.evaluate(
            top => {
              scrollTo({top, behavior: "instant"});
              return scrollY;
            },
            from + (to - from) * eased,
          );
          await wait(60);
          // Measured here: a header often sticks only after the page has moved.
          const moved = {scroll: y - last, pinned: recording ? await page.evaluate(pinnedTop) : 0};
          last = y;
          if (i === steps) return moved;
          if (recording) await frame(moved);
        }
        return;
      }
      case "goto":
        await before({kind: "wait"});
        await this.go(a.value);
        return;
      case "back":
        await before({kind: "wait"});
        await page.goBack({waitUntil: "domcontentloaded"});
        return;
      case "wait":
        await wait(Math.min(15000, Number(a.value) || 1000));
        return;
      case "hide": {
        if (!a.ref && !a.text) throw new Error("hide needs ref or text");
        await (
          a.ref ? page.getByRef(a.ref) : page.getByText(a.text).filter({visible: true}).first()
        ).evaluate(e => {
          e.style.filter = "blur(9px)";
        });
        return;
      }
      default:
        throw new Error(`${a.action} does not exist for ${this.kind}`);
    }
  }

  /**
   * Name, description, colours, fonts and logo candidates of the page, with the images saved.
   * @param {string} folder
   */
  async brand(folder) {
    const found = await this.page.evaluate(() => {
      const hex = c => {
        const x = document.createElement("canvas").getContext("2d", {willReadFrequently: true});
        x.fillStyle = c;
        x.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = x.getImageData(0, 0, 1, 1).data;
        return a < 200 ? null : "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
      };
      const seen = e => {
        const b = e.getBoundingClientRect();
        return b.width > 1 && b.height > 1;
      };
      const meta = n =>
        /** @type {HTMLMetaElement} */ (
          document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)
        )?.content?.slice(0, 300);
      const count = list =>
        Object.entries(list.filter(Boolean).reduce((m, c) => ({...m, [c]: (m[c] ?? 0) + 1}), {}))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([c]) => c);
      const buttons = [...document.querySelectorAll("button,a,[role=button]")]
        .filter(seen)
        .slice(0, 200);
      // Every element on the page, whatever its kind.
      const all = q => /** @type {any[]} */ ([...document.querySelectorAll(q)]);
      const logos = [];
      const add = (kind, value, score) => value && logos.push({kind, value, score});
      for (const e of all(
        "header img,nav img,header svg,nav svg,a[href='/'] img,a[href='/'] svg,img[alt*=logo i],img[src*=logo i],img[class*=logo i],svg[class*=logo i]",
      )) {
        if (!seen(e)) continue;
        const b = e.getBoundingClientRect();
        const named =
          /logo|brand/i.test(
            `${e.id} ${e.getAttribute("class")} ${e.getAttribute("alt")} ${e.getAttribute("src")}`,
          ) || e.closest("a[href='/']");
        if (b.top > 300 || (!named && b.width < 60)) continue;
        if (e.tagName === "IMG") add("image", e.currentSrc || e.src, named ? 5 : 2);
        else {
          const copy = e.cloneNode(true);
          copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
          copy.style.color = getComputedStyle(e).color;
          copy.setAttribute("width", b.width * 10);
          copy.setAttribute("height", b.height * 10);
          if (!copy.getAttribute("viewBox")) {
            copy.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
          }
          if (!copy.querySelector("use")) add("svg", copy.outerHTML, named ? 6 : 2);
        }
      }
      for (const l of all("link[rel~=icon],link[rel=apple-touch-icon],link[rel=mask-icon]")) {
        add("image", l.href, /svg/.test(l.href + l.type) ? 4 : l.rel.includes("apple") ? 3 : 1);
      }
      return {
        title: document.title,
        description: meta("description") ?? meta("og:description"),
        siteName: meta("og:site_name"),
        language: document.documentElement.lang,
        themeColor: meta("theme-color"),
        background: hex(getComputedStyle(document.body).backgroundColor),
        text: hex(getComputedStyle(document.body).color),
        buttonColours: count(buttons.map(e => hex(getComputedStyle(e).backgroundColor))),
        linkColours: count(buttons.map(e => hex(getComputedStyle(e).color))),
        fonts: [
          ...new Set(
            ["h1", "body", "code"]
              .map(q => document.querySelector(q))
              .filter(Boolean)
              .map(e => getComputedStyle(e).fontFamily.split(",")[0].replace(/["']/g, "")),
          ),
        ],
        headings: all("h1,h2")
          .filter(seen)
          .map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 120))
          .filter(Boolean)
          .slice(0, 14),
        manifest: all("link[rel=manifest]")[0]?.href,
        logos,
      };
    });
    if (found.manifest) {
      try {
        const data = await (await this.context.request.get(found.manifest, {timeout: 8000})).json();
        for (const i of data.icons ?? []) {
          found.logos.push({
            kind: "image",
            value: new URL(i.src, found.manifest).href,
            score: parseInt(i.sizes) >= 192 ? 3.5 : 1,
          });
        }
      } catch {
        /* no manifest, no loss */
      }
    }
    mkdirSync(folder, {recursive: true});
    const logos = [];
    const done = new Set();
    for (const {kind, value} of found.logos.sort((a, b) => b.score - a.score)) {
      if (logos.length === 5 || done.has(value)) continue;
      done.add(value);
      try {
        let body;
        let extension;
        if (kind === "svg") [body, extension] = [Buffer.from(value), "svg"];
        else {
          const response = value.startsWith("data:")
            ? null
            : await this.context.request.get(value, {timeout: 8000});
          if (response && !response.ok()) continue;
          body = response
            ? await response.body()
            : Buffer.from(await (await fetch(value)).arrayBuffer());
          extension =
            body.subarray(1, 4).toString() === "PNG"
              ? "png"
              : body[0] === 0xff && body[1] === 0xd8
                ? "jpg"
                : body.subarray(8, 12).toString() === "WEBP"
                  ? "webp"
                  : /<svg/i.test(body.subarray(0, 1000).toString())
                    ? "svg"
                    : null;
          if (!extension) continue;
        }
        const file = `logo-${logos.length + 1}.${extension}`;
        writeFileSync(join(folder, file), body);
        logos.push(`assets/${file}`);
      } catch {
        /* the next candidate */
      }
    }
    return {
      theme: themeOf(found, logos[0]),
      ...found,
      manifest: undefined,
      logos,
      preview: logos.length ? await this.contact(folder, logos) : null,
    };
  }

  /** The logo candidates side by side, on light and on dark. */
  async contact(folder, logos) {
    const page = await this.context.newPage();
    this.page = this.context.pages().find(p => p !== page);
    try {
      const type = {svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp"};
      const cells = logos
        .map(l => {
          const name = l.split("/").at(-1);
          const src = `data:${type[name.split(".").at(-1)]};base64,${readFileSync(join(folder, name)).toString("base64")}`;
          return `<div style="font:14px sans-serif">${["#fff", "#15151a"].map(b => `<div style="background:${b};width:180px;height:110px;display:grid;place-items:center"><img src="${src}" style="max-width:150px;max-height:80px"></div>`).join("")}${name}</div>`;
        })
        .join("");
      await page.setContent(
        `<body style="margin:8px;background:#ccc"><div id="all" style="display:inline-flex;gap:8px">${cells}</div>`,
      );
      return await page.locator("#all").screenshot({type: "jpeg", quality: 80, scale: "css"});
    } catch {
      return null;
    } finally {
      await page.close();
    }
  }

  async close() {
    await this.shutdown().catch(() => {});
  }
}

/** Height of what stays at the top while the page scrolls. Runs in the page. */
function pinnedTop() {
  let bottom = 0;
  for (let e = document.elementFromPoint(innerWidth / 2, 4); e; e = e.parentElement) {
    const b = e.getBoundingClientRect();
    if (
      /fixed|sticky/.test(getComputedStyle(e).position) &&
      b.width > innerWidth * 0.7 &&
      b.height < innerHeight * 0.3
    ) {
      bottom = Math.max(bottom, b.bottom);
    }
  }
  return bottom;
}

/**
 * The element list without what is hidden or outside the picture.
 * @param {string} tree As Playwright writes it
 * @param {number} width
 * @param {number} height
 */
export function visible(tree, width, height) {
  const parents = []; // [depth, kept] from the root to the line above
  let hidden = Infinity;
  return tree
    .split("\n")
    .filter(line => {
      const depth = line.search(/\S/);
      if (depth > hidden) return false;
      hidden = Infinity;
      while (parents.length && parents.at(-1)[0] >= depth) parents.pop();
      if (line.includes("[aria-hidden]")) {
        hidden = depth;
        return false;
      }
      if (/^\s*- \/url:/.test(line)) return false;
      const box = line.match(/\[box=(-?[\d.]+),(-?[\d.]+),([\d.]+),([\d.]+)\]/);
      let kept = parents.at(-1)?.[1] ?? true; // plain text goes with its element
      if (box) {
        const [x, y, w, h] = box.slice(1).map(Number);
        kept = x < width && y < height && x + w > 0 && y + h > 0;
      }
      parents.push([depth, kept]);
      return kept;
    })
    .join("\n");
}

/** A pause, in milliseconds. */
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
