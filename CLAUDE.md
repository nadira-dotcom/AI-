# CLAUDE.md — Tomyris AI Студия

## Обзор проекта

**Tomyris AI Студия** — веб-приложение для генерации раскадровок и редактирования изображений на основе AI. Позволяет создавать визуальные раскадровки по текстовым сценариям и редактировать изображения через промпты.

**Стек:** React 19 + TypeScript + Vite + Google Gemini API (`@google/genai`)

---

## Быстрый старт

```bash
# Установить зависимости
npm install

# Создать файл с ключом API
echo "GEMINI_API_KEY=your_key_here" > .env.local

# Запустить dev-сервер (http://localhost:3000)
npm run dev

# Собрать продакшн-билд
npm run build
```

**Обязательная переменная окружения:**
- `GEMINI_API_KEY` — ключ Google Gemini API (получить на [ai.google.dev](https://ai.google.dev))

---

## Структура проекта

```
/
├── App.tsx                  # Корневой компонент, роутинг вкладок
├── types.ts                 # TypeScript типы (FrameScript, GeneratedFrame, StoryboardScript, HistoryEntry)
├── constants.ts             # DEFAULT_SCRIPT — дефолтный сценарий Tomyris
├── index.tsx                # Точка входа React
├── index.html               # HTML-шаблон (подключает Tailwind CDN и FontAwesome)
├── vite.config.ts           # Vite конфиг: порт 3000, алиас @, inject API_KEY
├── components/
│   ├── StoryboardGenerator.tsx  # Основной генератор раскадровок
│   ├── ImageEditor.tsx          # AI-редактор изображений
│   ├── ScriptManager.tsx        # Управление сценариями (список, выбор)
│   └── ScriptEditorModal.tsx    # Модальное окно редактирования сценария
├── hooks/
│   └── useLocalStorage.ts       # Хук для персистентного хранения данных
└── services/
    └── geminiService.ts         # Все обращения к Gemini API
```

---

## Архитектура и ключевые решения

### Управление состоянием
- Состояние хранится в `App.tsx` и прокидывается вниз через пропсы (без Redux/Zustand)
- Сценарии (`scripts`) и история (`history`) персистентны через `useLocalStorage`
- Активная вкладка: `'storyboard' | 'editor'`

### Gemini API (`services/geminiService.ts`)
Два публичных метода:

| Метод | Модель | Назначение |
|-------|--------|-----------|
| `generateStoryboardFrames(scriptText)` | `gemini-2.5-pro` + `gemini-2.5-flash-image` | Парсит сценарий → генерирует кадры с изображениями |
| `editImage(imageFile, prompt)` | `gemini-2.5-flash-image` | Редактирует изображение по текстовому промпту |

**Важно:** `API_KEY` инжектируется через Vite (`process.env.API_KEY`) из `.env.local` (`GEMINI_API_KEY`). Не переименовывать без обновления `vite.config.ts`.

### Хранение данных
Все данные хранятся в `localStorage` браузера:
- `tomyris-scripts` — массив сценариев `StoryboardScript[]`
- `tomyris-history` — история генераций `HistoryEntry[]`

---

## Типы данных

```typescript
// Кадр из разбора сценария
interface FrameScript {
  id: number;
  title: string;
  description: string;
  dialogue: string;
}

// Кадр с сгенерированным изображением (data URL)
interface GeneratedFrame extends FrameScript {
  imageUrl: string; // "data:image/png;base64,..."
}

// Сценарий пользователя
interface StoryboardScript {
  id: string;
  title: string;
  scriptText: string;
  videoReferenceDataUrl?: string;
}

// Запись в истории генераций
interface HistoryEntry {
  id: string;           // "hist_<timestamp>"
  scriptTitle: string;
  timestamp: string;    // ISO 8601
  script: StoryboardScript;
}
```

---

## Стилизация

- **Tailwind CSS** подключён через CDN в `index.html` (не требует установки)
- **FontAwesome** — иконки через CDN
- Цветовая схема: тёмная (`gray-900` фон, `pink-500/600` акцент)
- Никаких CSS-модулей или styled-components — только Tailwind-классы

---

## Команды разработки

```bash
npm run dev      # Dev-сервер с HMR на :3000
npm run build    # TypeScript компиляция + Vite бандл в ./dist
npm run preview  # Предпросмотр продакшн-билда локально
```

---

## Частые задачи

### Добавить новый компонент
1. Создать файл в `components/MyComponent.tsx`
2. Импортировать в нужное место (обычно `App.tsx` или другой компонент)
3. Типы добавлять в `types.ts`

### Изменить модель Gemini
В `services/geminiService.ts` найти вызов `ai.models.generateContent` и изменить поле `model`:
- Для текста: `'gemini-2.5-pro'`
- Для изображений: `'gemini-2.5-flash-image'`

### Изменить дефолтный сценарий
Отредактировать `DEFAULT_SCRIPT_TEXT` в `constants.ts`.

### Добавить новую вкладку
1. Добавить тип в `type Tab` в `App.tsx`
2. Добавить `<TabButton>` в навигацию header
3. Добавить `case` в `renderTabContent()`

---

## Ограничения и известные особенности

- Изображения хранятся как `data:` URL прямо в памяти (не загружаются на сервер)
- `localStorage` имеет лимит ~5MB — при большом количестве сгенерированных изображений возможно переполнение
- Генерация раскадровки делает параллельные запросы к API для каждого кадра (`Promise.all`)
- Кадры без сгенерированного изображения автоматически фильтруются из результата
- Логотип для финального кадра (id=6) имеет отдельный специальный промпт в `createPromptForFrame`

---

## Переменные окружения

| Переменная | Обязательная | Описание |
|------------|:---:|---------|
| `GEMINI_API_KEY` | Да | Ключ Google Gemini API |

Файл `.env.local` не коммитится (добавлен в `.gitignore`). Для деплоя задавать переменные через настройки хостинга.
