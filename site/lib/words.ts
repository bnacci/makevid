import type {Lang} from "./site";

const en = {
  title: "makevid: your agent makes the video",
  description:
    "An MCP server with which Claude Code, Codex, Cursor and other agents open your app, record it and render an MP4 with camera, titles and original music.",
  nav: {
    docs: "Docs",
    changelog: "Changelog",
    theme: "Light or dark",
    language: "Português",
    skip: "Skip to the content",
  },
  hero: {
    title: "Your agent makes the video.",
    text: "makevid gives Claude Code, Codex, Cursor and others a way to open your app, record it and hand you an MP4, with camera, titles and music.",
    start: "Read the first steps",
    note: "Free and open source. Node.js 20.12 or newer.",
    copy: "Copy the command",
    copied: "Copied",
    play: "Play",
    pause: "Pause",
    sound: "Turn the sound on",
    mute: "Turn the sound off",
    seek: "Position in the video",
    caption:
      "Made with makevid for LocDev, a real product. Drag along the scenes. The app itself is in Portuguese.",
  },
  steps: {
    title: "From one sentence to an MP4",
    items: [
      {
        title: "You ask",
        text: "In the agent you already use, in your own words. It proposes two or three directions and waits for you to choose one.",
      },
      {
        title: "It films your app",
        text: "It opens the real thing, clicks and types. makevid keeps each screen and where the pointer went. A password field is never recorded.",
      },
      {
        title: "It writes the script",
        text: "Scenes, texts, colours and lengths, in a file you can read. Cuts fall on the beat, and texts too long to read get a warning.",
      },
      {
        title: "Your computer draws it",
        text: "Backdrop, screen, title and pointer, in every frame. A 30-second video has 900 of them, and takes one to a few minutes.",
      },
    ],
    ask: "Make a video of the new version of LocDev, for Reels. Open with the problem: a webhook that failed.",
    answer: "I have three ideas for how it could open. Which one is closer?",
    layers: ["Backdrop", "Your screen", "Title", "Pointer"],
  },
  change: {
    title: "Then change it by talking",
    text: "The script stays on your computer, and the agent edits only what you mention.",
    options: [
      {id: "original", ask: "The first version"},
      {id: "blue", ask: "“Swap the orange for blue”"},
      {id: "square", ask: "“Now one for the feed, square”"},
      {id: "horizontal", ask: "“And a wide one, for YouTube”"},
    ],
    alt: "A frame of the video after the request",
  },
  films: {
    title: "What it can film",
    rows: [
      ["Websites and web apps", "Also as on a phone, and localhost"],
      ["Electron apps", "The program or its source"],
      ["Android", "An emulator, or a phone with USB debugging"],
      ["iPhone", "The simulator, on a Mac"],
      ["Desktop programs", "Windows, macOS, and Linux with X11"],
      ["Anything else", "Give it a screen recording"],
    ],
    more: "What each one needs",
  },
  agents: {
    title: "One command connects the agents you have",
    text: "makevid install finds them and changes only its own entry in their settings, with a copy from before.",
    tested: "Tested in every change with the real program",
    files: "Set up by their documentation, not yet opened by us",
    more: "How each one was checked",
  },
  local: {
    title: "No account, no key, no server of ours",
    text: "Filming, music and rendering happen on your computer. What your agent sees goes to the AI service that agent already uses, and makevid sends nothing else about you.",
    more: "What leaves the computer",
  },
  docs: {
    groups: {Start: "Start", "Your agent": "Your agent", "The project": "The project"} as Record<
      string,
      string
    >,
    home: "Overview",
    version: "Version",
    current: "current",
    old: (version: string) => `This is the documentation of ${version}.`,
    toLatest: (version: string) => `Go to ${version}`,
    contents: "On this page",
    edit: "Edit this page",
    changes: "What changed in this version",
    previous: "Previous",
    next: "Next",
    english: "",
    pages: "Pages",
  },
  search: {
    open: "Search",
    placeholder: "Search the documentation",
    none: "Nothing found.",
    failed: "The search could not be loaded.",
    close: "Close",
  },
  changelog: {
    title: "Changelog",
    text: "What changed in each version, with the documentation as it was.",
    docs: "Documentation",
    code: "Code",
    versions: "Versions",
  },
  missing: {title: "There is no page here.", back: "Go to the start"},
  footer: {license: "Apache 2.0 license", by: "Developed by"},
};

