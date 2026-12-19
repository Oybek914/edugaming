// Run:  node seed/build-seed.mjs   (regenerates the JSON seed files)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { enWords, ruWords, kkWords, uzWords } from './words-source.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const contentPath = path.resolve(here, '../../frontend/src/data/content.js');
const base = await import(pathToFileURL(contentPath).href);

let seedN = 7;
const rnd = () => { seedN = (seedN * 1664525 + 1013904223) % 4294967296; return seedN / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const T = (uz, en, ru, kk) => ({ uz, en, ru, kk });
let nextId = 1000;
const out = [];
const add = (subject, q, answers, correct, explain, level = 'easy') => out.push({ id: nextId++, subject, level, q, a: answers, correct, explain });

// options builder: correct answer + distractors, shuffled
const mk = (right, wrongs) => { const opts = shuffle([right, ...wrongs.slice(0, 3)]); return [opts, opts.indexOf(right)]; };

// 1) vocabulary questions (en -> uz meaning)
const pool = enWords.map((w) => w.meaning.split('/')[0].trim());
enWords.filter((_, i) => i % 2 === 0).forEach((w) => {
  const right = w.meaning.split('/')[0].trim();
  const wrongs = shuffle(pool.filter((m) => m !== right));
  const [a, c] = mk(right, wrongs);
  add('english',
    T(`“${w.word}” so‘zining ma’nosi nima?`, `What does “${w.word}” mean?`, `Что означает слово “${w.word}”?`, `“${w.word}” сөзінің мағынасы қандай?`),
    a, c, `${w.word} — ${right}.`, w.level === 'A1' ? 'easy' : w.level === 'A2' || w.level === 'B1' ? 'medium' : 'hard');
});

// 2) English grammar (hand-written)
const gram = [
  ['She ___ to school every day.', ['goes', 'go', 'going', 'gone'], 0, 'He/She/It + verb-s (Present Simple).'],
  ['I ___ a book now.', ['am reading', 'reads', 'read', 'reading'], 0, 'Present Continuous: am/is/are + V-ing.'],
  ['They ___ football yesterday.', ['played', 'play', 'plays', 'playing'], 0, 'Past Simple: V-ed.'],
  ['There ___ two cats in the room.', ['are', 'is', 'am', 'be'], 0, 'Plural noun → there are.'],
  ['This is ___ apple.', ['an', 'a', 'the a', 'any'], 0, 'Vowel sound → an.'],
  ['He is ___ than his brother.', ['taller', 'tall', 'tallest', 'more tall'], 0, 'Comparative: tall → taller.'],
  ['I have ___ finished my homework.', ['already', 'yesterday', 'tomorrow', 'ago'], 0, 'Present Perfect + already.'],
  ['If it rains, we ___ at home.', ['will stay', 'stayed', 'would stayed', 'staying'], 0, 'First conditional: if + present, will + verb.'],
  ['She asked me where I ___.', ['lived', 'live', 'am living', 'lives'], 0, 'Reported speech: backshift.'],
  ['The book ___ by millions of people.', ['was read', 'read', 'is reading', 'has reading'], 0, 'Passive voice: was + V3.'],
];
gram.forEach(([q, a, c, ex], i) => {
  const [aa, cc] = mk(a[c], a.filter((_, k) => k !== c));
  add('english', T(`Gapni to‘ldiring: ${q}`, `Complete the sentence: ${q}`, `Дополните предложение: ${q}`, `Сөйлемді толтырыңыз: ${q}`), aa, cc, ex, i < 4 ? 'easy' : i < 8 ? 'medium' : 'hard');
});

// 3) math (generated)
for (let i = 0; i < 12; i++) {
  const a = ri(6, 19), b = ri(3, 12), r = a * b;
  const [o, c] = mk(String(r), [r + ri(1, 9), r - ri(1, 9), r + 10, r - 10].map(String));
  add('math', T(`${a} × ${b} nechaga teng?`, `What is ${a} × ${b}?`, `Сколько будет ${a} × ${b}?`, `${a} × ${b} қанша болады?`), o, c, `${a} × ${b} = ${r}.`, 'easy');
}
for (let i = 0; i < 6; i++) {
  const a = ri(120, 480), b = ri(40, 190), r = a + b;
  const [o, c] = mk(String(r), [r + ri(1, 12), r - ri(1, 12), r + 100, r - 10].map(String));
  add('math', T(`${a} + ${b} = ?`, `${a} + ${b} = ?`, `${a} + ${b} = ?`, `${a} + ${b} = ?`), o, c, `${a} + ${b} = ${r}.`, 'easy');
}
for (let i = 0; i < 6; i++) {
  const b = ri(3, 9), r = ri(4, 15), a = b * r;
  const [o, c] = mk(String(r), [r + 1, r - 1, r + 3, r + 2].map(String));
  add('math', T(`${a} ÷ ${b} nechaga teng?`, `What is ${a} ÷ ${b}?`, `Сколько будет ${a} ÷ ${b}?`, `${a} ÷ ${b} қанша болады?`), o, c, `${a} ÷ ${b} = ${r}.`, 'medium');
}
for (let i = 0; i < 5; i++) {
  const p = [10, 20, 25, 50][i % 4], n = [40, 80, 120, 200, 60][i], r = (p * n) / 100;
  const [o, c] = mk(String(r), [r + 5, r * 2, r - 4, r + 10].map(String));
  add('math', T(`${n} ning ${p}% i nechaga teng?`, `What is ${p}% of ${n}?`, `Сколько составляет ${p}% от ${n}?`, `${n} санының ${p}% қанша?`), o, c, `${n} × ${p}/100 = ${r}.`, 'medium');
}
for (let i = 0; i < 4; i++) {
  const x = ri(2, 12), k = ri(2, 9), r = x * k + ri(1, 9), add_ = r - x * k;
  const [o, c] = mk(String(x), [x + 1, x - 1, x + 3, x * 2].map(String));
  add('math', T(`${k}x + ${add_} = ${r}. x nechaga teng?`, `${k}x + ${add_} = ${r}. Find x.`, `${k}x + ${add_} = ${r}. Найдите x.`, `${k}x + ${add_} = ${r}. x-ті табыңыз.`), o, c, `${k}x = ${r - add_}, x = ${x}.`, 'hard');
}
[[5, 5], [6, 4], [7, 3], [8, 5]].forEach(([w, h]) => {
  const r = w * h, [o, c] = mk(String(r), [r + w, r - h, 2 * (w + h), r + 5].map(String));
  add('math', T(`To‘g‘ri to‘rtburchak tomonlari ${w} va ${h}. Yuzi nechaga teng?`, `A rectangle has sides ${w} and ${h}. What is its area?`, `Стороны прямоугольника ${w} и ${h}. Чему равна площадь?`, `Тіктөртбұрыштың қабырғалары ${w} және ${h}. Ауданы қанша?`), o, c, `S = ${w} × ${h} = ${r}.`, 'medium');
});

// 4) logic: sequences (generated)
for (let i = 0; i < 10; i++) {
  const s = ri(1, 9), d = ri(2, 7), seq = [0, 1, 2, 3].map((k) => s + k * d), r = s + 4 * d;
  const [o, c] = mk(String(r), [r + 1, r - 1, r + d, r + 2].map(String));
  const txt = seq.join(', ') + ', ?';
  add('logic', T(`Keyingi sonni toping: ${txt}`, `Find the next number: ${txt}`, `Найдите следующее число: ${txt}`, `Келесі санды табыңыз: ${txt}`), o, c, `Har safar +${d}.`, 'easy');
}
for (let i = 0; i < 5; i++) {
  const s = ri(1, 4), m = ri(2, 3), seq = [0, 1, 2, 3].map((k) => s * m ** k), r = s * m ** 4;
  const [o, c] = mk(String(r), [r + m, r - m, r * 2, r + 1].map(String));
  const txt = seq.join(', ') + ', ?';
  add('logic', T(`Keyingi sonni toping: ${txt}`, `Find the next number: ${txt}`, `Найдите следующее число: ${txt}`, `Келесі санды табыңыз: ${txt}`), o, c, `Har safar ×${m}.`, 'medium');
}
const logicHand = [
  [T('Ahmad Bobirdan baland, Bobir Karimdan baland. Eng past kim?', 'Ahmad is taller than Bobir, Bobir is taller than Karim. Who is the shortest?', 'Ахмад выше Бобира, Бобир выше Карима. Кто самый низкий?', 'Ахмад Бобирден биік, Бобир Керимнен биік. Ең аласа кім?'), ['Karim', 'Ahmad', 'Bobir', 'Aniq emas'], 0, 'Ahmad > Bobir > Karim.'],
  [T('Bir haftada necha kun bor?', 'How many days are in a week?', 'Сколько дней в неделе?', 'Бір аптада неше күн бар?'), ['7', '5', '6', '8'], 0, '7 kun.'],
  [T('Qaysi biri ortiqcha: olma, nok, sabzi, behi?', 'Odd one out: apple, pear, carrot, quince?', 'Что лишнее: яблоко, груша, морковь, айва?', 'Артығы қайсы: алма, алмұрт, сәбіз, бал қабақ?'), ['sabzi', 'olma', 'nok', 'behi'], 0, 'Sabzi — sabzavot, qolganlari meva.'],
  [T('Soat 3:00 da soat va minut millari orasidagi burchak necha gradus?', 'What is the angle between the clock hands at 3:00?', 'Какой угол между стрелками в 3:00?', '3:00-де сағат тілдерінің арасындағы бұрыш қанша?'), ['90°', '60°', '120°', '180°'], 0, '3 soat = 90°.'],
  [T('Agar 5 mushuk 5 sichqonni 5 daqiqada tutsa, 100 mushuk 100 sichqonni necha daqiqada tutadi?', 'If 5 cats catch 5 mice in 5 minutes, how long do 100 cats need to catch 100 mice?', 'Если 5 кошек ловят 5 мышей за 5 минут, за сколько 100 кошек поймают 100 мышей?', '5 мысық 5 тышқанды 5 минутта ұстаса, 100 мысық 100 тышқанды қанша минутта ұстайды?'), ['5', '100', '20', '50'], 0, 'Har bir mushuk 5 daqiqada 1 ta sichqon tutadi.'],
];
logicHand.forEach(([q, a, c, ex]) => { const [aa, cc] = mk(a[c], a.filter((_, k) => k !== c)); add('logic', q, aa, cc, ex, 'medium'); });

// 5) informatics (hand-written)
const inf = [
  [T('HTML nima uchun ishlatiladi?', 'What is HTML used for?', 'Для чего используется HTML?', 'HTML не үшін қолданылады?'), ['Sahifa tuzilmasini yaratish', 'Rasm chizish dasturi', 'Ma’lumotlar bazasi', 'Operatsion tizim'], 0, 'HTML — veb-sahifa markup tili.'],
  [T('CSS nimani boshqaradi?', 'What does CSS control?', 'Чем управляет CSS?', 'CSS нені басқарады?'), ['Sahifa ko‘rinishi (dizayn)', 'Server xotirasi', 'Internet tezligi', 'Parol xavfsizligi'], 0, 'CSS — stil va dizayn.'],
  [T('JavaScript brauzerda nima qiladi?', 'What does JavaScript do in the browser?', 'Что делает JavaScript в браузере?', 'JavaScript браузерде не істейді?'), ['Sahifani interaktiv qiladi', 'Faqat rasm saqlaydi', 'Kompyuterni o‘chiradi', 'Printer boshqaradi'], 0, 'JS — interaktivlik.'],
  [T('1 bayt necha bitga teng?', 'How many bits are in 1 byte?', 'Сколько бит в 1 байте?', '1 байт неше битке тең?'), ['8', '4', '16', '10'], 0, '1 bayt = 8 bit.'],
  [T('Qaysi biri dasturlash tili?', 'Which one is a programming language?', 'Что из этого язык программирования?', 'Қайсысы бағдарламалау тілі?'), ['Python', 'Chrome', 'Windows', 'Wi-Fi'], 0, 'Python — dasturlash tili.'],
  [T('Algoritm nima?', 'What is an algorithm?', 'Что такое алгоритм?', 'Алгоритм дегеніміз не?'), ['Masalani yechish qadamlari ketma-ketligi', 'Kompyuter turi', 'Internet sayti', 'Fayl formati'], 0, 'Algoritm — aniq qadamlar ketma-ketligi.'],
  [T('Ikkilik sanoq tizimida 101 nechaga teng?', 'What is 101 in decimal?', 'Чему равно 101 в десятичной системе?', 'Екілік 101 ондық жүйеде неге тең?'), ['5', '6', '3', '10'], 0, '1·4 + 0·2 + 1·1 = 5.'],
  [T('“CPU” nimani anglatadi?', 'What does “CPU” stand for?', 'Что означает “CPU”?', '“CPU” нені білдіреді?'), ['Markaziy protsessor', 'Kompyuter printeri', 'Ekran paneli', 'Tarmoq kabeli'], 0, 'Central Processing Unit.'],
  [T('Qaysi fayl kengaytmasi rasmni bildiradi?', 'Which file extension is an image?', 'Какое расширение у изображения?', 'Қай кеңейтім сурет болып табылады?'), ['.png', '.exe', '.mp3', '.zip'], 0, '.png — rasm formati.'],
  [T('Kuchli parol qanday bo‘ladi?', 'What makes a strong password?', 'Какой пароль надёжный?', 'Берік құпиясөз қандай болады?'), ['Uzun, harf+raqam+belgi aralash', '123456', 'Ismingiz', 'Tug‘ilgan yilingiz'], 0, 'Uzun va murakkab parol xavfsizroq.'],
  [T('Git nima uchun kerak?', 'What is Git used for?', 'Для чего нужен Git?', 'Git не үшін қажет?'), ['Kod versiyalarini boshqarish', 'Video tahrirlash', 'Rasm chizish', 'Musiqa tinglash'], 0, 'Git — versiyalarni boshqarish tizimi.'],
  [T('Qaysi teg eng katta sarlavhani yaratadi?', 'Which tag creates the largest heading?', 'Какой тег создаёт самый крупный заголовок?', 'Қай тег ең үлкен тақырып жасайды?'), ['<h1>', '<h6>', '<p>', '<div>'], 0, '<h1> — asosiy sarlavha.'],
];
inf.forEach(([q, a, c, ex], i) => { const [aa, cc] = mk(a[c], a.filter((_, k) => k !== c)); add('informatics', q, aa, cc, ex, i < 5 ? 'easy' : 'medium'); });

// existing questions → add level
const existing = base.questions.map((q) => ({ ...q, level: 'easy' }));
const questions = [...existing, ...out];

const games = base.games.map((g, i) => ({ ...g, sort: i }));
const achievements = base.achievements;
const subjects = base.subjects;
const words = [...enWords, ...ruWords, ...kkWords, ...uzWords];

const U = (id, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;
const shop = [
  { id: 'frame-gold', kind: 'frame', name: 'Gold Frame', description: 'Avatar uchun oltin hoshiya', price: 150, icon: '🥇', rarity: 'rare', value: 'gold' },
  { id: 'frame-neon', kind: 'frame', name: 'Neon Frame', description: 'Yorqin neon hoshiya', price: 200, icon: '💜', rarity: 'epic', value: 'neon' },
  { id: 'frame-fire', kind: 'frame', name: 'Fire Frame', description: 'Olovli hoshiya', price: 300, icon: '🔥', rarity: 'legendary', value: 'fire' },
  { id: 'bg-aurora', kind: 'background', name: 'Aurora', description: 'Shimoliy yog‘du foni', price: 0, icon: '🌌', rarity: 'common', value: 'aurora', image: U('photo-1531366936337-7c912a4589a7') },
  { id: 'bg-city', kind: 'background', name: 'Night City', description: 'Tungi shahar manzarasi', price: 120, icon: '🌃', rarity: 'rare', value: 'city', image: U('photo-1519501025264-65ba15a82390') },
  { id: 'bg-mountain', kind: 'background', name: 'Mountains', description: 'Tog‘lar va tuman', price: 180, icon: '🏔️', rarity: 'epic', value: 'mountain', image: U('photo-1464822759023-fed622ff2c3b') },
  { id: 'bg-space', kind: 'background', name: 'Deep Space', description: 'Yulduzli koinot', price: 250, icon: '🚀', rarity: 'legendary', value: 'space', image: U('photo-1462331940025-496dfbfc7564') },
  { id: 'title-scholar', kind: 'title', name: 'Scholar', description: 'Profilda “Scholar” unvoni', price: 100, icon: '🎓', rarity: 'common', value: 'Scholar' },
  { id: 'title-polyglot', kind: 'title', name: 'Polyglot', description: 'Profilda “Polyglot” unvoni', price: 220, icon: '🌍', rarity: 'epic', value: 'Polyglot' },
  { id: 'boost-freeze', kind: 'boost', name: 'Streak Freeze', description: 'Bir kunlik streakni himoya qiladi', price: 80, icon: '🧊', rarity: 'common', value: 'freeze' },
  { id: 'boost-xp', kind: 'boost', name: 'Double XP', description: 'Keyingi test uchun 2× XP', price: 140, icon: '⚡', rarity: 'rare', value: 'double-xp' },
];

const announcements = [
  { title: 'EDUGAME WORLD 4.0 ishga tushdi!', body: 'Endi barcha progress serverdagi SQLite bazada saqlanadi. Qurilmalar orasida davom eting.', kind: 'update' },
  { title: 'Do‘kon ochildi', body: 'Coinlar evaziga hoshiyalar, fon rasmlari va unvonlarni oling.', kind: 'shop' },
  { title: 'Haftalik musobaqa', body: 'Har yakshanba eng ko‘p XP yig‘gan 3 o‘yinchi maxsus nishon oladi.', kind: 'event' },
];

const demoPlayers = [
  ['Madina K.', 'photo-1494790108377-be9c29b29330', 5120, 'en'], ['Jasur T.', 'photo-1507003211169-0a1dd7228f2d', 4630, 'en'],
  ['Aziza R.', 'photo-1438761681033-6461ffad8d80', 4180, 'ru'], ['Sardor B.', 'photo-1500648767791-00dcc994a43e', 3560, 'en'],
  ['Dilnoza M.', 'photo-1534528741775-53994a69daeb', 3010, 'kk'], ['Akmal S.', 'photo-1472099645785-5658abf4ff4e', 2480, 'en'],
  ['Nodira U.', 'photo-1573496359142-b8d87734a5a2', 1960, 'en'], ['Bekzod A.', 'photo-1506794778202-cad84cf45f1d', 1410, 'ru'],
  ['Gulnora H.', 'photo-1544005313-94ddf0286df2', 980, 'en'], ['Otabek Y.', 'photo-1519085360753-af0119f7cbe7', 640, 'uz'],
].map(([name, img, xp, lang]) => ({ name, avatar: U(img, 200), xp, lang }));

const write = (n, d) => fs.writeFileSync(path.join(here, n), JSON.stringify(d, null, 1));
write('questions.json', questions); write('games.json', games); write('achievements.json', achievements);
write('subjects.json', subjects); write('words.json', words); write('shop.json', shop);
write('announcements.json', announcements); write('demo-players.json', demoPlayers);
console.log({ questions: questions.length, words: words.length, games: games.length, shop: shop.length });
