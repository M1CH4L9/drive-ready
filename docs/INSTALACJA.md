# Drive Ready na Androidzie

Polska aplikacja na Androida do nauki teorii na prawo jazdy kat. B. Działa offline od pierwszego uruchomienia. Wersja 0.2.0 zawiera [autorskie wyjaśnienia i zastrzeżenia do pytań](WYJASNIENIA.md).

## Jak uruchomić wersję testową

**Aktualizacja z 0.1.x** — zainstaluj lokalny APK 0.2.0 na poprzedniej wersji. Jeśli masz już pełną bazę, pomiń import. Odinstalowanie aplikacji usuwa dane.

**Pierwsza instalacja**. Poniższe pliki powstają po [kompilacji](#jak-odtworzyć-kompilację). Nie ma ich w publicznym repozytorium.

1. Skopiuj `dist/Drive-Ready-0.2.0-test.apk` na telefon z Androidem i otwórz plik. Jeśli Android poprosi o zgodę na instalację z tego źródła, zezwól dla używanego menedżera plików. Po instalacji możesz wyłączyć to uprawnienie.
2. Możesz zacząć od razu. APK zawiera treść i wyjaśnienia wszystkich 2135 pytań, a do 378 ma już komplet potrzebnych materiałów. Ten zestaw wystarcza do uruchomienia egzaminu próbnego.
3. Aby ćwiczyć wszystkie 2135 pytań, skopiuj cały folder `dist/B` do katalogu Pobrane na telefonie. Nie rozpakowuj 64 plików ZIP. Na czas kopiowania i importu przygotuj około 8,5 GB wolnego miejsca.
4. W Drive Ready wybierz **Baza → Wybierz folder B**. Wskaż podfolder B w Pobranych i potwierdź dostęp. Trzymaj aplikację na ekranie. Po przerwaniu importu wybierz ten sam folder, żeby dokończyć brakujące paczki.
5. Kiedy zobaczysz **2135 / 2135**, możesz usunąć skopiowany folder B z Pobranych na telefonie. Wewnętrzna kopia pozostanie w aplikacji. Odinstalowanie aplikacji lub wyczyszczenie jej danych usuwa również lokalne postępy.

Wersje testowe mają podpis testowy. Instalacja aktualizacji podpisanej tym samym kluczem zachowuje dane. Przejście na inny podpis przed publicznym wydaniem może wymagać osobnej migracji. Przed etapem 3 trzeba zapewnić przeniesienie postępów, jeśli klucz się zmieni.

## Codzienna nauka

- **Nauka** zawiera działy i wyszukiwarkę. Użyj strzałek lub przewijanej listy numerów. Zielony znacznik oznacza dobrą odpowiedź, czerwony pomyłkę. Przycisk ze strzałką w kółku pozwala spróbować ponownie. Dotknij „Pytanie … z …”, aby przejść do dowolnego pytania z listy. Zdjęcie można otworzyć na pełnym ekranie. Dotknięcie filmu uruchamia odtwarzanie, zatrzymuje je lub wznawia. Po zakończeniu dotknij filmu, żeby zobaczyć go jeszcze raz.
- **Wyjaśnienia** zobaczysz pod odpowiedziami po dokonaniu wyboru. Dotknij dolnego wiersza karty, by rozwinąć przepis, wytyczne, źródło lub temat. Bursztynowy trójkąt wskazuje, że klucz albo opis sytuacji wymaga komentarza. Podczas egzaminu wskazówki są ukryte aż do omówienia.
- **Egzamin próbny** losuje 32 pytania. Po zakończeniu dotknij odpowiedzi w podsumowaniu, żeby zobaczyć szczegóły. W powtórkach znajdziesz historię ostatnich 20 prób.
- **Błędy** zachowują poprzednią pomyłkę także po poprawieniu odpowiedzi. Filtr „Tylko do poprawy” pokazuje pytania, które ostatnio rozwiązano błędnie.
- **Zapisane** to niezależna lista. Użyj ikony zakładki w nagłówku pytania.
- **Motyw** zmienisz na ekranie Start ikoną słońca lub księżyca. W zakładce Baza możesz też wybrać ustawienie systemowe.
- **Baza** pokazuje, ile materiałów jest na urządzeniu. Wersja testowa 0.2.0 ma wyłączone pobieranie z GitHuba. Po publikacji materiałów docelowa aplikacja pozwoli wybrać **Baza → Pobierz pełną bazę** bez kopiowania folderu.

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

Wersja testowa zajmuje około 103 MB w pliku APK. Skopiowanie go razem z folderem B wymaga przesłania około 3,99 GB. Po usunięciu kopii instalacyjnych aplikacja z pełną bazą zajmuje około 4 GB plus dane systemowe i postępy. Rozmiary podajemy w jednostkach dziesiętnych.

W docelowym wariancie jedno polecenie pobierze pełną bazę do nauki offline. Pakiety można pobierać po kolei i wznowić pobieranie bez ponownego ściągania ukończonych paczek. Pozwala to też uniknąć przechowywania na telefonie drugiej kopii całego folderu B. [GitHub Releases ogranicza rozmiar pojedynczego pliku do mniej niż 2 GiB](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## Aktualizacje po publikacji

1. Polecenie `python tools/monitor.py --check` pobiera aktualny arkusz i odczytuje nagłówki archiwów. Nie publikuje plików.
2. W etapie 3 przed publikacją sprawdź [warunki ponownego użycia](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego), pochodzenie poszczególnych materiałów, podpis APK i migrację postępów.
3. W repozytorium docelowym ustaw zmienną Actions `ENABLE_BANK=true` i uruchom ręcznie przepływ [Baza pytań B](../.github/workflows/bank.yml). Wymaga uprawnienia do zapisu wydań. Tworzy publiczne wydanie `bank-v1` z danymi. Pełne przetworzenie pobiera oba archiwa. Potrzebne jest miejsce na około 9,54 GB wejścia i około 3,9 GB przekonwertowanych materiałów, z dodatkowym zapasem na narzędzia i pliki tymczasowe.
4. Przy budowie docelowego APK ustaw `EXPO_PUBLIC_BANK_URL` na `https://github.com/M1CH4L9/drive-ready/releases/download/bank-v1/bank.json`. Sprawdź anonimowe pobranie z telefonu i wdrożenie aktualizacji. Nie umieszczaj tokenu w aplikacji.
5. Harmonogram przewiduje codzienną kontrolę o 04:21 UTC. Jeśli źródła się nie zmieniły, odświeża się tylko czas kontroli. Nowe paczki trafiają do wydania przed indeksem. Aplikacja przy uruchomieniu pełnej bazy sprawdza aktualizacje i pobiera tylko pakiety z brakującymi lub zmienionymi plikami. Ręczne sprawdzenie jest dostępne w zakładce Baza.
6. Monitoruj błędy kontroli i liczbę plików w wydaniu. [GitHub może zawiesić harmonogram](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) po 60 dniach bez aktywności w publicznym repozytorium. Przed osiągnięciem [limitu plików wydania](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) usuń nieużywane wersje po zakończeniu migracji.
