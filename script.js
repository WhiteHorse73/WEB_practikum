// Практичні роботи №6–12 — Основи JavaScript, маніпуляція DOM, обробка подій і форми,
// клієнт для API, клієнтський фреймворк, локальні сховища даних, анімація
// Варіант 4: Каталог настільних ігор
//
// Практикум 10: обрано Vue 3, бо його глобальна збірка з CDN працює без Babel і JSX,
// шаблони пишуться прямо в наявному index.html, а зміни стану відстежуються автоматично
// без ручного виклику функції рендеру.

// Ендпоінт практикуму 9: JSONPlaceholder, задачі користувача 1
// (мок: title - назва гри, completed - «вже зіграно»)
const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=1';

console.log('script.js підключено');

// Підписи жанрів (ключі - значення option у формах і поле genre у грі)
const genreLabels = {
    coop: 'Кооперативні',
    rpg: 'Рольові (RPG)',
    strategy: 'Стратегії',
    party: 'Вечіркові'
};

// Кількість гравців для виводу в консоль (практикум 6)
const playersCount = 5;

// ---------- Практикум 11: модель даних ----------
// Один запис каталогу:
//   id          - унікальний числовий ідентифікатор (ключ запису)
//   title       - назва гри
//   minPlayers, maxPlayers - діапазон кількості гравців (поле players з варіанта)
//   duration    - тривалість партії, хв
//   owned       - чи є гра в колекції
//   played      - чи гру вже зіграно (саме його змінює сценарій варіанта)
//   genre, image, description - жанр, обкладинка й опис з попередніх практикумів

// Початковий каталог: використовується лише під час найпершого запуску,
// коли в сховищі ще немає збережених даних
const defaultGames = () => [
    {
        id: 1, title: 'Cyberpunk 2077', minPlayers: 1, maxPlayers: 4, duration: 120,
        owned: true, played: true, genre: 'rpg', image: 'assets/img/cyberpunk.jpg',
        description: 'Настільна адаптація з фокусом на спеціалізовані білди, зброю та тактичні бої у Найт-Сіті.'
    },
    {
        id: 2, title: 'Stardew Valley', minPlayers: 1, maxPlayers: 4, duration: 60,
        owned: true, played: false, genre: 'coop', image: 'assets/img/stardew.jpg',
        description: 'Кооперативна гра про спільний розвиток ферми, риболовлю та дослідження шахт.'
    },
    {
        id: 3, title: 'Catan', minPlayers: 3, maxPlayers: 4, duration: 75,
        owned: true, played: true, genre: 'strategy', image: 'assets/img/catan.jpg',
        description: 'Класична стратегія, де гравці збирають ресурси для розбудови власних поселень на острові.'
    },
    {
        id: 4, title: 'Gloomhaven', minPlayers: 1, maxPlayers: 4, duration: 120,
        owned: false, played: false, genre: 'rpg', image: 'assets/img/gloomhaven.jpg',
        description: 'Масштабна тактична рольова гра з глибокими підземеллями у похмурому фентезійному світі.'
    },
    {
        id: 5, title: 'Codenames', minPlayers: 2, maxPlayers: 8, duration: 15,
        owned: true, played: true, genre: 'party',
        description: 'Командна гра на асоціації: капітан одним словом підказує, які агенти належать його команді.'
    },
    {
        id: 6, title: 'Terraforming Mars', minPlayers: 1, maxPlayers: 5, duration: 120,
        owned: false, played: false, genre: 'strategy',
        description: 'Корпорації змагаються, перетворюючи Марс на планету, придатну для життя.'
    },
    {
        id: 7, title: 'Dixit', minPlayers: 3, maxPlayers: 6, duration: 30,
        owned: true, played: false, genre: 'party',
        description: 'Гра на уяву: гравці загадують сюрреалістичні картинки та відгадують чужі асоціації.'
    },
    {
        id: 8, title: '7 Wonders Duel', minPlayers: 2, maxPlayers: 2, duration: 30,
        owned: false, played: true, genre: 'strategy',
        description: 'Дуель двох цивілізацій: розвиток науки, армії та будівництво семи чудес світу.'
    },
    {
        id: 9, title: 'Avalon', minPlayers: 5, maxPlayers: 10, duration: 30,
        owned: false, played: false, genre: 'party',
        description: 'Гра на соціальну дедукцію: лицарі Артура шукають зрадників серед своїх.'
    }
];

