# Drive Ready na Androidzie

Polska aplikacja na Androida do nauki teorii na prawo jazdy kat. B. Działa offline od pierwszego uruchomienia. Wersja 0.3.1 zawiera [autorskie wyjaśnienia i zastrzeżenia do pytań](WYJASNIENIA.md).

## Jak uruchomić wersję testową

Zainstaluj `dist/Drive-Ready-0.3.1-test.apk` na poprzedniej wersji testowej. Pozostaw aplikację i jej dane na telefonie. Jeżeli pełna baza była już pobrana, po aktualizacji nadal jest dostępna. Pierwsza instalacja zawiera teksty i objaśnienia wszystkich 2135 pytań. Od razu można ćwiczyć 378 z kompletem multimediów, w tym uruchomić egzamin próbny.

**Stan przed publikacją.** Transfer wymaga wydania `bank-v1` na GitHubie. Do czasu publikacji nowa instalacja korzysta z zestawu startowego. Testy pobierania przeprowadzono na oddzielnej instalacji z lokalną kopią danych.

## Pobieranie po publikacji

1. Na pierwszym ekranie wybierz **Pobierz pełną bazę**. Domyślnie wymagane jest połączenie bez limitu danych. Wyłączenie opcji Wi-Fi pozwala pobierać również przez sieć komórkową.
2. Możesz się uczyć lub przełączyć na inną aplikację. Android obsługuje transfer w tle. W zakładce **Baza** sprawdzisz postęp i wstrzymasz pobieranie. Po przerwaniu wybierz **Wznów pobieranie**. Aplikacja pomija gotowe paczki, niedokończoną może pobrać ponownie.
3. Po sprawdzeniu plików i wyjściu z bieżącej sesji zobaczysz **2135 / 2135**. Pełny zestaw działa bez internetu.
4. Aktualizacje danych pobierają się po wykryciu zmian. Nowa wersja aplikacji ma osobny przycisk **Aktualizuj aplikację**. Android może poprosić o zgodę na instalowanie z tego źródła. Wróć do Drive Ready i potwierdź instalację. Przy zmianie klucza z testowego na produkcyjny użyj kopii postępów przed migracją. Nie usuwaj starej aplikacji bez sprawdzenia kopii.

## Codzienna nauka

- **Nauka** zawiera działy i wyszukiwarkę. Użyj strzałek lub przewijanej listy numerów. Zielony znacznik oznacza dobrą odpowiedź, czerwony pomyłkę. Przycisk ze strzałką w kółku pozwala spróbować ponownie. Dotknij „Pytanie … z …”, aby przejść do dowolnego pytania z listy. Zdjęcie można otworzyć na pełnym ekranie. Dotknięcie filmu uruchamia odtwarzanie, zatrzymuje je lub wznawia. Po zakończeniu dotknij filmu, żeby zobaczyć go jeszcze raz.
- **Wyjaśnienia** zobaczysz pod odpowiedziami po dokonaniu wyboru. Dotknij dolnego wiersza karty, by rozwinąć przepis, wytyczne, źródło lub temat. Bursztynowy trójkąt wskazuje, że klucz albo opis sytuacji wymaga komentarza. Podczas egzaminu wskazówki są ukryte aż do omówienia.
- **Egzamin próbny** losuje 32 pytania. Po zakończeniu dotknij odpowiedzi w podsumowaniu, żeby zobaczyć szczegóły. W powtórkach znajdziesz historię ostatnich 20 prób.
- **Błędy** zachowują poprzednią pomyłkę także po poprawieniu odpowiedzi. Filtr „Tylko do poprawy” pokazuje pytania, które ostatnio rozwiązano błędnie.
- **Zapisane** to niezależna lista. Użyj ikony zakładki w nagłówku pytania.
- **Motyw** zmienisz na ekranie Start ikoną słońca lub księżyca. W zakładce Baza możesz też wybrać ustawienie systemowe.
- **Baza → Kopia postępów** zapisuje lokalny plik JSON z zakładkami, ostatnimi odpowiedziami i błędami, miejscem nauki i maksymalnie 20 egzaminami. Przywracanie wymaga potwierdzenia i zastępuje postępy. Odpowiedzi są dopasowywane do wersji pytania, zakładki do numerów. Niezgodne wpisy oraz niekompletne egzaminy zostaną pominięte. Multimedia pobierz osobno w aplikacji.
- **Zgłoś błąd na GitHubie** otwiera szkic z numerem i wersją pytania. Wysłanie wymaga konta. Treść zgłoszenia będzie publiczna.

