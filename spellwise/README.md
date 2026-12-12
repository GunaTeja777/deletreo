# SpellWise

A clean, light blue and white React Native spelling helper built with Expo SDK 58 and the Gemini REST API.

## Features

- **Home:** Type any misspelled or phone-typed word to get the corrected spelling, animated syllable breakdown (`pro · cras · ti · na · tion`), meaning, example sentence, memory tip, **Copy**, **Speak**, and a green **Correct spelling** badge when it is already right.
- **History:** Saves up to 200 checked words locally in `AsyncStorage` with search, **All / My Words** segmented filter, star toggle, swipe or tap to delete, full detail modal, and **Clear all** confirmation.
- **Profile:** Stores your Gemini API key securely on-device using `expo-secure-store` (`gemini_api_key`), lets you pick between `gemini-3.5-flash-lite` (default) and `gemini-3.7-flash`, and includes a live **Test key** button.

## Setup

### Requirements
- Node.js `22.13` or higher (tested with `v24.18.1`)
- Expo Go on iOS or Android (recommended because `expo-secure-store` requires a native device build)
- A free Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### Run locally
```bash
cd spellwise
npx expo install
npx expo start
```

Open the QR code in Expo Go, go to the **Profile** tab, paste your Gemini API key, tap **Save**, and press **Test key**.

### Checks
```bash
npx tsc --noEmit
npx expo-doctor
```

### Build Android APK (EAS)
```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

## Exact Versions Used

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
| `@expo-google-fonts/inter` | `^0.4.3` |
| `@react-native-async-storage/async-storage` | `2.2.0` |
| `react-native-reanimated` | `4.7.1` |
| `react-native-gesture-handler` | `~3.3.0` |
| `react-native-safe-area-context` | `~5.11.1` |
| `react-native-screens` | `~4.31.0` |
| `@expo/vector-icons` | `^15.0.2` |
