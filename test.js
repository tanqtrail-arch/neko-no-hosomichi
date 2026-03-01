#!/usr/bin/env node
// 猫の細道 - テストスクリプト
const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf-8');

// PUZZLES データ抽出
const match = html.match(/const PUZZLES = (\[.*?\]);/s);
if (!match) { console.error('PUZZLES not found in index.html'); process.exit(1); }
const PUZZLES = JSON.parse(match[1]);

let errors = 0;
let passed = 0;

function pass(msg) { console.log('  PASS ' + msg); passed++; }
function fail(msg) { console.error('  FAIL ' + msg); errors++; }

// ===== テスト1: 全20問のパズルデータ検証 =====
console.log('=== テスト1: 全20問のパズルデータ検証 ===\n');

if (PUZZLES.length === 20) pass('問題数 = 20');
else fail('問題数 = ' + PUZZLES.length + ' (期待: 20)');

const expectedGroups = {
  beginner: { rows: 4, cols: 4, count: 5, minWalls: 2, maxWalls: 3 },
  advanced: { rows: 5, cols: 5, count: 5, minWalls: 4, maxWalls: 6 },
  expert:   { rows: 6, cols: 6, count: 5, minWalls: 6, maxWalls: 9 },
  master:   { rows: 7, cols: 7, count: 5, minWalls: 8, maxWalls: 11 },
};

for (const [gk, spec] of Object.entries(expectedGroups)) {
  const gPuzzles = PUZZLES.filter(p => p.id.startsWith(gk + '_'));
  if (gPuzzles.length === spec.count) pass(gk + ': ' + spec.count + '問');
  else fail(gk + ': ' + gPuzzles.length + '問 (期待: ' + spec.count + ')');
}

for (const p of PUZZLES) {
  const group = p.id.split('_')[0];
  const spec = expectedGroups[group];
  const testErrors = [];

  if (p.rows !== spec.rows || p.cols !== spec.cols)
    testErrors.push('グリッドサイズ不一致: ' + p.rows + 'x' + p.cols);

  if (p.walls.length < spec.minWalls || p.walls.length > spec.maxWalls)
    testErrors.push('壁の数 ' + p.walls.length + ' が範囲外 [' + spec.minWalls + '-' + spec.maxWalls + ']');

  const wallSet = new Set(p.walls.map(([r,c]) => r + ',' + c));
  const totalFree = p.rows * p.cols - p.walls.length;

  if (p.solution.length !== totalFree)
    testErrors.push('solution.length=' + p.solution.length + ', expected=' + totalFree);

  if (p.solution[0][0] !== p.start[0] || p.solution[0][1] !== p.start[1])
    testErrors.push('solution[0] != start');

  const last = p.solution[p.solution.length - 1];
  if (last[0] !== p.goal[0] || last[1] !== p.goal[1])
    testErrors.push('solution[last] != goal');

  for (let i = 1; i < p.solution.length; i++) {
    const dr = Math.abs(p.solution[i][0] - p.solution[i-1][0]);
    const dc = Math.abs(p.solution[i][1] - p.solution[i-1][1]);
    if (dr + dc !== 1) { testErrors.push('step ' + i + ' not adjacent'); break; }
  }

  for (const [r,c] of p.solution) {
    if (wallSet.has(r + ',' + c)) { testErrors.push('passes through wall [' + r + ',' + c + ']'); break; }
  }

  for (const [r,c] of p.solution) {
    if (r < 0 || r >= p.rows || c < 0 || c >= p.cols) { testErrors.push('out of bounds [' + r + ',' + c + ']'); break; }
  }

  const visited = new Set();
  for (const [r,c] of p.solution) {
    const k = r + ',' + c;
    if (visited.has(k)) { testErrors.push('duplicate ' + k); break; }
    visited.add(k);
  }

  if (wallSet.has(p.start[0] + ',' + p.start[1])) testErrors.push('start is wall');
  if (wallSet.has(p.goal[0] + ',' + p.goal[1])) testErrors.push('goal is wall');

  if (testErrors.length > 0) {
    fail(p.id + ':');
    testErrors.forEach(e => console.error('    - ' + e));
  } else {
    pass(p.id + ' (壁' + p.walls.length + '個, 経路' + p.solution.length + 'マス)');
  }
}

// ===== テスト2: 進行ロジック検証 =====
console.log('\n=== テスト2: 進行ロジック検証 ===\n');

const GROUPS = [
  { key: 'beginner',  unlockReq: null },
  { key: 'advanced',  unlockReq: 'beginner' },
  { key: 'expert',    unlockReq: 'advanced' },
  { key: 'master',    unlockReq: 'expert' },
];

function isGroupCleared(groupKey, cleared) {
  return PUZZLES.filter(p => p.id.startsWith(groupKey + '_')).every(p => cleared.includes(p.id));
}
function isGroupUnlocked(group, cleared) {
  if (!group.unlockReq) return true;
  return isGroupCleared(group.unlockReq, cleared);
}

// 初期状態
let cleared = [];
if (isGroupUnlocked(GROUPS[0], cleared)) pass('ビギナーは最初から解放');
else fail('ビギナーは最初から解放されるべき');
if (!isGroupUnlocked(GROUPS[1], cleared)) pass('アドバンスは初期ロック');
else fail('アドバンスは初期ロックされるべき');
if (!isGroupUnlocked(GROUPS[2], cleared)) pass('エキスパートは初期ロック');
else fail('エキスパートは初期ロックされるべき');
if (!isGroupUnlocked(GROUPS[3], cleared)) pass('マスターは初期ロック');
else fail('マスターは初期ロックされるべき');

