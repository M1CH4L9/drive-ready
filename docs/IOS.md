# Drive Ready na iPhone’a

Wersja rozwojowa korzysta z tych samych pytań, wyjaśnień, ekranów i formatu kopii co Android. Aplikacja na iOS sprawdza aktualizacje bazy na GitHubie. Aktualizacje samej aplikacji wymagają dystrybucji Apple. Wydania Androida i pliki APK nie są oferowane w aplikacji na iOS.

## Zakres wersji rozwojowej

- Moduł Swift zapisuje materiały w lokalnym katalogu aplikacji, poza kopią iCloud. Sprawdza nazwy, rozmiary i SHA-256 przed udostępnieniem plików.
- Pobiera kolejne paczki w kolejności od najmniejszej. Podczas pobierania trzymaj aplikację otwartą. iOS może wstrzymać transfer w tle. Po ponownym otwarciu wybierz wznowienie, jeśli transfer został przerwany. Kompletne paczki pozostają na urządzeniu.
- Eksport i import postępów korzystają z systemowego okna Pliki. Kopia nie zawiera multimediów. Przywracanie zastępuje postępy po potwierdzeniu.
- Wymagane są testy na fizycznym iPhonie. W szczególności sprawdź zachowanie po blokadzie, zmianie sieci, odtwarzanie filmów, przywracanie kopii z Androida i dostępność pobranych pytań po ponownym uruchomieniu offline.

## Symulator

[Test kompilacji i uruchomienia](https://github.com/M1CH4L9/drive-ready/actions/runs/53038864002) potwierdził poprawność wszystkich 144 plików startowych dla 378 pytań. [Zrzut ekranu z symulatora](screens/ios-simulator.png). Test dotyczył wersji z commitu `01d941a`, przed ostatnią zmianą przywracania przewijania. Nie obejmował transferu pełnej bazy ani kopii postępów.

W repozytorium wybierz [iOS simulator](https://github.com/M1CH4L9/drive-ready/actions/workflows/ios.yml) i uruchom przepływ ręcznie. Zadanie kompiluje aplikację bez podpisu dystrybucyjnego i sprawdza rozpakowanie plików startowych. Zrzut z symulatora zapisuje w artefaktach. Skrypt `tools/local/starter.py` wymaga zgodności sum kontrolnych instalatora 1.0.1 i katalogu z chwili wydania. Po zmianie katalogu zweryfikuj nowy zestaw i dostosuj skrypt.

Lokalnie użyj Maca z Xcode, symulatorem iPhone’a, CocoaPods, Pythonem 3 i Node 22. Poniższe polecenia są przeznaczone dla świeżej kopii repozytorium. Skrypt nadpisuje lokalne pliki wynikowe bazy, więc pomiń go, jeśli przygotowano już własny zestaw z oryginalnych materiałów.

```sh
npm ci
python3 tools/local/starter.py
npx expo prebuild --platform ios
npm run ios
```

## Własny telefon i dystrybucja

W Xcode otwórz `ios/DriveReady.xcworkspace`, skonfiguruj zespół podpisujący w Signing & Capabilities i sprawdź dostępność identyfikatora aplikacji. Jeśli zmieniasz identyfikator, zaktualizuj także `ios.bundleIdentifier` w `app.json`. Profil bezpłatnego zespołu osobistego wygasa po 7 dniach. [Zasady Apple](https://developer.apple.com/help/account/basics/about-your-developer-account).

Do testów przez [TestFlight](https://developer.apple.com/testflight/) potrzebujesz członkostwa w [Apple Developer Program](https://developer.apple.com/programs/whats-included/), wpisu aplikacji w App Store Connect i podpisanej kompilacji dla urządzeń. Podnoś `ios.buildNumber` przy każdym kolejnym przesłaniu. Nie umieszczaj kluczy ani profili w repozytorium.
