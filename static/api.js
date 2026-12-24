// Все запросы за каналами и постами идут через этот файл.
// Пока на бэкенде нет маршрутов, данные лежат в браузере.
// Когда маршруты из API.md будут готовы, поставьте USE_MOCK = false.
const USE_MOCK = true;

async function request(method, url, body) {
    const isForm = body instanceof FormData;
    const res = await fetch(url, {
        method,
        headers: body && !isForm ? {"Content-Type": "application/json"} : {},
        body: isForm || !body ? body : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Ошибка сервера (${res.status})`);
    return data;
}

const realApi = {
    getChannels: () => request("GET", "/api/channels"),
    addChannel: (link, channelId) => request("POST", "/api/channels", {link, channel_id: channelId}),
    getPosts: (channel, year, month) => request("GET", `/api/channels/${channel}/posts?year=${year}&month=${month}`),
    savePost: (channel, post) => post.id
        ? request("PUT", `/api/posts/${post.id}`, post)
        : request("POST", `/api/channels/${channel}/posts`, post),
    deletePost: (id) => request("DELETE", `/api/posts/${id}`),
    parseLink: (url) => request("POST", "/api/parse", {url}),
    upload: async (file) => {
        const form = new FormData();
        form.append("file", file);
        return (await request("POST", "/api/upload", form)).url;
    },
};

// ---------- тестовые данные ----------
const STORE = "alums-mock";
let memory;

function load() {
    if (!memory) {
        try { memory = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* хранилище недоступно */ }
        memory = memory || {channels: [{id: 1, name: "Тестовый канал", link: "https://t.me/test_channel"}], posts: []};
    }
    return memory;
}

function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(memory)); } catch (e) { /* место кончилось: живём в памяти */ }
}

function placeholder(label) {
    const hue = Math.floor(Math.random() * 360);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="hsl(${hue},45%,40%)"/><text x="300" y="315" font-size="48" font-family="Arial" fill="#fff" text-anchor="middle">${label}</text></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
}

const mockApi = {
    getChannels: async () => load().channels,
    addChannel: async (link, channelId) => {
        const name = link.replace(/\/+$/, "").split("/").pop() || "Канал";
        const channel = {id: Date.now(), name, link, channel_id: channelId};
        load().channels.push(channel);
        persist();
        return channel;
    },
    getPosts: async (channel, year, month) =>
        load().posts.filter(p => p.channel === channel && p.year === year && p.month === month),
    savePost: async (channel, post) => {
        const posts = load().posts;
        const saved = {...post, id: post.id || Date.now(), channel};
        const i = posts.findIndex(p => p.id === saved.id);
        if (i < 0) posts.push(saved); else posts[i] = saved;
        persist();
        return saved;
    },
    deletePost: async (id) => {
        load().posts = load().posts.filter(p => p.id !== id);
        persist();
    },
    parseLink: async (url) => {
        const host = new URL(url).hostname.replace(/^www\./, "");
        const site = {"danbooru.donmai.us": "Danbooru", "pixiv.net": "Pixiv", "x.com": "X", "twitter.com": "X"}[host];
        if (!site) throw new Error("Поддерживаются только Danbooru, Pixiv и X");
        return {
            photos: [placeholder("Пример " + site)],
            text: `#Character\n#Franchise\n\nby artist | from ${site}\n\n${url}`,
        };
    },
    upload: (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    }),
};

const api = USE_MOCK ? mockApi : realApi;