// ビギナー4/5クリア
cleared = ['beginner_1','beginner_2','beginner_3','beginner_4'];
if (!isGroupUnlocked(GROUPS[1], cleared)) pass('ビギナー4/5ではアドバンス未解放');
else fail('ビギナー4/5ではアドバンスはロックのはず');

// ビギナー全クリア
cleared = ['beginner_1','beginner_2','beginner_3','beginner_4','beginner_5'];
if (isGroupUnlocked(GROUPS[1], cleared)) pass('ビギナー全クリアでアドバンス解放');
else fail('ビギナー全クリアでアドバンス解放のはず');
if (!isGroupUnlocked(GROUPS[2], cleared)) pass('ビギナー全クリアでもエキスパートはロック');
else fail('エキスパートはまだロックのはず');

// 全クリア
cleared = PUZZLES.map(p => p.id);
for (const g of GROUPS) {
  if (isGroupUnlocked(g, cleared)) pass('全クリアで' + g.key + '解放');
  else fail('全クリアで' + g.key + '解放のはず');
}

// ALT合計
const rewards = { beginner: 3, advanced: 5, expert: 15, master: 30 };
let totalAlt = 0;
for (const id of cleared) totalAlt += rewards[id.split('_')[0]];
const expectedAlt = 5*3 + 5*5 + 5*15 + 5*30;
if (totalAlt === expectedAlt) pass('全クリアALT = ' + expectedAlt);
else fail('全クリアALT = ' + totalAlt + ', expected ' + expectedAlt);

// ===== テスト3: HTML構造チェック =====
console.log('\n=== テスト3: HTML構造・SDK連携チェック ===\n');

if (html.includes("TrailSDK.ready({ gameId: 'neko-no-hosomichi' })"))
  pass('TrailSDK.ready 呼び出しあり');
else fail('TrailSDK.ready 呼び出しなし');

if (html.includes('TrailSDK.gameOver({ score: group.reward, correct: 1, total: 1 })'))
  pass('TrailSDK.gameOver 呼び出しあり');
else fail('TrailSDK.gameOver 呼び出しなし');

// gameOverが条件外であることを確認
const lines = html.split('\n');
let gameOverLineNum = -1;
let lastIfFirstClearLineNum = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('TrailSDK.gameOver')) gameOverLineNum = i;
  if (lines[i].includes('if (isFirstClear)')) lastIfFirstClearLineNum = i;
}
if (gameOverLineNum > lastIfFirstClearLineNum + 3)
  pass('gameOver は毎回呼ばれる(isFirstClear条件外)');
else fail('gameOver が isFirstClear 条件内の可能性');

if (html.includes('src="shared/trail-sdk.js"'))
  pass('trail-sdk.js 読み込みあり');
else fail('trail-sdk.js 読み込みなし');

if (html.includes('neko_hosomichi_progress'))
  pass('localStorage キーあり');
else fail('localStorage キーなし');

if (html.includes('width=device-width'))
  pass('viewport meta 設定あり');
else fail('viewport meta 設定なし');

if (html.includes('viewBox="0 0 100 100"'))
  pass('猫SVG (viewBox 0 0 100 100) あり');
else fail('猫SVG viewBox なし');

// 猫SVG要素チェック
if (html.includes('<!-- 尻尾 -->') && html.includes('<!-- ヒゲ -->'))
  pass('猫SVG: 尻尾・ヒゲあり');
else fail('猫SVG: 尻尾 or ヒゲなし');

// 壁テクスチャCSS
if (html.includes('repeating-linear-gradient'))
  pass('壁テクスチャ (CSS gradient) あり');
else fail('壁テクスチャなし');

// 紙吹雪
if (html.includes('confetti'))
  pass('クリア演出 (紙吹雪) あり');
else fail('クリア演出なし');

// パスライン canvas
if (html.includes('path-canvas'))
  pass('パスライン (Canvas) あり');
else fail('パスラインなし');

// ===== テスト4: ファイル構成チェック =====
console.log('\n=== テスト4: ファイル構成チェック ===\n');

if (fs.existsSync('index.html')) pass('index.html 存在');
else fail('index.html 不在');

if (fs.existsSync('shared/trail-sdk.js')) pass('shared/trail-sdk.js 存在');
else fail('shared/trail-sdk.js 不在');

if (fs.existsSync('generate-puzzles.js')) pass('generate-puzzles.js 存在');
else fail('generate-puzzles.js 不在');

// trail-sdk.js の中身チェック
const sdk = fs.readFileSync('shared/trail-sdk.js', 'utf-8');
if (sdk.includes('window.TrailSDK')) pass('TrailSDK グローバル定義あり');
else fail('TrailSDK グローバル定義なし');

if (sdk.includes('ready:') && sdk.includes('gameOver:'))
  pass('TrailSDK: ready/gameOver メソッドあり');
else fail('TrailSDK: ready/gameOver メソッドなし');

// ===== 結果 =====
console.log('\n=============================');
console.log('結果: ' + passed + ' PASS / ' + errors + ' FAIL');
if (errors === 0) {
  console.log('\n全テスト合格！');
} else {
  process.exit(1);
}
