/* =========================================================================
   PORTAL C-137 · Galeria Rick and Morty — EQUIPE KAYKE
   VANILLA JS PURO (sem axios/jQuery).
   Responsabilidades:
     - fetch() na API pública (rickandmortyapi.com) com async/await
     - loading (skeleton), erro (falha de rede) e estado vazio
     - CARDS criados 100% via document.createElement + append (sem innerHTML de dados)
     - busca por nome (?name=) com DEBOUNCE, filtro por status (?status=),
       paginação acumulando resultados (info.next / info.pages)
     - modal de detalhes (diferencial)
   ========================================================================= */

"use strict";

/* ----------------------------- Configuração ----------------------------- */
const API_BASE = "https://rickandmortyapi.com/api/character/";

/* ------------------------- Referências do DOM --------------------------- */
const els = {
  grid: document.getElementById("grid"),
  gallery: document.getElementById("galeria"),
  resultStatus: document.getElementById("result-status"),
  error: document.getElementById("error"),
  errorText: document.getElementById("error-text"),
  empty: document.getElementById("empty"),
  retry: document.getElementById("retry"),
  reset: document.getElementById("reset"),
  search: document.getElementById("search"),
  searchClear: document.getElementById("search-clear"),
  chips: Array.from(document.querySelectorAll(".chip")),
  loadMore: document.getElementById("load-more"),
  endNote: document.getElementById("end-note"),
  // estatísticas do hero
  statTotal: document.getElementById("stat-total"),
  statLoaded: document.getElementById("stat-loaded"),
  statPages: document.getElementById("stat-pages"),
  // modal
  modal: document.getElementById("modal"),
  modalImg: document.getElementById("modal-img"),
  modalStatus: document.getElementById("modal-status"),
  modalName: document.getElementById("modal-name"),
  modalSpecies: document.getElementById("modal-species"),
  modalGender: document.getElementById("modal-gender"),
  modalOrigin: document.getElementById("modal-origin"),
  modalLocation: document.getElementById("modal-location"),
  modalEpisodes: document.getElementById("modal-episodes"),
  modalType: document.getElementById("modal-type"),
  modalId: document.getElementById("modal-id"),
};

/* ----------------------------- Estado global ---------------------------- */
const state = {
  query: "",        // termo de busca (name)
  status: "",       // filtro (alive | dead | unknown | "")
  nextUrl: null,    // próxima página (info.next) — null = fim
  totalCount: 0,    // total de personagens do filtro atual (info.count)
  totalPages: 0,    // info.pages
  loadedCount: 0,   // quantos cards já estão na tela
  loading: false,   // trava p/ evitar requisições concorrentes
  reqId: 0,         // id de requisição (descarta respostas obsoletas/race)
  byId: new Map(),  // cache id -> personagem (usado pelo modal)
};

/* Tradução do status para PT-BR (exibição) — chaves = char.status da API */
const STATUS_PT = { Alive: "Vivo", Dead: "Morto", unknown: "Desconhecido" };
/* Mesmos rótulos com chave em minúsculo — usado pelos filtros (state.status) */
const STATUS_FILTER_PT = { alive: "Vivo", dead: "Morto", unknown: "Desconhecido" };

/* =========================================================================
   1) MONTAGEM DA URL DA API com os parâmetros atuais (busca + filtro)
   ========================================================================= */
function buildUrl(page = 1) {
  const url = new URL(API_BASE);
  url.searchParams.set("page", String(page));
  if (state.query) url.searchParams.set("name", state.query);
  if (state.status) url.searchParams.set("status", state.status);
  return url.toString();
}

/* =========================================================================
   2) FETCH — núcleo do consumo da API (async/await + tratamento de erro)
   - reqId garante que respostas antigas (ex.: busca cancelada) sejam ignoradas.
   - reset=true: nova busca/filtro -> limpa grid e mostra skeleton.
   - reset=false: "carregar mais" -> usa state.nextUrl e acumula resultados.
   ========================================================================= */
