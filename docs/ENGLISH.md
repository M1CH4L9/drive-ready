# English preview

Choose **Baza → Język aplikacji → English** or **Bank → Language → Polski**. The first launch follows an English device locale and defaults to Polish otherwise. Progress, bookmarks, media and scoring are shared. Source citations retain their original wording.

The 2,135 English question texts and their answer choices come from columns P–S of the [Ministry of Infrastructure catalogue](https://www.gov.pl/web/infrastruktura/prawo-jazdy), edition 072026. The category B rows were selected and converted to JSON under the [reuse conditions](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego) and [CC BY 3.0 PL](https://creativecommons.org/licenses/by/3.0/pl/). Run `python tools/local/check_english.py` with that workbook and the built Polish bank to compare all strings and answer keys.

English presentation is keyed by the Polish question revision. Each row contains the prompt, zero or three choices and an index into the English notes. Changed or unknown revisions fall back to Polish. Update and validate the English resources when the bank changes. If a Polish explanation changes independently, review the corresponding translation too.

The explanations are independent of the Ministry. Entries 0–414 were translated or checked against the Polish explanations and cover 1,709 questions, including the First aid topic. The remaining 379 entries cover 426 questions and are unreviewed drafts generated locally with Argos Translate's Polish–English model 1.9. Their Polish originals remain visible. Tap to see a draft. The review checked the translations against the Polish text. It did not independently verify the legal or medical guidance in the original explanations.
