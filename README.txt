# 🛸 PORTAL C-137 — Galeria de Personagens de Rick and Morty

Galeria interdimensional que consome a **[Rick and Morty API](https://rickandmortyapi.com)**
e exibe os personagens em cards temáticos. Projeto acadêmico da **EQUIPE KAYKE**
(UniFECAF — Parte Prática), construído com **HTML + CSS3 puro + JavaScript vanilla**.

> **Sem frameworks de CSS** (nada de Bootstrap/Tailwind/Bulma/Sass) e
> **sem bibliotecas JS** (nada de axios/jQuery). Apenas a plataforma web nativa.
> Google Fonts é usado apenas como **fonte** (não é framework de CSS).

---

## Como rodar

### Opção 1 — Servidor Node (zero dependências)
Não precisa instalar nada além do Node.js. O `server.js` usa só os módulos
nativos `http`, `fs`, `path` e `url`.

```bash
node server.js
```

Depois abra no navegador: **http://localhost:5500**

> Para usar outra porta: `set PORT=5501 && node server.js` (Windows)
> ou `PORT=5501 node server.js` (Linux/macOS).

### Opção 2 — Live Server (VS Code)
Abra a pasta `Kayke/` no VS Code, clique com o botão direito em `index.html`
e escolha **"Open with Live Server"**.

> Recomenda-se rodar via servidor (Node ou Live Server) por causa do
> `type="module"` no `app.js`. Abrir o `index.html` direto pelo `file://`
> pode bloquear o módulo em alguns navegadores.

---

## Estrutura do projeto

```
Kayke/
├── index.html        # Marcação. O grid começa VAZIO — os cards são gerados via JS.
├── css/
│   └── styles.css    # CSS3 puro: @layer, design tokens, grid, animações, glass, 3D.
├── js/
│   └── app.js        # fetch() na API + criação dinâmica dos cards (createElement).
├── server.js         # Servidor estático Node, zero dependências (porta 5500).
└── README.txt        # Este arquivo.
```

---

## Observação importante — cards 100% dinâmicos

Os **cards NÃO existem no HTML**. O `index.html` traz apenas o container vazio:

```html
<div id="grid" class="grid" role="list"></div>
```

É o `js/app.js` que, após o `fetch()`, cria cada card em tempo de execução
usando **`document.createElement` + `append`** (nunca `innerHTML` com dados da
API — usamos `textContent` por segurança contra XSS). Veja a função
`buildCard()` em `js/app.js`.

---

## Funcionalidades

- **Consumo da API com `fetch()`** (`async/await`), com tratamento de erro e
  de resposta `404` (quando a busca/filtro não retorna nada).
- **Cards dinâmicos** com nome, imagem, badge de **status** (Alive/Dead/unknown),
  espécie, origem e localização.
- **Busca por nome** (`?name=`) com **debounce** (espera o usuário parar de digitar).
- **Filtro por status** (`?status=alive|dead|unknown`) via chips.
- **Paginação "Carregar mais"** usando `info.next`, **acumulando** resultados.
- **Estados de carregamento** (skeleton com shimmer) e **de erro** (falha de rede,
  com botão "Tentar novamente" e re-tentativa automática ao voltar a conexão).
- **Modal de detalhes** (diferencial): origem, localização, espécie, gênero,
  contagem de episódios, tipo e ID — acessível por teclado (Esc fecha, foco preso).

---

## Destaques de CSS3 puro

- **`@layer`** organizando a cascata (`reset → tokens → base → components → utilities`).
- **Design tokens** em `:root` (cores do tema, espaçamentos, raios, sombras).
- **Tipografia fluida** com `clamp()` (sem media queries para escala de texto).
- **Grid responsivo** com `repeat(auto-fill, minmax())` + **container queries**
  (`@container`) para os cards reagirem à própria largura.
- **`@property`** registrando custom properties tipadas para **animar ângulos/%**
  (portal `conic-gradient` girando, shimmer do skeleton).
- **Microinterações**: **tilt 3D** no hover (`perspective` + `rotateX/Y`), glow do
  portal, badge com bolinha pulsante.
- **Efeitos modernos**: `color-mix()`, gradientes (linear/radial/conic),
  `backdrop-filter` (glass no header/modal/controles), `mask`/`clip-path`, sombras
  em camadas.
- **Animações**: entrada dos cards em *stagger* (`animation-delay: calc(...)`),
  barra de progresso e revelar **scroll-driven** (progressive enhancement).
- **Acessibilidade**: `:focus-visible`, contraste AA, `prefers-reduced-motion`
  (desliga animações/3D), `aria-*`, navegação por teclado, `alt` nas imagens,
  *skip link*.
- **Responsivo mobile-first** (~360px, ~768px, ~1200px+), sem scroll horizontal.

---

## Tema visual

Paleta fiel a Rick and Morty: verde-portal `#97ce4c`, ciano `#44b5c4`, azul
espacial `#24325f`, fundo profundo `#0b0e1a`/`#11162e`, rosa-portal `#ff5bf1`
e amarelo baba `#f0e14a`. Tipografia **Bangers** (títulos cartoon) + **Poppins**
(corpo), via Google Fonts. Motivo central: o **portal verde** animado, estrelas
no fundo e glow neon.

---

## Créditos

- Dados e imagens: **[Rick and Morty API](https://rickandmortyapi.com)** — pública,
  sem token, CORS habilitado.
- *Rick and Morty* © **Adult Swim**. Projeto acadêmico, sem fins lucrativos.
- Desenvolvimento: **EQUIPE KAYKE**.
