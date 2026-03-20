const BOARD_ROWS = 6;
const BOARD_COLS = 6;
const PENGUINS_PER_PLAYER = 2;

const HEX_DIRECTIONS = ["NW", "NE", "W", "E", "SW", "SE"];

const HUMAN = "human";
const AI = "ai";

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const scoresEl = document.getElementById("scores");
const newGameBtn = document.getElementById("newGameBtn");

const FISH_ICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40">
      <ellipse cx="26" cy="20" rx="18" ry="12" fill="#22d3ee"/>
      <polygon points="44,20 60,8 60,32" fill="#06b6d4"/>
      <circle cx="20" cy="17" r="2.5" fill="#082f49"/>
      <path d="M10 20 Q18 26 28 24" stroke="#67e8f9" stroke-width="2" fill="none"/>
    </svg>`,
  );

const PENGUIN_ICON = {
  human:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <ellipse cx="40" cy="42" rx="23" ry="28" fill="#0f172a"/>
        <ellipse cx="40" cy="46" rx="14" ry="18" fill="#e2e8f0"/>
        <circle cx="40" cy="20" r="14" fill="#1e3a8a"/>
        <circle cx="35" cy="18" r="2.2" fill="#020617"/>
        <circle cx="45" cy="18" r="2.2" fill="#020617"/>
        <polygon points="40,22 33,27 47,27" fill="#f59e0b"/>
        <ellipse cx="28" cy="67" rx="8" ry="4" fill="#f59e0b"/>
        <ellipse cx="52" cy="67" rx="8" ry="4" fill="#f59e0b"/>
      </svg>`,
    ),
  ai:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
        <ellipse cx="40" cy="42" rx="23" ry="28" fill="#0f172a"/>
        <ellipse cx="40" cy="46" rx="14" ry="18" fill="#ffedd5"/>
        <circle cx="40" cy="20" r="14" fill="#9a3412"/>
        <circle cx="35" cy="18" r="2.2" fill="#020617"/>
        <circle cx="45" cy="18" r="2.2" fill="#020617"/>
        <polygon points="40,22 33,27 47,27" fill="#fb923c"/>
        <ellipse cx="28" cy="67" rx="8" ry="4" fill="#fb923c"/>
        <ellipse cx="52" cy="67" rx="8" ry="4" fill="#fb923c"/>
      </svg>`,
    ),
};

const state = {
  board: [],
  currentPlayer: HUMAN,
  phase: "placement",
  placementCount: {
    human: 0,
    ai: 0,
  },
  score: {
    human: 0,
    ai: 0,
  },
  selected: null,
  possibleMoves: [],
  gameOver: false,
};

function createBoard() {
  const board = [];
  let oneFishTiles = 0;
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    const rowTiles = [];
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const fish = 1 + Math.floor(Math.random() * 3);
      if (fish === 1) {
        oneFishTiles += 1;
      }
      rowTiles.push({
        fish,
        sunk: false,
        occupant: null,
      });
    }
    board.push(rowTiles);
  }

  // Ensure placement is always possible for both players.
  const requiredOneFish = PENGUINS_PER_PLAYER * 2;
  while (oneFishTiles < requiredOneFish) {
    const row = Math.floor(Math.random() * BOARD_ROWS);
    const col = Math.floor(Math.random() * BOARD_COLS);
    if (board[row][col].fish !== 1) {
      board[row][col].fish = 1;
      oneFishTiles += 1;
    }
  }
  return board;
}

function inBounds(row, col) {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

function stepInDirection(row, col, direction) {
  const isEven = row % 2 === 0;
  switch (direction) {
    case "NW":
      return isEven ? { row: row - 1, col: col - 1 } : { row: row - 1, col };
    case "NE":
      return isEven ? { row: row - 1, col } : { row: row - 1, col: col + 1 };
    case "W":
      return { row, col: col - 1 };
    case "E":
      return { row, col: col + 1 };
    case "SW":
      return isEven ? { row: row + 1, col: col - 1 } : { row: row + 1, col };
    case "SE":
      return isEven ? { row: row + 1, col } : { row: row + 1, col: col + 1 };
    default:
      return { row: -1, col: -1 };
  }
}

function getValidMoves(board, row, col) {
  const tile = board[row][col];
  if (!tile || tile.sunk || !tile.occupant) {
    return [];
  }

  const moves = [];
  for (const direction of HEX_DIRECTIONS) {
    let current = stepInDirection(row, col, direction);
    while (inBounds(current.row, current.col)) {
      const nextTile = board[current.row][current.col];
      if (nextTile.sunk || nextTile.occupant) {
        break;
      }
      moves.push({ row: current.row, col: current.col });
      current = stepInDirection(current.row, current.col, direction);
    }
  }

  return moves;
}

function hasAnyMove(player, board = state.board) {
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const tile = board[row][col];
      if (tile.occupant === player && getValidMoves(board, row, col).length > 0) {
        return true;
      }
    }
  }
  return false;
}

function getPenguinPositions(player, board = state.board) {
  const positions = [];
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      if (board[row][col].occupant === player) {
        positions.push({ row, col });
      }
    }
  }
  return positions;
}

function cloneBoard(board) {
  return board.map((row) =>
    row.map((tile) => ({
      fish: tile.fish,
      sunk: tile.sunk,
      occupant: tile.occupant,
    })),
  );
}

function applyMove(board, from, to) {
  const newBoard = cloneBoard(board);
  const source = newBoard[from.row][from.col];
  const target = newBoard[to.row][to.col];
  const movingPlayer = source.occupant;
  const gainedFish = target.fish;

  source.occupant = null;
  source.sunk = true;
  target.occupant = movingPlayer;

  return { newBoard, gainedFish };
}

function evaluateBoard(board, aiScore, humanScore) {
  let aiMobility = 0;
  let humanMobility = 0;

  for (const pos of getPenguinPositions(AI, board)) {
    aiMobility += getValidMoves(board, pos.row, pos.col).length;
  }
  for (const pos of getPenguinPositions(HUMAN, board)) {
    humanMobility += getValidMoves(board, pos.row, pos.col).length;
  }

  return (aiScore - humanScore) * 10 + (aiMobility - humanMobility);
}

function getBestAIMove() {
  const aiPenguins = getPenguinPositions(AI);
  let best = null;

  for (const from of aiPenguins) {
    const moves = getValidMoves(state.board, from.row, from.col);
    for (const to of moves) {
      const { newBoard, gainedFish } = applyMove(state.board, from, to);
      const immediateAI = state.score.ai + gainedFish;

      // Lightweight one-ply lookahead: assume human picks best reply by heuristic.
      let worstReplyEval = Infinity;
      const humanPenguins = getPenguinPositions(HUMAN, newBoard);
      let humanHasMove = false;

      for (const hFrom of humanPenguins) {
        const hMoves = getValidMoves(newBoard, hFrom.row, hFrom.col);
        if (hMoves.length > 0) {
          humanHasMove = true;
        }
        for (const hTo of hMoves) {
          const reply = applyMove(newBoard, hFrom, hTo);
          const evalAfterReply = evaluateBoard(
            reply.newBoard,
            immediateAI,
            state.score.human + reply.gainedFish,
          );
          if (evalAfterReply < worstReplyEval) {
            worstReplyEval = evalAfterReply;
          }
        }
      }

      if (!humanHasMove) {
        worstReplyEval = evaluateBoard(newBoard, immediateAI, state.score.human);
      }

      if (!best || worstReplyEval > best.evalScore) {
        best = {
          from,
          to,
          evalScore: worstReplyEval,
        };
      }
    }
  }

  return best;
}

function getBestAIPlacement() {
  const options = [];
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const tile = state.board[row][col];
      if (!tile.sunk && !tile.occupant && tile.fish === 1) {
        const testBoard = cloneBoard(state.board);
        testBoard[row][col].occupant = AI;
        const mobility = getValidMoves(testBoard, row, col).length;
        options.push({ row, col, mobility });
      }
    }
  }

  if (options.length === 0) {
    return null;
  }

  options.sort((a, b) => b.mobility - a.mobility);
  return options[0];
}

function updateStatus() {
  if (state.gameOver) {
    const winner =
      state.score.human > state.score.ai
        ? "Wygrywasz!"
        : state.score.human < state.score.ai
          ? "AI wygrywa."
          : "Remis.";
    statusEl.textContent = `Koniec gry. ${winner}`;
    return;
  }

  if (state.phase === "placement") {
    statusEl.textContent =
      state.currentPlayer === HUMAN
        ? "Faza rozstawiania: ustaw pingwina na polu z 1 rybą."
        : "Ruch AI (rozstawianie)...";
  } else {
    statusEl.textContent =
      state.currentPlayer === HUMAN
        ? "Twój ruch: wybierz pingwina, potem docelowe pole."
        : "Ruch AI...";
  }
}

function updateScores() {
  scoresEl.innerHTML = `
    <span>Niebieski: <strong>${state.score.human}</strong></span>
    <span>Pomarańczowy AI: <strong>${state.score.ai}</strong></span>
    <span>Rozstawienie: Ty ${state.placementCount.human}/${PENGUINS_PER_PLAYER}, AI ${state.placementCount.ai}/${PENGUINS_PER_PLAYER}</span>
  `;
}

function isPossibleMove(row, col) {
  return state.possibleMoves.some((m) => m.row === row && m.col === col);
}

function render() {
  boardEl.innerHTML = "";
  boardEl.style.gridTemplateRows = `repeat(${BOARD_ROWS}, auto)`;

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    const rowEl = document.createElement("div");
    rowEl.className = `board-row ${row % 2 === 1 ? "odd" : ""}`;

    for (let col = 0; col < BOARD_COLS; col += 1) {
      const tile = state.board[row][col];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile";
      btn.dataset.row = String(row);
      btn.dataset.col = String(col);

      if (tile.sunk) {
        btn.classList.add("sunk");
      } else {
        const fishWrap = document.createElement("span");
        fishWrap.className = "fish-wrap";
        for (let i = 0; i < tile.fish; i += 1) {
          const fishImg = document.createElement("img");
          fishImg.className = "fish-icon";
          fishImg.src = FISH_ICON;
          fishImg.alt = "ryba";
          fishWrap.appendChild(fishImg);
        }
        btn.appendChild(fishWrap);
      }

      if (state.selected && state.selected.row === row && state.selected.col === col) {
        btn.classList.add("selected");
      }
      if (isPossibleMove(row, col)) {
        btn.classList.add("possible-move");
      }

      if (tile.occupant) {
        const penguin = document.createElement("img");
        penguin.className = `penguin ${tile.occupant}`;
        penguin.src = PENGUIN_ICON[tile.occupant];
        penguin.alt = tile.occupant === HUMAN ? "pingwin gracza" : "pingwin AI";
        btn.appendChild(penguin);
      }

      btn.addEventListener("click", handleTileClick);
      rowEl.appendChild(btn);
    }

    boardEl.appendChild(rowEl);
  }

  updateStatus();
  updateScores();
}

function switchTurn() {
  state.currentPlayer = state.currentPlayer === HUMAN ? AI : HUMAN;
  state.selected = null;
  state.possibleMoves = [];
}

function tryFinishGame() {
  if (!hasAnyMove(HUMAN) && !hasAnyMove(AI) && state.phase === "movement") {
    state.gameOver = true;
    return true;
  }
  return false;
}

function advanceAfterAction() {
  if (
    state.phase === "placement" &&
    state.placementCount.human >= PENGUINS_PER_PLAYER &&
    state.placementCount.ai >= PENGUINS_PER_PLAYER
  ) {
    state.phase = "movement";
    state.selected = null;
    state.possibleMoves = [];
  }

  if (state.phase === "movement") {
    if (tryFinishGame()) {
      return;
    }
    if (!hasAnyMove(state.currentPlayer)) {
      switchTurn();
      if (!hasAnyMove(state.currentPlayer)) {
        state.gameOver = true;
      }
    }
  }
}

function placePenguin(row, col, player) {
  const tile = state.board[row][col];
  if (tile.sunk || tile.occupant || tile.fish !== 1) {
    return false;
  }
  tile.occupant = player;
  state.placementCount[player] += 1;
  return true;
}

function movePenguin(from, to, player) {
  const fromTile = state.board[from.row][from.col];
  const toTile = state.board[to.row][to.col];
  if (fromTile.occupant !== player) {
    return false;
  }
  if (toTile.sunk || toTile.occupant) {
    return false;
  }
  if (!getValidMoves(state.board, from.row, from.col).some((m) => m.row === to.row && m.col === to.col)) {
    return false;
  }

  fromTile.occupant = null;
  fromTile.sunk = true;
  toTile.occupant = player;
  state.score[player] += toTile.fish;
  return true;
}

function handleHumanPlacement(row, col) {
  if (state.placementCount.human >= PENGUINS_PER_PLAYER) {
    return;
  }
  const placed = placePenguin(row, col, HUMAN);
  if (!placed) {
    return;
  }
  switchTurn();
  advanceAfterAction();
  render();
  triggerAIIfNeeded();
}

function handleHumanMovement(row, col) {
  if (!state.selected) {
    if (state.board[row][col].occupant === HUMAN) {
      state.selected = { row, col };
      state.possibleMoves = getValidMoves(state.board, row, col);
      render();
    }
    return;
  }

  const clickedSelected = state.selected.row === row && state.selected.col === col;
  if (clickedSelected) {
    state.selected = null;
    state.possibleMoves = [];
    render();
    return;
  }

  if (isPossibleMove(row, col)) {
    const moved = movePenguin(state.selected, { row, col }, HUMAN);
    if (!moved) {
      return;
    }
    switchTurn();
    advanceAfterAction();
    render();
    triggerAIIfNeeded();
    return;
  }

  if (state.board[row][col].occupant === HUMAN) {
    state.selected = { row, col };
    state.possibleMoves = getValidMoves(state.board, row, col);
    render();
  }
}

function handleTileClick(event) {
  if (state.gameOver || state.currentPlayer !== HUMAN) {
    return;
  }
  const row = Number(event.currentTarget.dataset.row);
  const col = Number(event.currentTarget.dataset.col);

  if (state.phase === "placement") {
    handleHumanPlacement(row, col);
  } else {
    handleHumanMovement(row, col);
  }
}

function aiTurn() {
  if (state.gameOver || state.currentPlayer !== AI) {
    return;
  }

  if (state.phase === "placement") {
    if (state.placementCount.ai < PENGUINS_PER_PLAYER) {
      const pick = getBestAIPlacement();
      if (!pick || !placePenguin(pick.row, pick.col, AI)) {
        state.gameOver = true;
      } else {
        switchTurn();
        advanceAfterAction();
      }
    }
  } else {
    const bestMove = getBestAIMove();
    if (!bestMove || !movePenguin(bestMove.from, bestMove.to, AI)) {
      switchTurn();
      advanceAfterAction();
    } else {
      switchTurn();
      advanceAfterAction();
    }
  }

  render();
  triggerAIIfNeeded();
}

function triggerAIIfNeeded() {
  if (!state.gameOver && state.currentPlayer === AI) {
    window.setTimeout(aiTurn, 450);
  }
}

function resetGame() {
  state.board = createBoard();
  state.currentPlayer = HUMAN;
  state.phase = "placement";
  state.placementCount = { human: 0, ai: 0 };
  state.score = { human: 0, ai: 0 };
  state.selected = null;
  state.possibleMoves = [];
  state.gameOver = false;
  render();
}

newGameBtn.addEventListener("click", resetGame);

resetGame();
