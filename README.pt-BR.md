<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding/makevid-logo-dark.svg">
    <img src="branding/makevid-logo-light.svg" alt="makevid" width="320">
  </picture>
</h1>

[English](README.md) · **Português**

Peça ao seu agente de IA um vídeo do seu site ou app e receba um MP4.

> Monte um vídeo do meu site, acme.example, para o Instagram.

O makevid é um servidor [MCP](https://modelcontextprotocol.io). Com ele, o agente que você já usa (Claude, Codex, Cursor e outros) abre o seu produto de verdade, navega, grava as telas, escreve o roteiro e monta um vídeo com câmera em movimento, molduras 3D, títulos e música original, com cortes na batida. Depois você pede alterações com as suas palavras.

![Momentos de um vídeo feito com o makevid: uma pergunta digitada, o logo, telas do produto e o final](examples/locdev/preview.jpg)

- **As suas telas de verdade.** Sites, apps web, `localhost`, Electron, Android, simulador de iOS e janelas do computador, ou uma gravação que você já tem.
- **Sem editar nada.** Câmera, ponteiro, tempos e efeitos sonoros saem do que foi gravado.
- **Qualquer formato.** Vertical para Reels, Stories, TikTok e Shorts; quadrado; ou horizontal.
- **Música sem licença para pagar.** Ela é sintetizada para cada vídeo. Ou use um arquivo seu.
- **No seu computador.** O makevid não tem conta, servidor nem chave. O que o seu agente vê (telas e textos das páginas) vai para o serviço de IA que ele usa.

## Conteúdo

[Instalar](#instalar) · [Conectar o agente](#conectar-o-agente) · [Seu primeiro vídeo](#seu-primeiro-vídeo) · [O que dá para pedir](#o-que-dá-para-pedir) · [Suas cores, fontes e logo](#suas-cores-fontes-e-logo) · [O que dá para gravar](#o-que-dá-para-gravar) · [Login e privacidade](#login-e-privacidade) · [Onde fica cada coisa](#onde-fica-cada-coisa) · [video.json](#videojson) · [Comandos](#comandos) · [Ferramentas](#ferramentas) · [Configurações](#configurações) · [Problemas](#problemas)

## Instalar

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo, do [pnpm](https://pnpm.io/pt/installation) e do [Git](https://git-scm.com). No terminal:

```sh
pnpm add -g github:bnacci/makevid
```

Se o pnpm disser que não tem uma pasta global, rode `pnpm setup`, abra outro terminal e repita. Se preferir o npm, `npm install -g github:bnacci/makevid` também funciona.

É só isso. Quando um vídeo precisa de um programa que você não tem, o makevid diz o que é, o tamanho e de onde vem, e **pergunta antes de baixar qualquer coisa**:

| Programa | Para quê | Download | Onde é instalado |
| --- | --- | --- | --- |
| Chromium | Todo vídeo. Dispensado se você tem Chrome ou Edge | 360 MB, do Playwright | Pasta do Playwright |
| ffmpeg | Todo vídeo. Dispensado se você já tem | 30 MB, do [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) | `~/makevid/.tools` |
| adb | Apps Android | 10 MB, do Google | `~/makevid/.tools` |
| xdotool e ImageMagick | Janelas do computador no Linux | Poucos MB, da sua distribuição | O sistema |
| idb | Tocar em simuladores de iOS | Cerca de 100 MB, do Homebrew e do PyPI | Pastas do Homebrew e do pipx |

Alguns agentes mostram a pergunta numa janela própria; em outros, o agente pergunta na conversa. Se você disser não, nada é instalado e ele não pergunta de novo naquela sessão. Se algo precisar de senha de administrador, o makevid passa o comando para você rodar.

Para instalar antes do primeiro vídeo, rode `makevid setup` (ou `makevid setup adb`), que pergunta no terminal.

Para atualizar, rode de novo o primeiro comando. Para remover, `pnpm remove -g makevid`; os seus vídeos continuam no lugar. Os programas em `~/makevid/.tools` podem ser apagados junto com essa pasta.

## Conectar o agente

O servidor é o comando `makevid mcp`. Adicione uma vez e depois reinicie o agente ou abra uma sessão nova.

<details open><summary><b>Claude Code</b></summary>

```sh
claude mcp add --scope user makevid -- makevid mcp
```

No Windows, `claude mcp add --scope user makevid -- cmd /c makevid mcp`.
</details>

<details><summary><b>Claude Desktop</b></summary>

Settings → Developer → Edit Config, e acrescente:

```json
{
  "mcpServers": {
    "makevid": { "command": "makevid", "args": ["mcp"] }
  }
}
```

No Windows, use `"command": "cmd", "args": ["/c", "makevid", "mcp"]`. Se aparecer que `makevid` ou `node` não foi encontrado, veja [Problemas](#problemas).
</details>

<details><summary><b>Codex</b></summary>

```sh
codex mcp add makevid -- makevid mcp
```

O Codex pode interromper uma ferramenta demorada. Em `~/.codex/config.toml`, dê mais tempo a ela:

```toml
[mcp_servers.makevid]
command = "makevid"
args = ["mcp"]
tool_timeout_sec = 120
```
</details>

<details><summary><b>Cursor</b></summary>

Em `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "makevid": { "command": "makevid", "args": ["mcp"] }
  }
}
```
</details>

<details><summary><b>Qualquer outro cliente MCP</b></summary>

Um servidor local por stdio: comando `makevid`, argumento `mcp`. O modelo precisa enxergar imagens, porque ele olha as suas telas e as prévias.
</details>

## Seu primeiro vídeo

Peça, em qualquer idioma:

> Use o makevid para montar um vídeo do meu site: acme.example

O agente então:

1. abre o site e lê o nome, as cores e o logo;
2. navega e escolhe o que vale a pena mostrar;
3. grava algumas cenas curtas;
4. escreve o roteiro e mostra uma folha com momentos do vídeo;
5. monta o MP4 e diz onde ele está.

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
- "Outra música." "Sem música, só os sons."

E outros tipos de vídeo:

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

## O que dá para gravar

| O quê | O que precisa | Diga |
| --- | --- | --- |
| Site ou app web | Nada | "Grave acme.example" · "como no celular" · "no tema escuro" |
| Seu projeto em desenvolvimento | Ele rodando | "Grave localhost:5173" |
| App Electron | O programa, ou o código com as dependências instaladas | "Grave o app Electron desta pasta" |
| Chrome, Electron ou WebView2 (Tauri no Windows) já aberto | Ele iniciado com `--remote-debugging-port=9222` | "Grave o programa da porta 9222" |
| App Android | Um emulador, ou um celular com a depuração USB ligada | "Grave com.acme.app no meu Android" |
| App iOS | Um Mac com Xcode e um simulador aberto. Para tocar sozinho, [`idb`](https://fbidb.io) | "Grave com.acme.App no simulador" |
| Qualquer outro programa de computador | Ele aberto. Veja abaixo cada sistema | "Grave a janela do Acme" |
| iPhone físico, ou qualquer outra coisa | Uma gravação de tela feita no aparelho | "Use esta gravação: …" |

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
  style.json           as cores, as fontes e o logo que você escolheu
  screens/             o que foi gravado
  assets/              logo, fontes, imagens, música
  out/acme.mp4         o vídeo
```

Para passar um vídeo a outra pessoa, copie a pasta. Ela consegue montar sem gravar de novo.

## video.json

Você não precisa mexer neste arquivo: o agente escreve. Mas é um JSON comum, e você pode editar e rodar `makevid render acme`.

```json
{
  "language": "pt-BR",
  "format": "vertical",
  "theme": { "accent": "#2F6BFF", "dark": "#0E1220", "light": "#F4F6FB", "logo": "assets/logo-1.svg" },
  "music": { "style": "bright", "seed": 3 },
  "scenes": [
    { "type": "hook", "seconds": 3, "lines": ["Onde foi", "que eu anotei", "aquilo?"] },
    { "type": "logo", "seconds": 3, "name": "Acme Notas", "text": "Toda nota a uma busca de distância" },
    { "type": "screen", "recording": "busca", "title": "Busque", "text": "Acha até palavras dentro de imagens" },
    { "type": "words", "words": ["Anote.", "Ache.", "Envie."] },
    { "type": "end", "seconds": 5, "title": "Teste grátis", "button": "acme.example" }
  ]
}
```

| Campo | Valores |
| --- | --- |
| `format` | `vertical` (1080×1920), `square` (quadrado, 1080×1080), `horizontal` (1920×1080) |
| `bpm`, `fps` | 70 a 160, padrão 120 · 24, 25, 30 (padrão) ou 60. As cenas são arredondadas para a batida |
| `theme.accent`, `dark`, `light`, `alert` | Cores de destaque, escura, clara e de alerta, como `#2F6BFF`, `#26f`, `rgb(…)` ou `hsl(…)` |
| `theme.logo`, `font`, `mono`, `pointer` | Arquivos do projeto. `font` e `mono` também aceitam um arquivo por peso: `[{ "file": "assets/a.woff2", "weight": 700 }]`. `pointer` troca a seta, por exemplo por um mascote |
| `theme.backdrop` | `code` (mostra os `theme.snippets`), `shapes` (formas) ou `none` |
| `theme.transition` | `square`, `circle`, `slide` ou `cut` |
| `music.style` | `drive` (intensa), `bright` (alegre), `calm` (calma) ou `none` |
| `music.seed` | Qualquer número inteiro: outra música no mesmo estilo |
| `music.file`, `effects` | Um áudio seu (você precisa ter o direito de usar) · `false` desliga os efeitos sonoros |

| Cena | O que é | Campos |
| --- | --- | --- |
| `hook` | Texto digitado por um cursor | `lines`, `highlight` |
| `logo` | O logo e o nome | `name`, `badge`, `text` |
| `screen` | Uma gravação, imagem ou vídeo numa moldura | `title`, `text`, um entre `recording`, `image` e `clip`; `device`, `result`, `focus`, `zoom`, `from`, `speed`, `camera`, `shots`, `clicks` |
| `image` | Uma imagem em tela cheia | `image`, `title`, `text` |
| `text` | Uma frase | `title`, `text` |
| `words` | Uma palavra por batida | `words`, `backgrounds` |
| `end` | Chamada e endereço | `title`, `text`, `button` |

Toda cena aceita `seconds`, e todas menos `words` aceitam `background`: `accent`, `dark`, `light`, `alert` ou qualquer cor, e `color` para o texto. O [`guide.md`](guide.md), que o agente lê, explica em inglês como usar bem cada uma. [`examples/locdev`](examples/locdev) é um projeto completo.

**Para mudar a própria animação**, `makevid eject <projeto>` copia a página que desenha o vídeo para o projeto, como `stage.html`. Esse vídeo passa a usar a sua cópia.

## Comandos

| Comando | O que faz |
| --- | --- |
| `makevid mcp` | O servidor que o seu agente roda |
| `makevid setup [adb] [window] [idb]` | Confere os programas e oferece instalar os que faltam. `--yes` pula a pergunta |
| `makevid preview <projeto> [tempos]` | Momentos do vídeo numa imagem, como `1.5,4,7` |
| `makevid still <projeto> <segundo>` | Um quadro em tamanho real, para a capa |
| `makevid render <projeto>` | O MP4 |
| `makevid eject <projeto>` | Copia a página da animação, para editar |
| `makevid config` | A configuração para um app de computador, com os caminhos completos |

`<projeto>` é um nome em `~/makevid` ou o caminho de uma pasta com um `video.json`. Para experimentar sem agente:

```sh
git clone https://github.com/bnacci/makevid
makevid render makevid/examples/locdev
```

## Ferramentas

O que o agente recebe: `guide` (como fazer um bom vídeo), `setup`, `open`, `look`, `act`, `record`, `close`, `brand` (nome, cores, fontes e logo de um site), `set_style`, `add_file`, `save_video`, `edit_video`, `get_video`, `preview`, `render` e `render_status`. Há também o prompt `make-video`, para clientes que listam prompts.

## Configurações

Variáveis de ambiente, todas opcionais:

| Variável | O que faz |
| --- | --- |
| `MAKEVID_HOME` | Onde ficam os projetos. Padrão: `~/makevid` |
| `MAKEVID_CHROMIUM` | Caminho do navegador a usar |
| `MAKEVID_FFMPEG` | Caminho do ffmpeg |
| `MAKEVID_ADB` | Caminho do `adb` |
| `MAKEVID_WORKERS` | Páginas desenhando ao mesmo tempo. Padrão: uma por núcleo do processador, no máximo 8. Diminua se faltar memória |

## Problemas

| O que acontece | O que fazer |
| --- | --- |
| O agente não vê o makevid | Rode `makevid setup` num terminal. Se funcionar ali, reinicie o agente. Se o comando não existir, instale de novo |
| `makevid` ou `node` não encontrado, só num app de computador | O app não enxerga o PATH do terminal. Rode `makevid config` e cole o que ele mostrar: já vem com os caminhos completos. Depois de atualizar o makevid ou o Node.js, faça de novo |
| Falta o Chromium ou o ffmpeg | `makevid setup` |
| A rede bloqueia um download | Instale você o programa: `winget install ffmpeg`, `brew install ffmpeg` ou `sudo apt install ffmpeg`. Chrome ou Edge substitui o Chromium |
| O site pede para provar que você é humano, ou bloqueia o navegador | Abra com janela visível e perfil, e passe você pela verificação. Se ainda recusar, use uma gravação de tela |
| O agente respondeu antes de o vídeo ficar pronto | Pergunte "já ficou pronto?". A montagem continua enquanto a sessão estiver aberta |
| O texto das telas está pequeno | "Chegue mais perto na cena 3", ou "grave numa janela menor" |
| macOS: imagens pretas, ou cliques sem efeito | Permita Acessibilidade e Gravação de Tela, e reinicie o app que roda o agente |
| Android: letras com acento não são digitadas | O `adb` só digita letras simples. Digite você no celular quando o agente pedir |
| Falta memória na montagem | `MAKEVID_WORKERS=2` |

## Contribuir

O [`AGENTS.md`](AGENTS.md) mostra como o código está organizado. `pnpm install`, `pnpm test`.

## Licença

[Apache 2.0](LICENSE). Os vídeos que você faz são seus. As fontes incluídas, Instrument Sans e JetBrains Mono, usam a SIL Open Font License. O ffmpeg, que só é baixado se você permitir, tem licença própria (GPL). O nome, o logo e as telas de `examples/locdev` são do LocDev.
