/* =========================================================================
   PORTAL C-137 · Servidor estático ZERO-dependência (Node puro)
   Usa apenas os módulos nativos: http, fs, path, url.
   Sobe a galeria em http://localhost:5500
   Como rodar:  node server.js
   ========================================================================= */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = process.env.PORT || 5500;
const ROOT = __dirname; // serve a pasta deste arquivo (Kayke/)

/* ------- Mapa de Content-Type por extensão (detecção por extensão) ------- */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

/* Resolve a extensão -> content-type (fallback: octet-stream) */
function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME[ext] || "application/octet-stream";
}

/* Envia uma página de erro simples (HTML) */
function sendError(res, code, message) {
  res.writeHead(code, { "Content-Type": "text/html; charset=utf-8" });
  res.end(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">` +
    `<title>${code}</title><style>` +
    `body{font-family:system-ui,sans-serif;background:#0b0e1a;color:#eaf2ff;` +
    `display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}` +
    `h1{color:#97ce4c;font-size:4rem;margin:0}a{color:#44b5c4}</style></head>` +
    `<body><div><h1>${code}</h1><p>${message}</p>` +
    `<p><a href="/">Voltar ao portal</a></p></div></body></html>`
  );
}

/* ----------------------------- Servidor HTTP ---------------------------- */
const server = http.createServer((req, res) => {
  // Só aceitamos GET/HEAD num servidor de arquivos estáticos
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("405 Method Not Allowed");
    return;
  }

  // Decodifica a URL e remove a query string
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  } catch {
    return sendError(res, 400, "Requisição inválida.");
  }

  // "/" -> index.html
  if (pathname === "/") pathname = "/index.html";

  // Monta o caminho absoluto dentro de ROOT e normaliza
  const safePath = path.normalize(path.join(ROOT, pathname));

  // PROTEÇÃO contra path traversal (impede sair da pasta ROOT).
  // Compara com ROOT + separador para não aceitar pastas-irmãs com mesmo prefixo
  // (ex.: ".../Kayke-evil"). O próprio ROOT também é permitido.
  if (safePath !== ROOT && !safePath.startsWith(ROOT + path.sep)) {
    return sendError(res, 403, "Acesso negado.");
  }

  // Verifica o arquivo no disco
  fs.stat(safePath, (err, stats) => {
    if (err || !stats.isFile()) {
      return sendError(res, 404, "Recurso não encontrado nesta dimensão.");
    }

    const type = contentTypeFor(safePath);
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stats.size,
      "Cache-Control": "no-cache",
    });

    // HEAD: só os cabeçalhos, sem corpo
    if (req.method === "HEAD") return res.end();

    // Faz streaming do arquivo (eficiente p/ imagens/fontes grandes)
    const stream = fs.createReadStream(safePath);
    stream.on("error", () => sendError(res, 500, "Erro ao ler o arquivo."));
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log("\n  PORTAL C-137  ·  Galeria Rick and Morty (EQUIPE KAYKE)");
  console.log("  ----------------------------------------------------");
  console.log(`  Servidor no ar:  http://localhost:${PORT}`);
  console.log(`  Servindo pasta:  ${ROOT}`);
  console.log("  Pressione Ctrl+C para encerrar.\n");
});

/* Mensagem amigável se a porta já estiver em uso */
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n  [erro] A porta ${PORT} já está em uso.`);
    console.error(`  Feche o outro processo ou rode:  set PORT=5501 && node server.js\n`);
  } else {
    console.error("  [erro]", err);
  }
  process.exit(1);
});
