const assert = require("assert");
const Engine = require("./game.js");

// 1. Empty board has bottom row available
const board1 = Engine.createBoard();
assert.strictEqual(Engine.getAvailableRow(board1, 0), 5);
assert.strictEqual(Engine.getAvailableRow(board1, 6), 5);
assert.strictEqual(Engine.getAvailableRow(board1, -1), -1);
assert.strictEqual(Engine.getAvailableRow(board1, 7), -1);

// 2. Horizontal win
const boardH = Engine.createBoard();
for (let c = 1; c <= 4; c++) boardH[5][c] = Engine.RED;
const winH = Engine.checkWin(boardH, Engine.RED);
assert.ok(winH && winH.length === 4, "Horizontal win should be detected");

// 3. Vertical win
const boardV = Engine.createBoard();
for (let r = 2; r <= 5; r++) boardV[r][3] = Engine.YELLOW;
const winV = Engine.checkWin(boardV, Engine.YELLOW);
assert.ok(winV && winV.length === 4, "Vertical win should be detected");

// 4. Diagonal win
const boardD = Engine.createBoard();
boardD[5][0] = Engine.RED;
boardD[4][1] = Engine.RED;
boardD[3][2] = Engine.RED;
boardD[2][3] = Engine.RED;
const winD = Engine.checkWin(boardD, Engine.RED);
assert.ok(winD && winD.length === 4, "Diagonal win should be detected");

// 5. AI takes winning move
const boardAIWin = Engine.createBoard();
boardAIWin[5][0] = Engine.YELLOW;
boardAIWin[5][1] = Engine.YELLOW;
boardAIWin[5][2] = Engine.YELLOW;
assert.strictEqual(Engine.chooseBestAIMove(boardAIWin, Engine.YELLOW, Engine.RED), 3);

// 6. AI blocks opponent's winning move
const boardAIBlock = Engine.createBoard();
boardAIBlock[5][0] = Engine.YELLOW;
boardAIBlock[5][1] = Engine.RED;
boardAIBlock[5][2] = Engine.RED;
boardAIBlock[5][3] = Engine.RED;
assert.strictEqual(Engine.chooseBestAIMove(boardAIBlock, Engine.YELLOW, Engine.RED), 4);

console.log("All Connect 4 engine tests passed!");
