// helper: build words list (en->uz, ru->uz, kk->uz)
export const enWords = `hello|salom|A1|Hello, how are you?
goodbye|xayr|A1|Goodbye, see you tomorrow.
thank you|rahmat|A1|Thank you very much.
please|iltimos|A1|Please sit down.
water|suv|A1|I drink water every day.
bread|non|A1|We buy fresh bread.
house|uy|A1|This is my house.
school|maktab|A1|I go to school every day.
book|kitob|A1|She reads a book.
friend|do'st|A1|He is my best friend.
family|oila|A1|I love my family.
mother|ona|A1|My mother cooks dinner.
father|ota|A1|My father works hard.
brother|aka/uka|A1|My brother plays football.
sister|opa/singil|A1|My sister is a student.
teacher|o'qituvchi|A1|The teacher is kind.
student|talaba/o'quvchi|A1|Every student has a book.
city|shahar|A1|Tashkent is a big city.
street|ko'cha|A1|The street is quiet.
car|mashina|A1|His car is red.
cat|mushuk|A1|The cat sleeps on the sofa.
dog|it|A1|The dog runs fast.
apple|olma|A1|I eat an apple.
milk|sut|A1|Milk is healthy.
big|katta|A1|It is a big table.
small|kichik|A1|A small bird sat here.
good|yaxshi|A1|This is a good idea.
bad|yomon|A1|The weather is bad.
happy|baxtli|A1|I am happy today.
sad|xafa|A1|Why are you sad?
red|qizil|A1|The apple is red.
blue|ko'k|A1|The sky is blue.
green|yashil|A1|Grass is green.
morning|ertalab|A1|Good morning!
night|tun|A1|Good night!
today|bugun|A1|Today is Monday.
tomorrow|ertaga|A1|See you tomorrow.
eat|yemoq|A1|We eat lunch at noon.
drink|ichmoq|A1|Drink more water.
sleep|uxlamoq|A1|Children sleep early.
run|yugurmoq|A1|I run every morning.
beautiful|chiroyli|A2|What a beautiful day!
difficult|qiyin|A2|This test is difficult.
easy|oson|A2|The task is easy.
important|muhim|A2|Sleep is important.
language|til|A2|English is a world language.
travel|sayohat qilmoq|A2|I love to travel.
airport|aeroport|A2|The airport is far from here.
ticket|chipta|A2|I bought a ticket online.
weather|ob-havo|A2|The weather is nice today.
holiday|bayram/ta'til|A2|Summer holiday is coming.
kitchen|oshxona|A2|Mom is in the kitchen.
market|bozor|A2|We go to the market on Sunday.
doctor|shifokor|A2|The doctor helped him.
hospital|kasalxona|A2|The hospital is near the park.
library|kutubxona|A2|I study in the library.
homework|uy vazifasi|A2|I finish my homework first.
question|savol|A2|I have a question.
answer|javob|A2|Write your answer here.
remember|esda saqlamoq|A2|Remember this word.
forget|unutmoq|A2|Don't forget your keys.
choose|tanlamoq|A2|Choose one option.
borrow|qarz olmoq|A2|Can I borrow a pen?
knowledge|bilim|B1|Knowledge is power.
adventure|sarguzasht|B1|Learning is an adventure.
experience|tajriba|B1|She has a lot of experience.
opportunity|imkoniyat|B1|This is a great opportunity.
environment|atrof-muhit|B1|We must protect the environment.
improve|yaxshilamoq|B1|I want to improve my English.
achieve|erishmoq|B1|You can achieve your goals.
decision|qaror|B1|It was a difficult decision.
solution|yechim|B1|We found a solution.
challenge|qiyinchilik/sinov|B1|Every challenge makes you stronger.
confident|ishonchli|B1|Be confident when you speak.
curious|qiziquvchan|B1|Children are curious.
generous|saxiy|B1|He is very generous.
honest|halol/rost so'z|B1|Be honest with me.
patient|sabrli|B1|A good teacher is patient.
reliable|ishonchli (tayanchli)|B1|She is a reliable friend.
schedule|jadval|B1|Check the schedule.
deadline|oxirgi muddat|B1|The deadline is Friday.
manage|boshqarmoq|B1|She manages a small team.
prefer|afzal ko'rmoq|B1|I prefer tea to coffee.
achievement|yutuq|B2|Winning was a great achievement.
available|mavjud|B2|Is this seat available?
benefit|foyda|B2|Reading has many benefits.
consider|o'ylab ko'rmoq|B2|Please consider my offer.
efficient|samarali|B2|This method is efficient.
essential|zarur|B2|Water is essential for life.
influence|ta'sir|B2|Music has a strong influence.
maintain|saqlab qolmoq|B2|Maintain a healthy lifestyle.
potential|salohiyat|B2|He has great potential.
reputation|obro'|B2|The company has a good reputation.
significant|muhim/sezilarli|B2|A significant change occurred.
sustainable|barqaror|B2|We need sustainable energy.
ambiguous|noaniq|C1|The answer was ambiguous.
comprehensive|keng qamrovli|C1|A comprehensive report.
inevitable|muqarrar|C1|Change is inevitable.
meticulous|puxta/sinchkov|C1|He is meticulous about details.
resilient|chidamli|C1|Children are often resilient.
substantial|sezilarli/katta|C1|A substantial improvement.
undermine|puchaytirmoq|C1|Doubt can undermine progress.
versatile|ko'p qirrali|C1|A versatile player.`.split('\n').map(l=>{const [word,meaning,level,example]=l.split('|');return {language:'en',word,meaning,level,example}});

