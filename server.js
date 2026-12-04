const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DEFAULT_DB_PATH = path.join(__dirname, "allowed-emails.json");
const STATIC_FILES = {
  "/": { file: "index.html", type: "text/html; charset=utf-8" },
  "/index.html": { file: "index.html", type: "text/html; charset=utf-8" },
  "/styles.css": { file: "styles.css", type: "text/css; charset=utf-8" },
  "/game.js": { file: "game.js", type: "application/javascript; charset=utf-8" },
};

function loadAllowedEmails(dbPath = DEFAULT_DB_PATH) {
  const raw = fs.readFileSync(dbPath, "utf8");
  const data = JSON.parse(raw);
  const list = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  return new Set(
    list
      .filter((e) => typeof e === "string")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isEmailAllowed(email, dbPath = DEFAULT_DB_PATH) {
  if (typeof email !== "string") return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) return false;
  return loadAllowedEmails(dbPath).has(normalized);
}

function parseCookies(cookieHeader = "") {
  const cookies = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 16384) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function createAppServer(options = {}) {
  const dbPath = options.dbPath || DEFAULT_DB_PATH;
  const sessions = new Map();

  return http.createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];

    if (req.method === "GET" && urlPath === "/api/me") {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies.c4_session;
      const email = token ? sessions.get(token) : null;
      if (!email) {
        return sendJson(res, 401, { authenticated: false });
      }
      return sendJson(res, 200, { authenticated: true, email });
    }

    if (req.method === "POST" && urlPath === "/api/login") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }

      const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!rawEmail) {
        return sendJson(res, 400, { error: "Please enter an email address." });
      }

      if (!isEmailAllowed(rawEmail, dbPath)) {
        return sendJson(res, 403, { error: "Access denied. Email is not in the allowed list." });
      }

      const token = crypto.randomBytes(24).toString("hex");
      sessions.set(token, rawEmail);

      return sendJson(
        res,
        200,
        { authenticated: true, email: rawEmail },
        { "Set-Cookie": `c4_session=${token}; HttpOnly; Path=/; SameSite=Lax` }
      );
    }

    if (req.method === "POST" && urlPath === "/api/logout") {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies.c4_session) {
        sessions.delete(cookies.c4_session);
      }
      return sendJson(
        res,
        200,
        { authenticated: false },
        { "Set-Cookie": "c4_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax" }
      );
    }

    if (req.method === "GET" && STATIC_FILES[urlPath]) {
      const asset = STATIC_FILES[urlPath];
      const filePath = path.join(__dirname, asset.file);
      try {
        const content = fs.readFileSync(filePath);
        res.writeHead(200, {
          "Content-Type": asset.type,
          "Content-Length": content.length,
        });
        return res.end(content);
      } catch {
        res.writeHead(404);
        return res.end("Not found");
      }
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = "0.0.0.0";
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Connect 4 server running at http://${host}:${port}`);
  });
}

module.exports = {
  createAppServer,
  isEmailAllowed,
  loadAllowedEmails,
};
