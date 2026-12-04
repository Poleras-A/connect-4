const assert = require("assert");
const http = require("http");
const Engine = require("./game.js");
const { createAppServer, isEmailAllowed } = require("./server.js");

function request(port, method, path, body = null, cookie = "") {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = {};
    if (payload) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(payload);
    }
    if (cookie) {
      headers["Cookie"] = cookie;
    }

    const req = http.request(
      { hostname: "127.0.0.1", port, path, method, headers },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : null,
          });
        });
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  // --- Connect 4 engine tests ---
  const board1 = Engine.createBoard();
  assert.strictEqual(Engine.getAvailableRow(board1, 0), 5);
  assert.strictEqual(Engine.getAvailableRow(board1, 6), 5);
  assert.strictEqual(Engine.getAvailableRow(board1, -1), -1);
  assert.strictEqual(Engine.getAvailableRow(board1, 7), -1);

  const boardH = Engine.createBoard();
  for (let c = 1; c <= 4; c++) boardH[5][c] = Engine.RED;
  assert.strictEqual(Engine.checkWin(boardH, Engine.RED).length, 4);

  const boardV = Engine.createBoard();
  for (let r = 2; r <= 5; r++) boardV[r][3] = Engine.YELLOW;
  assert.strictEqual(Engine.checkWin(boardV, Engine.YELLOW).length, 4);

  const boardD = Engine.createBoard();
  boardD[5][0] = Engine.RED;
  boardD[4][1] = Engine.RED;
  boardD[3][2] = Engine.RED;
  boardD[2][3] = Engine.RED;
  assert.strictEqual(Engine.checkWin(boardD, Engine.RED).length, 4);

  const boardAIWin = Engine.createBoard();
  boardAIWin[5][0] = Engine.YELLOW;
  boardAIWin[5][1] = Engine.YELLOW;
  boardAIWin[5][2] = Engine.YELLOW;
  assert.strictEqual(Engine.chooseBestAIMove(boardAIWin, Engine.YELLOW, Engine.RED), 3);

  const boardAIBlock = Engine.createBoard();
  boardAIBlock[5][0] = Engine.YELLOW;
  boardAIBlock[5][1] = Engine.RED;
  boardAIBlock[5][2] = Engine.RED;
  boardAIBlock[5][3] = Engine.RED;
  assert.strictEqual(Engine.chooseBestAIMove(boardAIBlock, Engine.YELLOW, Engine.RED), 4);

  // --- Email allowlist & auth server tests ---
  assert.strictEqual(isEmailAllowed("Player1@Example.com "), true);
  assert.strictEqual(isEmailAllowed("stranger@example.com"), false);
  assert.strictEqual(isEmailAllowed(""), false);

  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    // Unauthenticated /api/me -> 401
    const unauth = await request(port, "GET", "/api/me");
    assert.strictEqual(unauth.status, 401);

    // Disallowed email -> 403
    const denied = await request(port, "POST", "/api/login", { email: "nope@example.com" });
    assert.strictEqual(denied.status, 403);

    // Allowed email -> 200 + session cookie
    const ok = await request(port, "POST", "/api/login", { email: "ADMIN@example.com" });
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.body.email, "admin@example.com");
    const setCookie = ok.headers["set-cookie"][0].split(";")[0];

    // Authenticated /api/me -> 200
    const me = await request(port, "GET", "/api/me", null, setCookie);
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.email, "admin@example.com");

    // Logout -> /api/me returns 401 again
    const logout = await request(port, "POST", "/api/logout", null, setCookie);
    assert.strictEqual(logout.status, 200);
    const afterLogout = await request(port, "GET", "/api/me", null, setCookie);
    assert.strictEqual(afterLogout.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log("All Connect 4 engine and auth server tests passed!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
