// Практична робота №14 - найпростіший сервер на Node.js для каталогу настільних ігор.
// Обрано вбудований модуль http: сервер не має жодних залежностей (npm install не потрібен).
// Один сервер і роздає файли клієнтської частини (index.html, CSS, JS, зображення),
// і віддає JSON API - сторінка й запити мають один origin, тому CORS не потрібен.
//
// Запуск: cd server && npm start   (або node server.js), далі http://localhost:3000
//   GET /api/games      - увесь локальний каталог ігор (JSON)
//   GET /api/games/:id  - одна гра або 404 з JSON-повідомленням

const http = require('http');
const fs = require('fs');
const path = require('path');

// Порт можна змінити змінною оточення: PORT=8080 npm start
const PORT = Number(process.env.PORT) || 3000;

// Тека клієнтської частини - корінь проєкту (на рівень вище за server/)
const PUBLIC_DIR = path.resolve(__dirname, '..');

// Локальні дані домену: 8 ігор у тій самій формі, що й у практикумах 6 і 11
// (title, minPlayers/maxPlayers - поле «players», duration, owned, played, genre).
// Файл читається один раз під час запуску; помилка в JSON зупиняє сервер одразу
const games = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'games.json'), 'utf8'));

// Content-Type за розширенням файлу: без нього браузер не застосує CSS чи не виконає JS
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// Надсилає відповідь JSON з потрібним статус-кодом і заголовком Content-Type
function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
}

// Обробка запитів до /api/... Повертає true, якщо запит стосувався API
function handleApi(req, res, pathname) {
    if (!pathname.startsWith('/api/') && pathname !== '/api') return false;

    // Ендпоінти лише для читання: інші методи - 405 із заголовком Allow
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        sendJson(res, 405, { error: `Метод ${req.method} не підтримується` });
        return true;
    }

    // GET /api/games - список
    if (pathname === '/api/games' || pathname === '/api/games/') {
        sendJson(res, 200, games);
        return true;
    }

    // GET /api/games/:id - одна гра. id з адреси - рядок, тому порівнюємо як рядки:
    // «3» знайде гру, а «abc», «3.5» чи «999» дадуть 404
    const match = pathname.match(/^\/api\/games\/([^/]+)$/);
    if (match) {
        const id = match[1];
        const game = games.find(item => String(item.id) === id);
        if (!game) {
            sendJson(res, 404, { error: `Гру з id «${id}» не знайдено` });
            return true;
        }
        sendJson(res, 200, game);
        return true;
    }

    // Будь-який інший шлях під /api - теж 404 у форматі JSON, а не HTML-сторінка
    sendJson(res, 404, { error: 'Ендпоінт не знайдено', path: pathname });
    return true;
}

// Роздача статичних файлів клієнтської частини з PUBLIC_DIR
function serveStatic(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Allow': 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Метод не підтримується');
        return;
    }

    // «/» - головна сторінка; маршрути SPA (#/games/3) до сервера не доходять,
    // бо частина після # браузером не надсилається
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    const filePath = path.resolve(PUBLIC_DIR, relative);

    // Захист від виходу за межі теки (/../../secret) і від роздачі службових файлів:
    // коду сервера, теки .git, .gitignore тощо
    const parts = path.relative(PUBLIC_DIR, filePath).split(path.sep);
    if (!filePath.startsWith(PUBLIC_DIR + path.sep) || parts[0] === 'server' ||
        parts.some(part => part.startsWith('.'))) {
        sendNotFound(res);
        return;
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            // Файлу немає (чи це тека) - 404; інша помилка диска - 500
            if (error.code === 'ENOENT' || error.code === 'EISDIR') sendNotFound(res);
            else {
                console.error('Помилка читання файлу:', error);
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Внутрішня помилка сервера');
            }
            return;
        }
        const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(req.method === 'HEAD' ? undefined : content);
    });
}

function sendNotFound(res) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404: файл не знайдено');
}

// Обробник викликається на кожен запит: req - дані запиту, res - відповідь
const server = http.createServer((req, res) => {
    // req.url містить шлях і query-рядок; URL розбирає їх (база потрібна лише формально)
    let pathname;
    try {
        pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
        sendJson(res, 400, { error: 'Некоректна адреса запиту' });
        return;
    }

    // Журнал запитів у терміналі: метод, шлях і код відповіді
    res.on('finish', () => console.log(`${req.method} ${req.url} -> ${res.statusCode}`));

    if (handleApi(req, res, pathname)) return;
    serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
    console.log(`API: http://localhost:${PORT}/api/games`);
});