async function fetchCharacters({ reset = false } = {}) {
  if (state.loading) return;            // evita chamadas concorrentes
  const targetUrl = reset ? buildUrl(1) : state.nextUrl;
  if (!targetUrl) return;               // sem próxima página

  state.loading = true;
  const myReq = ++state.reqId;          // marca esta requisição

  // UI de carregamento
  hide(els.error);
  hide(els.empty);
  if (reset) {
    clearGrid();
    showSkeletons(8);                   // skeleton enquanto carrega
    els.gallery.setAttribute("aria-busy", "true");
    setLoadMore("hidden");
  } else {
    setLoadMore("loading");             // spinner no botão
  }

  try {
    // ----------- chamada à API com fetch() -----------
    const res = await fetch(targetUrl, { headers: { Accept: "application/json" } });

    // a API responde 404 quando NÃO há resultados para o filtro/busca
    if (res.status === 404) {
      if (myReq !== state.reqId) return; // resposta obsoleta
      clearGrid();
      handleEmpty(true);
      finishMeta({ count: 0, pages: 0, next: null });
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();

    // Se outra requisição mais nova começou, descarta esta (race condition)
    if (myReq !== state.reqId) return;

    if (reset) clearGrid();             // remove skeletons só agora (evita "flash")

    // ----------- renderiza os cards recebidos -----------
    renderCards(data.results || []);

    // atualiza metadados de paginação/estatística
    finishMeta(data.info || {});
    handleEmpty(false);
  } catch (err) {
    if (myReq !== state.reqId) return;  // ignora erro de requisição obsoleta
    console.error("[Portal C-137] Falha no fetch:", err);
    clearGrid();
    showError(err);
  } finally {
    if (myReq === state.reqId) {
      state.loading = false;
      els.gallery.setAttribute("aria-busy", "false");
      if (els.loadMore.classList.contains("is-loading")) setLoadMore("idle");
    }
  }
}

/* Atualiza estado de paginação + painel de estatísticas + botão "carregar mais" */
function finishMeta(info) {
  state.nextUrl = info.next || null;
  state.totalCount = info.count || 0;
  state.totalPages = info.pages || 0;
  state.loadedCount = els.grid.querySelectorAll(".card").length;

  // painel do hero
  els.statTotal.textContent = state.totalCount ? state.totalCount.toLocaleString("pt-BR") : "0";
  els.statLoaded.textContent = state.loadedCount.toLocaleString("pt-BR");
  els.statPages.textContent = state.totalPages.toLocaleString("pt-BR");

  // mensagem acessível de resultados
  if (state.totalCount > 0) {
    els.resultStatus.innerHTML = "";
    const strong = document.createElement("strong");
    strong.textContent = `${state.loadedCount}`;
    els.resultStatus.append(
      "Exibindo ", strong, ` de ${state.totalCount.toLocaleString("pt-BR")} personagem(ns)`,
      describeFilter()
    );
  } else {
    els.resultStatus.textContent = "";
  }

  // botão de paginação
  if (state.nextUrl) {
    setLoadMore("idle");
    hide(els.endNote);
  } else {
    setLoadMore("hidden");
    // só mostra "fim" se houver pelo menos um resultado
    els.endNote.hidden = state.loadedCount === 0;
  }
}

/* Texto auxiliar descrevendo busca/filtro ativos */
function describeFilter() {
  const parts = [];
  if (state.query) parts.push(`busca “${state.query}”`);
  if (state.status) parts.push(`status ${STATUS_FILTER_PT[state.status] || state.status}`);
  return parts.length ? ` · ${parts.join(" · ")}` : "";
}

/* =========================================================================
   3) RENDERIZAÇÃO DOS CARDS — 100% via createElement + append
      (NUNCA innerHTML com dados da API; usamos textContent/atributos).
   ========================================================================= */
function renderCards(characters) {
  // DocumentFragment: monta tudo fora da árvore e injeta de uma vez (perf)
  const frag = document.createDocumentFragment();

  characters.forEach((char, index) => {
    state.byId.set(char.id, char);      // guarda p/ o modal
    frag.append(buildCard(char, index));
  });

  els.grid.append(frag);
}

/* Cria UM card completo (DOM puro) */
function buildCard(char, index) {
  // cena com perspective (necessária p/ o tilt 3D do CSS)
  const scene = document.createElement("div");
  scene.className = "tilt-scene";
  scene.setAttribute("role", "listitem");

  // o card é um <article> clicável e focável (acessível por teclado)
  const card = document.createElement("article");
  card.className = "card";
  card.tabIndex = 0;
  card.dataset.id = String(char.id);
  // index controla o atraso da animação de entrada (stagger via calc no CSS)
  card.style.setProperty("--i", String(index % 8));
  card.setAttribute(
    "aria-label",
    `${char.name}. Status: ${STATUS_PT[char.status] || char.status}. ` +
    `Espécie: ${char.species}. Clique para detalhes.`
  );

  /* --- mídia + imagem --- */
  const media = document.createElement("div");
  media.className = "card__media";

  const img = document.createElement("img");
  img.className = "card__img";
  img.src = char.image;               // a API sempre fornece a imagem
  img.alt = `Retrato de ${char.name}`; // ALT descritivo (acessibilidade)
  img.loading = "lazy";               // carregamento preguiçoso
  img.decoding = "async";
  img.width = 300;
  img.height = 300;
  // fallback caso a imagem falhe ao carregar
  img.addEventListener("error", () => {
    img.alt = `Imagem indisponível de ${char.name}`;
    img.src =
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Crect width='300' height='300' fill='%23161d3a'/%3E%3Ctext x='50%25' y='50%25' fill='%2397ce4c' font-family='sans-serif' font-size='110' text-anchor='middle' dominant-baseline='central'%3E%3F%3C/text%3E%3C/svg%3E";
  });
  media.append(img);

  // badge de status com bolinha pulsante
  media.append(buildBadge(char.status));

  /* --- corpo: nome + metadados (espécie, origem, localização) --- */
  const body = document.createElement("div");
  body.className = "card__body";

  const name = document.createElement("h3");
  name.className = "card__name";
  name.textContent = char.name;       // textContent (seguro, sem innerHTML)

  const meta = document.createElement("div");
  meta.className = "card__meta";
  meta.append(
    metaRow("Espécie", char.species || "—"),
    metaRow("Origem", char.origin?.name || "Desconhecida"),
    metaRow("Local", char.location?.name || "Desconhecido")
  );

  body.append(name, meta);
  card.append(media, body);
  scene.append(card);

  /* --- interação: abre o modal (clique ou Enter/Espaço) --- */
  card.addEventListener("click", () => openModal(char.id));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModal(char.id);
    }
  });

  return scene;
}

