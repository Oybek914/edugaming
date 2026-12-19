import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import * as D from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'edugame-world-secret-change-in-production';
if (!process.env.JWT_SECRET) console.warn('⚠  JWT_SECRET o‘rnatilmagan — productionda albatta o‘zgartiring (.env.example ga qarang).');

await D.initDb();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.' } });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

const signToken = (u) => jwt.sign({ id: u.id, email: u.email, role: u.role }, JWT_SECRET, { expiresIn: '14d' });

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return bad(res, 'Unauthorized', 401);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const row = D.findUserById(payload.id);
    if (!row) return bad(res, 'Foydalanuvchi topilmadi', 401);
    if (row.banned) return bad(res, 'Akkaunt bloklangan', 403);
    req.user = row; // always fresh role from DB
    D.touchUser(row.id);
    next();
  } catch { return bad(res, 'Invalid token', 401); }
}
const adminOnly = (req, res, next) => (req.user?.role === 'admin' ? next() : bad(res, 'Admin only', 403));
const session = (u) => ({ user: D.publicUser(u), progress: D.getProgress(u.id) });

/* ---------------------------------------------------------------- health */
app.get('/api/health', (_, res) => res.json({ ok: true, service: 'edugame-backend', db: 'sqlite', time: new Date().toISOString() }));

app.get('/api/public/stats', (_, res) => res.json(D.publicStats()));

/* ------------------------------------------------------------------ auth */
app.post('/api/auth/register', authLimiter, wrap(async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) return bad(res, 'Email va parol majburiy');
  if (String(password).length < 6) return bad(res, 'Parol kamida 6 belgi bo‘lsin');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Email formati noto‘g‘ri');
  try {
    const u = await D.createUser({ email, password, name });
    D.loginTick(u.id);
    res.json({ token: signToken(u), ...session(D.findUserById(u.id)) });
  } catch (e) {
    if (e.message === 'EMAIL_EXISTS') return bad(res, 'Bu email allaqachon ro‘yxatdan o‘tgan. Login qiling.', 409);
    throw e;
  }
}));

app.post('/api/auth/login', authLimiter, wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return bad(res, 'Email va parol kiriting');
  const u = D.findUserByEmail(email);
  if (!u || u.is_demo) return bad(res, 'Bu email topilmadi. Avval ro‘yxatdan o‘ting.', 401);
  if (!(await D.verifyPassword(u, password))) return bad(res, 'Parol noto‘g‘ri', 401);
  if (u.banned) return bad(res, 'Akkaunt bloklangan', 403);
  D.loginTick(u.id);
  res.json({ token: signToken(u), ...session(D.findUserById(u.id)) });
}));

app.post('/api/auth/password', auth, authLimiter, wrap(async (req, res) => {
  const { current, next } = req.body || {};
  if (!(await D.verifyPassword(req.user, current || ''))) return bad(res, 'Joriy parol noto‘g‘ri', 401);
  if (String(next || '').length < 6) return bad(res, 'Yangi parol kamida 6 belgi bo‘lsin');
  await D.changePassword(req.user.id, next);
  res.json({ ok: true });
}));

/* -------------------------------------------------------------- profile */
app.get('/api/me', auth, (req, res) => res.json(session(req.user)));

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const profilePatch = (b) => {
  const p = {};
  if (b.name !== undefined) p.name = String(b.name).trim().slice(0, 60) || 'User';
  if (b.bio !== undefined) p.bio = String(b.bio).trim().slice(0, 200);
  if (b.avatar !== undefined) p.avatar = String(b.avatar).slice(0, 500);
  if (b.targetLanguage !== undefined && ['en', 'ru', 'uz', 'kk'].includes(b.targetLanguage)) p.targetLanguage = b.targetLanguage;
  if (b.level && LEVELS.includes(b.level)) p.level = b.level;
  if (b.profileComplete) p.profileComplete = true;
  return p;
};
app.patch('/api/me', auth, (req, res) => res.json({ user: D.updateUser(req.user.id, profilePatch(req.body || {})), progress: D.getProgress(req.user.id) }));
app.post('/api/me/profile', auth, (req, res) => res.json({ user: D.updateUser(req.user.id, profilePatch(req.body || {})), progress: D.getProgress(req.user.id) }));
app.post('/api/me/level', auth, (req, res) => {
  const { level, targetLanguage } = req.body || {};
  if (!LEVELS.includes(level)) return bad(res, 'Level must be A1–C2');
  res.json({ user: D.updateUser(req.user.id, { level, targetLanguage: targetLanguage || 'en', profileComplete: true }), progress: D.getProgress(req.user.id) });
});
app.post('/api/me/reset', auth, (req, res) => { D.resetProgress(req.user.id); res.json({ ok: true }); });