// ---------- Практикум 11: localStorage ----------
// Ключ, під яким увесь масив ігор лежить у localStorage одним JSON-рядком
const STORAGE_KEY = 'boardGames';

// Записує масив ігор у localStorage. Сховище приймає лише рядки, тому масив
// перетворюємо на JSON. Виклик синхронний: потік чекає, доки запис завершиться
function saveToLocalStorage(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// Читає масив ігор з localStorage. Повертає null, якщо даних ще немає (перший запуск),
// і порожній масив, якщо рядок пошкоджений: JSON.parse кидає виняток, і без try/catch
// застосунок не запустився б зовсім
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) return null;
        const items = JSON.parse(raw);
        if (!Array.isArray(items)) throw new Error('у localStorage не масив');
        return items;
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// Наступний вільний id: на одиницю більший за найбільший наявний
const nextIdFor = items => items.reduce((max, item) => Math.max(max, item.id), 0) + 1;

// ---------- Практикум 12: «гра дня» ----------
// Технологія - CSS: картка лише отримує клас featured, а пульсацію (@keyframes) і плавну
// зміну списку під час фільтрації (transition) виконує браузер. JS обирає, ЯКУ гру
// підсвічувати, за даними каталогу з IndexedDB (практикум 11)

// Вибір зберігається в localStorage разом з датою, щоб протягом дня «гра дня» не змінювалася
// після перезавантаження сторінки чи додавання нових ігор
const GAME_OF_DAY_KEY = 'gameOfTheDay';

// Сьогоднішня дата рядком РРРР-ММ-ДД за місцевим часом
const todayKey = () => new Date().toLocaleDateString('sv-SE');

// Обирає id «гри дня». Кандидати - ще не зіграні ігри (якщо зіграно все - будь-яка гра).
// Поточний вибір лишається, доки він серед кандидатів; force - обрати іншу гру
function chooseGameOfDay(games, currentId, force = false) {
    const unplayed = games.filter(game => !game.played);
    const pool = unplayed.length > 0 ? unplayed : games;
    if (pool.length === 0) return null;
    if (!force && pool.some(game => game.id === currentId)) return currentId;
    const others = pool.filter(game => game.id !== currentId);
    const from = others.length > 0 ? others : pool;
    return from[Math.floor(Math.random() * from.length)].id;
}

// Читає збережений вибір; вибір за інший день чи пошкоджений рядок ігноруються
function loadGameOfDay() {
    try {
        const saved = JSON.parse(localStorage.getItem(GAME_OF_DAY_KEY));
        return saved && saved.date === todayKey() ? saved.id : null;
    } catch {
        return null;
    }
}

// ---------- Практикум 11: IndexedDB ----------
// Схема: база BoardGamesDB версії 1, одне об'єктне сховище games з ключем id.
// На відміну від localStorage, записи зберігаються як об'єкти (без JSON), а всі
// операції асинхронні: виконуються в транзакціях і повідомляють про результат подіями
const DB_NAME = 'BoardGamesDB';
const DB_VERSION = 1;
const STORE_NAME = 'games';
// Прапорець у localStorage: міграцію з localStorage в IndexedDB уже виконано
const MIGRATED_KEY = 'gamesMigrated';

// Promise відкритої бази: відкриваємо один раз, усі операції використовують те саме з'єднання
let dbPromise = null;

// Відкриває базу даних. onupgradeneeded спрацьовує лише тоді, коли бази ще немає
// чи її версія нижча за DB_VERSION, - тільки тут можна створити об'єктне сховище
function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error('Браузер не підтримує IndexedDB'));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = () => {
            const db = request.result;
            // Якщо іншій вкладці знадобиться новіша версія бази - звільняємо з'єднання
            db.onversionchange = () => db.close();
            resolve(db);
        };
        request.onerror = () => reject(request.error);
    });
    // Після невдачі наступний виклик спробує відкрити базу заново
    dbPromise.catch(() => { dbPromise = null; });
    return dbPromise;
}