[Zrzuty ekranu](screens) · [Raport testów i ograniczenia](TESTY.md) · [Oficjalny katalog i zasady punktacji](https://www.gov.pl/web/infrastruktura/prawo-jazdy)

## Jak odtworzyć kompilację

Stos technologiczny obejmuje Expo SDK 54, React Native, TypeScript, SQLite i lokalny moduł Androida w Kotlinie do importu paczek. Aplikacja używa własnego modułu natywnego i wymaga kompilacji Androida. Expo Go nie zawiera tego modułu.

Na Windows użyto Node 24, Pythona 3.12, JDK 17, Android SDK 36, NDK 27.1.12297006 i CMake 3.22.1. Skonfiguruj `JAVA_HOME` i `ANDROID_HOME`. W katalogu głównym umieść arkusz XLSX i dwa archiwa ZIP ze strony ministerstwa. Do poniższych poleceń użyj wybranego środowiska wirtualnego Pythona.

```powershell
npm.cmd ci
python -m pip install -r tools/requirements.txt
python tools/materials.py
python tools/package_data.py --starter
python tools/verify.py
./tools/build-test.ps1
```

Skrypt importu wybiera kategorię B z arkusza „katalog”. Oryginały pozostają bez zmian. Pliki pośrednie znajdują się w `build/`, wynikowe w `dist/B/`. Skrypt dopasowuje objaśnienia z `tools/explanations.json` po polu `revision`. [Opis danych i kontroli](WYJASNIENIA.md). Zmiana treści, klucza lub materiału zmienia identyfikator wersji. Przepis zmieniony niezależnie od pytania wymaga oddzielnej kontroli.

## Dlaczego 3,89 GB

W katalogu 072026 wszystkie 2135 pytań kategorii B pozostało w bazie. Dołączone materiały odwoływały się do 921 nazw filmów i 780 nazw zdjęć. Powtarzające się pliki o tej samej zawartości wystarczy przechowywać raz. Po połączeniu duplikatów jest 1670 plików. Filmy WMV są kodowane do MP4 (H.264, CRF 20), a zdjęcia do JPEG (jakość 95). To kompresja stratna. Oryginały pozostają dostępne do porównania w lokalnych archiwach źródłowych.

Wersja testowa zajmuje około 103 MB w pliku APK. Łącznie z pobraniem pełnej bazy to około 3,99 GB. Po usunięciu kopii instalacyjnych aplikacja z pełną bazą zajmuje około 4 GB plus dane systemowe i postępy. Rozmiary podajemy w jednostkach dziesiętnych.

Jeden przycisk pobiera pełną bazę do nauki offline. Pakiety można pobierać po kolei i wznowić pobieranie bez ponownego ściągania ukończonych paczek. Pozwala to też uniknąć przechowywania na telefonie drugiej kopii całego folderu B. [GitHub Releases ogranicza rozmiar pojedynczego pliku do mniej niż 2 GiB](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## Aktualizacje po publikacji

1. Polecenie `python tools/monitor.py --check` pobiera aktualny arkusz i odczytuje nagłówki archiwów. Nie publikuje plików.
2. W etapie 3 przed publikacją sprawdź [warunki ponownego użycia](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego), pochodzenie poszczególnych materiałów, podpis APK i migrację postępów.
3. W repozytorium docelowym ustaw zmienną Actions `ENABLE_BANK=true` i uruchom ręcznie przepływ [Baza pytań B](../.github/workflows/bank.yml). Wymaga uprawnienia do zapisu wydań. Tworzy publiczne wydanie `bank-v1` z danymi. Pełne przetworzenie pobiera oba archiwa. Potrzebne jest miejsce na około 9,54 GB wejścia i około 3,9 GB przekonwertowanych materiałów, z dodatkowym zapasem na narzędzia i pliki tymczasowe.
4. Aplikacja korzysta z publicznych zasobów repozytorium `M1CH4L9/drive-ready`. Pobiera mały `info.json`, porównuje znacznik katalogu i sprawdza SHA-256 pobranego `bank.json`. Każdy materiał ma nazwę odpowiadającą jego sumie SHA-256. Po publikacji sprawdź anonimowe pobranie z telefonu.
5. Harmonogram przewiduje codzienną kontrolę o 04:21 UTC. Jeśli źródła się nie zmieniły, odświeża się tylko czas kontroli. Nowe paczki trafiają do wydania przed indeksem. Aplikacja przy uruchomieniu pełnej bazy sprawdza aktualizacje i pobiera tylko pakiety z brakującymi lub zmienionymi plikami. Ręczne sprawdzenie jest dostępne w zakładce Baza.
6. Monitoruj błędy kontroli i liczbę plików w wydaniu. [GitHub może zawiesić harmonogram](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) po 60 dniach bez aktywności w publicznym repozytorium. Przed osiągnięciem [limitu plików wydania](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) usuń nieużywane wersje po zakończeniu migracji.

## Wydanie aplikacji

Po przygotowaniu APK podpisanego stałym kluczem wydawniczym uruchom `tools/prepare-release.ps1 -Apk <ścieżka> -CertificateSha256 <odcisk>`. Skrypt weryfikuje certyfikat, pakiet, wersję i kod kompilacji, po czym tworzy lokalnie `dist/vX.Y.Z/Drive-Ready.apk` i `update.json`. Nie publikuje plików. Zwiększaj versionCode przy każdej wersji. Nie publikuj APK z build-test.ps1.

Do wydania oznaczonego `vX.Y.Z` dodaj oba pliki i ustaw je jako najnowsze wydanie aplikacji. Wydanie z multimediami pozostaje oddzielne. Telefon sprawdza `releases/latest/download/update.json` i pobiera APK z konkretnego tagu. Weryfikuje rozmiar, skrót, nazwę pakietu, wersję i zgodność podpisu, zanim otworzy instalator. Do sprawdzania aktualizacji nie potrzeba tokenu ani konta użytkownika.
