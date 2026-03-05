# CLAUDE.md — AI Assistant Guide for Tomyris: AI Storyboard & Image Editor

## Project Overview

**Tomyris** is a React/TypeScript single-page application for AI-powered storyboard generation and image editing. Users provide a script (screenplay-style text) and the app uses Google's Gemini API to:
1. Parse the script into individual visual frames
2. Generate images for each frame
3. Allow AI-powered editing of individual images via text prompts

The interface language is **Russian**. All user-facing strings, error messages, and UI labels are in Russian.

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 (functional components, hooks only) |
| Language | TypeScript (strict mode) |
| Build Tool | Vite |
| Styling | Tailwind CSS (CDN, utility-first, dark theme) |
| Icons | Font Awesome 6.5.1 (CDN) |
| AI API | Google Gemini (`@google/genai`) |
| ZIP Export | JSZip 3.10.1 (CDN) |
| State Persistence | localStorage via custom hook |

## Repository Structure

```
/
├── App.tsx                   # Root component: tab routing, script/history state
├── index.tsx                 # React entry point
├── index.html                # HTML shell — loads CDN deps (React, Tailwind, FA, JSZip)
├── types.ts                  # All shared TypeScript interfaces
├── constants.ts              # Default script content (sample jeans ad)
├── metadata.json             # App metadata for Google AI Studio deployment
├── vite.config.ts            # Vite config: port 3000, GEMINI_API_KEY env var
├── tsconfig.json             # TypeScript config: ES2022, react-jsx, @/ alias
├── package.json              # npm: react, react-dom, @google/genai
├── components/
│   ├── StoryboardGenerator.tsx   # Main storyboard view, frame grid, ZIP export
│   ├── ImageEditor.tsx           # Single-image AI editing interface
│   ├── ScriptManager.tsx         # Script selector dropdown + management controls
│   └── ScriptEditorModal.tsx     # Modal for create/edit scripts + video reference
├── hooks/
│   └── useLocalStorage.ts        # Generic localStorage state hook with error handling
└── services/
    └── geminiService.ts          # All Gemini API calls: parse, generate, edit
```

## Key Data Types (`types.ts`)

```typescript
interface FrameScript {
  id: string;           // e.g. "frame_1"
  shot_description: string;   // Visual description of the frame
  camera_angle: string;       // Camera instruction
  action: string;             // What happens in the scene
  dialogue?: string;          // Optional dialogue/voiceover
}

interface GeneratedFrame extends FrameScript {
  imageData?: string;   // Base64-encoded image (data URL)
  isGenerating: boolean;
  error?: string;
}

interface StoryboardScript {
  id: string;           // "script_${Date.now()}"
  title: string;
  content: string;
  videoReference?: string;    // Base64-encoded video file
  createdAt: number;
  updatedAt: number;
}

interface HistoryEntry {
  id: string;           // "hist_${Date.now()}"
  scriptId: string;
  scriptTitle: string;
  frames: GeneratedFrame[];
  createdAt: number;
}
```

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Environment Setup

Create a `.env.local` file in the project root:

```
GEMINI_API_KEY=your_api_key_here
```

The key is exposed to client code via `vite.config.ts`'s `define` block as `process.env.GEMINI_API_KEY`. Do **not** add it to committed `.env` files.

## Gemini API Integration (`services/geminiService.ts`)

Two Gemini models are used:

| Model | Used For |
|---|---|
| `gemini-2.5-pro` | Script parsing → structured JSON frame list |
| `gemini-2.5-flash-preview-image-generation` | Image generation and editing |

### Important API Patterns

- **Script parsing** uses `responseSchema` for structured JSON output — do not remove the schema constraint.
- **Image generation/editing** uses `responseModalities: ["IMAGE", "TEXT"]` — always include both.
- Images are returned as `inlineData` with `mimeType` and `data` (base64). Frames store images as `data:${mimeType};base64,${data}` data URLs.
- The `videoReference` field (from `StoryboardScript`) is sent as an inline `videoPart` when generating storyboard frames.

