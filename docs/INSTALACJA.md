# Drive Ready na Androidzie

**[Pobierz instalator Android](https://github.com/M1CH4L9/drive-ready/releases/latest/download/Drive-Ready.apk)** · [Co nowego](https://github.com/M1CH4L9/drive-ready/releases/latest) · [Źródła i ograniczenia objaśnień](WYJASNIENIA.md)

Wersja 1.0.0 działa od Androida 7.0. Pobierz plik APK i otwórz go na telefonie. Android może poprosić o zgodę na instalowanie z tego źródła. Nie potrzebujesz konta ani Sklepu Play. Dołączony zestaw 378 pytań działa od razu bez internetu.

## Ustawienia nauki i przypomnień

Od wersji 1.2.1 aplikacja domyślnie używa motywu systemowego i zachowuje wcześniejszy wybór. W zakładce **Baza** wybierzesz język i motyw, w tym ciemny Cute z różowymi akcentami. Po włączeniu dźwięków lub wibracji możesz wybrać jeden z czterech wariantów i sprawdzić reakcję na dobrą oraz błędną odpowiedź bez zapisywania wyniku. W **Ustawieniach nauki** możesz włączyć dźwięki, wibracje, automatyczne odtwarzanie filmów i przechodzenie dalej po 1,6 s. Dotknij ekranu po odpowiedzi, żeby zostać przy pytaniu. Domyślnie przechodzenie zatrzymuje się przy błędzie. Przy pytaniu z zastrzeżeniem i na końcu sesji zawsze czeka na Ciebie. Egzamin próbny zachowuje własne zasady.

W **Przypomnieniach o nauce** włącz powiadomienia i udziel zgody, jeśli Android o nią poprosi. Dotknij godziny i wybierz dni tygodnia. Powiadomienia działają offline według czasu lokalnego. Android może je opóźniać. Wyłączysz je tym samym przełącznikiem. Niżej w zakładce Baza znajdziesz politykę prywatności i źródło materiałów.

## Przejście z testowej wersji 0.3.x

Wersja publiczna ma nowy podpis i identyfikator `pl.driveready.mobile`. Możesz mieć przez chwilę dwie ikony Drive Ready. W zakładce Baza na dole ekranu nowej aplikacji znajdziesz numer wersji.

1. W testowej aplikacji wybierz **Baza → Zapisz kopię**. Zapisz plik w Pobranych.
2. Zainstaluj wersję publiczną. Otwórz ją z instalatora i wybierz **Baza → Przywróć z pliku**. Potwierdź przywrócenie, zanim zaczniesz nową naukę.
3. Pobierz pełną bazę w nowej aplikacji. Kopia postępów nie obejmuje zdjęć i filmów. Postępy dotyczące pytań spoza zestawu startowego zobaczysz po pobraniu materiałów.
4. Sprawdź wyniki i zakładki. Dopiero wtedy możesz odinstalować wersję testową `pl.driveready.app`. Kolejne publiczne aktualizacje będą instalowane na poprzedniej wersji.

## Pełna baza offline

1. Na pierwszym ekranie wybierz **Pobierz pełną bazę**. Domyślnie wymagane jest połączenie bez limitu danych. Wyłączenie opcji Wi-Fi pozwala pobierać również przez sieć komórkową.
2. Od wersji 1.0.1 aplikacja pobiera do trzech paczek naraz. Co kilka sekund uzupełnia pulę pytań o materiały, które przeszły kontrolę. Trwająca sesja zachowuje swój zestaw do wyjścia. Procent oznacza udział pobranych bajtów w bieżącym transferze. Po wznowieniu liczony jest od pozostałych paczek.
   Android obsługuje transfer w tle. W zakładce **Baza** sprawdzisz postęp i wstrzymasz pobieranie. Po przerwaniu wybierz **Wznów pobieranie**. Aplikacja pomija gotowe paczki, niedokończone może pobrać ponownie.
3. Po sprawdzeniu plików i wyjściu z bieżącej sesji zobaczysz **2135 / 2135**. Pełny zestaw działa bez internetu.
4. Aktualizacje danych pobierają się po wykryciu zmian. Nowa wersja aplikacji ma osobny przycisk **Aktualizuj aplikację**. Android może poprosić o zgodę na instalowanie z tego źródła. Wróć do Drive Ready i potwierdź instalację.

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

Wydanie 1.0.0 zajmuje około 103 MB w pliku APK. Łącznie z pobraniem pełnej bazy to około 3,99 GB. Po usunięciu kopii instalacyjnych aplikacja z pełną bazą zajmuje około 4 GB plus dane systemowe i postępy. Rozmiary podajemy w jednostkach dziesiętnych.

Jeden przycisk pobiera pełną bazę do nauki offline. Podczas aktualizacji wystarczy pobrać paczki zawierające brakujące lub zmienione pliki. Nowa wersja katalogu zastępuje poprzednią po pobraniu całości zmian. [GitHub Releases ogranicza rozmiar pojedynczego pliku do mniej niż 2 GiB](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

## Aktualizacje po publikacji

Telefon sprawdza ostatnie wydanie na GitHubie. Datę kontroli źródła aktualizuje wydawca. W dniu publikacji GitHub Actions nie zdołał połączyć się z gov.pl. Codzienne próby są włączone, ale do czasu przywrócenia łączności nowe zmiany ministerstwa wymagają kontroli z komputera wydawcy. Pobieranie już opublikowanych materiałów działa niezależnie od tej kontroli.

### Awaryjna kontrola z Windows dla wydawcy

Użyj aktualnej, sprawdzonej wersji repozytorium i Pythona 3.12 z zależnościami z `tools/requirements.txt`. Skrypt korzysta z lokalnego środowiska Codex, jeśli jest dostępne, lub z polecenia `python`. Wymaga też programu curl. Do publikacji potrzebny jest Git z logowaniem do GitHuba i prawem zapisu wydań w `M1CH4L9/drive-ready`. Nie uruchamiaj równolegle z publikacją z Actions.

- `./tools/refresh-bank.ps1` sprawdza źródła i w razie zmian przygotowuje pełny zestaw w katalogu tymczasowym. Usuwa go po zakończeniu. Aby tylko odczytać arkusz i nagłówki, użyj `python tools/monitor.py --check`.
- `./tools/refresh-bank.ps1 -Publish` wykonuje kontrolę i publikuje wynik w `bank-v1`. Przy zgodnym arkuszu, nagłówkach archiwów i plikach narzędzi odświeża tylko `info.json`. Jeśli źródła się zmieniły, pobiera i weryfikuje materiały, wysyła brakujące paczki, potem indeks i na końcu `info.json`. Zapewnij około 20 GB wolnego miejsca na dysku z katalogiem tymczasowym. Skrypt nie tworzy stałego zadania w Windows.

### Harmonogram i publikacja z GitHub Actions

1. Polecenie `python tools/monitor.py --check` pobiera aktualny arkusz i odczytuje nagłówki archiwów. Nie publikuje plików.
2. Przed zmianą źródła sprawdź [warunki ponownego użycia](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego), pochodzenie poszczególnych materiałów, podpis APK i migrację postępów.
3. W repozytorium docelowym ustaw zmienną Actions `ENABLE_BANK=true` i uruchom ręcznie przepływ [Baza pytań B](../.github/workflows/bank.yml). Wymaga uprawnienia do zapisu wydań. Tworzy publiczne wydanie `bank-v1` z danymi. Pełne przetworzenie pobiera oba archiwa. Potrzebne jest miejsce na około 9,54 GB wejścia i około 3,9 GB przekonwertowanych materiałów, z dodatkowym zapasem na narzędzia i pliki tymczasowe.
4. Aplikacja korzysta z publicznych zasobów repozytorium `M1CH4L9/drive-ready`. Pobiera mały `info.json`, porównuje znacznik katalogu i sprawdza SHA-256 pobranego `bank.json`. Każdy materiał ma nazwę odpowiadającą jego sumie SHA-256. Po publikacji sprawdź anonimowe pobranie z telefonu.
5. Harmonogram przewiduje codzienną kontrolę o 04:21 UTC. Jeśli źródła się nie zmieniły, odświeża się tylko czas kontroli. Nowe paczki trafiają do wydania przed indeksem. Aplikacja przy uruchomieniu pełnej bazy sprawdza aktualizacje i pobiera tylko pakiety z brakującymi lub zmienionymi plikami. Ręczne sprawdzenie jest dostępne w zakładce Baza.
6. Monitoruj błędy kontroli i liczbę plików w wydaniu. [GitHub może zawiesić harmonogram](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) po 60 dniach bez aktywności w publicznym repozytorium. Przed osiągnięciem [limitu plików wydania](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) usuń nieużywane wersje po zakończeniu migracji.

## Wydanie aplikacji

Po zbudowaniu lokalnego APK przez `tools/build-test.ps1` wydawca uruchamia w PowerShell 7 na Windows `./tools/sign-release.ps1`. Skrypt zakłada dostęp do oryginalnego klucza w `%LOCALAPPDATA%\DriveReady\Signing`. Klucz jest poza repozytorium i nie trafia do GitHub Actions. Jego hasło zabezpiecza DPAPI bieżącego profilu Windows. Nie inicjalizuj nowego klucza przy zmianie urządzenia. Potrzebujesz osobnej, zabezpieczonej kopii oryginalnego klucza i dostępu do hasła. Sam plik DPAPI nie jest przenośny.

Aby utworzyć przenośną kopię na własnym bezpiecznym nośniku, uruchom w terminalu PowerShell 7 polecenie `./tools/sign-release.ps1 -BackupTo 'E:\Drive-Ready-backup.p12'` z odpowiednią ścieżką. Narzędzie keytool poprosi o nowe hasło do kopii. Zachowaj je oddzielnie. Nie umieszczaj klucza ani hasła na GitHubie.

Odcisk SHA-256 certyfikatu wydawcy to `d8db2d0e691e486dc3d030cfdc2bc8a4cf82373a3732de20cfe29dbfb9d8d2a1`. Aby przygotować pliki z już podpisanego APK, uruchom `tools/prepare-release.ps1 -Apk <ścieżka> -CertificateSha256 <odcisk>`. Skrypt weryfikuje certyfikat, pakiet, wersję i kod kompilacji, po czym tworzy lokalnie `dist/vX.Y.Z/Drive-Ready.apk` i `update.json`. Nie publikuje plików. Zwiększaj versionCode przy każdej wersji. Nie publikuj APK z build-test.ps1.

Do wydania oznaczonego `vX.Y.Z` dodaj oba pliki i ustaw je jako najnowsze wydanie aplikacji. Wydanie z multimediami pozostaje oddzielne. Telefon sprawdza `releases/latest/download/update.json` i pobiera APK z konkretnego tagu. Weryfikuje rozmiar, skrót, nazwę pakietu, wersję i zgodność podpisu, zanim otworzy instalator. Do sprawdzania aktualizacji nie potrzeba tokenu ani konta użytkownika.
