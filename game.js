(() => {
  const ROWS = 6;
  const COLS = 7;
  const RED = 1;
  const YELLOW = 2;

  /**
   * Pure game logic exported for both browser and Node.js testing.
   */
  const Connect4Engine = {
    ROWS,
    COLS,
    RED,
    YELLOW,

    createBoard() {
      return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    },

    getAvailableRow(board, col) {
      if (col < 0 || col >= COLS) return -1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r][col] === 0) return r;
      }
      return -1;
    },

    checkWin(board, player) {
      const directions = [
        [0, 1],  // horizontal
        [1, 0],  // vertical
        [1, 1],  // diagonal down-right
        [1, -1], // diagonal down-left
      ];

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c] !== player) continue;
          for (const [dr, dc] of directions) {
            const cells = [[r, c]];
            for (let step = 1; step < 4; step++) {
              const nr = r + dr * step;
              const nc = c + dc * step;
              if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) {
                break;
              }
              cells.push([nr, nc]);
            }
            if (cells.length === 4) return cells;
          }
        }
      }
      return null;
    },

    isBoardFull(board) {
      return board[0].every((cell) => cell !== 0);
    },

    chooseBestAIMove(board, aiPlayer = YELLOW, humanPlayer = RED) {
      const validCols = [];
      for (let c = 0; c < COLS; c++) {
        if (this.getAvailableRow(board, c) !== -1) validCols.push(c);
      }
      if (validCols.length === 0) return -1;

      // 1. Take immediate winning move
      for (const col of validCols) {
        const row = this.getAvailableRow(board, col);
        board[row][col] = aiPlayer;
        const wins = this.checkWin(board, aiPlayer);
        board[row][col] = 0;
        if (wins) return col;
      }

      // 2. Block opponent's immediate winning move
      for (const col of validCols) {
        const row = this.getAvailableRow(board, col);
        board[row][col] = humanPlayer;
        const wins = this.checkWin(board, humanPlayer);
        board[row][col] = 0;
        if (wins) return col;
      }

      // 3. Score remaining columns with a shallow lookahead + center preference
      const centerOrder = [3, 2, 4, 1, 5, 0, 6];
      let bestCol = validCols[0];
      let bestScore = -Infinity;

      for (const col of centerOrder) {
        if (!validCols.includes(col)) continue;
        const row = this.getAvailableRow(board, col);
        board[row][col] = aiPlayer;

        let score = 0;
        // Center column preference
        score += (3 - Math.abs(3 - col)) * 4;

        // Avoid giving opponent an immediate win directly above
        if (row > 0) {
          board[row - 1][col] = humanPlayer;
          if (this.checkWin(board, humanPlayer)) score -= 50;
          board[row - 1][col] = 0;
        }

        // Count 2-in-a-row and 3-in-a-row potential
        score += this.evaluateBoard(board, aiPlayer, humanPlayer);

        board[row][col] = 0;
        if (score > bestScore) {
          bestScore = score;
          bestCol = col;
        }
      }

      return bestCol;
    },

    evaluateBoard(board, aiPlayer, humanPlayer) {
      let score = 0;
      const scoreWindow = (window) => {
        const aiCount = window.filter((v) => v === aiPlayer).length;
        const humanCount = window.filter((v) => v === humanPlayer).length;
        const emptyCount = window.filter((v) => v === 0).length;

        if (aiCount === 3 && emptyCount === 1) score += 12;
        else if (aiCount === 2 && emptyCount === 2) score += 3;
        if (humanCount === 3 && emptyCount === 1) score -= 10;
      };

      // Horizontal
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c <= COLS - 4; c++) {
          scoreWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]]);
        }
      }
      // Vertical
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r <= ROWS - 4; r++) {
          scoreWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]]);
        }
      }
      // Diagonals
      for (let r = 0; r <= ROWS - 4; r++) {
        for (let c = 0; c <= COLS - 4; c++) {
          scoreWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]]);
          scoreWindow([board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]]);
        }
      }

      return score;
    },
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Connect4Engine;
    return;
  }

  // Browser UI controller
  const loginViewEl = document.getElementById("login-view");
  const appViewEl = document.getElementById("app-view");
  const loginFormEl = document.getElementById("login-form");
  const loginEmailEl = document.getElementById("login-email");
  const loginErrorEl = document.getElementById("login-error");
  const btnLoginEl = document.getElementById("btn-login");
  const userEmailEl = document.getElementById("user-email");
  const btnLogoutEl = document.getElementById("btn-logout");

  const boardEl = document.getElementById("board");
  const hoverRowEl = document.getElementById("hover-row");
  const statusTextEl = document.getElementById("status-text");
  const statusDiscEl = document.getElementById("status-disc");
  const scoreRedEl = document.getElementById("score-red");
  const scoreYellowEl = document.getElementById("score-yellow");
  const scoreDrawsEl = document.getElementById("score-draws");
  const cardRedEl = document.getElementById("card-red");
  const cardYellowEl = document.getElementById("card-yellow");
  const nameYellowEl = document.getElementById("name-yellow");
  const btnModePvp = document.getElementById("mode-pvp");
  const btnModeAi = document.getElementById("mode-ai");
  const btnUndo = document.getElementById("btn-undo");
  const btnNewRound = document.getElementById("btn-new-round");
  const btnResetScores = document.getElementById("btn-reset-scores");

  const state = {
    authenticated: false,
    userEmail: "",
    board: Connect4Engine.createBoard(),
    currentPlayer: RED,
    vsAI: false,
    gameOver: false,
    winningCells: [],
    history: [],
    scores: { [RED]: 0, [YELLOW]: 0, draws: 0 },
    hoveredCol: -1,
    aiThinking: false,
  };

  function showLoginView(errorMessage = "") {
    state.authenticated = false;
    state.userEmail = "";
    appViewEl.classList.add("hidden");
    loginViewEl.classList.remove("hidden");
    if (errorMessage) {
      loginErrorEl.textContent = errorMessage;
      loginErrorEl.classList.remove("hidden");
    } else {
      loginErrorEl.classList.add("hidden");
    }
    loginEmailEl.focus();
  }

  function showAppView(email) {
    state.authenticated = true;
    state.userEmail = email;
    userEmailEl.textContent = email;
    loginErrorEl.classList.add("hidden");
    loginViewEl.classList.add("hidden");
    appViewEl.classList.remove("hidden");
  }

  async function checkSession() {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const data = await res.json();
        showAppView(data.email);
      } else {
        showLoginView();
      }
    } catch {
      showLoginView("Unable to reach the authentication server.");
    }
  }

  loginFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = loginEmailEl.value.trim();
    if (!email) return;

    btnLoginEl.disabled = true;
    loginErrorEl.classList.add("hidden");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        showLoginView(`Server error (HTTP ${res.status}). Make sure the Node server is running.`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showLoginView(data.error || "Sign in failed.");
      } else {
        loginFormEl.reset();
        showAppView(data.email);
      }
    } catch {
      showLoginView("Could not reach the server. Please make sure the Node server is running.");
    } finally {
      btnLoginEl.disabled = false;
    }
  });

  btnLogoutEl.addEventListener("click", async () => {
    try {
      await fetch("/api/logout", { method: "POST" });
    } finally {
      state.scores = { [RED]: 0, [YELLOW]: 0, draws: 0 };
      startNewRound();
      showLoginView();
    }
  });

  function getPlayerLabel(player) {
    if (player === RED) return "Player 1";
    return state.vsAI ? "Computer" : "Player 2";
  }

  function buildBoardDOM() {
    hoverRowEl.innerHTML = "";
    for (let c = 0; c < COLS; c++) {
      const slot = document.createElement("div");
      slot.className = "hover-slot";
      const disc = document.createElement("div");
      disc.className = "hover-disc";
      disc.dataset.col = String(c);
      slot.appendChild(disc);
      hoverRowEl.appendChild(slot);
    }

    boardEl.innerHTML = "";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.setAttribute("aria-label", `Row ${r + 1}, Column ${c + 1}`);
        cell.addEventListener("click", () => handleColumnClick(c));
        cell.addEventListener("mouseenter", () => setHoveredColumn(c));
        cell.addEventListener("mouseleave", () => setHoveredColumn(-1));
        boardEl.appendChild(cell);
      }
    }
  }

  function setHoveredColumn(col) {
    state.hoveredCol = col;
    updateHoverPreview();
  }

  function updateHoverPreview() {
    const hoverDiscs = hoverRowEl.querySelectorAll(".hover-disc");
    const colorClass = state.currentPlayer === RED ? "red" : "yellow";
    const canDrop = !state.gameOver && !state.aiThinking;

    hoverDiscs.forEach((disc, c) => {
      disc.classList.remove("red", "yellow", "visible");
      if (canDrop && c === state.hoveredCol && Connect4Engine.getAvailableRow(state.board, c) !== -1) {
        disc.classList.add(colorClass, "visible");
      }
    });

    const cells = boardEl.querySelectorAll(".cell");
    cells.forEach((cell) => {
      const c = Number(cell.dataset.col);
      const isHighlighted = canDrop && c === state.hoveredCol && Connect4Engine.getAvailableRow(state.board, c) !== -1;
      cell.classList.toggle("column-highlight", isHighlighted);
      cell.classList.toggle("disabled", !canDrop);
    });
  }

  function renderBoard(lastMove = null) {
    const winSet = new Set(state.winningCells.map(([r, c]) => `${r},${c}`));
    const cells = boardEl.querySelectorAll(".cell");

    cells.forEach((cell) => {
      const r = Number(cell.dataset.row);
      const c = Number(cell.dataset.col);
      const val = state.board[r][c];

      cell.classList.toggle("winning", winSet.has(`${r},${c}`));

      const existingDisc = cell.querySelector(".disc");
      if (val === 0) {
        if (existingDisc) existingDisc.remove();
      } else if (!existingDisc) {
        const disc = document.createElement("div");
        disc.className = `disc ${val === RED ? "red" : "yellow"}`;
        if (!lastMove || lastMove.row !== r || lastMove.col !== c) {
          disc.style.animation = "none";
        }
        cell.appendChild(disc);
      }
    });

    updateHoverPreview();
  }

  function updateStatusUI() {
    scoreRedEl.textContent = String(state.scores[RED]);
    scoreYellowEl.textContent = String(state.scores[YELLOW]);
    scoreDrawsEl.textContent = String(state.scores.draws);
    nameYellowEl.textContent = state.vsAI ? "Computer" : "Player 2";
    btnUndo.disabled = state.history.length === 0 || state.aiThinking;

    cardRedEl.classList.toggle("active-turn", !state.gameOver && state.currentPlayer === RED);
    cardYellowEl.classList.toggle("active-turn", !state.gameOver && state.currentPlayer === YELLOW);

    statusDiscEl.classList.remove("red", "yellow", "hidden");

    if (state.winningCells.length > 0) {
      const winner = state.board[state.winningCells[0][0]][state.winningCells[0][1]];
      statusDiscEl.classList.add(winner === RED ? "red" : "yellow");
      statusTextEl.textContent = `${getPlayerLabel(winner)} wins!`;
    } else if (state.gameOver) {
      statusDiscEl.classList.add("hidden");
      statusTextEl.textContent = "It's a draw!";
    } else {
      statusDiscEl.classList.add(state.currentPlayer === RED ? "red" : "yellow");
      statusTextEl.textContent = state.aiThinking
        ? "Computer is thinking..."
        : `${getPlayerLabel(state.currentPlayer)}'s turn`;
    }
  }

  function dropDisc(col) {
    if (state.gameOver) return false;
    const row = Connect4Engine.getAvailableRow(state.board, col);
    if (row === -1) return false;

    const player = state.currentPlayer;
    state.board[row][col] = player;
    state.history.push({ row, col, player });

    const winCells = Connect4Engine.checkWin(state.board, player);
    if (winCells) {
      state.winningCells = winCells;
      state.gameOver = true;
      state.scores[player] += 1;
    } else if (Connect4Engine.isBoardFull(state.board)) {
      state.gameOver = true;
      state.scores.draws += 1;
    } else {
      state.currentPlayer = player === RED ? YELLOW : RED;
    }

    renderBoard({ row, col });
    updateStatusUI();
    return true;
  }

  function handleColumnClick(col) {
    if (state.gameOver || state.aiThinking) return;
    if (state.vsAI && state.currentPlayer === YELLOW) return;

    const moved = dropDisc(col);
    if (moved && !state.gameOver && state.vsAI && state.currentPlayer === YELLOW) {
      triggerAIMove();
    }
  }

  function triggerAIMove() {
    state.aiThinking = true;
    updateStatusUI();
    updateHoverPreview();

    setTimeout(() => {
      const col = Connect4Engine.chooseBestAIMove(state.board, YELLOW, RED);
      state.aiThinking = false;
      if (col !== -1) {
        dropDisc(col);
      } else {
        updateStatusUI();
      }
    }, 280);
  }

  function undoMove() {
    if (state.history.length === 0 || state.aiThinking) return;

    // If game just ended, revert the awarded score
    if (state.gameOver) {
      if (state.winningCells.length > 0) {
        const winner = state.board[state.winningCells[0][0]][state.winningCells[0][1]];
        state.scores[winner] = Math.max(0, state.scores[winner] - 1);
      } else {
        state.scores.draws = Math.max(0, state.scores.draws - 1);
      }
    }

    // In AI mode, undo both the AI's response and the player's move when possible
    const stepsToUndo = state.vsAI && state.history[state.history.length - 1].player === YELLOW && state.history.length >= 2 ? 2 : 1;

    for (let i = 0; i < stepsToUndo; i++) {
      const last = state.history.pop();
      if (!last) break;
      state.board[last.row][last.col] = 0;
      state.currentPlayer = last.player;
    }

    state.gameOver = false;
    state.winningCells = [];
    renderBoard();
    updateStatusUI();
  }

  function startNewRound() {
    if (state.aiThinking) return;
    state.board = Connect4Engine.createBoard();
    state.currentPlayer = RED;
    state.gameOver = false;
    state.winningCells = [];
    state.history = [];
    renderBoard();
    updateStatusUI();
  }

  function setMode(vsAI) {
    if (state.aiThinking) return;
    state.vsAI = vsAI;
    btnModePvp.classList.toggle("active", !vsAI);
    btnModeAi.classList.toggle("active", vsAI);
    state.scores = { [RED]: 0, [YELLOW]: 0, draws: 0 };
    startNewRound();
  }

  btnModePvp.addEventListener("click", () => setMode(false));
  btnModeAi.addEventListener("click", () => setMode(true));
  btnUndo.addEventListener("click", undoMove);
  btnNewRound.addEventListener("click", startNewRound);
  btnResetScores.addEventListener("click", () => {
    if (state.aiThinking) return;
    state.scores = { [RED]: 0, [YELLOW]: 0, draws: 0 };
    startNewRound();
  });

  document.addEventListener("keydown", (e) => {
    if (!state.authenticated) return;
    if (e.key >= "1" && e.key <= "7") {
      handleColumnClick(Number(e.key) - 1);
    }
  });

  buildBoardDOM();
  renderBoard();
  updateStatusUI();
  checkSession();
})();
