#!/usr/bin/env node
// 猫の細道 - パズル問題生成スクリプト
// DFS+バックトラッキングでハミルトン経路を持つパズルを生成する

const GROUPS = [
  { name: 'beginner',  rows: 4, cols: 4, count: 5, minWalls: 2, maxWalls: 3 },
  { name: 'advanced',  rows: 5, cols: 5, count: 5, minWalls: 4, maxWalls: 6 },
  { name: 'expert',    rows: 6, cols: 6, count: 5, minWalls: 6, maxWalls: 9 },
  { name: 'master',    rows: 7, cols: 7, count: 5, minWalls: 8, maxWalls: 11 },
];

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 連結性チェック: 壁以外のマスがすべて連結しているか
function isConnected(rows, cols, wallSet, freeCells) {
  if (freeCells.length === 0) return true;
  const visited = new Set();
  const queue = [freeCells[0]];
  visited.add(freeCells[0]);
  while (queue.length > 0) {
    const cell = queue.shift();
    const [r, c] = cell.split(',').map(Number);
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
          !wallSet.has(key) && !visited.has(key)) {
        visited.add(key);
        queue.push(key);
      }
    }
  }
  return visited.size === freeCells.length;
}

// DFS+バックトラッキングでハミルトン経路を探索
// Warnsdorff のヒューリスティックで隣接未訪問セルが少ないものを優先
// nodeLimit で探索ノード数を制限（大きなグリッドのタイムアウト防止）
function findHamiltonianPath(rows, cols, wallSet, start, goal, totalFree, nodeLimit) {
  const visited = new Set();
  const path = [];
  let nodeCount = 0;
  const limit = nodeLimit || 500000;

  function countUnvisitedNeighbors(r, c) {
    let count = 0;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
          !wallSet.has(key) && !visited.has(key)) {
        count++;
      }
    }
    return count;
  }

  function dfs(r, c) {
    if (++nodeCount > limit) return false;

    const key = `${r},${c}`;
    visited.add(key);
    path.push([r, c]);

    if (path.length === totalFree) {
      if (r === goal[0] && c === goal[1]) return true;
      visited.delete(key);
      path.pop();
      return false;
    }

    // ゴールに着いたが全マス通ってない→打ち切り
    if (r === goal[0] && c === goal[1]) {
      visited.delete(key);
      path.pop();
      return false;
    }

    // Warnsdorff: 未訪問隣接数が少ない順にソート
    const neighbors = [];
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      const nkey = `${nr},${nc}`;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
          !wallSet.has(nkey) && !visited.has(nkey)) {
        neighbors.push({ r: nr, c: nc, deg: countUnvisitedNeighbors(nr, nc) });
      }
    }
    // degが少ない順（Warnsdorff）、同数ならランダム
    neighbors.sort((a, b) => a.deg - b.deg || Math.random() - 0.5);

    for (const n of neighbors) {
      if (dfs(n.r, n.c)) return true;
      if (nodeCount > limit) break;
    }

    visited.delete(key);
    path.pop();
    return false;
  }

  if (dfs(start[0], start[1])) {
    return path.map(([r, c]) => [r, c]);
  }
  return null;
}

// パズル1問を生成（リトライあり）
function generatePuzzle(group, index) {
  const { name, rows, cols, minWalls, maxWalls } = group;
  const id = `${name}_${index + 1}`;
  const maxAttempts = 2000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const numWalls = randInt(minWalls, maxWalls);

    // 全セルのリスト
    const allCells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        allCells.push([r, c]);
      }
    }
    shuffle(allCells);

    // 壁をランダム配置
    const walls = allCells.slice(0, numWalls);
    const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));

    // 壁以外のセル
    const freeCells = allCells.slice(numWalls).map(([r, c]) => `${r},${c}`);

    // 連結性チェック
    if (!isConnected(rows, cols, wallSet, freeCells)) continue;

    // スタートとゴールをランダム選択（壁でないセルから）
    const freeList = allCells.slice(numWalls);
    if (freeList.length < 2) continue;
    shuffle(freeList);
    const start = freeList[0];
    const goal = freeList[1];

    // ハミルトン経路探索
    const totalFree = rows * cols - numWalls;
    const solution = findHamiltonianPath(rows, cols, wallSet, start, goal, totalFree);

    if (solution) {
      return {
        id,
        rows,
        cols,
        start,
        goal,
        walls,
        solution,
      };
    }
  }
  throw new Error(`Failed to generate puzzle: ${id}`);
}

// 解の検証
function validatePuzzle(puzzle) {
  const { rows, cols, start, goal, walls, solution } = puzzle;
  const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));
  const totalFree = rows * cols - walls.length;
  const errors = [];

  // 1. solution長チェック
  if (solution.length !== totalFree) {
    errors.push(`solution.length=${solution.length}, expected=${totalFree}`);
  }

  // 2. 最初がstart、最後がgoal
  if (solution[0][0] !== start[0] || solution[0][1] !== start[1]) {
    errors.push(`solution[0]=[${solution[0]}], expected start=[${start}]`);
  }
  if (solution[solution.length - 1][0] !== goal[0] ||
      solution[solution.length - 1][1] !== goal[1]) {
    errors.push(`solution[last]=[${solution[solution.length - 1]}], expected goal=[${goal}]`);
  }

  // 3. 各ステップが隣接
  for (let i = 1; i < solution.length; i++) {
    const dr = Math.abs(solution[i][0] - solution[i - 1][0]);
    const dc = Math.abs(solution[i][1] - solution[i - 1][1]);
    if (dr + dc !== 1) {
      errors.push(`step ${i}: [${solution[i - 1]}]->[${solution[i]}] not adjacent`);
    }
  }

  // 4. 壁マスを通っていない
  for (const [r, c] of solution) {
    if (wallSet.has(`${r},${c}`)) {
      errors.push(`solution passes through wall at [${r},${c}]`);
    }
  }

  // 5. 重複なし
  const visited = new Set();
  for (const [r, c] of solution) {
    const key = `${r},${c}`;
    if (visited.has(key)) {
      errors.push(`duplicate cell in solution: [${r},${c}]`);
    }
    visited.add(key);
  }

  return errors;
}

// メイン
function main() {
  console.log('猫の細道 - パズル生成開始...\n');
  const allPuzzles = [];

  for (const group of GROUPS) {
    console.log(`[${group.name}] ${group.rows}x${group.cols} グリッド, ${group.count}問生成中...`);
    for (let i = 0; i < group.count; i++) {
      const puzzle = generatePuzzle(group, i);
      const errors = validatePuzzle(puzzle);
      if (errors.length > 0) {
        console.error(`  ✗ ${puzzle.id}: 検証エラー`);
        errors.forEach(e => console.error(`    - ${e}`));
        process.exit(1);
      }
      console.log(`  ✓ ${puzzle.id} (壁${puzzle.walls.length}個, 経路${puzzle.solution.length}マス)`);
      allPuzzles.push(puzzle);
    }
  }

  console.log(`\n全${allPuzzles.length}問の生成・検証完了！\n`);

  // JSON出力
  const json = JSON.stringify(allPuzzles, null, 2);
  console.log('// --- 問題データ (index.html に埋め込み用) ---');
  console.log(`const PUZZLES = ${json};`);
}

main();