// Записує ігри однією транзакцією readwrite. put() створює новий запис або замінює
// наявний з тим самим id (add() на дублікаті ключа кинув би помилку). Promise
// виконується на oncomplete - коли транзакцію зафіксовано; якщо хоч один запис
// не вдався, транзакція скасовується повністю
async function putItems(items) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        items.forEach(item => store.put(item));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

// Create: додає нову гру
const addItem = item => putItems([item]);

// Update: оновлює наявну гру - той самий put із тим самим id, тож дубліката не буде
const updateItem = item => putItems([item]);

// Read: усі ігри зі сховища (транзакція лише для читання), відсортовані за ключем id
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Кількість записів у сховищі (потрібна для перевірки перед міграцією)
async function countItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Delete: видаляє гру за ключем id
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

// Одноразова міграція: якщо прапорця ще немає і сховище порожнє, переносить у IndexedDB
// каталог, збережений у localStorage на першому етапі практикуму (або початковий
// каталог, якщо в localStorage нічого немає), і ставить прапорець, щоб наступні
// запуски не дублювали перенесення. Дані в localStorage лишаються як резервна копія
async function migrateFromLocalStorage() {
    if (localStorage.getItem(MIGRATED_KEY) === 'true') return null;

    let result = null;
    if (await countItems() === 0) {
        const saved = loadFromLocalStorage();
        const items = saved ?? defaultGames();
        await putItems(items);
        result = { fromLocalStorage: saved !== null, count: items.length };
    }
    localStorage.setItem(MIGRATED_KEY, 'true');
    return result;
}

// Запасне сховище з тими самими операціями поверх localStorage - на випадок,
// коли IndexedDB недоступна (наприклад, у деяких режимах приватного перегляду)
const localStorageStore = {
    async getAllItems() {
        return loadFromLocalStorage() ?? defaultGames();
    },
    async addItem(item) {
        const items = (await this.getAllItems()).filter(game => game.id !== item.id);
        items.push(item);
        items.sort((a, b) => a.id - b.id);
        saveToLocalStorage(items);
    },
    async updateItem(item) {
        return this.addItem(item);
    },
    async deleteItem(id) {
        saveToLocalStorage((await this.getAllItems()).filter(game => game.id !== id));
    }
};

// Сховище, з яким працює застосунок; якщо IndexedDB не відкриється - localStorageStore
let gameStore = { getAllItems, addItem, updateItem, deleteItem };

// ---------- Чисті допоміжні функції (практикуми 6-9) ----------
// Не читають і не змінюють стан: результат залежить лише від аргументів

// Стрілкова функція: перевіряє, чи гра підходить для n гравців
const fitsPlayers = (game, n) => n >= game.minPlayers && n <= game.maxPlayers;

// Стрілкова функція: повертає правильну форму слова для числа n (1 гравець, 4 гравці, 5 гравців)
const playersWord = n => {
    const lastTwo = n % 100;
    const last = n % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return 'гравців';
    if (last === 1) return 'гравець';
    if (last >= 2 && last <= 4) return 'гравці';
    return 'гравців';
};

// Стрілкова функція: повертає діапазон гравців рядком, напр. «1–4 гравці» або «2 гравці»
const formatPlayers = game => game.minPlayers === game.maxPlayers
    ? `${game.maxPlayers} ${playersWord(game.maxPlayers)}`
    : `${game.minPlayers}–${game.maxPlayers} ${playersWord(game.maxPlayers)}`;

