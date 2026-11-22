// Практичні роботи №6–11 — Основи JavaScript, маніпуляція DOM, обробка подій і форми,
// клієнт для API, клієнтський фреймворк, локальні сховища даних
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
        genreActive: { type: Boolean, default: false }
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
    template: `
        <article class="game-card" :class="{ fits, played }"
                 :data-players="minPlayers + '-' + maxPlayers" :data-genre="genre">
            <img v-if="image" class="card-img" :src="image" :alt="'Обкладинка настільної гри ' + title">
            <div v-else class="card-img card-img-placeholder" :class="{ 'long-title': title.length > 30 }"
                 aria-hidden="true">{{ title }}</div>
            <div class="card-content">
                <div class="card-badges">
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
        // Практикум 11: каталог відновлюється з localStorage; якщо там порожньо
        // (найперший запуск) - береться початковий список
        const games = loadFromLocalStorage() ?? defaultGames();
        return {
            // Дані варіанта - масив ігор каталогу (практикум 6) у реактивному стані
            games,
            nextId: nextIdFor(games),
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

        // Практикум 11: зберігає поточний стан каталогу після кожної зміни
        // (додавання, зміна статусу, видалення)
        saveGames() {
            saveToLocalStorage(this.games);
        },

        // Сценарій варіанта: зміна статусу «зіграно» оновлює наявний запис з тим самим id
        togglePlayed(id) {
            const game = this.games.find(item => item.id === id);
            game.played = !game.played;
            this.saveGames();
            console.log(`«${game.title}»: ${game.played ? 'зіграно' : 'не зіграно'}`);
        },

        // Видалення гри з каталогу (після підтвердження)
        removeGame(id) {
            const game = this.games.find(item => item.id === id);
            if (!confirm(`Видалити гру «${game.title}» з каталогу?`)) return;
            this.games = this.games.filter(item => item.id !== id);
            this.saveGames();
            console.log(`Видалено гру: ${game.title}. Усього ігор: ${this.games.length}`);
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
        addGame() {
            const rangeError = this.getRangeError();
            if (rangeError !== '') {
                this.formError = rangeError;
                console.warn(`Помилка валідації: ${rangeError}`);
                this.$refs.minInput.focus();
                return;
            }

            const game = {
                id: this.nextId++,
                title: this.newGame.title,
                minPlayers: Number(this.newGame.minPlayers),
                maxPlayers: Number(this.newGame.maxPlayers),
                duration: Number(this.newGame.duration),
                owned: this.newGame.owned,
                played: false,
                genre: this.newGame.genre,
                description: ''
            };
            // Vue відстежує push у реактивний масив і сам додає картку в список
            this.games.push(game);
            this.saveGames();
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
        // Практикум 11: під час першого запуску одразу записуємо початковий каталог,
        // щоб він з'явився в Application → Local Storage ще до першої зміни
        this.saveGames();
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

// Масив ігор тепер живе в стані застосунку: читаємо його через vm.games
const games = vm.games;

printCatalogSummary(games);
printGamesForPlayers(games, playersCount);

// Перевірка стрілкової функції fitsPlayers на реальних даних
console.log('--- Перевірка fitsPlayers ---');
console.log(`Catan для 2 гравців: ${fitsPlayers(games[2], 2)}`);
console.log(`Catan для 4 гравців: ${fitsPlayers(games[2], 4)}`);
games.forEach(game => {
    console.log(`${game.title} для ${playersCount} гравців: ${fitsPlayers(game, playersCount)}`);
});

// Типи даних, які використано в скрипті
console.log('--- Типи даних ---');
console.log(`typeof games[0].title: ${typeof games[0].title}`);
console.log(`typeof playersCount: ${typeof playersCount}`);
console.log(`typeof fitsPlayers(games[0], 2): ${typeof fitsPlayers(games[0], 2)}`);
console.log(`typeof fitsPlayers: ${typeof fitsPlayers}`);
