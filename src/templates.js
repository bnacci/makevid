/** By name: when it fits, what it needs, a note for each scene, and the video itself. */
export const TEMPLATES = {
  launch: {
    for: "A new product, version or feature",
    needs: "A recording of each new thing, and what the changelog says",
    notes: [
      "The problem it solves, in the viewer's words. Not the name",
      "The name, and the version if people know it by that",
      "The most visible change first",
      "The second one. Record something that changes on screen",
      "Only if there is a third as good as these",
      "Three words that sum it up",
      "One way to close. A better one is of this video only: the opening again, now solved. An address or a call to action only if the user wants it",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "hook", lines: ["<The problem,>", "<in short>", "<lines>"], highlight: 1},
        {type: "logo", name: "<Product>", badge: "<version>", text: "<What it is, in one line>"},
        {
          type: "screen",
          recording: "first",
          title: "<New thing>",
          text: "<What the viewer gains>",
          background: "accent",
          result: "success",
        },
        {
          type: "screen",
          recording: "second",
          title: "<New thing>",
          text: "<What the viewer gains>",
          background: "light",
        },
        {
          type: "screen",
          recording: "third",
          title: "<New thing>",
          text: "<What the viewer gains>",
          background: "dark",
        },
        {type: "words", words: ["<One.>", "<Two.>", "<Three.>"]},
        {type: "end", layout: "corner", title: "<The last thing to remember>"},
      ],
    },
  },
  "before-after": {
    for: "A redesign, an improvement or work saved",
    needs: "Two pictures of the same place, taken with the same window; or two true numbers",
    notes: [
      "What was wrong, as people felt it",
      "The same screen in both, with the same data",
      "Only with numbers that the user gave or that you measured",
      "The new one in use",
      "The new one, whole and still. Nothing else is needed, unless the user wants an address",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "hook", lines: ["<It used to>", "<be like this>"], highlight: 1},
        {
          type: "compare",
          title: "<Place>",
          before: {image: "assets/before.png"},
          after: {image: "assets/after.png"},
          background: "accent",
        },
        {
          type: "compare",
          title: "<What was measured>",
          before: {text: "<Old number>"},
          after: {text: "<New number>"},
          background: "dark",
        },
        {
          type: "screen",
          recording: "new",
          title: "<What it does>",
          text: "<What the viewer gains>",
          background: "light",
          result: "success",
        },
        {type: "image", image: "assets/after.png", title: "<How it feels now>"},
      ],
    },
  },
  tutorial: {
    for: "How to do one thing, step by step",
    needs: "One recording per step, with one or two actions each",
    notes: [
      "What they will be able to do",
      "The steps, before showing them",
      "One step per scene. The title is the step",
      "The same words as the buttons on screen",
      "The result, still long enough to be recognised",
      "The finished thing, still. Where to get help only if the user wants it",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "text", title: "How to <do one thing>", background: "dark"},
        {
          type: "list",
          title: "<How many> steps",
          marker: "number",
          items: ["<First>", "<Second>", "<Third>"],
          background: "light",
        },
        {
          type: "screen",
          recording: "step-1",
          title: "1. <First>",
          text: "<Where to click>",
          background: "accent",
        },
        {
          type: "screen",
          recording: "step-2",
          title: "2. <Second>",
          text: "<Where to click>",
          background: "dark",
        },
        {
          type: "screen",
          recording: "step-3",
          title: "3. <Third>",
          text: "<What appears>",
          background: "light",
          result: "success",
        },
        {type: "screen", recording: "step-3", title: "<Done>", zoom: false, background: "dark"},
      ],
    },
  },
  profile: {
    for: "Introducing a person, a shop or a company",
    needs: "Real pictures of the work, and what they say about themselves",
    notes: [
      "Who it is for",
      "Name, and what they do in one line",
      "A picture that proves it",
      "What can be asked of them. Only what they really offer",
      "Real words from a client, or remove this scene",
      "Another picture of the work, with an address or a contact only if the user wants it",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "hook", lines: ["<Looking for>", "<this?>"]},
        {type: "logo", name: "<Name>", text: "<What they do, and where>"},
        {type: "image", image: "assets/work-1.jpg", title: "<What it shows>"},
        {
          type: "list",
          title: "<What they do>",
          items: ["<Service>", "<Service>", "<Service>"],
          background: "light",
        },
        {
          type: "quote",
          quote: "<The client's exact words>",
          author: "<Name>",
          role: "<Who they are>",
          background: "dark",
        },
        {type: "image", image: "assets/work-2.jpg", title: "<What to do next>"},
      ],
    },
  },
  testimonial: {
    for: "What a client says, with proof",
    needs: "The person's exact words, with permission to use them",
    notes: [
      "The question that the quote answers",
      "Exact words, never improved. The strongest sentence is enough",
      "What the person talks about, on screen",
      "Only a number that was really measured, or remove this scene",
      "Answers the first scene, in the same words",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "hook", lines: ["<The doubt>", "<people have>"]},
        {
          type: "quote",
          quote: "<The person's exact words>",
          author: "<Name>",
          role: "<What they do>",
          background: "accent",
        },
        {
          type: "screen",
          recording: "proof",
          title: "<Thing>",
          text: "<What they talk about>",
          background: "light",
          result: "success",
        },
        {
          type: "compare",
          before: {text: "<Old number>"},
          after: {text: "<New number>"},
          background: "dark",
        },
        {type: "end", layout: "fill", logo: false, title: "<The answer to the doubt>"},
      ],
    },
  },
  tips: {
    for: "Useful content for who posts often",
    needs: "Three to five tips that are true without the product",
    notes: [
      "The promise, with the number of tips",
      "All of them, one by one",
      "The best one, in detail or on screen",
      "A question that people want to answer, or the first sentence again",
    ],
    video: {
      format: "vertical",
      scenes: [
        {type: "hook", lines: ["<Number> <things>", "<worth knowing>"]},
        {
          type: "list",
          title: "<Subject>",
          marker: "number",
          items: ["<Tip>", "<Tip>", "<Tip>"],
          background: "light",
        },
        {
          type: "screen",
          recording: "tip",
          title: "<The best tip>",
          text: "<Why it works>",
          background: "accent",
        },
        {type: "text", title: "<Which one will you try?>", seconds: 4},
      ],
    },
  },
};

/** All of them, one per line. */
export const catalogue = () =>
  Object.entries(TEMPLATES)
    .map(([name, t]) => `${name}: ${t.for}. Needs: ${t.needs}`)
    .join("\n");

/**
 * What an agent has to know before filling one in.
 * @param {string} name
 */
export function brief(name) {
  const t = TEMPLATES[name];
  return `${name}: ${t.for}\nNeeds: ${t.needs}\n\n${t.video.scenes.map((s, i) => `[${i}] ${s.type}: ${t.notes[i]}`).join("\n")}\n\nFill in what is between < and >, and remove any scene without something true to show. It is a start, not a form: change the opening, the order, the lengths and the words to suit the product. It has no music, movement or animation on purpose: those come from the direction that you agree with the user.`;
}