export const ruWords = `привет|salom|A1|Привет, как дела?
спасибо|rahmat|A1|Большое спасибо!
пожалуйста|iltimos / marhamat|A1|Пожалуйста, садитесь.
вода|suv|A1|Я пью воду.
хлеб|non|A1|Свежий хлеб вкусный.
дом|uy|A1|Это мой дом.
школа|maktab|A1|Я хожу в школу.
книга|kitob|A1|Она читает книгу.
друг|do'st|A1|Он мой друг.
семья|oila|A1|Моя семья большая.
город|shahar|A1|Ташкент — большой город.
улица|ko'cha|A1|Улица тихая.
учитель|o'qituvchi|A1|Учитель добрый.
красивый|chiroyli|A2|Какой красивый день!
трудный|qiyin|A2|Это трудный вопрос.
дорога|yo'l|A2|Дорога была длинной.
погода|ob-havo|A2|Сегодня хорошая погода.
вокзал|vokzal|A2|Поезд прибыл на вокзал.
магазин|do'kon|A2|Магазин открыт до девяти.
работа|ish|A2|Моя работа мне нравится.
знание|bilim|B1|Знание — сила.
путешествие|sayohat|B1|Это было долгое путешествие.
возможность|imkoniyat|B1|У нас есть возможность.
решение|qaror|B1|Это важное решение.
опыт|tajriba|B1|У неё большой опыт.
достижение|yutuq|B2|Это большое достижение.
окружающая среда|atrof-muhit|B2|Берегите окружающую среду.`.split('\n').map(l=>{const [word,meaning,level,example]=l.split('|');return {language:'ru',word,meaning,level,example}});

export const kkWords = `сәлем|salom|A1|Сәлем, қалың қалай?
рахмет|rahmat|A1|Көп рахмет!
су|suv|A1|Мен су ішемін.
нан|non|A1|Нан өте дәмді.
үй|uy|A1|Бұл менің үйім.
мектеп|maktab|A1|Мен мектепке барамын.
кітап|kitob|A1|Ол кітап оқиды.
дос|do'st|A1|Ол менің досым.
отбасы|oila|A1|Менің отбасым үлкен.
қала|shahar|A1|Астана — үлкен қала.
мұғалім|o'qituvchi|A1|Мұғалім мейірімді.
әдемі|chiroyli|A2|Қандай әдемі күн!
қиын|qiyin|A2|Бұл тапсырма қиын.
жеңіл|oson|A2|Сабақ жеңіл болды.
білім|bilim|B1|Білім — күш.
саяхат|sayohat|B1|Біз саяхатқа шықтық.
мүмкіндік|imkoniyat|B1|Бұл жақсы мүмкіндік.
табыс|muvaffaqiyat|B2|Табысқа еңбекпен жетесің.`.split('\n').map(l=>{const [word,meaning,level,example]=l.split('|');return {language:'kk',word,meaning,level,example}});

export const uzWords = `salom|hello|A1|Salom, yaxshimisiz?
rahmat|thank you|A1|Katta rahmat!
non|bread|A1|Issiq non juda mazali.
suv|water|A1|Men suv ichaman.
maktab|school|A1|Men maktabga boraman.
kitob|book|A1|U kitob o'qiydi.
do'st|friend|A1|U mening do'stim.
oila|family|A1|Mening oilam katta.
shahar|city|A1|Toshkent katta shahar.
chiroyli|beautiful|A2|Bugun havo chiroyli.
bilim|knowledge|B1|Bilim — eng katta boylik.
sayohat|journey|B1|Biz sayohatga chiqdik.
mehmondo'st|hospitable|B2|O'zbeklar mehmondo'st xalq.
qadriyat|value|B2|Oila — eng katta qadriyat.`.split('\n').map(l=>{const [word,meaning,level,example]=l.split('|');return {language:'uz',word,meaning,level,example}});