/* Cria uma linha "rótulo: valor" dos metadados do card */
function metaRow(label, value) {
  const row = document.createElement("div");
  row.className = "card__meta-row";

  const l = document.createElement("span");
  l.className = "card__meta-label";
  l.textContent = label;

  const v = document.createElement("span");
  v.className = "card__meta-value";
  v.textContent = value;

  row.append(l, v);
  return row;
}

/* Cria o badge de STATUS (verde/vermelho/cinza) com bolinha pulsante */
function buildBadge(status) {
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.dataset.status = status;       // CSS mapeia data-status -> cor

  const dot = document.createElement("span");
  dot.className = "badge__dot";

  const label = document.createElement("span");
  label.className = "badge__label";
  label.textContent = STATUS_PT[status] || status;

  badge.append(dot, label);
  return badge;
}

/* =========================================================================
   4) SKELETON (loading) — placeholders enquanto a API responde
   ========================================================================= */
function showSkeletons(n) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const sk = document.createElement("div");
    sk.className = "skeleton-card";
    sk.setAttribute("aria-hidden", "true");

    const media = document.createElement("div");
    media.className = "sk sk--media";

    const l1 = document.createElement("div");
    l1.className = "sk sk--line w-90";
    const l2 = document.createElement("div");
    l2.className = "sk sk--line w-70";
    const l3 = document.createElement("div");
    l3.className = "sk sk--line w-50";

    sk.append(media, l1, l2, l3);
    frag.append(sk);
  }
  els.grid.append(frag);
}

/* =========================================================================
   5) ESTADOS auxiliares (limpar grid, erro, vazio)
   ========================================================================= */
function clearGrid() {
  els.grid.replaceChildren(); // remove todos os filhos (cards/skeletons)
}

function showError(err) {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  els.errorText.textContent = offline
    ? "Você está offline. Reconecte-se ao multiverso e tente novamente."
    : `Não foi possível contatar o portal (${err.message}). Verifique sua conexão e tente de novo.`;
  show(els.error);
  setLoadMore("hidden");
  els.resultStatus.textContent = "";
}

function handleEmpty(isEmpty) {
  if (isEmpty) {
    show(els.empty);
    setLoadMore("hidden");
    hide(els.endNote);
    // zera estatísticas
    els.statTotal.textContent = "0";
    els.statLoaded.textContent = "0";
    els.statPages.textContent = "0";
    els.resultStatus.textContent = "";
  } else {
    hide(els.empty);
  }
}

/* Controla o botão "Carregar mais": idle | loading | hidden */
function setLoadMore(mode) {
  const btn = els.loadMore;
  if (mode === "hidden") {
    btn.hidden = true;
    btn.classList.remove("is-loading");
    return;
  }
  btn.hidden = false;
  btn.classList.toggle("is-loading", mode === "loading");
  btn.querySelector(".btn__label").textContent =
    mode === "loading" ? "Carregando…" : "Carregar mais";
}

