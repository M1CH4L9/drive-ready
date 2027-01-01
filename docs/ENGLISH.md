# English preview

Choose **Baza → Język aplikacji → English** or **Bank → Language → Polski**. The first launch follows an English device locale and defaults to Polish otherwise. Progress, bookmarks, media and scoring are shared. Source citations retain their original wording.

The 2,135 English question texts and their answer choices come from columns P–S of the [Ministry of Infrastructure catalogue](https://www.gov.pl/web/infrastruktura/prawo-jazdy), edition 072026. The category B rows were selected and converted to JSON under the [reuse conditions](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego) and [CC BY 3.0 PL](https://creativecommons.org/licenses/by/3.0/pl/). Run `python tools/local/check_english.py` with that workbook and the built Polish bank to compare all strings and answer keys.

English presentation is keyed by the Polish question revision. Each row contains the prompt, zero or three choices and an index into the English notes. Changed or unknown revisions fall back to Polish. Update and validate the English resources when the bank changes. If a Polish explanation changes independently, review the corresponding translation too.

The explanations are independent of the Ministry. Entries 0–26 were translated manually for 314 questions. The remaining 767 entries are unreviewed drafts generated locally with Argos Translate's Polish–English model 1.9. They can contain serious errors, including mistranslated traffic terms. The Polish original remains visible and the draft requires an explicit tap. Do not rely on drafts for driving or first aid. No independent instructor or medical review has been performed. This preview is not ready for general distribution.
