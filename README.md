# PAGEORIA 📚

**Where Every Book Opens a New World**

PAGEORIA is a personal digital bookshelf and reading application built with **React Native, Expo, and JavaScript**. It helps readers organize books, open supported reading files, save favourite quotes, write reviews, and keep a personal reading journal.

The project supports **Android (Expo Go)** and **Web**. It uses **SQLite** for local data storage and does not require a separate backend server or API key for basic use.

## Features

- **Home:** View your personal bookshelf overview and quickly access books.
- **Bookshelf:** Add, edit, search, organize, and delete books; mark favourite books.
- **Book details:** Store book information, a cover image, and an attached book file.
- **PDF reading:** Open and read PDFs. The web and Android versions use different reader implementations.
- **Quotes and reviews:** Save memorable lines and write personal book reviews in a dedicated section.
- **Reading journal:** Save personal thoughts and reading experiences.
- **Wishlist:** Keep a list of books you want to read later.
- **Profile:** Edit your profile, including your profile photo.
- **Languages:** English, Tamil (தமிழ்), and Sinhala (සිංහල) interface options.
- **Themes:** Customize the app appearance.
- **Local storage:** Store book information locally using SQLite.

> **Note:** The app does not include reading challenges, reading goals, reading sessions, or reading statistics as active features. Some older filenames remain in the source code.

## Technologies Used

| Technology            | Purpose                           |
| --------------------- | --------------------------------- |
| React Native          | Mobile application UI             |
| Expo SDK 58           | Development and running the app   |
| JavaScript            | Application logic                 |
| React Navigation      | Screens and bottom-tab navigation |
| Expo SQLite           | Local database                    |
| Expo Document Picker  | Select book files                 |
| Expo File System      | Manage local files                |
| Expo Image Picker     | Select cover and profile images   |
| PDF.js (`pdfjs-dist`) | PDF support on the web            |
| React Native WebView  | Mobile reader interface           |
| AsyncStorage          | Save app preferences              |
| Expo Google Fonts     | App typography                    |

## Requirements

Install the following before starting:

1. **Node.js and npm** — download an appropriate Node.js version from https://nodejs.org/.
2. **Visual Studio Code** (recommended) — https://code.visualstudio.com/.
3. **Git** (when cloning the repository) — https://git-scm.com/.
4. **Expo Go** on an Android phone (for mobile testing), or a supported Android emulator.
5. **Chrome or Edge** (for web testing).

Check that Node.js, npm, and Git are installed:

```bash
node -v
npm -v
git --version
```

## Installation and Setup

### Step 1: Download the project

Clone the GitHub repository:

```bash
git clone https://github.com/Jathursha08/PAGEORIA_PROJECT.git
cd PAGEORIA_PROJECT
```

Or download the repository as a ZIP file from GitHub, extract it, and open the extracted project folder in VS Code.

### Step 2: Install all dependencies

From the folder containing `package.json`, run:

```bash
npm install
```

This installs the dependencies defined in `package.json`. You **do not** need to install React Native, Expo, SQLite, navigation packages, or the PDF packages one by one.

If you want to install exactly what is recorded in `package-lock.json` on a clean checkout, you can use `npm ci` instead of `npm install`.

### Step 3: Check Expo package versions

```bash
npx expo install --check
```

If Expo shows version incompatibilities, run:

```bash
npx expo install --fix
```

### Step 4: Run on the web

```bash
npx expo start --web
```

Expo starts a development server and opens the web version in your browser. If it does not open automatically, use the local URL displayed in the terminal.

### Step 5: Run on Android with Expo Go

```bash
npx expo start --go
```

1. Install **Expo Go** on your phone.
2. Connect the computer and phone to the same Wi-Fi network.
3. Scan the QR code shown in the terminal using Expo Go.
4. The project should load on your phone if your Expo Go version supports this project's SDK.

If the connection fails, try:

```bash
npx expo start --tunnel
```

> **Important:** PDF file picking and rendering can behave differently between Android and Web. Test them on your actual device and browser.

### Step 6: Stop the development server

Press **Ctrl + C** in the terminal.

## Available Commands

| Command                    | Description                                               |
| -------------------------- | --------------------------------------------------------- |
| `npm install`              | Install dependencies                                      |
| `npm start`                | Start Expo development server                             |
| `npm run web`              | Start web version                                         |
| `npm run android`          | Start Android development flow                            |
| `npm run ios`              | Start iOS development flow (requires appropriate tooling) |
| `npx expo start --go`      | Start in Expo Go mode                                     |
| `npx expo start --clear`   | Clear Metro cache and restart                             |
| `npx expo install --check` | Check dependency compatibility                            |
| `npx expo install --fix`   | Fix recommended Expo dependency versions                  |

## Main Dependencies

These libraries are already listed in `package.json` and installed by `npm install`:

```text
expo
react
react-native
react-native-web
react-dom
@react-navigation/native
@react-navigation/bottom-tabs
@react-navigation/native-stack
@react-native-async-storage/async-storage
expo-sqlite
expo-document-picker
expo-file-system
expo-image-picker
expo-image-manipulator
expo-clipboard
expo-sharing
expo-font
expo-status-bar
@expo/vector-icons
@expo-google-fonts/playfair-display
@expo-google-fonts/plus-jakarta-sans
pdfjs-dist
pdf-lib
react-native-webview
react-native-safe-area-context
react-native-screens
@expo/metro-runtime
```

For the exact versions, see **`package.json`** and **`package-lock.json`**.

## Project Structure

```text
PAGEORIA_PROJECT/
├── App.js                  # Main application entry
├── index.js                # Expo registration
├── app.json                # Expo application configuration
├── package.json            # Dependencies and scripts
├── package-lock.json       # Locked dependency versions
├── metro.config.js         # Metro configuration (including web support)
├── assets/                 # App icons and images
├── public/                 # Web PDF worker asset
└── src/
    ├── components/         # Reusable interface components
    ├── constants/          # Themes and app options
    ├── context/            # Settings and toast contexts
    ├── database/           # SQLite schema and data services
    ├── i18n/               # Tamil and Sinhala translations
    ├── navigation/         # Screen and tab navigation
    ├── reader/             # PDF and text readers
    ├── screens/            # App screens
    └── utils/              # File handling and helpers
```

## How to Use PAGEORIA

1. Open the application and go to **Bookshelf**.
2. Add a book with its title, author, and other details.
3. Optionally add a cover and attach a supported book file.
4. Open a book to read it (reader behavior depends on file type and platform).
5. Save your favourite lines in **Quotes**.
6. Write a **Review** or save a personal thought in **Journal**.
7. Use **Wishlist** for books you would like to read.
8. Change the language and theme in **Settings**.

## Troubleshooting

**`npm` is not recognized**

Install Node.js, reopen your terminal, and check `node -v` and `npm -v`.

**Expo package version mismatch**

```bash
npx expo install --check
npx expo install --fix
```

**Metro bundler error or old cache**

```bash
npx expo start --clear
```

**QR code does not connect to phone**

Check that both devices use the same network. Try `npx expo start --tunnel` if needed.

**PDF opens on web but not Android (or vice versa)**

Check file permissions, the selected file type, and the platform-specific reader. Expo Go and browser file handling are not identical.

## Notes

- The project has **no separate backend installation** for normal use.
- **No `.env` file or API key is required** by the provided source.
- User data is stored locally. Data stored in one browser or device is **not automatically synchronized** with another.
- Do not commit the `node_modules/` or `.expo/` folders to GitHub.

## Developer

**PAGEORIA Project**  
GitHub: https://github.com/Jathursha08/PAGEORIA_PROJECT