// Стрілкова функція: тривалість партії рядком, напр. «45 хв» або «2 год»
const formatDuration = minutes => {
    if (minutes < 60) return `${minutes} хв`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} год` : `${hours} год ${rest} хв`;
};

// Стрілкова функція: назви в JSONPlaceholder - з малої літери, на картці - з великої
const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);

// Стрілкова функція: зіставляє задачу JSONPlaceholder з об'єктом гри
// (title - назва гри, completed - «вже зіграно»)
const todoToGame = todo => ({
    id: todo.id,
    title: capitalize(todo.title),
    played: todo.completed
});

// Порожні поля форми додавання (genre за замовчуванням - перший пункт select)
const emptyNewGame = () => ({
    title: '', minPlayers: '', maxPlayers: '', duration: '', genre: 'coop', owned: false
});

// Функцію renderGames з практикумів 7-9 (createElement, append, innerHTML = '') видалено:
// картки тепер описує компонент GameCard, а Vue сам оновлює DOM, коли змінюється стан.
// Так само прибрано querySelector для списку, фільтрів, форми й секції API.

// ---------- Практикум 10: компоненти Vue ----------

// Компонент картки гри. Отримує все через props і не звертається до стану застосунку.
// Клік по жанру надсилає батьківському компоненту подію filter(genre)
const GameCard = {
    props: {
        title: { type: String, required: true },
        minPlayers: { type: Number, required: true },
        maxPlayers: { type: Number, required: true },
        genre: { type: String, required: true },
        genreLabel: { type: String, required: true },
        image: { type: String, default: '' },
        description: { type: String, default: '' },
        duration: { type: Number, required: true },
        owned: { type: Boolean, default: false },
        played: { type: Boolean, default: false },
        fits: { type: Boolean, default: false },
        genreActive: { type: Boolean, default: false },
        // Практикум 12: картка «гри дня» пульсує (CSS-анімація класу featured)
        featured: { type: Boolean, default: false }
    },
    data() {
        // Картка «гри дня» поза екраном: пульсацію ставимо на паузу (animation-play-state)
        return { offscreen: false };
    },
    // filter(genre) - практикум 10; toggle-played і remove - практикум 11:
    // картка лише повідомляє про дію, а зберігає зміни батьківський компонент
    emits: ['filter', 'toggle-played', 'remove'],
    computed: {
        // Похідні значення перераховуються самі, коли змінюються props
        playersText() {
            return formatPlayers({ minPlayers: this.minPlayers, maxPlayers: this.maxPlayers });
        },
        durationText() {
            return formatDuration(this.duration);
        },
        genreHint() {
            return this.genreActive
                ? 'Показати ігри всіх жанрів'
                : `Показати лише жанр «${this.genreLabel}»`;
        }
    },
    // Практикум 12: лише картка «гри дня» стежить, чи видно її на екрані
    watch: {
        featured(isFeatured) {
            if (isFeatured) this.observeVisibility();
            else this.stopObserving();
        }
    },
    mounted() {
        if (this.featured) this.observeVisibility();
    },
    unmounted() {
        this.stopObserving();
    },
    methods: {
        // IntersectionObserver повідомляє, коли картка заходить у вікно чи виходить з нього;
        // анімацію, якої не видно, зупиняємо, щоб браузер не перемальовував її даремно
        observeVisibility() {
            if (this.observer || !('IntersectionObserver' in window)) return;
            this.observer = new IntersectionObserver(([entry]) => {
                this.offscreen = !entry.isIntersecting;
            });
            this.observer.observe(this.$el);
        },
        stopObserving() {
            if (this.observer) this.observer.disconnect();
            this.observer = null;
            this.offscreen = false;
        }
    },
    template: `
        <article class="game-card" :class="{ fits, played, featured, offscreen }"
                 :data-players="minPlayers + '-' + maxPlayers" :data-genre="genre">
            <img v-if="image" class="card-img" :src="image" :alt="'Обкладинка настільної гри ' + title">
            <div v-else class="card-img card-img-placeholder" :class="{ 'long-title': title.length > 30 }"
                 aria-hidden="true">{{ title }}</div>
            <div class="card-content">
                <div class="card-badges">
                    <p v-if="featured" class="day-badge">★ Гра дня</p>
                    <p class="player-badge">{{ playersText }}</p>
                    <button type="button" class="genre-badge" :aria-pressed="String(genreActive)"
                            :title="genreHint" @click="$emit('filter', genre)">{{ genreLabel }}</button>
                    <p class="duration-badge">⏱ {{ durationText }}</p>
                    <p class="owned-badge" :class="{ owned }">{{ owned ? 'У колекції' : 'Немає в колекції' }}</p>
                </div>
                <h3>{{ title }}</h3>
                <p v-if="description">{{ description }}</p>
                <div class="card-actions">
                    <button type="button" class="played-toggle" :aria-pressed="String(played)"
                            @click="$emit('toggle-played')">{{ played ? '✓ Зіграно' : 'Позначити зіграною' }}</button>
                    <button type="button" class="remove-btn" :aria-label="'Видалити гру ' + title"
                            @click="$emit('remove')">Видалити</button>
                </div>
            </div>
        </article>`
};

// Компонент картки гри з API (практикум 9): назва і позначка «зіграно»
const PlayedGameCard = {
    props: {
        title: { type: String, required: true },
        played: { type: Boolean, required: true }
    },
    template: `
        <article class="game-card" :class="{ played }" :data-played="String(played)">
            <div class="card-img card-img-placeholder" :class="{ 'long-title': title.length > 30 }"
                 aria-hidden="true">{{ title }}</div>
            <div class="card-content">
                <div class="card-badges">
                    <p class="played-badge">{{ played ? '✓ Зіграно' : 'Ще не зіграно' }}</p>
                </div>
                <h3>{{ title }}</h3>
            </div>
        </article>`
};

// Кореневий компонент: увесь реактивний стан сторінки, обробники подій і запит до API
const app = Vue.createApp({
    components: { GameCard, PlayedGameCard },

    data() {
        return {
            // Дані варіанта - масив ігор каталогу (практикум 6) у реактивному стані.
            // Практикум 11: заповнюється асинхронно з IndexedDB після монтування
            games: [],
            nextId: 1,
            gamesLoading: true,
            storageError: '',

            // Практикум 12: id «гри дня» і перемикач пульсації (кнопка «Зупинити анімацію»)
            gameOfDayId: null,
            pulseOn: true,
            genreLabels,

            // Фільтри (значення select - рядки, '' - фільтр не задано)
            playersFilter: '',
            genreFilter: '',

            // Форма додавання гри (практикум 8)
            newGame: emptyNewGame(),
            formError: '',
            formStatus: '',

            // Ігри з API (практикум 9)
            apiGames: [],
            apiLoading: false,
            apiStatus: '',
            apiError: ''
        };
    },

    computed: {
        // Кількість гравців з фільтра числом або null
        targetPlayers() {
            return this.playersFilter === '' ? null : Number(this.playersFilter);
        },
        // Похідний масив: лише ігри, що проходять обидва фільтри
        filteredGames() {
            return this.games.filter(game => this.matchesFilters(game));
        },
        // Текст підсумку над списком (логіка updateGamesCount з практикуму 8)
        gamesCountText() {
            if (this.games.length === 0) {
                return 'Каталог порожній. Додайте першу гру через форму нижче';
            }
            const shown = this.filteredGames.length;
            let text = `Ігор у списку: ${shown}`;
            if (shown < this.games.length) {
                text += ` із ${this.games.length}`;
            }
            text += `, зіграно: ${this.filteredGames.filter(game => game.played).length}`;
            if (this.genreFilter !== '') {
                text += `, жанр «${genreLabels[this.genreFilter]}»`;
            }
            if (this.targetPlayers !== null) {
                text += ` (для ${this.targetPlayers} ${this.targetPlayers === 1 ? 'гравця' : 'гравців'})`;
            }
            if (shown === 0) {
                text += '. Спробуйте змінити фільтри';
            }
            return text;
        },
        // Об'єкт «гри дня» з масиву каталогу (null, якщо каталог порожній)
        gameOfDay() {
            return this.games.find(game => game.id === this.gameOfDayId) || null;
        },
        // Скільки ігор може стати «грою дня» - кнопка «Інша гра» має сенс лише для 2+
        gameOfDayPoolSize() {
            const unplayed = this.games.filter(game => !game.played).length;
            return unplayed > 0 ? unplayed : this.games.length;
        },
        apiPlayedCount() {
            return this.apiGames.filter(game => game.played).length;
        }
    },

    methods: {
        // Чисті функції, доступні в шаблоні
        fitsPlayers,
        playersWord,

        matchesFilters(game) {
            return (this.targetPlayers === null || fitsPlayers(game, this.targetPlayers)) &&
                (this.genreFilter === '' || game.genre === this.genreFilter);
        },

        // Обробник події filter від GameCard: показує лише ігри цього жанру,
        // повторний клік по тому самому жанру знімає фільтр. Select жанру
        // пов'язаний із genreFilter через v-model, тож оновлюється сам
        filterByGenre(genre) {
            this.genreFilter = this.genreFilter === genre ? '' : genre;
        },

        // ---------- Практикум 11: робота зі сховищем ----------

        // Відкриває базу, виконує одноразову міграцію й читає каталог.
        // Якщо IndexedDB недоступна - показує зрозуміле повідомлення і переходить на localStorage
        async initStorage() {
            try {
                await openDB();
                const migration = await migrateFromLocalStorage();
                if (migration) {
                    console.log(migration.fromLocalStorage
                        ? `Міграція: перенесено з localStorage в IndexedDB ігор: ${migration.count}`
                        : `Перший запуск: початковий каталог (${migration.count} ігор) записано в IndexedDB`);
                }
            } catch (error) {
                console.error('Не вдалося відкрити IndexedDB:', error);
                gameStore = localStorageStore;
                this.storageError = 'Не вдалося відкрити локальну базу даних браузера (IndexedDB) - ' +
                    'можливо, увімкнено режим приватного перегляду. Каталог працює, але зміни ' +
                    'зберігаються лише в localStorage і можуть зникнути після закриття вікна.';
            }
            try {
                await this.reloadGames();
            } catch (error) {
                console.error('Не вдалося прочитати каталог:', error);
                this.games = defaultGames();
                this.storageError = 'Не вдалося прочитати збережений каталог, показано початковий список.';
            } finally {
                this.gamesLoading = false;
            }
        },

        // Джерело даних для рендеру - результат getAllItems; викликається після кожної CRUD-операції
        async reloadGames() {
            this.games = await gameStore.getAllItems();
            this.nextId = nextIdFor(this.games);
            // Практикум 12: після кожної зміни каталогу перевіряємо, чи «гра дня» ще актуальна
            this.updateGameOfDay();
        },

        // ---------- Практикум 12: «гра дня» ----------

        // Обирає «гру дня» за поточними даними каталогу. Якщо гру позначили зіграною чи
        // видалили, підсвічування саме переходить на іншу картку; force - кнопка «Інша гра»
        updateGameOfDay(force = false) {
            const current = this.gameOfDayId ?? loadGameOfDay();
            this.gameOfDayId = chooseGameOfDay(this.games, current, force);
            try {
                localStorage.setItem(GAME_OF_DAY_KEY,
                    JSON.stringify({ date: todayKey(), id: this.gameOfDayId }));
            } catch (error) {
                console.warn('Не вдалося зберегти «гру дня»:', error);
            }
        },

        // Кнопка «Показати»: якщо «гру дня» приховують фільтри - скидає їх,
        // і після оновлення DOM прокручує сторінку до її картки
        showGameOfDay() {
            if (!this.matchesFilters(this.gameOfDay)) {
                this.playersFilter = '';
                this.genreFilter = '';
            }
            this.$nextTick(() => {
                const card = this.$refs.gamesList.$el.querySelector('.game-card.featured');
                if (card) card.scrollIntoView({ block: 'center' });
            });
        },

        // Хук transition-group перед зникненням картки: фіксує її розмір і позицію,
        // бо на час анімації картка виймається з сітки (position: absolute у CSS),
        // а сусідні картки плавно зсуваються на її місце (клас card-move)
        fixLeavingCard(el) {
            const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = el;
            Object.assign(el.style, {
                left: `${offsetLeft}px`,
                top: `${offsetTop}px`,
                width: `${offsetWidth}px`,
                height: `${offsetHeight}px`
            });
        },

        // Виконує запис у сховище й перечитує каталог. Повертає false, якщо запис не вдався
        async saveChange(operation) {
            try {
                await operation();
                await this.reloadGames();
                return true;
            } catch (error) {
                console.error('Помилка збереження в сховищі:', error);
                this.storageError = 'Не вдалося зберегти зміни в сховищі браузера. Спробуйте ще раз.';
                return false;
            }
        },

        // Сценарій варіанта: зміна статусу «зіграно» - put з тим самим id замінює наявний запис.
        // toRaw дає звичайний об'єкт замість реактивного Proxy Vue: Proxy IndexedDB
        // скопіювати не може (DataCloneError)
        async togglePlayed(id) {
            const game = this.games.find(item => item.id === id);
            const updated = { ...Vue.toRaw(game), played: !game.played };
            if (await this.saveChange(() => gameStore.updateItem(updated))) {
                console.log(`«${updated.title}»: ${updated.played ? 'зіграно' : 'не зіграно'} (оновлено запис id=${id})`);
            }
        },

        // Видалення гри з каталогу (після підтвердження)
        async removeGame(id) {
            const game = this.games.find(item => item.id === id);
            if (!confirm(`Видалити гру «${game.title}» з каталогу?`)) return;
            if (await this.saveChange(() => gameStore.deleteItem(id))) {
                console.log(`Видалено гру: ${game.title}. Усього ігор: ${this.games.length}`);
            }
        },

        // Перевірка варіанта практикуму 8: мінімум гравців не може перевищувати максимум
        getRangeError() {
            const min = Number(this.newGame.minPlayers);
            const max = Number(this.newGame.maxPlayers);
            return min > max
                ? `Мінімум гравців (${min}) не може бути більшим за максимум (${max})`
                : '';
        },

        // Подія input на формі: прибирає повідомлення про успіх і знімає помилку,
        // щойно користувач виправив діапазон
        onFormInput() {
            this.formStatus = '';
            if (this.formError !== '') {
                this.formError = this.getRangeError();
            }
        },

        // Подія submit форми (@submit.prevent скасовує перезавантаження сторінки).
        // Браузер викликає її лише після вбудованої перевірки required, pattern, min, max
        async addGame() {
            const rangeError = this.getRangeError();
            if (rangeError !== '') {
                this.formError = rangeError;
                console.warn(`Помилка валідації: ${rangeError}`);
                this.$refs.minInput.focus();
                return;
            }

            const game = {
                id: this.nextId,
                title: this.newGame.title,
                minPlayers: Number(this.newGame.minPlayers),
                maxPlayers: Number(this.newGame.maxPlayers),
                duration: Number(this.newGame.duration),
                owned: this.newGame.owned,
                played: false,
                genre: this.newGame.genre,
                description: ''
            };
            // Практикум 11: нова гра записується в IndexedDB (addItem через put), після чого
            // список перечитується зі сховища - Vue сам додає картку
            if (!(await this.saveChange(() => gameStore.addItem(game)))) return;
            console.log(`Додано гру: ${game.title} (${formatPlayers(game)}). Усього ігор: ${this.games.length}`);

            let status = `Гру «${game.title}» додано до каталогу.`;
            if (!this.matchesFilters(game)) {
                this.playersFilter = '';
                this.genreFilter = '';
                status += ' Фільтри скинуто, щоб її було видно.';
            }
            this.newGame = emptyNewGame();
            this.formError = '';
            this.formStatus = status;

            // Після оновлення DOM повідомлення притискається до низу вікна:
            // видно і його, і щойно додану картку над ним
            this.$nextTick(() => this.$refs.formStatus.scrollIntoView({ block: 'end' }));
        },

        // Завантажує список ігор з JSONPlaceholder (https://jsonplaceholder.typicode.com/,
        // ендпоінт /todos?userId=1) через Fetch API (практикум 9). Результат записується
        // в стан apiGames, а картки малює компонент PlayedGameCard.
        // Перевірка 404 з консолі: vm.loadData('https://jsonplaceholder.typicode.com/todoz')
        async loadData(url = API_URL) {
            this.apiLoading = true;
            this.apiStatus = 'Завантаження…';
            this.apiError = '';
            try {
                const response = await fetch(url);
                // fetch не вважає 404/500 помилкою, тому статус перевіряємо вручну
                if (!response.ok) {
                    throw new Error(`Сервер відповів кодом ${response.status} (${url})`);
                }
                const data = await response.json();
                console.log('Відповідь API:', data);
                if (!Array.isArray(data)) {
                    throw new Error('Очікувався масив задач, отримано інший формат JSON');
                }

                this.apiGames = data.map(todoToGame);
                this.apiStatus = this.apiGames.length === 0
                    ? 'Сервер повернув порожній список.'
                    : `Оновлено о ${new Date().toLocaleTimeString('uk-UA')}.`;
            } catch (error) {
                // Попередні дані прибираємо, щоб не видавати їх за актуальні
                this.apiGames = [];
                this.apiStatus = '';
                this.apiError = error instanceof TypeError
                    ? 'Не вдалося завантажити список ігор: немає з\'єднання з сервером. ' +
                      'Перевірте підключення до інтернету й натисніть «Оновити».'
                    : 'Сервер не віддав список ігор. Спробуйте оновити пізніше.';
                console.error('Помилка завантаження ігор з API:', error);
            } finally {
                this.apiLoading = false;
            }
        }
    },

    // Перше завантаження даних з API, щойно застосунок змонтовано
    mounted() {
        // Практикум 11: каталог читається з IndexedDB асинхронно; storageReady
        // дозволяє дочекатися його за межами компонента
        this.storageReady = this.initStorage();
        this.loadData();
    }
});

// Монтуємо застосунок у main#app; vm - кореневий компонент (доступний і з консолі)
const vm = app.mount('#app');

// ---------- Практикум 6: вивід у консоль ----------

// Виводить у консоль увесь каталог і підсумкову інформацію:
// кількість ігор та середню максимальну кількість гравців
function printCatalogSummary(gameList) {
    let maxPlayersSum = 0;

    console.log('--- Каталог ігор ---');
    for (let i = 0; i < gameList.length; i++) {
        const game = gameList[i];
        console.log(`${i + 1}. ${game.title} (${formatPlayers(game)})`);
        maxPlayersSum += game.maxPlayers;
    }

    if (gameList.length === 0) {
        console.log('Каталог порожній');
        return;
    }
    const averageMax = maxPlayersSum / gameList.length;
    console.log(`Усього ігор у каталозі: ${gameList.length}`);
    console.log(`Середня максимальна кількість гравців: ${averageMax.toFixed(1)}`);
}

// Виводить ігри, що підходять для n гравців; для кожної гри
// умовою if перевіряє, чи n входить у її діапазон, і повертає кількість знайдених
function printGamesForPlayers(gameList, n) {
    let foundCount = 0;

    console.log(`--- Ігри для ${n} гравців ---`);
    for (const game of gameList) {
        if (n >= game.minPlayers && n <= game.maxPlayers) {
            console.log(`✔ ${game.title} — підходить (${formatPlayers(game)})`);
            foundCount++;
        } else if (n < game.minPlayers) {
            console.log(`✘ ${game.title} — замало гравців (потрібно від ${game.minPlayers})`);
        } else {
            console.log(`✘ ${game.title} — забагато гравців (максимум ${game.maxPlayers})`);
        }
    }

    const summary = foundCount > 0
        ? `Знайдено ігор: ${foundCount}`
        : 'Немає ігор для такої кількості гравців';
    console.log(summary);
    return foundCount;
}

// Практикум 11: масив ігор читається з IndexedDB асинхронно, тому вивід
// практикуму 6 виконуємо, коли каталог уже завантажено
vm.storageReady.then(() => {
    const games = vm.games;

    printCatalogSummary(games);
    printGamesForPlayers(games, playersCount);

    // Перевірка стрілкової функції fitsPlayers на реальних даних
    console.log('--- Перевірка fitsPlayers ---');
    const catan = games.find(game => game.title === 'Catan');
    if (catan) {
        console.log(`Catan для 2 гравців: ${fitsPlayers(catan, 2)}`);
        console.log(`Catan для 4 гравців: ${fitsPlayers(catan, 4)}`);
    }
    games.forEach(game => {
        console.log(`${game.title} для ${playersCount} гравців: ${fitsPlayers(game, playersCount)}`);
    });

    // Типи даних, які використано в скрипті
    if (games.length > 0) {
        console.log('--- Типи даних ---');
        console.log(`typeof games[0].title: ${typeof games[0].title}`);
        console.log(`typeof games[0].played: ${typeof games[0].played}`);
        console.log(`typeof playersCount: ${typeof playersCount}`);
        console.log(`typeof fitsPlayers(games[0], 2): ${typeof fitsPlayers(games[0], 2)}`);
        console.log(`typeof fitsPlayers: ${typeof fitsPlayers}`);
    }
});