## Coding Conventions

### React
- **Functional components only** — no class components.
- All expensive callbacks wrapped with `useCallback`.
- State is passed via props (prop drilling) — no Context API or external state library.
- Loading state tracked with a `boolean` `isLoading` flag per async operation.
- Error state tracked with a `string | null` `error` local state.

### TypeScript
- Strict mode enabled — all props and state must be typed.
- Interfaces over type aliases for object shapes.
- Path alias `@/` resolves to the project root.
- `moduleDetection: "force"` — every file is treated as a module.

### Styling
- **Tailwind CSS utility classes exclusively** — no custom CSS files.
- Dark theme: `bg-gray-900` base, `pink-600` accent color.
- Modals use `fixed inset-0 z-50` overlay pattern.
- Responsive breakpoints: `md:` for tablet, `lg:` for desktop.

### IDs and Keys
- Script IDs: `script_${Date.now()}`
- History entry IDs: `hist_${Date.now()}`
- Frame IDs: `frame_1`, `frame_2`, ... (sequential, from API)
- React list keys always use the `id` field.

### Error Handling
- User-visible errors must be **in Russian**.
- Use `console.error` for developer logging.
- Validate inputs before making API calls (e.g., check `apiKey` exists, check `content` is not empty).
- Gemini calls are wrapped in `try/catch`; errors are stored in component state and displayed inline.

## State Architecture

`App.tsx` owns top-level state and passes it down:

```
App.tsx
├── scripts: StoryboardScript[]          (localStorage persisted)
├── selectedScriptId: string | null
├── history: HistoryEntry[]              (localStorage persisted)
├── activeTab: 'storyboard' | 'imageEditor'
│
├── ScriptManager (reads/mutates scripts, selectedScriptId)
│   └── ScriptEditorModal (creates/edits one script)
│
├── StoryboardGenerator (reads selectedScript, mutates history)
│   └── Per-frame controls (edit frame text inline)
│
└── ImageEditor (standalone, no shared state)
```

## No Tests

This project currently has **no test suite**. There are no test files, no testing libraries, and no test scripts. When adding tests, prefer **Vitest** (compatible with Vite's config) and **React Testing Library**.

## No CI/CD

There is no automated CI/CD pipeline. Deployments are manual — the app is designed to be hosted on **Google AI Studio** (see `metadata.json` and README link).

## Important Constraints

1. **Do not switch UI language to English** — all user-facing text must remain in Russian.
2. **Do not add a global state library** (Redux, Zustand, etc.) unless the component tree grows significantly — the current prop-drilling approach is intentional for this size.
3. **Do not remove CDN imports from `index.html`** — the app uses CDN-hosted libraries (React, Tailwind, JSZip) as the primary dependency delivery mechanism for AI Studio compatibility. The `package.json` deps are for local development types.
4. **The Gemini API key must come from the environment** — never hardcode it.
5. **Frame image data is always base64** — don't attempt to use blob URLs, as they don't persist across re-renders or serialize to localStorage.

## Common Tasks

### Add a new Gemini API call
1. Add a new exported `async function` in `services/geminiService.ts`.
2. Accept `apiKey: string` as the first parameter.
3. Initialize `const genAI = new GoogleGenAI({ apiKey })` inside the function.
4. Handle errors with a descriptive Russian error message thrown as a string or `Error`.

### Add a new script field
1. Add the field to the `StoryboardScript` interface in `types.ts`.
2. Update `ScriptEditorModal.tsx` to include a form input.
3. Update `ScriptManager.tsx` if the field affects display/selection logic.
4. Update `geminiService.ts` if the field should be included in Gemini prompts.

### Add a new storyboard frame field
1. Add the field to `FrameScript` in `types.ts` (and `GeneratedFrame` if it needs runtime state).
2. Update the `responseSchema` in `geminiService.ts` to include the field.
3. Update the prompt in `generateStoryboardFrames` to request the new field.
4. Update frame rendering in `StoryboardGenerator.tsx`.
