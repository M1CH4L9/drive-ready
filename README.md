<p align="center"><img src="assets/icon.png" width="88" alt="Drive Ready app icon"></p>

# Drive Ready

Study for the Polish category B driving theory test on Android. Pick a topic, revisit mistakes, or sit a timed mock exam. Questions, photos, videos and progress stay on your phone. No ads or account required.

[Instrukcja po polsku](docs/INSTALACJA.md) · [Test results and known limitations](docs/TESTY.md)

## Android preview

Version **0.1.2** is a local test build. The public repository contains the app and the tools for preparing the question bank. Public APK and media downloads are still pending. The app interface is in Polish.

## What you can do

- **Study by topic.** Choose from 30 topics, from warning signs to first aid. See how many questions you have tried and how often your latest answers were correct.
- **Move at your pace.** Use the arrows, jump to a number or search by question text. Checkmarks and crosses show which questions to revisit. Zoom in on photos and tap to play, pause and replay videos in study mode.
- **Take a mock exam.** Answer 32 questions in 25 minutes. Aim for 68 out of 74 points and review each answer after finishing.
- **Review mistakes.** Practise just the questions you missed in one topic, check your previous answer or save a question for later.
- **Choose a theme.** Use dark mode, switch to light or follow Android. Transitions respect the system setting for reduced motion.

## A look inside

<table>
  <tr>
    <td align="center"><img src="docs/screens/home-dark.png" width="210" alt="Progress and shortcuts in dark mode"><br>Home</td>
    <td align="center"><img src="docs/screens/topics-dark.png" width="210" alt="Road signs and progress by topic"><br>Topics</td>
    <td align="center"><img src="docs/screens/study-dark.png" width="210" alt="Study question with numbered navigation and answer feedback"><br>Practice</td>
    <td align="center"><img src="docs/screens/home-light.png" width="210" alt="Home screen in light mode"><br>Light mode</td>
  </tr>
</table>

## Offline data

The test APK includes 378 questions. The full category B set from catalogue 072026 contains 2,135 questions including the starter set. The current build imports 64 media packs from a local folder (3.89 GB). The planned public build will download them in the app and check for changes on startup. Verified answer explanations are in development.

Question source and scoring information come from the [Polish Ministry of Infrastructure](https://www.gov.pl/web/infrastruktura/prawo-jazdy). Topic icons are original illustrations based on [Polish traffic signs](https://eli.gov.pl/api/acts/DU/2019/2310/text.pdf#page=41). Drive Ready is an independent study aid.

## Build from source

The app uses React Native, Expo SDK 54, TypeScript, SQLite and a Kotlin module for media import. It requires an Android build. Follow the [Windows build instructions](docs/INSTALACJA.md#jak-odtworzyć-kompilację) to prepare the official spreadsheet and archives, generate the local question bank and build the APK.

Once the bank is ready, run `npm run typecheck` and `npm test` to check the app logic.
