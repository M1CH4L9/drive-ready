# English preview

Choose **Baza → Język aplikacji → English** or **Bank → Language → Polski**. The first launch follows an English device locale and defaults to Polish otherwise. Progress, bookmarks, media and scoring are shared. Source citations retain their original wording.

The 2,135 English question texts and their answer choices come from columns P–S of the [Ministry of Infrastructure catalogue](https://www.gov.pl/web/infrastruktura/prawo-jazdy), edition 072026. The category B rows were selected and converted to JSON under the [reuse conditions](https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego) and [CC BY 3.0 PL](https://creativecommons.org/licenses/by/3.0/pl/). Run `python tools/local/check_english.py` with that workbook and the built Polish bank to compare all strings and answer keys.

English presentation is keyed by the Polish question revision. Each row contains the prompt, zero or three choices and an index into the English notes. Changed or unknown revisions fall back to Polish. Update and validate the English resources when the bank changes. If a Polish explanation changes independently, review the corresponding translation too.

The explanations are independent of the Ministry. All 794 distinct explanations for the 2,135 questions have been translated and reviewed against the Polish text. English mode shows the translation by default. Choose **Polish original** to see the source text. The review covered translation fidelity. The underlying legal and medical guidance has not had a separate independent review.
