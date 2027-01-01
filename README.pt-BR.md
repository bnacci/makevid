<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/bnacci/makevid/main/branding/makevid-logo-dark.svg">
    <img src="https://raw.githubusercontent.com/bnacci/makevid/main/branding/makevid-logo-light.svg" alt="makevid" width="320">
  </picture>
</h1>

[English](README.md) · **Português** · Site e documentação: [Português](https://www.triooo.com.br/makevid/pt-BR), [English](https://www.triooo.com.br/makevid/en), [Español](https://www.triooo.com.br/makevid/es), [日本語](https://www.triooo.com.br/makevid/ja)

[![Makevid MCP on mcprush](https://mcprush.com/badge/makevid-mcp/score.svg)](https://mcprush.com/to/makevid-mcp?ref=badge) ![npm/mo](https://img.shields.io/npm/dm/@triooo/makevid?label=npm%2Fmo&labelColor=211A30&color=7951CC&style=flat)[![M8ven Score](https://m8ven.ai/badge/mcp/bnacci/makevid)](https://m8ven.ai/mcp/bnacci/makevid?s=readme)

**Dê um estúdio de vídeo ao seu agente de IA.** Peça um vídeo do seu site ou app e receba um MP4.

```sh
npm install -g @triooo/makevid
makevid install
```

Depois, no Claude Code, Codex, Cursor, Gemini CLI ou [em outro agente](#conectar-o-agente):

> Crie um vídeo promocional do meu site, acme.example.

O makevid é um servidor [MCP](https://modelcontextprotocol.io). Com ele, o agente que você já usa (Claude, Codex, Cursor e outros) abre o seu produto de verdade, navega, grava as telas, escreve o roteiro e monta um vídeo com câmera em movimento, animações feitas para o assunto, títulos e música original, com cortes na batida. Depois você pede alterações com as suas palavras.

![Momentos de um vídeo feito com o makevid para uma ferramenta de desenvolvedor](https://raw.githubusercontent.com/bnacci/makevid/main/examples/locdev/preview.jpg)

- **As suas telas de verdade.** Sites, apps web, `localhost`, Electron, Android, simulador de iOS e janelas do computador, ou uma gravação que você já tem.
- **Sem editar nada.** Câmera, ponteiro, tempos e efeitos sonoros saem do que foi gravado.
- **Qualquer formato.** Vertical para Reels, Stories, TikTok e Shorts; quadrado; ou horizontal.
- **Música sem licença para pagar.** Ela é sintetizada para cada vídeo, que ganha uma música só dele, com o clímax na cena que importa. Ou uma música de verdade: o agente encontra as que são livres para usar, com o crédito, e corta o vídeo na batida delas. Ou um arquivo seu.
- **Suas fotos, seus vídeos e suas músicas.** O agente pergunta por eles primeiro, e monta o vídeo em volta deles.
- **64 motion graphics.** Curtidas, seguir, inscrever-se, conversas, preços, contadores, gráficos, confete e mais, sobre uma cena ou sozinhos.
- **No seu computador.** O makevid não tem conta, servidor nem chave. O que o seu agente vê (telas e textos das páginas) vai para o serviço de IA que ele usa.

## Conteúdo

[Instalar](#instalar) · [Conectar o agente](#conectar-o-agente) · [Seu primeiro vídeo](#seu-primeiro-vídeo) · [O que dá para pedir](#o-que-dá-para-pedir) · [Suas cores, fontes e logo](#suas-cores-fontes-e-logo) · [Cada vídeo, uma ideia própria](#cada-vídeo-uma-ideia-própria) · [Voz e legendas](#voz-e-legendas) · [O que dá para gravar](#o-que-dá-para-gravar) · [Login e privacidade](#login-e-privacidade) · [Onde fica cada coisa](#onde-fica-cada-coisa) · [video.json](#videojson) · [Comandos](#comandos) · [Ferramentas](#ferramentas) · [Configurações](#configurações) · [Problemas](#problemas)

## Instalar

Você precisa do [Node.js](https://nodejs.org) 20.12 ou mais novo, no Windows, macOS ou Linux.

```sh
npm install -g @triooo/makevid
makevid install
```

O segundo comando acha os seus agentes e deixa você escolher quais conectar. Para experimentar sem instalar, `npx @triooo/makevid install`.

Já tem? `makevid update` traz a versão mais nova e atualiza os seus agentes. As versões estão no [npm](https://www.npmjs.com/package/@triooo/makevid), e o que mudou em cada uma, no [changelog](CHANGELOG.md).

É só isso. Quando um vídeo precisa de um programa que você não tem, o makevid diz o que é, o tamanho e de onde vem, e **pergunta antes de baixar qualquer coisa**:

| Programa              | Para quê                                          | Download                                                               | Onde é instalado             |
| --------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------- |
| Chromium              | Todo vídeo. Dispensado se você tem Chrome ou Edge | 360 MB, do Playwright                                                  | Pasta do Playwright          |
| ffmpeg                | Todo vídeo. Dispensado se você já tem             | 30 MB, do [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) | `~/makevid/.tools`           |
| adb                   | Apps Android                                      | 10 MB, do Google                                                       | `~/makevid/.tools`           |
| xdotool e ImageMagick | Janelas do computador no Linux                    | Poucos MB, da sua distribuição                                         | O sistema                    |
| idb                   | Tocar em simuladores de iOS                       | Cerca de 100 MB, do Homebrew e do PyPI                                 | Pastas do Homebrew e do pipx |

Alguns agentes mostram a pergunta numa janela própria; em outros, o agente pergunta na conversa. Se você disser não, nada é instalado e ele não pergunta de novo naquela sessão. Se algo precisar de senha de administrador, o makevid passa o comando para você rodar.

Para instalar antes do primeiro vídeo, rode `makevid setup` (ou `makevid setup adb`), que pergunta no terminal.

Para remover, `makevid uninstall --all` e depois `npm uninstall -g @triooo/makevid`; os seus vídeos continuam no lugar. [Mais sobre a instalação](docs/installation.md) (em inglês, como toda a pasta `docs`).

## Conectar o agente

O `makevid install` faz isso. Para um agente só, diga qual: `makevid install claude`. Para um projeto só, acrescente `--project`. Para ver o que mudaria antes de mudar, `--dry-run`.

| Agente                                     | Nome             | O que ele recebe                   | Só num projeto | Conferido com o programa real |
| ------------------------------------------ | ---------------- | ---------------------------------- | -------------- | ----------------------------- |
| [Claude Code](docs/claude-code.md)         | `claude`         | Plugin                             | Sim            | Sim                           |
| [Codex](docs/codex.md)                     | `codex`          | Plugin                             | Não            | Sim                           |
| [Gemini CLI](docs/gemini-cli.md)           | `gemini`         | Servidor e skills, ou uma extensão | Sim            | Sim                           |
| [OpenCode](docs/opencode.md)               | `opencode`       | Servidor e skills                  | Sim            | Sim                           |
| [Claude Desktop](docs/claude-desktop.md)   | `claude-desktop` | Servidor, ou um pacote para abrir  | Não            | Ainda não                     |
| [Cursor](docs/cursor.md)                   | `cursor`         | Servidor e skills                  | Sim            | Ainda não                     |
| [VS Code (GitHub Copilot)](docs/vscode.md) | `vscode`         | Servidor e skills                  | Sim            | Ainda não                     |
| [Windsurf](docs/windsurf.md)               | `windsurf`       | Servidor e skills                  | Sim            | Ainda não                     |
| [Cline](docs/cline.md)                     | `cline`          | Servidor e skills                  | Não            | Ainda não                     |
| [Roo Code](docs/mcp.md)                    | `roo`            | Servidor e skills                  | Só assim       | Ainda não                     |

"Ainda não" quer dizer que os arquivos seguem a documentação do agente e são testados, mas ninguém abriu aquele agente com eles. [Qualquer outro cliente MCP](docs/mcp.md) roda o comando `makevid mcp`. Um agente que só tem o terminal também faz vídeos, com imagens e gravações prontas: peça que ele rode `makevid guide`. O modelo precisa enxergar imagens.

Sem o terminal, dentro do Claude Code:

```text
/plugin marketplace add bnacci/makevid
/plugin install makevid@bnacci
```

e, para o Codex, `codex plugin marketplace add bnacci/makevid` e `codex plugin add makevid@bnacci`.

Há duas edições do plugin:

|                                                   | Completa (`makevid@bnacci`) | [Community](docs/claude-directory.md)                        |
| ------------------------------------------------- | --------------------------- | ------------------------------------------------------------ |
| Como ter                                          | Os comandos acima           | Preparada para o diretório do Claude; ainda não está listada |
| Planos, roteiros, storyboards, legendas, revisões | Sim                         | Sim                                                          |
| Filma o seu produto e gera o MP4                  | Sim                         | Não: tem só skills, e o servidor é instalado à parte         |

Os seus arquivos estão seguros: só muda a parte do makevid, fica uma cópia de antes, e o que falha é desfeito. [Como funciona](docs/cli.md#what-happens-to-your-files).

## Seu primeiro vídeo

Peça, em qualquer idioma:

> Use o makevid para montar um vídeo do meu site: acme.example

O agente então:

1. anota o que você pediu, e pergunta só o que mudaria o vídeo;
2. abre o site e lê o nome, as cores e o logo;
3. navega, escolhe o que vale a pena mostrar, e mostra a história em esboços;
4. grava algumas cenas curtas;
5. mostra uma folha com momentos do vídeo, e o compara com o que você pediu;
6. monta o MP4 e diz onde ele está.

Um vídeo de 30 segundos tem 900 quadros. A montagem leva de um a alguns minutos, conforme o computador.

**Escute antes de postar.** O agente vê o vídeo, mas não ouve.

Quanto mais você disser, mais perto a primeira versão chega. Um bom pedido tem o endereço, para quem é, o que precisa aparecer e onde vai ser postado:

> Monte um vídeo vertical de 20 segundos de app.acme.example, em português, para donos de loja. Mostre como cadastrar um produto e o relatório de vendas. Termine com "Teste grátis" e acme.example.

## O que dá para pedir

Alterações, depois da primeira versão:

- "Mais curto, e comece pelo relatório de vendas."
- "Use o nosso azul, #2F6BFF, a fonte Poppins e uma música mais calma."
- "O texto da segunda cena está pequeno, chegue mais perto."
- "Troque a última frase por *Grátis até março*."
- "Agora um horizontal para o YouTube, e um em espanhol."
- "Me mostre três ideias antes de começar." "Gostei da segunda, mas com a abertura da primeira."
- "Faça uma animação de café sendo servido para a abertura." "Quero ouvir dois tipos de música."
- "Quero no ritmo deste vídeo: ~/Desktop/gostei.mp4." "Aos 7 segundos está rápido demais."
- "Me mostre a história antes de gravar." "Use a mesma identidade do último vídeo, e nunca diga *barato*."
- "Estava melhor antes, volte." "Me mostre três versões lado a lado."
- "Quero tudo para postar: vertical e quadrado, com capa e texto."
- "Use um funk de verdade, livre para usar." "Termine com um botão de inscrever-se." "Conte até os nossos 1.284 clientes."
- "Outra música." "Sem música, só os sons."

E outros tipos de vídeo. Há uma [skill](docs/skills.md) para cada um, que o agente escolhe sozinho:

- "Crie um Reel de 20 segundos mostrando as novidades do LocDev."
- "Grave o meu app rodando em localhost:3000 e monte uma demonstração."
- "Crie uma apresentação cinematográfica do meu app Android."
- "Gere o vídeo da nova versão a partir do último changelog."
- "Mude a abertura, deixe as transições mais suaves e exporte para o YouTube Shorts."
- "Um teaser de 10 segundos só com três telas."
- "Um passo a passo de como exportar um relatório, sem a pergunta do começo."
- "As novidades da versão 2.4; o changelog está neste repositório."
- "Grave o `localhost:3000`, ainda não está publicado."
- "Use esta gravação do meu iPhone: ~/Desktop/app.mov."
- "Use o nosso mascote, ~/marca/raposa.png, no lugar da seta."

## Suas cores, fontes e logo

Sem orientação, o agente usa as cores e o logo do próprio produto. Para usar outros, diga a qualquer momento:

- **Cores**, como `#2F6BFF`, `#26f`, `rgb(47, 107, 255)` ou `hsl(223, 100%, 59%)`: "destaque #2F6BFF, fundo escuro #0E1220". São quatro: destaque, escura, clara e alerta. Uma cena também pode ter a sua: "deixe a cena 2 amarela, com texto preto".
- **Fontes**, de três formas: um nome do [Google Fonts](https://fonts.google.com) ("use Montserrat"), um arquivo seu ("use ~/marca/Acme.woff2"; também woff, ttf e otf) ou um endereço. O texto digitado pode ter outra fonte: "títulos em Poppins, texto digitado em Fira Code".
- **Logo e ponteiro**, de um arquivo ou endereço: "use ~/marca/logo.svg".

A sua escolha fica guardada no projeto, vale para o vídeo que já existe e para os próximos dali, e vence o que foi encontrado no site. As fontes são salvas junto com o vídeo, que continua funcionando sem internet. Você precisa ter o direito de usar os arquivos de fonte que enviar.

**Para todos os vídeos**, não só este, diga assim: "daqui pra frente, música calma e nada de digitação". O agente guarda isso em `~/makevid/preferences.md` e lê antes do próximo vídeo. O arquivo é seu: leia e edite quando quiser.

## Cada vídeo, uma ideia própria

Não existe um vídeo padrão do makevid. O agente olha o assunto, propõe duas ou três direções (como cada uma abre, se move e soa), e você escolhe, mistura ou pede outra coisa. Se preferir não escolher, diga "você decide".

- **As animações** são escritas para o seu vídeo: entregas desenhando as rotas, um círculo que respira, recibos que se organizam. Peça o que imaginar: "vapor subindo atrás dos títulos". Há também fundos prontos, dez entradas de título, marcações para as palavras que importam e 16 transições, do corte seco à cor que se espalha como um líquido.
- **O som** você escolhe ouvindo: o agente faz amostras antes de montar o vídeo. A música, em onze estilos, do piano ao funk, à bossa e ao chiptune, é uma peça só, do começo ao fim. Dois vídeos nunca têm a mesma música, os mesmos instrumentos nem o mesmo final, e ela se abre na cena que você disser que é a virada. Há 23 efeitos para momentos específicos, no tom da música, e nenhum entra sozinho. Ou use arquivos seus.
- **O final** é o que você quiser: um endereço, seu Instagram, uma data, ou nada escrito. O agente pergunta.

## Voz e legendas

Todo vídeo tem música e sons. Voz e legenda só entram **se você pedir**; o agente pode sugerir uma vez.

- "Coloque uma narração": o makevid não gera voz. O agente procura uma ferramenta que gere, primeiro entre os MCPs, conectores e plugins que você já tem, e pergunta antes de usar ou instalar. Ele escreve o texto, e o makevid coloca a voz no vídeo.
- "Use a minha voz: ~/voz/1.m4a, 2.m4a e 3.m4a": um arquivo por cena.
- "Coloque legendas": elas seguem as pausas da voz. Para ficarem exatas, dê um `.srt`.

A cena dura o tempo da voz, e a música abaixa enquanto ela fala. A ferramenta que faz a voz recebe o texto que vai ler.

## O que dá para gravar

| O quê                                                     | O que precisa                                                                                                             | Diga                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Site ou app web                                           | Nada                                                                                                                      | "Grave acme.example" · "como no celular" · "no tema escuro" |
| Seu projeto em desenvolvimento                            | Ele rodando                                                                                                               | "Grave localhost:5173"                                      |
| App Electron                                              | O programa, ou o código com as dependências instaladas                                                                    | "Grave o app Electron desta pasta"                          |
| Chrome, Electron ou WebView2 (Tauri no Windows) já aberto | Ele iniciado com `--remote-debugging-port=9222`                                                                           | "Grave o programa da porta 9222"                            |
| App Android                                               | Um emulador, ou um celular com a depuração USB ligada                                                                     | "Grave com.acme.app no meu Android"                         |
| App iOS                                                   | Um Mac com Xcode e um simulador aberto. Para tocar sozinho, [`idb`](https://fbidb.io), que precisa de macOS 15 e Xcode 26 | "Grave com.acme.App no simulador"                           |
| Qualquer outro programa de computador                     | Ele aberto. Veja abaixo cada sistema                                                                                      | "Grave a janela do Acme"                                    |
| iPhone físico, ou qualquer outra coisa                    | Uma gravação de tela feita no aparelho                                                                                    | "Use esta gravação: …"                                      |

**Programas de computador** são usados com o mouse e o teclado de verdade, então não mexa neles enquanto o agente grava.

- **Windows:** nada para instalar.
- **macOS:** na primeira vez, permita Acessibilidade e Gravação de Tela para o app que roda o seu agente, em Ajustes do Sistema → Privacidade e Segurança, e reinicie esse app.
- **Linux:** só com X11. No Wayland, grave a janela com o gravador do sistema e dê o arquivo ao agente.

**Até onde cada um foi testado.** Cada mudança roda no Linux, no Windows e no macOS com programas reais: sites, programas por porta e janelas do computador, com mouse e teclado de verdade. Celulares são testados num emulador Android e num simulador de iOS, ainda não num Android físico. Se algo falhar, uma gravação sempre funciona, e uma [issue](https://github.com/bnacci/makevid/issues) ajuda.

## Login e privacidade

- **Sites com login.** Peça ao agente uma janela visível com um perfil: "abra app.acme.example numa janela visível, eu faço o login". Você digita a senha na janela, não na conversa. O login fica em `~/makevid/.profiles` para a próxima vez; apague essa pasta para esquecê-lo e nunca a compartilhe.
- **Campos de senha nunca são gravados.**
- **Dados privados.** Prefira uma conta com dados de exemplo. O agente também pode desfocar algo: "esconda o e-mail do topo". Olhe a prévia antes de postar: o que está no vídeo é o que estava na tela.
- **Sua conta de verdade.** O agente é orientado a não comprar, enviar, publicar nem apagar nada enquanto grava, mas ele está clicando no produto real. Preste atenção ao que ele pede para fazer.
- **O que sai do seu computador.** O makevid não envia nada sobre você. Ele abre os endereços que você pede, baixa os programas que você permitir e as fontes do Google que você citar, e entrega telas e textos ao seu agente.

## Onde fica cada coisa

Cada vídeo é uma pasta em `~/makevid`:

```text
~/makevid/acme/
  video.json           o roteiro: textos, ordem, cores, música
  video.previous.json  a versão antes da última alteração
  .history.json        as anteriores, para "volte como estava"
  .cache/              as cenas já montadas. Pode apagar quando quiser
  style.json           as cores, as fontes e o logo que você escolheu
  brief.json           o que você pediu, e o que o agente supôs
  screens/             o que foi gravado
  assets/              logo, fontes, imagens, música
  out/acme.mp4         o vídeo
```

Para passar um vídeo a outra pessoa, copie a pasta. Ela consegue montar sem gravar de novo. Deixe o `.history.json` de fora se os textos antigos não devem ir junto. A música vem do nome da pasta, a menos que `music.seed` esteja lá: mantenha o nome, ou defina a semente.

## video.json

Você não precisa mexer neste arquivo: o agente escreve. Mas é um JSON comum, e você pode editar, rodar `makevid check acme` para achar erros e `makevid render acme`. Com `"$schema": "https://raw.githubusercontent.com/bnacci/makevid/main/schema/video.schema.json"` nele, editores como o VS Code completam os campos.

```json
{
  "language": "pt-BR",
  "format": "vertical",
  "theme": { "accent": "#2F6BFF", "dark": "#0E1220", "light": "#F4F6FB", "logo": "assets/logo-1.svg" },
  "music": { "style": "bright" },
  "scenes": [
    { "type": "hook", "seconds": 3, "lines": ["Onde foi", "que eu anotei", "aquilo?"] },
    { "type": "logo", "seconds": 3, "name": "Acme Notas", "text": "Toda nota a uma busca de distância" },
    { "type": "screen", "recording": "busca", "title": "Busque", "text": "Acha até palavras dentro de imagens" },
    { "type": "words", "words": ["Anote.", "Ache.", "Envie."] },
    { "type": "end", "seconds": 5, "title": "Teste grátis", "button": "acme.example" }
  ]
}
```

| Campo                                     | Valores                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format`                                  | `vertical` (1080×1920), `square` (quadrado, 1080×1080), `horizontal` (1920×1080)                                                                                                                                                                                                                                                                         |
| `position`                                | Onde ficam os textos e as imagens: `center` (centro, o padrão), `top`, `bottom`, `left` ou `right`. Uma cena pode ter a sua                                                                                                                                                                                                                              |
| `safe`                                    | `reels` acrescenta margens, longe dos botões e da legenda do app. O agente usa quando você pede um Reels                                                                                                                                                                                                                                                 |
| `captions`                                | `highlight` (marca a palavra que está sendo dita) ou `plain` (simples). Sem isso, não há legendas                                                                                                                                                                                                                                                        |
| `bpm`, `fps`                              | 70 a 160. Sem ele, cada projeto tem o seu, dentro do estilo da música · 24, 25, 30 (padrão) ou 60. As cenas são arredondadas para a batida                                                                                                                                                                                                               |
| `theme.accent`, `dark`, `light`, `alert`  | Cores de destaque, escura, clara e de alerta, como `#2F6BFF`, `#26f`, `rgb(…)` ou `hsl(…)`                                                                                                                                                                                                                                                               |
| `theme.logo`, `font`, `mono`, `pointer`   | Arquivos do projeto. `font` e `mono` também aceitam o nome de uma família do Google Fonts, como `"Montserrat"`, baixada uma vez só, ou um arquivo por peso: `[{ "file": "assets/a.woff2", "weight": 700 }]`. `pointer` troca a seta, por exemplo por um mascote                                                                                          |
| `direction`, `decisions`                  | A ideia do vídeo e o que você escolheu, para o agente não esquecer                                                                                                                                                                                                                                                                                       |
| `theme.backdrop`                          | O fundo: `none`, `glow`, `grid`, `dots`, `waves`, `particles`, `rays`, `rings`, `streaks`, `grain`, `confetti`, `shapes`, `aurora`, `paper`, `pulse`, `orb`, `logo` e `screen` (do próprio produto, desfocados), `terminal` e `chat` (os seus `theme.snippets`), `code` (também mostra os `theme.snippets`), ou uma animação, como `animations/vapor.js` |
| `theme.motion`                            | Como os títulos entram: `rise`, `mask`, `fade`, `track`, `slide`, `stamp`, `flip`, `wave`, `drop` ou `scramble`                                                                                                                                                                                                                                          |
| `theme.transition`                        | `cut`, `fade`, `blur`, `slide`, `push`, `whip`, `zoom`, `wipe`, `light`, `morph`, `melt`, `square`, `circle`, `bars`, `curtain` ou `turn`                                                                                                                                                                                                                |
| `theme.depth`                             | De 0, telas planas, a 1, girando em 3D                                                                                                                                                                                                                                                                                                                   |
| `music.style`                             | `drive` (intensa), `bright` (alegre), `calm` (calma), `lofi`, `piano`, `cinematic`, `funk`, `ambient`, `chiptune`, `bossa`, `trap` ou `none`                                                                                                                                                                                                             |
| `music.mode`                              | `major`, aberta, ou `minor`, séria. Cada estilo tem o seu                                                                                                                                                                                                                                                                                                |
| `music.energy`                            | De 0, quase sem bateria, a 1, tudo                                                                                                                                                                                                                                                                                                                       |
| `music.seed`                              | Qualquer número inteiro: outra música no mesmo estilo. Sem ele, cada projeto tem a sua                                                                                                                                                                                                                                                                   |
| `music.file` com `sync`, `from`, `credit` | Uma música: começando onde as batidas caem nos cortes, ou num segundo; e de quem ela é. O `song` escreve isso                                                                                                                                                                                                                                            |
| `cover`, `post`                           | O segundo da capa, e o texto e as hashtags da publicação: `{ "text": "…", "hashtags": ["pao"] }`. Para o `render --kit`                                                                                                                                                                                                                                  |
| `music.cuts`                              | Um som em cada troca de cena: `whoosh`, `swish`, `pop`, `hit` ou `tick`. Sem isso, nenhum                                                                                                                                                                                                                                                                |
| `music.file`, `effects`                   | Um áudio seu (você precisa ter o direito de usar) · `true` acrescenta o som de cliques, teclas, resultados, itens de lista e comparações                                                                                                                                                                                                                 |

| Cena        | O que é                                           | Campos                                                                                                                                                                                  |
| ----------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `animation` | Uma animação escrita para este vídeo              | `file`, `data`, `images`, `title`, `text`                                                                                                                                               |
| `hook`      | Linhas curtas que entram uma a uma                | `lines`, `highlight`, `effect` (`typed` é um cursor digitando)                                                                                                                          |
| `logo`      | O logo e o nome                                   | `name`, `badge`, `text`                                                                                                                                                                 |
| `screen`    | Uma gravação, imagem ou vídeo numa moldura        | `title`, `text`, um entre `recording`, `image` e `clip`; `device`, `result`, `focus`, `zoom`, `from`, `speed`, `camera`, `shots`, `clicks`                                              |
| `video`     | Um vídeo seu, no quadro inteiro                   | `clip`, `from`, `speed`, `volume` (do som dele), `title`, `text`                                                                                                                        |
| `photos`    | De duas a nove fotos suas                         | `images`, `layout` (`cut`, `grid`, `stack`), `title`, `text`                                                                                                                            |
| `graphic`   | Motion graphics sozinhos                          | `graphics`, `title`, `text`                                                                                                                                                             |
| `image`     | Uma imagem em tela cheia                          | `image`, `title`, `text`                                                                                                                                                                |
| `text`      | Uma frase                                         | `title`, `text`                                                                                                                                                                         |
| `compare`   | Antes e depois                                    | `before` e `after`, cada um com `image` ou `text`, e `label`; `title`, `text`                                                                                                           |
| `list`      | Itens que entram um a um                          | `items`, `title`, `marker` (`check`, `number`, `cross` ou `dot`)                                                                                                                        |
| `quote`     | O que alguém disse                                | `quote`, `author`, `role`, `image`                                                                                                                                                      |
| `words`     | Uma palavra por batida                            | `words`, `backgrounds`                                                                                                                                                                  |
| `end`       | Uma última frase. Qualquer cena pode ser a última | `title`, `layout` (`center` sob o logo, `fill` no quadro todo, `corner`), `text`, `logo` (`false` tira o logo), `button` (um endereço, um @…), `style` (`plain`, `underline`, `button`) |

Toda cena aceita `seconds`, `voice` (`{"file": "assets/voz.wav", "text": "O que ela diz"}`), `sounds` (`[{"at": 1.2, "sound": "ding"}]`, ou com um `file`) e `leave`, a transição dela. `id` dá um nome à cena, para alterações como `scenes[precos].title`, e `moment` diz à música o que ela é: `reveal` (a virada), `build` (cresce) ou `quiet` (recua). `graphics` põe motion graphics sobre ela: `[{"kind": "subscribe", "at": 1}]`, com `like`, `subscribe`, `follow`, `social`, `reactions`, `counter`, `comment`, `notification`, `rating`, `progress`, `bars`, `countdown`, `name`, `callout`, `sticker` e `swipe` ([os campos de cada um](guide/motion.md#motion-graphics)). Em `screen`, `focus` é onde a câmera termina: palavras da tela, como `"Exportar"`, ou `[x, y, largura, altura]`. As que têm título aceitam `motion` e `emphasis` (`{"text": "às oito", "style": "marker"}`; também `underline`, `sketch`, `circle` e `color`). Todas menos `words` aceitam `backdrop` e `background`: `accent`, `dark`, `light`, `alert` ou qualquer cor, e `color` para o texto. O [`guide.md`](guide.md), que o agente lê, explica em inglês como usar bem cada uma. [`examples/locdev`](examples/locdev) é um projeto completo.

**Para mudar a própria animação**, `makevid eject <projeto>` copia a página que desenha o vídeo para o projeto, como `stage.html`. Esse vídeo passa a usar a sua cópia.

## Comandos

| Comando                                            | O que faz                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `makevid install [agente…]`, `uninstall [agente…]` | Conecta e desconecta os seus agentes                                                                               |
| `makevid agents`                                   | Os agentes encontrados, e quais têm o makevid                                                                      |
| `makevid doctor`                                   | Descobre o que está errado e diz o que fazer                                                                       |
| `makevid update`                                   | Atualiza o makevid e o que ele pôs nos agentes                                                                     |
| `makevid mcp`                                      | O servidor que o seu agente roda                                                                                   |
| `makevid setup [adb] [window] [idb]`               | Confere os programas e oferece instalar os que faltam. `--yes` pula a pergunta                                     |
| `makevid guide [tema]`                             | Como fazer um vídeo só pelo terminal, para agentes sem o servidor MCP (em inglês)                                  |
| `makevid schema`                                   | O JSON Schema do `video.json`                                                                                      |
| `makevid new <projeto> [modelo]`                   | Começa um vídeo por um modelo. Sem modelo, diz quais existem                                                       |
| `makevid animation <projeto> <nome>`               | Momentos de `animations/<nome>.js`, em uma imagem                                                                  |
| `makevid listen <projeto> [o quê…]`                | Amostras para ouvir: estilos, como `lofi` ou `drive:0.8`, e efeitos, como `pop`. Sem nada, três músicas diferentes |
| `makevid brief <projeto>`                          | O que foi pedido, e se o vídeo tem                                                                                 |
| `makevid add <projeto> [arquivos…]`                | Traz suas fotos, vídeos e músicas, ou o que está na pasta `inbox/` do projeto                                      |
| `makevid gallery <projeto> [família]`              | Os motion graphics, para escolher olhando                                                                          |
| `makevid storyboard <projeto>`                     | Um quadro de cada cena, antes de gravar                                                                            |
| `makevid reference <projeto> <arquivo>`            | Mede um vídeo de que você gosta: ritmo, cores, música                                                              |
| `makevid at <projeto> <segundo>`                   | O que há num segundo, e como mudar                                                                                 |
| `makevid product [nome]`                           | O que se sabe de um produto, dos vídeos anteriores                                                                 |
| `makevid brand-profile [nome]`                     | As marcas guardadas; `--save <projeto>`, `--use <projeto>`                                                         |
| `makevid song <projeto> <palavras…>`               | Músicas de verdade livres para usar; `--use <id>` põe uma no vídeo, na batida dela                                 |
| `makevid brand <projeto> <endereço>`               | Cores, fontes e logo de um site, em JSON, com um `theme` pronto para usar                                          |
| `makevid check <projeto> [--json]`                 | O que está errado, como corrigir e quanto demora para montar o vídeo                                               |
| `makevid preferences [add "…"\|remove <número>]`   | O que você quer em todo vídeo                                                                                      |
| `makevid inspect <projeto> [--json]`               | Mede o vídeo como ele é desenhado, com uma nota: contraste, tamanho, o que está cortado ou sem tempo de ler        |
| `makevid fix <projeto>`                            | Aplica as correções do `check` e do `inspect`                                                                      |
| `makevid preview <projeto> [tempos]`               | Momentos do vídeo numa imagem, como `1.5,4,7`. `--scene 2`: como aquela cena se move                               |
| `makevid compare <projeto> <arquivos…>`            | Várias versões numa imagem, para escolher                                                                          |
| `makevid history <projeto> [undo\|redo]`           | As versões de um vídeo, para trás e para a frente                                                                  |
| `makevid still <projeto> <segundo>`                | Um quadro em tamanho real, para a capa                                                                             |
| `makevid render <projeto>`                         | O MP4. `--draft`: pequeno e rápido. `--kit`: também capa, texto e `.srt`                                           |
| `makevid eject <projeto>`                          | Copia a página da animação, para editar                                                                            |
| `makevid config`                                   | A configuração para um app de computador, com os caminhos completos                                                |

Os quatro primeiros têm opções como `--project`, `--dry-run` e `--json`: [todas elas](docs/cli.md).

`<projeto>` é um nome em `~/makevid` ou o caminho de uma pasta com um `video.json`. Para experimentar sem agente:

```sh
git clone https://github.com/bnacci/makevid
makevid render makevid/examples/locdev
```

## Ferramentas

O que o agente recebe: `guide` (como fazer um bom vídeo), `setup`, `open`, `look`, `act`, `record`, `close`, `brand` (nome, cores, fontes e logo de um site), `set_style`, `add_file` (suas fotos, vídeos, músicas e logo), `gallery` (os motion graphics, desenhados), `template` (modelos), `animation` (guarda uma que o agente escreveu, e mostra), `listen` (amostras de música e efeitos), `song` (músicas de verdade, livres para usar), `brief` (o que você pediu, e se o vídeo tem), `storyboard`, `reference` (um vídeo de que você gosta, medido), `at_second` (um comentário sobre um segundo), `product` e `brand_profile` (o que já se sabe para o próximo vídeo), `save_video`, `edit_video`, `get_video`, `history` (voltar e avançar), `preview`, `inspect` (mede o que é difícil de ler), `fix`, `compare_versions` (várias ideias numa imagem), `render`, `render_status`, `preferences` e `render_cancel`. Há também o prompt `make-video`, para clientes que listam prompts.

## Configurações

Variáveis de ambiente, todas opcionais:

| Variável           | O que faz                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `MAKEVID_HOME`     | Onde ficam os projetos. Padrão: `~/makevid`                                                                      |
| `MAKEVID_CHROMIUM` | Caminho do navegador a usar                                                                                      |
| `MAKEVID_FFMPEG`   | Caminho do ffmpeg                                                                                                |
| `MAKEVID_ADB`      | Caminho do `adb`                                                                                                 |
| `MAKEVID_WORKERS`  | Páginas desenhando ao mesmo tempo. Padrão: uma por núcleo do processador, no máximo 8. Diminua se faltar memória |

## Problemas

| O que acontece                                                     | O que fazer                                                                                                                                                                                               |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O agente não vê o makevid                                          | Rode `makevid doctor` num terminal e faça o que ele disser; depois abra uma sessão nova. [Mais](docs/troubleshooting.md)                                                                                  |
| `makevid` ou `node` não encontrado, só num app de computador       | O app não enxerga o PATH do terminal. `makevid install <agente>` escreve os caminhos completos; rode de novo se trocar de Node.js. Para um app que não está na lista, `makevid config` mostra os caminhos |
| Falta o Chromium ou o ffmpeg                                       | `makevid setup`                                                                                                                                                                                           |
| A rede bloqueia um download                                        | Instale você o programa: `winget install ffmpeg`, `brew install ffmpeg` ou `sudo apt install ffmpeg`. Chrome ou Edge substitui o Chromium                                                                 |
| O site pede para provar que você é humano, ou bloqueia o navegador | Abra com janela visível e perfil, e passe você pela verificação. Se ainda recusar, use uma gravação de tela                                                                                               |
| O agente respondeu antes de o vídeo ficar pronto                   | Pergunte "já ficou pronto?". A montagem continua enquanto a sessão estiver aberta                                                                                                                         |
| O texto das telas está pequeno                                     | "Chegue mais perto na cena 3", ou "grave numa janela menor"                                                                                                                                               |
| macOS: imagens pretas, ou cliques sem efeito                       | Permita Acessibilidade e Gravação de Tela, e reinicie o app que roda o agente                                                                                                                             |
| Android: letras com acento não são digitadas                       | O `adb` só digita letras simples. Digite você no celular quando o agente pedir                                                                                                                            |
| Falta memória na montagem                                          | `MAKEVID_WORKERS=2`                                                                                                                                                                                       |

## Contribuir

O [`AGENTS.md`](AGENTS.md) mostra como o código está organizado. `pnpm install`, `pnpm test`. [Toda a documentação](docs/README.md).

## Licença

[Apache 2.0](LICENSE). Os vídeos que você faz são seus. As fontes incluídas, Instrument Sans e JetBrains Mono, usam a SIL Open Font License. O ffmpeg, que só é baixado se você permitir, tem licença própria (GPL). O nome, o logo e as telas de `examples/locdev` são do LocDev.