const pt: typeof en = {
  title: "makevid: seu agente faz o vídeo",
  description:
    "Um servidor MCP com o qual Claude Code, Codex, Cursor e outros agentes abrem seu app, gravam e entregam um MP4 com câmera, títulos e música original.",
  nav: {
    docs: "Documentação",
    changelog: "Versões",
    theme: "Claro ou escuro",
    language: "English",
    skip: "Ir para o conteúdo",
  },
  hero: {
    title: "Seu agente faz o vídeo.",
    text: "Com o makevid, o Claude Code, o Codex, o Cursor e outros abrem seu app, gravam as telas e entregam um MP4 com câmera, títulos e música.",
    start: "Ver os primeiros passos",
    note: "Grátis e de código aberto. Node.js 20.12 ou mais novo.",
    copy: "Copiar o comando",
    copied: "Copiado",
    play: "Tocar",
    pause: "Pausar",
    sound: "Ligar o som",
    mute: "Desligar o som",
    seek: "Posição no vídeo",
    caption: "Feito com o makevid para o LocDev, um produto de verdade. Arraste pelas cenas.",
  },
  steps: {
    title: "De uma frase a um MP4",
    items: [
      {
        title: "Você pede",
        text: "No agente que já usa, com as suas palavras. Ele propõe duas ou três direções e espera você escolher.",
      },
      {
        title: "Ele filma seu app",
        text: "Abre o app de verdade, clica e digita. O makevid guarda cada tela e o caminho do ponteiro. Campo de senha nunca é gravado.",
      },
      {
        title: "Ele escreve o roteiro",
        text: "Cenas, textos, cores e durações, em um arquivo que você pode ler. Os cortes caem na batida, e texto longo demais para ler gera um aviso.",
      },
      {
        title: "Seu computador desenha",
        text: "Fundo, tela, título e ponteiro, em cada quadro. Um vídeo de 30 segundos tem 900 deles e leva de um a alguns minutos.",
      },
    ],
    ask: "Faça um vídeo da nova versão do LocDev, para o Reels. Abra com o problema: um webhook que falhou.",
    answer: "Tenho três ideias de abertura. Qual está mais perto do que você quer?",
    layers: ["Fundo", "Sua tela", "Título", "Ponteiro"],
  },
  change: {
    title: "Depois, mude conversando",
    text: "O roteiro fica no seu computador, e o agente mexe só no que você falou.",
    options: [
      {id: "original", ask: "A primeira versão"},
      {id: "blue", ask: "“Troca o laranja por azul”"},
      {id: "square", ask: "“Agora um quadrado, para o feed”"},
      {id: "horizontal", ask: "“E um deitado, para o YouTube”"},
    ],
    alt: "Um quadro do vídeo depois do pedido",
  },
  films: {
    title: "O que ele filma",
    rows: [
      ["Sites e apps web", "Também como no celular, e localhost"],
      ["Apps Electron", "O programa ou o código dele"],
      ["Android", "Emulador, ou celular com depuração USB"],
      ["iPhone", "O simulador, em um Mac"],
      ["Programas do computador", "Windows, macOS e Linux com X11"],
      ["Todo o resto", "Entregue uma gravação de tela"],
    ],
    more: "O que cada um precisa",
  },
  agents: {
    title: "Um comando conecta os agentes que você tem",
    text: "O makevid install encontra cada um e muda só a entrada dele nas configurações, com uma cópia de antes.",
    tested: "Testados a cada mudança com o programa de verdade",
    files: "Configurados pela documentação deles, ainda não abertos por nós",
    more: "Como cada um foi conferido",
  },
  local: {
    title: "Sem conta, sem chave, sem servidor nosso",
    text: "Filmagem, música e renderização acontecem no seu computador. O que o agente vê vai para o serviço de IA que ele já usa, e o makevid não envia mais nada sobre você.",
    more: "O que sai do computador",
  },
  docs: {
    groups: {Start: "Começo", "Your agent": "Seu agente", "The project": "O projeto"},
    home: "Visão geral",
    version: "Versão",
    current: "atual",
    old: version => `Esta é a documentação da ${version}.`,
    toLatest: version => `Ir para a ${version}`,
    contents: "Nesta página",
    edit: "Editar esta página",
    changes: "O que mudou nesta versão",
    previous: "Anterior",
    next: "Próxima",
    english: "O texto da documentação está em inglês.",
    pages: "Páginas",
  },
  search: {
    open: "Buscar",
    placeholder: "Buscar na documentação (em inglês)",
    none: "Nada encontrado.",
    failed: "Não foi possível carregar a busca.",
    close: "Fechar",
  },
  changelog: {
    title: "Versões",
    text: "O que mudou em cada versão, em inglês, com a documentação como era.",
    docs: "Documentação",
    code: "Código",
    versions: "Versões",
  },
  missing: {title: "Não há página aqui.", back: "Ir para o início"},
  footer: {license: "Licença Apache 2.0", by: "Desenvolvido pela"},
};

export type Words = typeof en;
export const words: Record<Lang, Words> = {en, "pt-BR": pt};
