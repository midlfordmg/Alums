# Что фронтенд ждёт от бэкенда

Сейчас `static/api.js` работает на тестовых данных (`USE_MOCK = true`).
Настройки, вход и выход уже идут через ваши настоящие маршруты.

Все маршруты требуют сессию и должны проверять, что канал/пост принадлежит пользователю.
Ошибка: любой не-2xx статус и `{"message": "текст для пользователя"}`.

| Метод и путь | Запрос | Ответ |
|---|---|---|
| `GET /api/channels` | — | `[{id, name, link, avatar}]` |
| `POST /api/channels` | `{link, channel_id}` (channel_id строкой) | `{id, name, link, avatar}` |
| `GET /api/channels/<id>/posts?year=2026&month=12` | — | `[{id, year, month, day, hour, text, photos: [url]}]` |
| `POST /api/channels/<id>/posts` | `{year, month, day, hour, text, photos}` | пост с `id` |
| `PUT /api/posts/<id>` | то же | пост |
| `DELETE /api/posts/<id>` | — | `{}` |
| `POST /api/parse` | `{url}` | `{text, photos: [url]}` |
| `POST /api/upload` | multipart, поле `file` | `{url}` |

`day`/`hour` заданы в часовом поясе профиля. `unix_time` считайте на сервере:

    datetime(year, month, day, hour, tzinfo=ZoneInfo(user_timezone)).timestamp()

В таблице `posts` не хватает колонки `year`.