/* =========================================================================
   6) MODAL de detalhes (diferencial) — abre/fecha + foco acessível
   ========================================================================= */
let lastFocused = null;

function openModal(id) {
  const char = state.byId.get(id);
  if (!char) return;

  // preenche o modal (textContent/atributos — sem innerHTML de dados)
  els.modalImg.src = char.image;
  els.modalImg.alt = `Retrato de ${char.name}`;
  els.modalName.textContent = char.name;
  els.modalSpecies.textContent = `${char.species}${char.type ? " · " + char.type : ""}`;
  els.modalGender.textContent = char.gender || "—";
  els.modalOrigin.textContent = char.origin?.name || "Desconhecida";
  els.modalLocation.textContent = char.location?.name || "Desconhecido";
  els.modalEpisodes.textContent = Array.isArray(char.episode) ? String(char.episode.length) : "—";
  els.modalType.textContent = char.type || "—";
  els.modalId.textContent = `#${char.id}`;

  // badge de status do modal
  els.modalStatus.dataset.status = char.status;
  els.modalStatus.querySelector(".badge__label").textContent = STATUS_PT[char.status] || char.status;

  // exibe e trava o scroll do fundo
  lastFocused = document.activeElement;
  els.modal.hidden = false;
  document.body.classList.add("no-scroll");
  // foca o botão fechar (acessibilidade)
  els.modal.querySelector(".modal__close").focus();
  document.addEventListener("keydown", onModalKeydown);
}

function closeModal() {
  els.modal.hidden = true;
  document.body.classList.remove("no-scroll");
  document.removeEventListener("keydown", onModalKeydown);
  // devolve o foco ao card de origem
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
}

/* Esc fecha; Tab fica preso dentro do modal (focus trap simples) */
function onModalKeydown(e) {
  if (e.key === "Escape") {
    closeModal();
    return;
  }
  if (e.key === "Tab") {
    const focusables = els.modal.querySelectorAll(
      'button, a[href], input, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

/* fechar clicando no backdrop ou no X (qualquer elemento com data-close) */
els.modal.addEventListener("click", (e) => {
  if (e.target.matches("[data-close]")) closeModal();
});

/* =========================================================================
   7) BUSCA (debounce) + FILTRO + PAGINAÇÃO — ligações de eventos
   ========================================================================= */

/* debounce: espera o usuário parar de digitar antes de chamar a API */
function debounce(fn, delay = 380) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

const onSearchDebounced = debounce(() => {
  state.query = els.search.value.trim();
  fetchCharacters({ reset: true });   // nova busca recomeça da página 1
}, 380);

els.search.addEventListener("input", () => {
  // mostra/esconde o botão de limpar conforme o conteúdo
  els.searchClear.hidden = els.search.value.length === 0;
  onSearchDebounced();
});

els.searchClear.addEventListener("click", () => {
  els.search.value = "";
  els.searchClear.hidden = true;
  state.query = "";
  els.search.focus();
  fetchCharacters({ reset: true });
});

/* Filtro por STATUS (chips segmentados) */
els.chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    if (chip.classList.contains("is-active")) return; // já ativo
    // atualiza visual + aria-pressed
    els.chips.forEach((c) => {
      c.classList.remove("is-active");
      c.setAttribute("aria-pressed", "false");
    });
    chip.classList.add("is-active");
    chip.setAttribute("aria-pressed", "true");

    state.status = chip.dataset.status || "";
    fetchCharacters({ reset: true });
  });
});

/* Paginação: "Carregar mais" busca a próxima página e ACUMULA */
els.loadMore.addEventListener("click", () => fetchCharacters({ reset: false }));

/* Botões de recuperação */
els.retry.addEventListener("click", () => fetchCharacters({ reset: true }));
els.reset.addEventListener("click", () => {
  // limpa busca e filtro, volta a "Todos"
  els.search.value = "";
  els.searchClear.hidden = true;
  state.query = "";
  state.status = "";
  els.chips.forEach((c) => {
    const isAll = c.dataset.status === "";
    c.classList.toggle("is-active", isAll);
    c.setAttribute("aria-pressed", String(isAll));
  });
  fetchCharacters({ reset: true });
});

/* Volta a tentar automaticamente quando a conexão retorna */
window.addEventListener("online", () => {
  if (!els.error.hidden) fetchCharacters({ reset: true });
});

/* ----------------------------- Utilidades ------------------------------- */
function show(el) { el.hidden = false; }
function hide(el) { el.hidden = true; }
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

/* =========================================================================
   8) BOOT — primeira carga da galeria
   ========================================================================= */
fetchCharacters({ reset: true });
