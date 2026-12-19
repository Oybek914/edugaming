import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'edugame.db');
const LEGACY_JSON = path.join(__dirname, 'data.json');
const readSeed = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'seed', n), 'utf8'));

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'aybek12345@gmail.com').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'aybol1212';

export const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/* ------------------------------------------------------------------ schema */
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar TEXT,
  title TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  level TEXT,
  target_language TEXT DEFAULT 'en',
  bio TEXT DEFAULT '',
  profile_complete INTEGER NOT NULL DEFAULT 0,
  banned INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_seen_at TEXT
);
CREATE TABLE IF NOT EXISTS progress (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  level_num INTEGER NOT NULL DEFAULT 1,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_login TEXT,
  tests_completed INTEGER NOT NULL DEFAULT 0,
  games_played INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  total_answers INTEGER NOT NULL DEFAULT 0,
  words_learned INTEGER NOT NULL DEFAULT 0,
  state_json TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  meta TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_events_time ON events(created_at);
CREATE TABLE IF NOT EXISTS test_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT, correct INTEGER NOT NULL, total INTEGER NOT NULL, xp INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_tests_user ON test_results(user_id);
CREATE TABLE IF NOT EXISTS game_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_games_user ON game_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_games_game ON game_scores(game_id, score DESC);
CREATE TABLE IF NOT EXISTS duels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  result TEXT NOT NULL CHECK (result IN ('win','loss','draw')), xp INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS lessons_completed (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL, completed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, icon TEXT, goal INTEGER NOT NULL, metric TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_achievements (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, achievement_id)
);
CREATE TABLE IF NOT EXISTS subjects (id TEXT PRIMARY KEY, data TEXT NOT NULL, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT, icon TEXT, color TEXT, description TEXT, image TEXT,
  active INTEGER NOT NULL DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'easy',
  q TEXT NOT NULL, answers TEXT NOT NULL, correct INTEGER NOT NULL, explain TEXT,
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language TEXT NOT NULL, word TEXT NOT NULL, meaning TEXT NOT NULL, example TEXT, level TEXT DEFAULT 'A1',
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_words_lang ON words(language, level);
CREATE TABLE IF NOT EXISTS shop_items (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, description TEXT, price INTEGER NOT NULL DEFAULT 0,
  icon TEXT, rarity TEXT DEFAULT 'common', value TEXT, image TEXT, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS inventory (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES shop_items(id) ON DELETE CASCADE,
  purchased_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, item_id)
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT, kind TEXT DEFAULT 'update',
  active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, body TEXT, icon TEXT, read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id TEXT, action TEXT NOT NULL, target TEXT, detail TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`);

/* -------------------------------------------------------------- helpers */
const now = () => new Date().toISOString();
const j = (v, d = null) => { try { return v ? JSON.parse(v) : d; } catch { return d; } };
const int = (v, min = 0, max = 10_000_000) => Math.min(max, Math.max(min, Math.floor(Number(v) || 0)));

export function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, email: u.email, name: u.name, avatar: u.avatar, title: u.title || '', role: u.role, level: u.level,
    targetLanguage: u.target_language, bio: u.bio, profileComplete: !!u.profile_complete, banned: !!u.banned,
    createdAt: u.created_at,
  };
}
const dicebear = (seed) => `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;

/* ------------------------------------------------------------------ users */
export const findUserByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim());
export const findUserById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

export async function createUser({ email, password, name }) {
  email = String(email).toLowerCase().trim();
  if (findUserByEmail(email)) throw new Error('EMAIL_EXISTS');
  const id = uuid();
  const hash = await bcrypt.hash(password, 10);
  const role = email === ADMIN_EMAIL ? 'admin' : 'user';
  db.transaction(() => {
    db.prepare(`INSERT INTO users (id,email,password_hash,name,avatar,role,created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(id, email, hash, (name || email.split('@')[0]).trim().slice(0, 60), dicebear(email), role, now());
    db.prepare('INSERT INTO progress (user_id) VALUES (?)').run(id);
  })();
  notify(id, 'Xush kelibsiz! 🎉', 'EDUGAME WORLD ga qo‘shilganingiz bilan tabriklaymiz. Birinchi testni boshlang!', '🎓');
  return findUserById(id);
}
export const verifyPassword = (u, pw) => bcrypt.compare(pw, u.password_hash);
export async function changePassword(id, newPassword) {
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(await bcrypt.hash(newPassword, 10), id);
}
export function touchUser(id) { db.prepare('UPDATE users SET last_seen_at=? WHERE id=?').run(now(), id); }

export function updateUser(id, patch) {
  const map = { name: 'name', avatar: 'avatar', level: 'level', targetLanguage: 'target_language', bio: 'bio', profileComplete: 'profile_complete', title: 'title' };
  const sets = [], vals = [];
  for (const [k, col] of Object.entries(map)) if (patch[k] !== undefined) { sets.push(`${col}=?`); vals.push(k === 'profileComplete' ? (patch[k] ? 1 : 0) : patch[k]); }
  if (sets.length) db.prepare(`UPDATE users SET ${sets.join(',')} WHERE id=?`).run(...vals, id);
  return publicUser(findUserById(id));
}

/* --------------------------------------------------------------- progress */
const emptyState = null;
export function getProgress(userId) {
  let p = db.prepare('SELECT * FROM progress WHERE user_id=?').get(userId);
  if (!p) { db.prepare('INSERT INTO progress (user_id) VALUES (?)').run(userId); p = db.prepare('SELECT * FROM progress WHERE user_id=?').get(userId); }
  return {
    xp: p.xp, coins: p.coins, levelNum: p.level_num, streak: p.streak, bestStreak: p.best_streak, lastLogin: p.last_login,
    testsCompleted: p.tests_completed, gamesPlayed: p.games_played, correctAnswers: p.correct_answers, totalAnswers: p.total_answers,
    wordsLearned: p.words_learned,
    lessonsCompleted: db.prepare('SELECT lesson_id FROM lessons_completed WHERE user_id=?').all(userId).map((r) => r.lesson_id),
    achievements: db.prepare('SELECT achievement_id FROM user_achievements WHERE user_id=?').all(userId).map((r) => r.achievement_id),
  };
}
export const getState = (userId) => { const p = getProgress(userId); const row = db.prepare('SELECT state_json FROM progress WHERE user_id=?').get(userId); return { state: j(row?.state_json, emptyState), progress: p }; };

export function loginTick(userId) {
  const p = db.prepare('SELECT * FROM progress WHERE user_id=?').get(userId);
  const today = now().slice(0, 10);
  if (p.last_login === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = p.last_login === y.toISOString().slice(0, 10) ? p.streak + 1 : 1;
  db.prepare('UPDATE progress SET last_login=?, streak=?, best_streak=MAX(best_streak,?) WHERE user_id=?').run(today, streak, streak, userId);
  if ([3, 7, 14, 30, 60, 100].includes(streak)) notify(userId, `🔥 ${streak} kunlik streak!`, 'Ajoyib! Shunday davom eting.', '🔥');
}

/** Save the client's full store snapshot and mirror key counters into real columns. */
export function saveState(userId, snap) {
  if (!snap || typeof snap !== 'object') throw new Error('BAD_STATE');
  const json = JSON.stringify(snap);
  if (json.length > 600_000) throw new Error('STATE_TOO_LARGE');
  const xp = int(snap.xp), coins = int(snap.coins, 0, 1_000_000), streak = int(snap.streak, 0, 5000);
  db.prepare(`UPDATE progress SET xp=?, coins=?, level_num=?, streak=?, best_streak=MAX(best_streak,?), tests_completed=?, games_played=?,
    correct_answers=?, total_answers=?, words_learned=?, state_json=?, updated_at=? WHERE user_id=?`).run(
    xp, coins, Math.floor(xp / 250) + 1, streak, streak, int(snap.testsCompleted, 0, 1e6), int(snap.gamesPlayed, 0, 1e6),
    int(snap.correctAnswers, 0, 1e7), int(snap.totalAnswers, 0, 1e7), int(snap.quests?.words, 0, 1e6), json, now(), userId);
  const lessons = Array.isArray(snap.completedLessons) ? snap.completedLessons.slice(0, 500) : [];
  const ins = db.prepare('INSERT OR IGNORE INTO lessons_completed (user_id, lesson_id) VALUES (?,?)');
  db.transaction(() => lessons.forEach((l) => ins.run(userId, String(l).slice(0, 80))))();
  return evaluateAchievements(userId, snap);
}

export function resetProgress(userId) {
  db.transaction(() => {
    db.prepare(`UPDATE progress SET xp=0,coins=0,level_num=1,streak=0,best_streak=0,tests_completed=0,games_played=0,correct_answers=0,
      total_answers=0,words_learned=0,state_json=NULL WHERE user_id=?`).run(userId);
    for (const t of ['events', 'test_results', 'game_scores', 'duels', 'lessons_completed', 'user_achievements', 'inventory'])
      db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(userId);
  })();
}

/* ------------------------------------------------------------------ events */
export function logEvent(userId, e) {
  const type = String(e.type || '');
  const xp = int(e.xp, 0, 5000), coins = int(e.coins, 0, 2000);
  db.transaction(() => {
    db.prepare('INSERT INTO events (user_id,type,xp,coins,meta) VALUES (?,?,?,?,?)').run(userId, type, xp, coins, JSON.stringify({ subject: e.subject, gameId: e.gameId, result: e.result }));
    if (type === 'test') db.prepare('INSERT INTO test_results (user_id,subject,correct,total,xp,duration_sec) VALUES (?,?,?,?,?,?)')
      .run(userId, e.subject || 'all', int(e.correct, 0, 500), int(e.total, 0, 500), xp, e.duration ? int(e.duration, 0, 86400) : null);
    if (type === 'game') db.prepare('INSERT INTO game_scores (user_id,game_id,score,xp) VALUES (?,?,?,?)').run(userId, String(e.gameId || 'unknown').slice(0, 40), int(e.score, 0, 1e7), xp);
    if (type === 'duel' && ['win', 'loss', 'draw'].includes(e.result)) db.prepare('INSERT INTO duels (user_id,result,xp) VALUES (?,?,?)').run(userId, e.result, xp);
  })();
}

/* ------------------------------------------------------------ achievements */
export function evaluateAchievements(userId, snap = null) {
  const p = getProgress(userId);
  const s = snap || getState(userId).state || {};
  const one = (sql, ...a) => db.prepare(sql).get(...a)?.n ?? 0;
  const metrics = {
    tests: p.testsCompleted, games: p.gamesPlayed, streak: Math.max(p.streak, p.bestStreak),
    perfect: one('SELECT COUNT(*) n FROM test_results WHERE user_id=? AND total>0 AND correct=total', userId),
    uniqueGames: one('SELECT COUNT(DISTINCT game_id) n FROM game_scores WHERE user_id=?', userId),
    duelWins: one("SELECT COUNT(*) n FROM duels WHERE user_id=? AND result='win'", userId),
    languages: Object.values(s.languageLevels || {}).filter(Boolean).length,
    survival: db.prepare("SELECT MAX(score) n FROM game_scores WHERE user_id=? AND game_id='survival'").get(userId)?.n || 0,
    words: p.wordsLearned,
  };
  const owned = new Set(p.achievements);
  const fresh = [];
  for (const a of db.prepare('SELECT * FROM achievements').all()) {
    if (!owned.has(a.id) && (metrics[a.metric] ?? 0) >= a.goal) {
      db.prepare('INSERT OR IGNORE INTO user_achievements (user_id,achievement_id) VALUES (?,?)').run(userId, a.id);
      notify(userId, `${a.icon} Yutuq ochildi: ${a.name}`, a.description, a.icon);
      fresh.push(a.id);
    }
  }
  return { metrics, unlocked: fresh };
}
export const listAchievements = (userId) => {
  const mine = new Map(db.prepare('SELECT achievement_id id, unlocked_at at FROM user_achievements WHERE user_id=?').all(userId).map((r) => [r.id, r.at]));
  return db.prepare('SELECT * FROM achievements').all().map((a) => ({ ...a, unlockedAt: mine.get(a.id) || null }));
};

/* ----------------------------------------------------------- notifications */
export function notify(userId, title, body = '', icon = '🔔') {
  db.prepare('INSERT INTO notifications (user_id,title,body,icon) VALUES (?,?,?,?)').run(userId, title, body, icon);
}
export const listNotifications = (userId) => db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 40').all(userId).map((n) => ({ ...n, read: !!n.read }));
export const markNotificationsRead = (userId) => db.prepare('UPDATE notifications SET read=1 WHERE user_id=?').run(userId);

/* ------------------------------------------------------------- leaderboard */
export function leaderboard({ period = 'all', limit = 50, userId = null }) {
  const lim = Math.min(100, Math.max(1, +limit || 50));
  let rows;
  if (period === 'week') {
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    rows = db.prepare(`SELECT u.id, u.name, u.avatar, u.title, u.level, u.is_demo isDemo, p.level_num levelNum, p.streak,
        COALESCE(SUM(e.xp),0) xp FROM users u JOIN progress p ON p.user_id=u.id
        LEFT JOIN events e ON e.user_id=u.id AND e.created_at>=? WHERE u.banned=0
        GROUP BY u.id ORDER BY xp DESC, u.created_at ASC LIMIT ?`).all(since, lim);
  } else {
    rows = db.prepare(`SELECT u.id, u.name, u.avatar, u.title, u.level, u.is_demo isDemo, p.level_num levelNum, p.streak, p.xp xp
        FROM users u JOIN progress p ON p.user_id=u.id WHERE u.banned=0 ORDER BY p.xp DESC, u.created_at ASC LIMIT ?`).all(lim);
  }
  const list = rows.map((r, i) => ({ rank: i + 1, id: r.id, name: r.name, avatar: r.avatar, title: r.title, cefr: r.level, level: r.levelNum, streak: r.streak, xp: r.xp, demo: !!r.isDemo, me: r.id === userId }));
  return { period, players: list, me: list.find((x) => x.me) || null };
}

/* ------------------------------------------------------------------ content */
const qRow = (r) => ({ id: r.id, subject: r.subject, level: r.level, q: j(r.q, {}), a: j(r.answers, []), correct: r.correct, explain: r.explain || '' });
export const listQuestions = ({ subject } = {}) =>
  (subject ? db.prepare('SELECT * FROM questions WHERE subject=? ORDER BY id').all(subject) : db.prepare('SELECT * FROM questions ORDER BY id').all()).map(qRow);
export function validQuestion(b) {
  const a = Array.isArray(b?.a) ? b.a.map((x) => String(x).trim()).filter(Boolean) : [];
  if (!b?.subject || a.length < 2 || a.length > 6) return null;
  const correct = int(b.correct, 0, a.length - 1);
  const q = {}; for (const l of ['uz', 'en', 'ru', 'kk']) if (b.q?.[l]) q[l] = String(b.q[l]).slice(0, 400);
  if (!Object.keys(q).length) return null;
  return { subject: String(b.subject).slice(0, 30), level: ['easy', 'medium', 'hard'].includes(b.level) ? b.level : 'easy', q, a, correct, explain: String(b.explain || '').slice(0, 300) };
}
export function createQuestion(b, authorId) {
  const v = validQuestion(b); if (!v) throw new Error('BAD_QUESTION');
  const r = db.prepare('INSERT INTO questions (subject,level,q,answers,correct,explain,author_id) VALUES (?,?,?,?,?,?,?)').run(v.subject, v.level, JSON.stringify(v.q), JSON.stringify(v.a), v.correct, v.explain, authorId);
  return qRow(db.prepare('SELECT * FROM questions WHERE id=?').get(r.lastInsertRowid));
}
export function updateQuestion(id, b) {
  const v = validQuestion(b); if (!v) throw new Error('BAD_QUESTION');
  db.prepare('UPDATE questions SET subject=?,level=?,q=?,answers=?,correct=?,explain=? WHERE id=?').run(v.subject, v.level, JSON.stringify(v.q), JSON.stringify(v.a), v.correct, v.explain, id);
  const row = db.prepare('SELECT * FROM questions WHERE id=?').get(id); return row ? qRow(row) : null;
}
export const deleteQuestion = (id) => db.prepare('DELETE FROM questions WHERE id=?').run(id).changes > 0;

export const listWords = ({ language, level } = {}) => {
  const w = [], a = [];
  if (language) { w.push('language=?'); a.push(language); }
  if (level) { w.push('level=?'); a.push(level); }
  return db.prepare(`SELECT id,language,word,meaning,example,level FROM words ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY language, level, word`).all(...a);
};
export function createWord(b, authorId) {
  if (!b?.word || !b?.meaning || !['en', 'ru', 'uz', 'kk'].includes(b.language)) throw new Error('BAD_WORD');
  const r = db.prepare('INSERT INTO words (language,word,meaning,example,level,author_id) VALUES (?,?,?,?,?,?)')
    .run(b.language, String(b.word).trim().slice(0, 80), String(b.meaning).trim().slice(0, 120), String(b.example || '').slice(0, 200), ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(b.level) ? b.level : 'A1', authorId);
  return db.prepare('SELECT id,language,word,meaning,example,level FROM words WHERE id=?').get(r.lastInsertRowid);
}
export const deleteWord = (id) => db.prepare('DELETE FROM words WHERE id=?').run(id).changes > 0;

export const listGames = () => db.prepare('SELECT id,name,category,icon,color,description desc,image FROM games WHERE active=1 ORDER BY sort').all();
export const listSubjects = () => db.prepare('SELECT data FROM subjects ORDER BY sort').all().map((r) => j(r.data));
export const listAnnouncements = (all = false) => db.prepare(`SELECT * FROM announcements ${all ? '' : 'WHERE active=1'} ORDER BY id DESC LIMIT 30`).all().map((a) => ({ ...a, active: !!a.active }));
export const createAnnouncement = (b) => { const r = db.prepare('INSERT INTO announcements (title,body,kind) VALUES (?,?,?)').run(String(b.title).slice(0, 120), String(b.body || '').slice(0, 500), b.kind || 'update'); return db.prepare('SELECT * FROM announcements WHERE id=?').get(r.lastInsertRowid); };
export const deleteAnnouncement = (id) => db.prepare('DELETE FROM announcements WHERE id=?').run(id).changes > 0;
export const toggleAnnouncement = (id) => db.prepare('UPDATE announcements SET active=1-active WHERE id=?').run(id);

export function gameLeaderboard(gameId, limit = 10) {
  return db.prepare(`SELECT u.name, u.avatar, MAX(g.score) score FROM game_scores g JOIN users u ON u.id=g.user_id
    WHERE g.game_id=? AND u.banned=0 GROUP BY g.user_id ORDER BY score DESC LIMIT ?`).all(gameId, limit);
}

/* --------------------------------------------------------------------- shop */
export const listShop = (userId) => {
  const owned = new Set(db.prepare('SELECT item_id FROM inventory WHERE user_id=?').all(userId).map((r) => r.item_id));
  return db.prepare('SELECT * FROM shop_items WHERE active=1 ORDER BY kind, price').all().map((i) => ({ ...i, owned: owned.has(i.id) || i.price === 0 }));
};
export function purchase(userId, itemId) {
  return db.transaction(() => {
    const item = db.prepare('SELECT * FROM shop_items WHERE id=? AND active=1').get(itemId);
    if (!item) throw new Error('NO_ITEM');
    if (db.prepare('SELECT 1 FROM inventory WHERE user_id=? AND item_id=?').get(userId, itemId)) throw new Error('OWNED');
    const p = db.prepare('SELECT coins, state_json FROM progress WHERE user_id=?').get(userId);
    if (p.coins < item.price) throw new Error('NO_COINS');
    const coins = p.coins - item.price;
    db.prepare('INSERT INTO inventory (user_id,item_id) VALUES (?,?)').run(userId, itemId);
    const st = j(p.state_json, {}) || {};
    st.coins = coins; st.inventory = [...new Set([...(st.inventory || []), itemId])];
    db.prepare('UPDATE progress SET coins=?, state_json=? WHERE user_id=?').run(coins, JSON.stringify(st), userId);
    db.prepare('INSERT INTO events (user_id,type,coins,meta) VALUES (?,?,?,?)').run(userId, 'purchase', -item.price, JSON.stringify({ itemId }));
    return { coins, inventory: st.inventory, item };
  })();
}
export function equip(userId, itemId) {
  const item = db.prepare('SELECT * FROM shop_items WHERE id=?').get(itemId);
  if (!item) throw new Error('NO_ITEM');
  const owns = item.price === 0 || db.prepare('SELECT 1 FROM inventory WHERE user_id=? AND item_id=?').get(userId, itemId);
  if (!owns) throw new Error('NOT_OWNED');
  const p = db.prepare('SELECT state_json FROM progress WHERE user_id=?').get(userId);
  const st = j(p.state_json, {}) || {};
  if (item.kind === 'frame') st.selectedAvatarFrame = item.value;
  else if (item.kind === 'background') st.activeBackground = item.value;
  else if (item.kind === 'title') { db.prepare('UPDATE users SET title=? WHERE id=?').run(item.value, userId); st.user = { ...(st.user || {}), title: item.value }; }
  db.prepare('UPDATE progress SET state_json=? WHERE user_id=?').run(JSON.stringify(st), userId);
  return { selectedAvatarFrame: st.selectedAvatarFrame || 'none', activeBackground: st.activeBackground || 'aurora', title: item.kind === 'title' ? item.value : undefined };
}
export const listInventory = (userId) => db.prepare('SELECT i.item_id id, s.name, s.kind, s.icon, s.value FROM inventory i JOIN shop_items s ON s.id=i.item_id WHERE i.user_id=?').all(userId);

/* -------------------------------------------------------------------- admin */
export function audit(adminId, action, target = '', detail = '') {
  db.prepare('INSERT INTO audit_log (admin_id,action,target,detail) VALUES (?,?,?,?)').run(adminId, action, String(target), String(detail).slice(0, 300));
}
export const listAudit = () => db.prepare(`SELECT a.*, u.name admin_name FROM audit_log a LEFT JOIN users u ON u.id=a.admin_id ORDER BY a.id DESC LIMIT 60`).all();

export function adminUsers({ q = '', limit = 100, offset = 0 } = {}) {
  const like = `%${q}%`;
  const rows = db.prepare(`SELECT u.*, p.xp, p.coins, p.streak, p.tests_completed, p.games_played, p.words_learned, p.correct_answers, p.total_answers
    FROM users u JOIN progress p ON p.user_id=u.id WHERE u.is_demo=0 AND (u.email LIKE ? OR u.name LIKE ?)
    ORDER BY u.created_at DESC LIMIT ? OFFSET ?`).all(like, like, +limit, +offset);
  const total = db.prepare('SELECT COUNT(*) n FROM users WHERE is_demo=0 AND (email LIKE ? OR name LIKE ?)').get(like, like).n;
  return {
    total,
    users: rows.map((r) => ({
      id: r.id, email: r.email, name: r.name, avatar: r.avatar, role: r.role, level: r.level, targetLanguage: r.target_language, banned: !!r.banned,
      createdAt: r.created_at, lastSeenAt: r.last_seen_at, xp: r.xp, coins: r.coins, streak: r.streak, testsCompleted: r.tests_completed,
      gamesPlayed: r.games_played, wordsLearned: r.words_learned, accuracy: r.total_answers ? Math.round((r.correct_answers / r.total_answers) * 100) : 0,
    })),
  };
}
export function adminOverview() {
  const n = (sql, ...a) => db.prepare(sql).get(...a).n;
  const day = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const signups = db.prepare(`SELECT substr(created_at,1,10) d, COUNT(*) n FROM users WHERE is_demo=0 AND created_at>=? GROUP BY d`).all(day(13));
  const active = db.prepare(`SELECT substr(created_at,1,10) d, COUNT(DISTINCT user_id) n FROM events WHERE created_at>=? AND user_id IN (SELECT id FROM users WHERE is_demo=0) GROUP BY d`).all(day(13));
  const series = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { date: d.slice(5), signups: signups.find((x) => x.d === d)?.n || 0, active: active.find((x) => x.d === d)?.n || 0 }; });
  return {
    totals: {
      users: n('SELECT COUNT(*) n FROM users WHERE is_demo=0'), admins: n("SELECT COUNT(*) n FROM users WHERE role='admin'"),
      banned: n('SELECT COUNT(*) n FROM users WHERE banned=1'), activeToday: n('SELECT COUNT(DISTINCT user_id) n FROM events WHERE created_at>=? AND user_id IN (SELECT id FROM users WHERE is_demo=0)', day(1)),
      xp: n('SELECT COALESCE(SUM(xp),0) n FROM progress p JOIN users u ON u.id=p.user_id WHERE u.is_demo=0'),
      tests: n('SELECT COUNT(*) n FROM test_results'), games: n('SELECT COUNT(*) n FROM game_scores'),
      questions: n('SELECT COUNT(*) n FROM questions'), words: n('SELECT COUNT(*) n FROM words'),
    },
    series,
    topGames: db.prepare('SELECT game_id id, COUNT(*) plays, ROUND(AVG(score)) avg FROM game_scores GROUP BY game_id ORDER BY plays DESC LIMIT 8').all(),
    subjects: db.prepare('SELECT subject, COUNT(*) tests, ROUND(100.0*SUM(correct)/MAX(1,SUM(total))) accuracy FROM test_results GROUP BY subject ORDER BY tests DESC').all(),
    levels: db.prepare("SELECT COALESCE(level,'—') level, COUNT(*) n FROM users WHERE is_demo=0 GROUP BY level").all(),
  };
}
export function adminPatchUser(id, b) {
  const sets = [], vals = [];
  if (['user', 'admin'].includes(b.role)) { sets.push('role=?'); vals.push(b.role); }
  if (b.banned !== undefined) { sets.push('banned=?'); vals.push(b.banned ? 1 : 0); }
  if (sets.length) db.prepare(`UPDATE users SET ${sets.join(',')} WHERE id=?`).run(...vals, id);
  return publicUser(findUserById(id));
}
export const adminDeleteUser = (id) => db.prepare('DELETE FROM users WHERE id=? AND email<>?').run(id, ADMIN_EMAIL).changes > 0;

/* --------------------------------------------------------- seed & migration */
export async function initDb() {
  const count = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;

  if (!count('achievements')) {
    const ins = db.prepare('INSERT INTO achievements (id,name,description,icon,goal,metric) VALUES (?,?,?,?,?,?)');
    db.transaction(() => readSeed('achievements.json').forEach((a) => ins.run(a.id, a.name, a.desc, a.icon, a.goal, a.metric)))();
  }
  if (!count('subjects')) {
    const ins = db.prepare('INSERT INTO subjects (id,data,sort) VALUES (?,?,?)');
    db.transaction(() => readSeed('subjects.json').forEach((s, i) => ins.run(s.id, JSON.stringify(s), i)))();
  }
  if (!count('games')) {
    const ins = db.prepare('INSERT INTO games (id,name,category,icon,color,description,image,sort) VALUES (?,?,?,?,?,?,?,?)');
    db.transaction(() => readSeed('games.json').forEach((g) => ins.run(g.id, g.name, g.category, g.icon, g.color, g.desc, g.image || null, g.sort)))();
  }
  if (!count('questions')) {
    const ins = db.prepare('INSERT INTO questions (subject,level,q,answers,correct,explain) VALUES (?,?,?,?,?,?)');
    db.transaction(() => readSeed('questions.json').forEach((q) => ins.run(q.subject, q.level || 'easy', JSON.stringify(q.q), JSON.stringify(q.a), q.correct, q.explain || '')))();
  }
  if (!count('words')) {
    const ins = db.prepare('INSERT INTO words (language,word,meaning,example,level) VALUES (?,?,?,?,?)');
    db.transaction(() => readSeed('words.json').forEach((w) => ins.run(w.language, w.word, w.meaning, w.example, w.level)))();
  }
  if (!count('shop_items')) {
    const ins = db.prepare('INSERT INTO shop_items (id,kind,name,description,price,icon,rarity,value,image) VALUES (?,?,?,?,?,?,?,?,?)');
    db.transaction(() => readSeed('shop.json').forEach((s) => ins.run(s.id, s.kind, s.name, s.description, s.price, s.icon, s.rarity, s.value, s.image || null)))();
  }
  if (!count('announcements')) readSeed('announcements.json').forEach(createAnnouncement);

  // Admin account
  const admin = findUserByEmail(ADMIN_EMAIL);
  if (!admin) {
    const id = uuid();
    db.transaction(() => {
      db.prepare(`INSERT INTO users (id,email,password_hash,name,avatar,role,level,target_language,bio,profile_complete) VALUES (?,?,?,?,?,?,?,?,?,1)`)
        .run(id, ADMIN_EMAIL, bcrypt.hashSync(ADMIN_PASSWORD, 10), 'Aybek Admin', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80', 'admin', 'C1', 'en', 'Platform admin');
      db.prepare('INSERT INTO progress (user_id) VALUES (?)').run(id);
    })();
    console.log('Admin account created:', ADMIN_EMAIL);
  } else if (admin.role !== 'admin') db.prepare("UPDATE users SET role='admin' WHERE id=?").run(admin.id);

  // Demo players so the leaderboard is alive on a fresh install (flagged is_demo, cannot log in)
  if (process.env.SEED_DEMO !== 'false' && !db.prepare('SELECT 1 FROM users WHERE is_demo=1').get()) {
    db.transaction(() => {
      readSeed('demo-players.json').forEach((d, i) => {
        const id = uuid();
        db.prepare(`INSERT INTO users (id,email,password_hash,name,avatar,role,level,target_language,profile_complete,is_demo,created_at) VALUES (?,?,?,?,?,'user',?,?,1,1,?)`)
          .run(id, `demo${i + 1}@demo.local`, bcrypt.hashSync(uuid(), 4), d.name, d.avatar, ['C1', 'B2', 'B2', 'B1', 'B1', 'A2', 'A2', 'A1', 'A1', 'A1'][i] || 'A1', d.lang, new Date(Date.now() - (20 - i) * 864e5).toISOString());
        db.prepare('INSERT INTO progress (user_id,xp,level_num,streak,best_streak,tests_completed,games_played) VALUES (?,?,?,?,?,?,?)')
          .run(id, d.xp, Math.floor(d.xp / 250) + 1, 3 + ((i * 5) % 20), 10 + i, Math.floor(d.xp / 90), Math.floor(d.xp / 60));
        const ev = db.prepare('INSERT INTO events (user_id,type,xp,created_at) VALUES (?,?,?,?)');
        for (let k = 0; k < 7; k++) ev.run(id, 'game', Math.round(d.xp / 40 + (k * 13) % 30), new Date(Date.now() - k * 864e5 * 0.9).toISOString());
      });
    })();
  }

  // One-time import of the old JSON "database" (keeps existing accounts and passwords)
  if (fs.existsSync(LEGACY_JSON) && !db.prepare("SELECT 1 FROM users WHERE is_demo=0 AND email<>?").get(ADMIN_EMAIL)) {
    try {
      const old = JSON.parse(fs.readFileSync(LEGACY_JSON, 'utf8'));
      let moved = 0;
      db.transaction(() => {
        for (const u of old.users || []) {
          if (findUserByEmail(u.email)) continue;
          const id = u.id || uuid();
          db.prepare(`INSERT INTO users (id,email,password_hash,name,avatar,role,level,target_language,bio,profile_complete,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
            .run(id, u.email, u.passwordHash, u.name, u.avatar, u.role === 'admin' ? 'admin' : 'user', u.level || null, u.targetLanguage || 'en', u.bio || '', u.profileComplete ? 1 : 0, u.createdAt || now());
          const p = (old.progress || {})[u.email] || {};
          db.prepare('INSERT INTO progress (user_id,xp,coins,level_num,streak,tests_completed,games_played,correct_answers,total_answers,words_learned) VALUES (?,?,?,?,?,?,?,?,?,?)')
            .run(id, p.xp || 0, p.coins || 0, p.levelNum || 1, p.streak || 0, p.testsCompleted || 0, p.gamesPlayed || 0, p.correctAnswers || 0, p.totalAnswers || 0, p.wordsLearned || 0);
          moved++;
        }
      })();
      if (moved) console.log(`Imported ${moved} user(s) from legacy data.json`);
      fs.renameSync(LEGACY_JSON, LEGACY_JSON + '.migrated');
    } catch (e) { console.warn('Legacy import skipped:', e.message); }
  }
}

export const publicStats = () => ({
  users: db.prepare('SELECT COUNT(*) n FROM users WHERE is_demo=0').get().n,
  questions: db.prepare('SELECT COUNT(*) n FROM questions').get().n,
  words: db.prepare('SELECT COUNT(*) n FROM words').get().n,
  games: db.prepare('SELECT COUNT(*) n FROM games WHERE active=1').get().n,
});
