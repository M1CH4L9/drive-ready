<p align="center"><img src="assets/icon.png" width="88" alt="Drive Ready app icon"></p>

# Drive Ready

Study for the Polish category B driving theory test on Android. Pick a topic, revisit mistakes, or sit a timed mock exam. Study offline as a guest or use an optional account to sync with [Drive Ready Web](https://drive-ready-web.vercel.app/). No ads or account required.

[Instrukcja po polsku](docs/INSTALACJA.md) · [Test results and known limitations](docs/TESTY.md)

## Download for Android

**[Download Drive Ready APK](https://github.com/M1CH4L9/drive-ready/releases/latest/download/Drive-Ready.apk)** · [Release notes](https://github.com/M1CH4L9/drive-ready/releases/latest)

Android 7.0 or later · Polish and English · About 104 MB

The [iPhone development build](docs/IOS.md) runs in the iOS simulator. A signed version for iPhone is not available yet.

If you used a 0.3.x test build, save a progress backup before switching. The public edition installs alongside the test app. [Migration guide in Polish](docs/INSTALACJA.md#przejście-z-testowej-wersji-03x).

## What you can do

- **Study by topic.** Choose from 30 topics, from warning signs to first aid. See how many questions you have tried and how often your latest answers were correct.
- **Move at your pace.** Use the arrows, jump to a number or search by question text. Checkmarks and crosses show which questions to revisit. Zoom in on photos and tap to play, pause and replay videos in study mode.
- **See why.** Read an offline explanation after answering or during exam review. Expand the source and look for amber warnings on questions that need context.
- **Take a mock exam.** Answer 32 questions in 25 minutes. Aim for 68 out of 74 points and review each answer after finishing.
- **Review mistakes.** Practise just the questions you missed in one topic, check your previous answer or save a question for later.
- **Choose a theme.** Choose Dark, Light, Cute or follow Android. Transitions respect the system setting for reduced motion.
- **Personalise practice (1.2.0).** Enable video autoplay, answer sounds, vibration or auto-advance in the Bank tab. Mock exam timing and controls stay the same.
- **Set a study reminder (1.2.0).** Pick weekdays and a local time. Reminders are optional and work offline. Android power management may delay them.
- **Sync across devices.** Open Ustawienia → Moje konto. Sign in with your email and password. If you previously used email codes, select the password setup option and verify your address by email. Choose whether to merge guest progress. Guest history stays separate when you sign out. Preferences sync by default, with independent timestamps for each setting. Notification permissions, offline files and Wi-Fi restrictions stay local. Vercel and Neon process email, session and study data for signed-in users. The app keeps the session credential in SecureStore. Delete cloud data from the same account panel.
- **Keep your progress.** Export a local backup of your bookmarks, latest answers, mistakes and recent exams.
- **Update in the app.** The app checks GitHub Releases and verifies the APK before handing it to the Android installer.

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

Start with 378 questions. Tap **Pobierz pełną bazę** to download the photos and videos for all 2,135 questions in the launch catalogue. The 64 packs total 3.89 GB. Android downloads up to three packs at a time. More questions become available as their media passes verification. A study session or exam already in progress keeps its original questions. You can pause and resume, and later checks download only packs with missing or changed files.

The app checks the [published bank](https://github.com/M1CH4L9/drive-ready/releases/tag/bank-v1) for updates. At launch, GitHub Actions could not reach the Ministry website. The daily job remains enabled, but new Ministry changes may take time to appear. Maintainers can [check and refresh the bank locally](docs/INSTALACJA.md#aktualizacje-po-publikacji).

Related questions can share the same reasoning. The explanations have not had an independent instructor or medical review. See [coverage, sources and caveats](docs/WYJASNIENIA.md) in Polish.

Question source and scoring information come from the [Polish Ministry of Infrastructure](https://www.gov.pl/web/infrastruktura/prawo-jazdy). The ministry's question bank is reused under its [reuse terms](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego) ([CC BY 3.0 PL](https://creativecommons.org/licenses/by/3.0/pl/)). The app selects Polish category B items, converts the data and media to JSON, MP4 and JPEG, and adds topic labels and explanations. Topic icons are original illustrations based on [Polish traffic signs](https://eli.gov.pl/api/acts/DU/2019/2310/text.pdf#page=41). Drive Ready is an independent study aid.

## Build from source

The app uses React Native, Expo SDK 54, TypeScript, SQLite and native media modules in Kotlin and Swift. Follow the [Windows build instructions](docs/INSTALACJA.md#jak-odtworzyć-kompilację) to prepare the official spreadsheet and archives, generate the local question bank and build the APK.

Once the bank is ready, run `npm run typecheck` and `npm test` to check the app logic.