/* --------------------------------------------------- state sync + events */
app.get('/api/state', auth, (req, res) => res.json(D.getState(req.user.id)));
app.put('/api/state', auth, (req, res) => {
  try {
    const r = D.saveState(req.user.id, req.body?.state);
    res.json({ ok: true, unlocked: r.unlocked, progress: D.getProgress(req.user.id) });
  } catch (e) { bad(res, e.message === 'STATE_TOO_LARGE' ? 'Holat juda katta' : 'Noto‘g‘ri holat'); }
});
app.post('/api/events', auth, (req, res) => {
  const type = req.body?.type;
  if (!['test', 'game', 'duel', 'lesson', 'word', 'speaking'].includes(type)) return bad(res, 'Noma’lum event turi');
  D.logEvent(req.user.id, req.body);
  res.json({ ok: true, ...D.evaluateAchievements(req.user.id) });
});
app.post('/api/progress/event', auth, (req, res) => { D.logEvent(req.user.id, req.body || {}); res.json(D.getProgress(req.user.id)); }); // legacy
app.get('/api/progress', auth, (req, res) => res.json(D.getProgress(req.user.id)));
app.get('/api/me/achievements', auth, (req, res) => res.json({ achievements: D.listAchievements(req.user.id) }));
app.get('/api/me/history', auth, (req, res) => {
  const u = req.user.id;
  res.json({
    tests: D.db.prepare('SELECT subject,correct,total,xp,created_at FROM test_results WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u),
    games: D.db.prepare('SELECT game_id,score,xp,created_at FROM game_scores WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u),
    duels: D.db.prepare('SELECT result,xp,created_at FROM duels WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u),
  });
});

/* -------------------------------------------------------- notifications */
app.get('/api/notifications', auth, (req, res) => res.json({ notifications: D.listNotifications(req.user.id) }));
app.post('/api/notifications/read', auth, (req, res) => { D.markNotificationsRead(req.user.id); res.json({ ok: true }); });

/* ---------------------------------------------------------- leaderboard */
app.get('/api/leaderboard', auth, (req, res) => res.json(D.leaderboard({ period: req.query.period === 'week' ? 'week' : 'all', limit: req.query.limit, userId: req.user.id })));
app.get('/api/games/:id/leaderboard', auth, (req, res) => res.json({ scores: D.gameLeaderboard(req.params.id) }));

/* -------------------------------------------------------------- content */
app.get('/api/content', auth, (req, res) => res.json({
  questions: D.listQuestions(), words: D.listWords(), games: D.listGames(), subjects: D.listSubjects(), announcements: D.listAnnouncements(),
}));
app.get('/api/questions', auth, (req, res) => res.json({ questions: D.listQuestions({ subject: req.query.subject }) }));
app.get('/api/words', auth, (req, res) => res.json({ words: D.listWords({ language: req.query.language, level: req.query.level }) }));

/* ----------------------------------------------------------------- shop */
app.get('/api/shop', auth, (req, res) => res.json({ items: D.listShop(req.user.id), coins: D.getProgress(req.user.id).coins }));
app.post('/api/shop/buy', auth, (req, res) => {
  try { res.json(D.purchase(req.user.id, req.body?.itemId)); }
  catch (e) {
    const m = { NO_ITEM: 'Mahsulot topilmadi', OWNED: 'Bu narsa sizda bor', NO_COINS: 'Coin yetarli emas' }[e.message];
    if (!m) throw e; bad(res, m, 400);
  }
});
app.post('/api/shop/equip', auth, (req, res) => {
  try { res.json(D.equip(req.user.id, req.body?.itemId)); }
  catch (e) { const m = { NO_ITEM: 'Mahsulot topilmadi', NOT_OWNED: 'Avval sotib oling' }[e.message]; if (!m) throw e; bad(res, m); }
});

/* ---------------------------------------------------------------- admin */
const A = express.Router();
A.use(auth, adminOnly);
A.get('/overview', (_, res) => res.json(D.adminOverview()));
A.get('/users', (req, res) => res.json(D.adminUsers({ q: req.query.q || '', limit: Math.min(200, +req.query.limit || 100), offset: +req.query.offset || 0 })));
A.patch('/users/:id', (req, res) => {
  if (req.params.id === req.user.id && (req.body.banned || req.body.role === 'user')) return bad(res, 'O‘zingizni bloklab yoki pasaytirib bo‘lmaydi');
  const u = D.adminPatchUser(req.params.id, req.body || {});
  D.audit(req.user.id, 'user.patch', req.params.id, JSON.stringify(req.body)); res.json({ user: u });
});
A.post('/users/:id/reset', (req, res) => { D.resetProgress(req.params.id); D.audit(req.user.id, 'user.reset', req.params.id); res.json({ ok: true }); });
A.delete('/users/:id', (req, res) => {
  if (!D.adminDeleteUser(req.params.id)) return bad(res, 'O‘chirib bo‘lmadi', 400);
  D.audit(req.user.id, 'user.delete', req.params.id); res.json({ ok: true });
});
A.get('/questions', (_, res) => res.json({ questions: D.listQuestions() }));
A.post('/questions', (req, res) => { try { const q = D.createQuestion(req.body, req.user.id); D.audit(req.user.id, 'question.create', q.id); res.json({ question: q }); } catch { bad(res, 'Savol ma’lumoti noto‘g‘ri (kamida 2 variant va matn kerak)'); } });
A.put('/questions/:id', (req, res) => { try { const q = D.updateQuestion(+req.params.id, req.body); if (!q) return bad(res, 'Topilmadi', 404); D.audit(req.user.id, 'question.update', q.id); res.json({ question: q }); } catch { bad(res, 'Savol ma’lumoti noto‘g‘ri'); } });
A.delete('/questions/:id', (req, res) => { D.deleteQuestion(+req.params.id); D.audit(req.user.id, 'question.delete', req.params.id); res.json({ ok: true }); });
A.post('/words', (req, res) => { try { const w = D.createWord(req.body, req.user.id); D.audit(req.user.id, 'word.create', w.id); res.json({ word: w }); } catch { bad(res, 'So‘z ma’lumoti noto‘g‘ri'); } });
A.delete('/words/:id', (req, res) => { D.deleteWord(+req.params.id); D.audit(req.user.id, 'word.delete', req.params.id); res.json({ ok: true }); });
A.get('/announcements', (_, res) => res.json({ announcements: D.listAnnouncements(true) }));
A.post('/announcements', (req, res) => { if (!req.body?.title) return bad(res, 'Sarlavha kerak'); const a = D.createAnnouncement(req.body); D.audit(req.user.id, 'announcement.create', a.id); res.json({ announcement: a }); });
A.post('/announcements/:id/toggle', (req, res) => { D.toggleAnnouncement(+req.params.id); res.json({ ok: true }); });
A.delete('/announcements/:id', (req, res) => { D.deleteAnnouncement(+req.params.id); D.audit(req.user.id, 'announcement.delete', req.params.id); res.json({ ok: true }); });
A.get('/audit', (_, res) => res.json({ log: D.listAudit() }));
app.use('/api/admin', A);
app.get('/api/admin/export', auth, adminOnly, (req, res) => { // simple JSON backup of everything but password hashes
  const dump = {};
  for (const t of ['users', 'progress', 'questions', 'words', 'events', 'test_results', 'game_scores', 'duels', 'shop_items', 'inventory', 'announcements'])
    dump[t] = D.db.prepare(`SELECT * FROM ${t}`).all().map((r) => { const { password_hash, ...x } = r; return x; });
  res.setHeader('Content-Disposition', 'attachment; filename="edugame-backup.json"');
  res.json(dump);
});

app.use('/api', (_, res) => bad(res, 'Endpoint topilmadi', 404));

/* ---- optional: serve the built frontend (npm run build in /frontend) ---- */
const dist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, _next) => { console.error(err); bad(res, 'Server xatosi', 500); });

app.listen(PORT, () => {
  console.log(`Backend API (SQLite) → http://localhost:${PORT}`);
  console.log(`Admin: ${D.ADMIN_EMAIL}`);
});
