# Testy Drive Ready

Wyniki pierwszej kompilacji na [symulatorze iPhone’a](IOS.md#symulator) opisano oddzielnie.

## 1.0.2 • Android

- Na ekranie emulatora skróconym do 1080 × 1580 pikseli pozycje górnego i dolnego elementu Startu były stabilne w pomiarach po szybkim przewinięciu. Plik pobrany anonimowo z najnowszego wydania miał ten sam skrót co sprawdzony APK.

- Aktualizacja w trybie samolotowym przez instalator na emulatorze Androida 14 zachowała 2135 pytań i postępy z 1.0.1. Po szybkim przewinięciu do obu krawędzi i zmianie zakładek nagłówek Bazy wracał dokładnie na pozycję początkową we wszystkich trzech próbach.
- Kompilacja, kontrola typów i 13 testów zakończone powodzeniem. SHA-256 podpisanego instalatora to `a73d3bf90b29f4868d81277ac1924efe884fda79a0c2ece7e42f516f3422786d`.

## 1.0.1 • Android

- Pełne pobieranie z publicznego wydania GitHub na emulatorze zakończyło się wynikiem 2135 / 2135 pytań i 2135 wyjaśnień. Ręczna kontrola wykryła aktualną bazę. Po zamknięciu i ponownym otwarciu aplikacji w trybie samolotowym wszystkie pytania pozostały dostępne.

- Aktualizacja podpisanego wydania 1.0.0 na emulatorze Androida 14 zachowała postępy. Instalator ma 103 173 873 bajty i SHA-256 `3e24541f6a3ef176dbccbc1323c805144110d8afff0d48c68ab0c3e42edaf444`.
- Przy transferze z GitHub Releases licznik wzrósł z 378 do 419 przy 1% pobrania. Po pauzie i wymuszonym ponownym uruchomieniu aplikacja nadal widziała 520 pytań. Po wznowieniu liczba dostępnych pytań rosła dalej. Procent dotyczy bajtów w bieżącym transferze, więc te wartości mogą się różnić między urządzeniami.
- Po szybkim przewinięciu na dół odczytano te same pozycje ostatnich elementów Startu i Bazy w dwóch pomiarach podczas transferu. Sprawdzono również powrót do góry. Test nie mierzy płynności na fizycznym telefonie.
- Kontrola typów i 13 testów logiki przeszły. Test częściowej bazy obejmuje niekompletny plik, rozszerzenie puli egzaminu i pobranie jednej paczki po utracie jednego pliku.

## 1.0.0 • Android

- Zweryfikowano sumy kontrolne 68 plików obu publicznych wydań w API GitHuba. Bez logowania pobrano instalator, `update.json`, `info.json`, `bank.json` i jedną paczkę multimediów. Pobrany APK odpowiada podpisanemu plikowi lokalnemu. Pełny transfer 64 paczek przetestowano wcześniej na lokalnym serwerze w wersji QA.
- GitHub Actions nie połączył się z gov.pl w [próbie publikacji](https://github.com/M1CH4L9/drive-ready/actions/runs/53034525179) ani w [diagnostyce czterech środowisk](https://github.com/M1CH4L9/drive-ready/actions/runs/53034927195). Lokalna kontrola potwierdziła zgodność arkusza i nagłówków obu archiwów. Po odświeżeniu `info.json` odczytano publiczną datę kontroli i potwierdzono niezmieniony skrót indeksu. Nowego katalogu ministerstwa jeszcze nie publikowano tą drogą.
- Przeszło sześć testów skryptów publikacji (`python -m unittest discover -s tests -p "test_*.py"`). Cztery testy lokalnej ścieżki obejmują pomijanie identycznych danych, błąd wysyłania, przywracanie poprzedniej nazwy po symulowanym błędzie podmiany i odmowę podmiany APK.
- Pierwsze wydanie publiczne ma identyfikator `pl.driveready.mobile`, kod kompilacji 1 i podpisy APK v2 i v3. Rozmiar to 103 173 873 bajty. SHA-256 instalatora wynosi `d2009036065bc5ee1945397d0eae8d34ae15e9cfd4115e712e15aa0f4e836dcd`.
- Na emulatorze Androida 14 zainstalowano podpisany APK obok wersji testowej. W trybie samolotowym uruchomiono zestaw 378 pytań i przywrócono z kopii poprzedniej aplikacji 2 zakładki, 41 wpisów odpowiedzi i 1 egzamin.
- Plik XLSX pobrany z ministerstwa miał tę samą sumę SHA-256 co katalog użyty do budowy. Sprawdzono rozmiary i sumy kontrolne plików we wszystkich 64 archiwach. Wersje pytań, objaśnienia, działy i wykaz materiałów w indeksie wydania są zgodne z danymi użytymi w kompilacji.
- Przeszła kontrola typów, 12 testów logiki aplikacji i 2 testy skryptu publikacji. Nie przeprowadzono niezależnej kontroli merytorycznej wszystkich objaśnień. [Zakres i zastrzeżenia](WYJASNIENIA.md).

## 0.3.1 na emulatorze Androida 14

- Zaktualizowano 0.3.0 do kompilacji 6. APK ma 103 089 178 bajtów i SHA-256 `6e80de5f98b22d4a93207d51d3d7e68309795d84bc53f8cf7d375424a4bfa490`. Kompilacja potwierdziła zgodność znacznika katalogu. Kontrola typów i 12 testów TypeScript przeszły.
- Cztery sekundy po uruchomieniu każdej wersji wyzerowano statystyki `dumpsys gfxinfo` i wykonano pięć cykli Start → Nauka → Start z przerwami 700 ms. W 0.3.0 spóźnionych było 20 z 344 klatek, a w 0.3.1 było ich 12 z 350. 99. percentyl czasu klatki wyniósł odpowiednio 97 i 48 ms. To pojedyncze serie na emulatorze, nie pomiar czasu od dotknięcia ekranu do wyświetlenia listy na S25.

## 0.3.0 na emulatorze Androida 14

- Końcowy APK `pl.driveready.app` ma numer kompilacji 5, rozmiar 103 088 494 bajtów i podpis testowy Androida v2. SHA-256 wynosi `860340695bdc636b95335be7585a856d3f1e25e3d99d928a764e206fd532e3e8`. Katalog ma znacznik `2026-12-31T00:49:12.227109+00:00`. Porównano starter z plikiem z kompilacji i sprawdzono obecność docelowego adresu GitHuba oraz brak adresu testowego w pakiecie JS i plikach DEX.
- Kontrola typów, 12 testów TypeScript i dwa testy przygotowania wydania w Pythonie przeszły. Te ostatnie uruchamia się przez `python -m unittest discover -s tests -p test_publish.py`. Zastępują wywołania GitHuba atrapą i sprawdzają kolejność publikacji oraz odświeżanie daty bez ponownego wysyłania indeksu.
- W oddzielnej instalacji QA z lokalnym serwerem pobrano 64 różne archiwa z `dist/B`. Po wstrzymaniu pobierania w 16. paczce kolejne żądanie dotyczyło jej ponownie. Żadna inna paczka nie powtórzyła się. W trakcie transferu otwarto pytanie 99, wrócono do nauki i przełączono aplikację w tło. Po powrocie dostępny był komplet 2135 pytań i 2135 wyjaśnień. Ponowna kontrola pobrała tylko metadane.
- Druga część próby QA używała dwóch wariantów testowych tego samego kodu z kodami kompilacji 4 i 5. Po wykryciu aktualizacji w aplikacji, pobraniu APK, zgodzie na instalację z tego źródła i potwierdzeniu w instalatorze systemowym Android pokazał wersję 0.3.0. Wszystkie pytania pozostały na urządzeniu.
- Osobno zaktualizowano właściwą instalację testową 0.2.0 w trybie samolotowym. Zachowała pełną bazę i wyniki. Zapisano kopię do pliku JSON, odczytano ją i przywrócono 2 zakładki, 41 wpisów odpowiedzi i jeden egzamin. Z ekranu Zapisane otwartego ze Startu przycisk systemowy wrócił na Start. Dział Stan kierowcy zachował pozycję na liście po powrocie z pytania i po zmianie zakładki.
- Po optymalizacji listy i przejść wykonano cztery krótkie pomiary `dumpsys gfxinfo` na końcowym APK. Otwarto pytanie z przewiniętej listy, użyto przycisku Wstecz i przełączono zakładki w obie strony. Android oznaczył jako spóźnione kolejno 7/102, 6/105, 8/104 i 7/104 klatek. Wcześniejszy pojedynczy pomiar wyniósł 8/102. Wyniki na emulatorze z programową grafiką nie pozwalają stwierdzić, czy różnica będzie odczuwalna na telefonie.
- Test lokalny nie obejmuje dostępności publicznych wydań, podpisu produkcyjnego, transferu przez serwery GitHuba ani działania harmonogramu na rzeczywistym runnerze. Przed udostępnieniem trzeba sprawdzić te elementy oraz płynność na fizycznym telefonie. Nie zmieniano materiałów ani treści objaśnień z 0.2.0. Nadal obowiązują [zastrzeżenia dotyczące kontroli merytorycznej](WYJASNIENIA.md).

## 0.2.0 na emulatorze Androida 14

- Testowy APK ma 103 051 430 bajtów, numer kompilacji 4 i podpis testowy Androida zweryfikowany metodą v2. SHA-256 wynosi `5e51cbf2111c40861e4dcd03278a7dde961ab7e20fe9d49eac183de45806f325`.
- Katalog w APK ma znacznik `2026-12-31T00:49:12.227109+00:00`. Folder B zawiera 64 paczki ZIP i indeks, łącznie 3 890 805 166 bajtów. Suma rozmiarów plików do przekazania wraz z APK to 3 993 856 596 bajtów. Po rozpakowaniu same multimedia zajmują 3 888 880 920 bajtów.
- Kontrola typów oraz 9 testów automatycznych przeszły pomyślnie. Obejmują przypisywanie opisów do konkretnych wersji, brak objaśnienia po zmianie wersji, przypadki 599 i 10178 oraz zastrzeżenie przy pytaniu 10898.
- `tools/verify.py` potwierdził 2135 dopasowań i sprawdził rozmiary, sumy SHA-256 oraz dekodowanie 1670 plików. W APK odnaleziono wszystkie 2135 identyfikatorów wersji, teksty objaśnień, wpisy źródłowe i daty opracowania. Paczka startowa jest zgodna z wygenerowanym plikiem. Indeksy w `src/bank.json` i `dist/B/bank.json` różnią się wyłącznie listą plików zestawu startowego.
- Wykryto ponowne użycie starego pakietu JavaScript przez Gradle po zmianach ograniczonych do pliku JSON. Po zmianie konfiguracji kompilacja ponownie przygotowała pakiet. Skrypt porównuje znacznik czasu katalogu z faktyczną zawartością APK przed skopiowaniem pliku do `dist`.
- Aktualizacja z 0.1.2 zachowała pełną bazę. W nauce sprawdzono poprawną odpowiedź na pytanie 599, błędną na 10178, kartę ostrzegawczą 10898 i rozwinięcie źródła. Widok przewija się do objaśnienia po odpowiedzi i po rozwinięciu źródła.
- Przejście całej próby z 32 pominiętymi odpowiedziami dało 0/74. Podczas próby nie było podpowiedzi. Po zakończeniu w omówieniu pytania 941 wyświetliły się klucz i uzasadnienie. Wynik znalazł się w historii. Po ponownej instalacji na poprzedniej wersji w trybie samolotowym otwarto zapisane omówienie z wyjaśnieniem. Ekran Baza wskazał 2135 pytań i 2135 wyjaśnień. Odtworzono też film w pytaniu 99.
- Systemowy powrót z działu Holowanie przywrócił tę samą pozycję przewijania. Animacja powrotna jest ustawiona na 112 ms, przejście do przodu na 155 ms. To czasy animacji. Nie mierzą opóźnienia obsługi dotyku ani liczby klatek na fizycznym telefonie.
- Sprawdzenie dopasowania treści jest kontrolą techniczną. [Opis zakresu merytorycznego oraz zastrzeżeń](WYJASNIENIA.md). Publiczne pobieranie pozostaje wyłączone w wersji testowej.

## 0.1.2 na emulatorze Androida 14

- SHA-256 APK `f7655accac4731077acc05193132640f28a69fa95b03a6dca234eafe5b4500c9`. Instalacja na poprzedniej wersji, kontrola typów i 7 testów zakończone powodzeniem.
- Pytanie 99 w nauce czeka na dotknięcie. Sprawdzono pauzę, wznowienie i powtórkę. Powrót z działu Holowanie zachował pozycję listy.
- W egzaminie sprawdzono automatyczny start filmu po czytaniu i aktywację odpowiedzi na stopklatce. [WORD Ciechanów](https://www.wordciechanow.pl/egzamin/egzamin-teoretyczny) opisuje jednokrotną projekcję i stopklatkę. Blokada w trakcie projekcji jest interpretacją tego opisu. [§ 19 rozporządzenia](https://eli.gov.pl/api/acts/DU/2023/2659/text.html) określa czasy i rozkład punktów.
- W pytaniu 10724 porównano ostatnią klatkę W11-korytarz-005.wmv z MP4. Mała cyfra na dachu jest widoczna w obu wersjach 1024 × 576.
- Dla każdej grupy punktowej pomnożono liczbę losowanych pytań przez udział pytań z filmem w grupie. Suma daje średnio 1,61 filmu dla startera i 11,78 dla pełnej bazy 072026.
- Nie sprawdzono pobierania z publicznego wydania ani płynności na fizycznym telefonie.

## 0.1.1 na emulatorze Androida 14

- Kompilacja Androida z numerem 2, testowy APK o sumie SHA-256 `eb6f6b3a1a83c4cc59756adf714002957814a3928e6108ac833539614d719ff8`. Certyfikat jest zgodny z 0.1.0.
- Instalacja na 0.1.0 zachowała 2135 pytań, błąd, zakładkę i miejsce wznowienia nauki.
- Sprawdzono ciemny i jasny motyw oraz zachowanie wyboru systemowego po ponownym uruchomieniu.
- Sprawdzono strzałki, przewijany pasek, poprawną i błędną odpowiedź, ponowienie próby, wyszukiwanie i powrót do pytania 231 z 2135. Po poprawce pasek pokazuje w całości pierwszy numer. Filtr działu z jedną pomyłką zwrócił jedno pytanie.
- Uruchomiono egzamin z filmem i ze zdjęciem. W trakcie próby pasek numerów i podpowiedzi pozostają ukryte. Sprawdzono powrót do pytań i przerwanie próby.
- Kontrola typów i 7 testów automatycznych zakończyły się powodzeniem. W tej wersji nie powtarzano całej sesji egzaminacyjnej ani pomiarów płynności na fizycznym telefonie. W logach pozostały ostrzeżenia dotyczące starszej architektury React Native i parametru odtwarzacza `allowsFullscreen`.

## 0.1.0 i wspólna baza pytań

## Dane

Na podstawie [katalogu ministerstwa](https://www.gov.pl/web/infrastruktura/prawo-jazdy) w wersji 072026. Lokalny arkusz i plik pobrany w trakcie testów miały tę samą sumę SHA-256 `1d569f59c48c1fb76afd95470b91062d7167305caef4f992a0ef9233dec23300`. Nie sprawdzano identyczności całych oryginalnych ZIP-ów z wersją online. Porównano rozmiary i odczytano nagłówki.

| Kontrola | Wynik |
| --- | --- |
| Aktywne pytania kat. B | 2135, w tym 1748 TAK/NIE i 387 A/B/C |
| Wymagane nazwy załączników | 921 filmów i 780 zdjęć, wszystkie znalezione |
| Po konwersji i usunięciu duplikatów | 1670 plików, 64 paczki ZIP, 3,89 GB |
| Integralność paczek | Sprawdzono nazwy, rozmiary i SHA-256 plików. Wszystkie filmy zdekodowano przez FFmpeg, wszystkie zdjęcia przez Pillow |
| Podpis APK | Android Debug, weryfikacja schematu v2 poprawna |
| SHA-256 APK | `e5e3fb0d9de449d874dadc66c8701a8ddbb4ffc1e139f9a338312a43150ce550` |

W pytaniach 3759, 3761, 13560 i 13684 zestaw odpowiedzi jest typu A/B/C pomimo oznaczenia podstawowego. W pytaniach 4600 i 7462 jest TAK/NIE pomimo oznaczenia specjalistycznego. W 14063 jest literówka. Interfejs i losowanie korzystają z wariantów i klucza. Zachowano oryginalną odpowiedź i punkty. To decyzja implementacyjna, która wymaga porównania z zachowaniem systemu egzaminacyjnego. [Zasady standardowego egzaminu, § 19](https://eli.gov.pl/api/acts/DU/2023/2659/text.pdf#page=12).

## Sprawdzone na emulatorze Androida 14

- Instalacja APK, uruchomienie bez serwera deweloperskiego i dostęp do 378 pytań zestawu startowego.
- Przerwanie importu pełnych materiałów. Po ponownym uruchomieniu działał zestaw startowy. Ponowienie wymagało 39 z 64 paczek. Po ukończeniu dostępne były wszystkie pytania.
- W trybie samolotowym odtworzono film, wyświetlono pytania ze zdjęciami i zakończono egzamin 32 pytań. Celowo pozostawiono część pytań bez odpowiedzi. Podsumowanie pokazało 0 punktów za te pozycje i pozwoliło sprawdzić klucz.
- Wykonano błędną próbę, dodano zakładkę, sprawdzono listę błędów i ponownie uruchomiono aplikację. Aktualizacja testowego APK zachowała pełną bazę, postępy, błędy i zakładkę. Po kolejnym uruchomieniu wznowiono naukę od wskazanego pytania nr 892.

## Testy automatyczne i ograniczenia

`npm run typecheck` oraz siedem testów `npm test` zakończyły się powodzeniem. Zestaw obejmuje 200 losowań w dwóch bazach, progi 67 i 68, 74 punkty za komplet, formaty, brakujące pliki, archiwalne pytania i odrzucanie niepoprawnych danych. Próbne uruchomienie `tools/monitor.py --check` poprawnie wykryło arkusz i dwie części multimediów.

Podział na 30 działów korzysta z reguł i ręcznych korekt. Wymaga dalszej kontroli treści oraz obrazów, zwłaszcza dla niejednoznacznych pytań. Test dekodowania nie zastępuje merytorycznej oceny sceny. Nie wykonano testu na fizycznym telefonie ani pełnego cyklu publikacji i pobierania przez GitHub. W 0.1.0 nie było jeszcze objaśnień.
