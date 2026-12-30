"""Editable initial Polish topic assignment, independent of exam pools."""

import re

rules = [
    (
        "Znaki ostrzegawcze",
        r"znak\w* (?:pionow\w* )?ostrzegawcz|ostrzegawcz\w* znak|ostrzega (?:cię |o |przed )|jesteś ostrzeg|\bostrzegan[ay]\b|uprzedza (?:cię )?(?:o |przed )|miejs[caeu]+ niebezpieczn|wykrzyknik",
    ),
    (
        "Pierwsza pomoc",
        r"poszkodowan|rann\w* |resuscy|oddech|oddych|ratowni|złaman|krwot|nieprzytom|przytomno|defibryl|reanim|pierwszej pomocy|pierwsz. pomoc|112|opatrun|krwaw|uciska|udar|zadław|oparze|krążen|kasku z głowy|kręgosł|opatrywa|bandaż|amputac|drożnoś|uraz|rana |krwiotok|zatrzymanie akcji|pomocy ofiar|pogotowi",
    ),
    (
        "Wypadki i awarie",
        r"wypad|kolizj|awari|awaryjn\w* (?:post|zatrzym)|unieruchom|uszkodz|trójkąt|pożar|płonąc|ostrzegawczego sygnału|korytarz życia",
    ),
    ("Przejazdy kolejowe", r"kolejow|rogat|zapór|torowisk\w* kolej|pociąg|na tory"),
    (
        "Sygnalizacja i kierowanie ruchem",
        r"sygnał\w* (?:żółt|czerwon|zielon|zakazuj|podawan)|następnym sygnałem|poleceń (?:i|lub) sygnałów|nadawany sygnał|sygnalizator|sygnał\w* świetln|światł\w* (?:czerwon|zielon|żółt)|zielon\w* (?:sygnał|strzał)|policjant|kierując\w* ruchem|osob\w* kierując\w* ruchem|gest\w* (?:osob|polic)|sygnalizacj\w* świetln",
    ),
    (
        "Znaki poziome",
        r"znak\w* poziom|lini[aeiąę]|linie|strzał\w* (?:na|umieszczon\w* na) jezdni|na jezdni znak|powierzchni\w* wyłączon|oznako\w* poziom",
    ),
    (
        "Znaki zakazu i nakazu",
        r"znak\w* (?:drogow\w* )?(?:zakazu|nakazu|zabrania|nakazuje|zakazuje)|zakaz wyrażony|wyrażon\w* (?:tym |przez )?znakiem|za tym znakiem obowiązuje zakaz|tabliczk\w* pod znakiem zakazu",
    ),
    (
        "Światła i sygnały",
        r"świat[łel]|oświetl|reflektor|sygnał\w* dźwięk|klakson|odblaskow",
    ),
    (
        "Stan kierowcy",
        r"amfetamin|psychoaktywn|pobudzenia emocjonalnego|leku |alkohol|narkoty|zmęczen|lek[ióa]|lekarstw|trzeźw|odurz|psychotrop|sennoś|czas\w* reakcj|telefon|środka działającego",
    ),
    (
        "Dokumenty i uprawnienia",
        r"praw[aoeu] jazdy|dow[oó]d\w* rejestr|ubezpieczen| uprawnie|kategorii|starost|rejestracj|dokument|kontrol\w* drogow|mandat|pozwoleni|ewidencj|punkt\w* karn|prawem jazdy|dopuszczeni\w* do ruchu",
    ),
    (
        "Pasażerowie i ładunek",
        r"pasy bezpieczeństwa|pas\w* bezpieczeństwa|fotelik|ładun|bagaż|przewo[zż]|pasażer|zagłów|poduszk|przyczep|masa całkowita|mas\w* pojazdu",
    ),
    (
        "Stan techniczny i obsługa",
        r"amortyzator|uster(?:ek|k)|system abs|przeciwblok|przewodu hamulc|lamp\w* kontroln|ogumi|opon|hamulc\w* (?:robocz|postoj)|płyn|olej|silnik|mechaniczn\w* uszk|układ|bieżnik|techniczn|wyposażen|wycieracz|kontrolk|ciśnien|gaśnic|sprzęgł|paliwa|żarów|akumulator|luz|zawiesze|desce rozdzielczej|przyrząd|przepal|spalin",
    ),
    ("Holowanie", r"holowa|holu[ję]"),
    ("Wyprzedzanie", r"wyprzedz"),
    ("Wymijanie i omijanie", r"wymij|ominąć|ominie|omija|minąć"),
    (
        "Zatrzymanie i postój",
        r"post[oó]j|postoju|parko|zatrzym\w* (?:się )?(?:pojazd\w* )?(?:na |w tym miejscu|przy |w odległości|po lewej|po prawej)|zatrzymania pojazdu|miejsce zatrzymania|zatrzymywania|unieruchomien",
    ),
    (
        "Włączanie się do ruchu",
        r"wjeżdżając z pola|włącza\w* się do ruchu|włącz\w* do ruchu|wyjeżdża\w* z (?:posesji|parking|drogi gruntowej|tej drogi)|włączen\w* się do ruchu",
    ),
    (
        "Zmiana pasa i jazda na suwak",
        r"zmien\w* (?:zajmowany |obecnie |zajmowany przez siebie )?pas|zmian\w* pasa|suwak|zanikając|sąsiedni\w* pas|kończąc\w* się pas",
    ),
    (
        "Piesi i przejścia",
        r"piesz|chodnik|lask\w* biał|dziec|dzieńmi|szkoł|niepełnospraw|osob\w* wchodząc",
    ),
    (
        "Rowerzyści i hulajnogi",
        r"rower|hulajn|transportu osobistego|wspomagając\w* ruch",
    ),
    (
        "Pojazdy uprzywilejowane",
        r"uprzywilejowan|karet|straż\w* pożarn|pojazd\w* ratownicz",
    ),
    (
        "Pierwszeństwo przejazdu",
        r"pierwszeństw|ustąpi|przepuścić|przeje\w* (?:jako |w )?pierwsz|nadjeżdżając\w* z|przed (?:tym |nadjeżdżającym )?(?:pojazdem|samochodem|tramwajem|motocyklem)|tor\w* jazdy",
    ),
    ("Prędkość i odstęp", r"prędkoś|odstęp|km/h|na godzinę|odległość od pojazdu"),
    ("Cofanie i zawracanie", r"cof[aąn]|zawr[oaó]"),
    (
        "Znaki pionowe i tabliczki",
        r"znak|tabliczk|tablic[ayę]|oznaczon|oznakowan|piktogram",
    ),
    ("Autostrady, drogi ekspresowe i tunele", r"autostrad|ekspresow|tunel"),
    (
        "Skrzyżowania i zmiana kierunku",
        r"skrzyżow|rond|skrę|zmian\w* kierunku|kierunkowskaz|ruch\w* okrężn|zakręt|na wprost",
    ),
    (
        "Technika jazdy",
        r"technik\w* jazdy|pole widzenia|wjeżdżając na odcinek drogi pokryt|ustawisz fotel|hamowa|poślizg|biegu|biegów|kierowni|lustere?k|hamulec|reakcj|nawierzchni|ekonomicz|ekologicz|przyczepno|pola widzenia|tor jazdy|kierując\w* powinien|zwiększy|obserwo|pedał|płynnoś|ślisk|mokrej",
    ),
    (
        "Droga i pasy ruchu",
        r"(?:prawym|lewym|zajmowanym) pasem|pas\w* ruchu|pobocz|jezdn|stref|jechać|drog\w* (?:gruntow|jednokierunkow|dwukierunkow)|obszar\w* zabudowan",
    ),
    ("Bezpieczeństwo na drodze", r"."),
]


def classify(q):
    text = q["text"].casefold()
    return next(name for name, rx in rules if re.search(rx, text))
