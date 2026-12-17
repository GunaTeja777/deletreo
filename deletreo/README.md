# deletreo

> **Beta / Concept** — `deletreo` is currently under active development. Features, UI, and AI prompts are evolving rapidly, and **your ideas and contributions are welcome!**

A warm, editorial React Native spelling coach and AI chat practice app built with **Expo SDK 58** and the **Gemini REST API**.

---

## Features

- **Word Check (Home)**
  - Type any misspelled or phone-typed word to get the most likely English spelling.
  - Interactive animated **syllable breakdown** (`pro · cras · ti · na · tion`), plain-English **meaning**, **example sentence**, and a **memory tip**.
  - One-tap **Listen** (`expo-speech`) and **Copy** (`expo-clipboard`), plus a **Correct spelling** badge when your word is already right.
- **Practice Chat (Messages)**
  - Instagram DM-style chat where you can practice everyday English with 5 distinct AI personas (**Neymar**, **Sam**, **Sundar Pichai**, **Bhargavi**, and **Speed**).
  - Each persona replies in character and gently surfaces a short inline spelling/grammar tip when you slip up.
  - Conversations are saved locally on your device.
- **Saved History & My Words**
  - Automatically saves up to **200** checked words locally in `AsyncStorage`.
  - Searchable list with **All / My Words** filter, star toggle, swipe-to-delete, full detail modal, and **Clear all** confirmation.
- **Privacy-First Profile**
  - Your Gemini API key is stored **only on your device** using `expo-secure-store` (`gemini_api_key`) and sent exclusively via the `x-goog-api-key` header.
  - Switch between `gemini-3.5-flash-lite` (default) and `gemini-3.7-flash`, and verify your setup anytime with **Test key**.

---

## Getting Started

### Prerequisites
- **Node.js** `22.13` or higher (built & tested on `v24.18.1`)
- **Expo Go** installed on iOS or Android (recommended so `expo-secure-store`, `expo-haptics`, and `expo-speech` run natively)
- A free Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### Run Locally
```bash
cd deletreo
npx expo install
npx expo start
```

1. Scan the QR code in the terminal using **Expo Go** (Android) or the **Camera** app (iPhone).
2. If your PC and phone are on different networks, run:
   ```bash
   npx expo start --tunnel
   ```
3. Open the **Profile** tab inside the app, paste your Gemini API key, tap **Save**, and tap **Test key**.

---

## Verification & Android Build

### Type Check & Project Health
```bash
npx tsc --noEmit
npx expo-doctor
```

### Build Android APK (EAS Preview)
```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

---

## Project Structure

```text
deletreo/
├── app.json                  # Expo config, app icon, and splash screen
├── eas.json                  # EAS build profiles (preview APK)
├── assets/images/            # App icon, splash, and persona avatars
└── src/
    ├── theme.ts              # Centralized parchment, espresso & quill-brown tokens
    ├── components/           # Reusable UI (Button, Card, SyllableChips, ChatOrbIcon, ScreenHeader)
    ├── services/
    │   ├── gemini.ts         # Plain-fetch Gemini REST client (checkWord, chatWithPersona, test)
    │   ├── history.ts        # AsyncStorage word history (max 200 items)
    │   ├── chat.ts           # Chat personas & local conversation persistence
    │   └── settings.ts       # SecureStore API key & AsyncStorage model preference
    └── app/
        ├── _layout.tsx       # Root stack & font loading (Inter + Anton)
        ├── chat/[personaId].tsx
        └── (tabs)/
            ├── _layout.tsx   # Floating frosted-glass bottom navigation bar
            ├── index.tsx     # Home word checker
            ├── chat.tsx      # Messages inbox
            ├── history.tsx   # Saved words & My Words
            └── profile.tsx   # API key, model picker & connection test
```

---

## Tech Stack & Exact Versions

| Package | Version |
| --- | --- |
| Node.js | `v24.18.1` |
| `expo` | `~58.1.3` |
| `react-native` | `0.88.2` |
| `react` | `19.3.0` |
| `typescript` | `~6.0.3` |
| `expo-router` | `~58.1.0` |
| `expo-secure-store` | `~58.0.4` |
| `expo-clipboard` | `~58.0.4` |
| `expo-speech` | `~58.0.4` |
| `expo-haptics` | `~58.0.8` |
| `expo-font` | `~58.0.12` |
| `expo-glass-effect` | `~58.0.6` |
| `@expo-google-fonts/inter` | `^0.4.3` |
| `@expo-google-fonts/anton` | `^0.4.2` |
| `@react-native-async-storage/async-storage` | `2.2.0` |
| `react-native-reanimated` | `4.7.1` |
| `react-native-gesture-handler` | `~3.3.0` |
| `react-native-safe-area-context` | `~5.11.1` |
| `react-native-screens` | `~4.31.0` |
| `@expo/vector-icons` | `^15.0.2` |

---

## Contributing & Ideas

Since **deletreo** is in **beta / concept stage**, feedback and fresh ideas make a huge difference!

Ways you can contribute:
- **Share an idea:** Suggest new learning modes, streak challenges, voice practice, or new chat personas by opening an **Issue** or **Discussion**.
- **Report a bug:** Share screenshots, device info, and steps to reproduce anything that feels off.
- **Submit a PR:**
  1. Fork the repository and create a branch (`git checkout -b feat/your-idea`).
  2. Keep all colors and spacing inside `src/theme.ts`.
  3. Run `npx tsc --noEmit` and `npx expo-doctor` before opening a pull request.
