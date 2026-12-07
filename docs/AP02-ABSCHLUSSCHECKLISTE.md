> **Historische Referenz.** Seit der ausdrücklichen Baseline-Freigabe am 04.12.2026 führt allein [MASTERPLAN](MASTERPLAN.md) Aufgaben und Status. Die folgenden Detailanforderungen und Nachweise bleiben erhalten.

# VIA.MiniDocs – AP02-Abschlusscheckliste

Historischer Stand: 03.12.2026 nach K1-08a und erfolgreichem funktionalem Browserlauf. Abschnitt 9 dokumentiert den damaligen Nachweisstand; spätere K1-12- und Berichtkorrektur-Nachweise stehen in [AP02-VERIFICATION](AP02-VERIFICATION.md). Die damalige Zielmarke 03.12.2026, 18:00 Uhr (Europe/Berlin) erteilte keine Freigabe und hob keine Pflichtprüfung auf.

## 1. Verwendung und Ausgangslage

Diese eingefrorene Referenz bewahrt AP02-Detailanforderungen, frühere Befunde, deren damalige Statuswerte und die Abnahmekriterien. Häkchen und Arbeitsanweisungen im historischen Text sind keine aktuelle Aufgabensteuerung. Freigegebene Detailanforderungen gelten weiter, soweit keine spätere autorisierte Entscheidung sie ersetzt. Die Zuordnung zu den vorgesehenen führenden Tickets steht im [Masterplan](MASTERPLAN.md#51-ap02--verbindliche-grenzen-und-ablauf); dessen Baseline ist seit 04.12.2026 freigegeben. Neue Nachweise gehören in [AP02-VERIFICATION](AP02-VERIFICATION.md).

- Repository: `C:\VIA_DEVELOPMENT\PROJECTS\VIA.MiniDocs`.
- Branch: `codex/ap02-import-export`; letzter belegter HEAD: `fe89bcf302f9ef4e77ed96628ee1917e5179adef`; Working Tree mit uncommitteten AP02-Änderungen. Vor weiterer Änderung aktuellen Status prüfen; keine Git-Mutation ohne Freigabe.
- Workspace: `ABC-D2FA39C3`. Chat-ABC-Verifikationsvertrag installiert und FAST-Bestätigung gespeichert. Nur für nachweislich unabhängige Änderungen verwenden; FULL bleibt unverändert.
- Letzter unabhängiger Lauf K1-06b: 461/461 Vitest in 55 Dateien; Format, TypeScript, ESLint, Stylelint, Vite-Build, Zielhashes 2/2 und zielbezogener Diff-Check PASS. FAST 52,588 s, Backend bewusst nicht ausgeführt. Vorheriger FULL-Lauf: 557/557 Backend vor und nach Änderung, 448/448 Frontend, Vertragsprüfung PASS, 281,549 s; kein Release-Build.
- Sols K1-04: 454/454; K1-05: 457/457. Gemeinsamer Stand anschließend mit 461 Tests bestätigt. Review K1-04/05: bedingt technisch akzeptiert, R07–R12 offen. Aktueller laufender TAK K1-07: B08/B09; noch kein Abschlussnachweis.
- Export 03.12.2026 11:54:56: 169 Dateien, ZIP-Integrität und 169/169 SHA256 im Container geprüft. Kein aktueller Gesamt-Working-Tree-Nachweis; laufende Codex-Arbeit kann Dateien inzwischen verändert haben.

Status je Punkt: OFFEN / IN ARBEIT / IMPLEMENTIERT / AUTO-PASS / REVIEW-PASS / ABGENOMMEN / BLOCKED. Ein Häkchen bedeutet, dass der konkrete Punkt einschließlich erforderlicher Nachweise abgeschlossen ist; kein Häkchen bedeutet nicht automatisch fehlende Implementierung. Zu jeder Abnahme PASS/FAIL/BLOCKED/NOT RUN, SHA bzw. Dateistand, Umgebung, Befehl, Exitcode und Beleg dokumentieren. Frühere Nachweise nicht als aktuelle ausgeben.

## 2. B01–B14 – Implementierung und Restnachweise

| ID | Stand bei Erstellung | Verbindlicher Rest / Abschlusskriterium |
| --- | --- | --- |
| B01 Themenexport | AUTO-PASS (K1-02e) | Gesamter autorisierter aktiver Unterbaum unabhängig von Filter, Auswahl und Pagination; 0/1/n, begrenzte Cursor, keine Fremd-/Trash-Daten. 0 mit Meldung, 1 ebenfalls ZIP. Browsernachweis offen. |
| B02 Demo-Transkriptimport | AUTO-PASS; R01–R06 bearbeitet | Eindeutige NFC-/case-insensitive Zuordnung vor/nach PDF, Pending, Mehrdeutigkeit, vorhandenes Transkript, Replace-Bestätigung, Discard, atomare Übernahme, Seiten und Metadaten; R07/R10 und fehlgeschlagener Mischimport bleiben offen. |
| B03 Demo-Reset | AUTO-PASS, gezieltes Review | Seed für Dokumente/Transkripte/Themen/Tags, ggf. Trash, Auswahl, Ausgangsthema, Suche/Filter, Viewer, Dialoge, Pending/Undo zurücksetzen; Preferences erhalten; Bestätigungsabbruch, wiederholter Reset, alte Scopes/Tabs/URLs/Jobs bereinigen; kein persistenter Reset. Browsernachweis offen. |
| B04 Namenskollisionen | implementiert, Exportkern AUTO-PASS | Deterministische sichere NFC-/case-insensitive Namen inkl. vorhandener Suffixe; identische Markdown-Header, Umbenennungsbericht, Originalnamen unangetastet, zwei gleichnamige PDFs mit verschiedenen Transkripten im Reimport nachweisen. |
| B05 Exportbudgets | implementiert, Exportkern AUTO-PASS | Vorab Anzahl/Metadaten und laufende Ist-Bytes, sequenzielle Quellen, begrenzter Ausgabesink, final inkl. Overhead; keine Teil-ZIP als Erfolg; Grenz- und Abbruchprobe B13. |
| B06 PDF-Leser | implementiert, Exportkern AUTO-PASS | Originalbytegleichheit, Status/Content-Type, deklarierte und tatsächliche Länge, Abort/Session, sichere Route; keine unbeschränkte Pufferung; R08/R09 und reale Tests offen. |
| B07 Format/Roundtrip | teilweise verifiziert | Store level 0, flache PDFs, immer Transkripte.md (leer zulässig), sicherer KU-ZIP-Name, Parser-Rückvergleich, verlustfreie Version und Tag-Grenzen; separate Reimport-/Metadatenprüfung offen. |
| B08 Importworkflow | IN ARBEIT K1-07; Archivkern K1-06b AUTO-PASS | Picker/Drop (auch Dialoge), PDF/ZIP/MD/MARKDOWN/TXT, DOC/DOCX Hinweis, unbekannte Typen, MacOS-Skip, gemeinsame Limits; Struktur vor Writes, Teilfehler; kein Transkript zum falschen gleichnamigen Bestand nach gescheitertem PDF; bei Unknown keine weiteren Writes. R07. |
| B09 Ergebnisbericht | IN ARBEIT K1-07 | Typisierte pro Quelle/Eintrag: bestätigt, mit Warnung, Konflikt/wartend, nachweislich fehlgeschlagen, übersprungen, abgebrochen, unbestätigt, nicht gestartet. Original-Request-ID, keine Textheuristik oder zweite Uploadschleife; bestätigte Teilerfolge erhalten. |
| B10 Vorlage/Dialog | AUTO-PASS, gezieltes Review | KU-Beispiel, Transkripte_Vorlage.md, beide Formate und Picker/Drop, Parser liest Vorlage; R07/R11/R12, visuell Light/Dark/Tastatur offen. |
| B11 Exportaktionen | AUTO-PASS, gezieltes Review | Liste/Kachel/Auswahl/Overlay/separater Viewer/Topic, ein PDF bzw. mehrere ZIP, Originale bevorzugt; synthetisches Demo-PDF nur wenn kein Original; R08/R09 und Browsernachweis offen. |
| B12 Architektur/Lazy Loading | weitgehend implementiert | Gemeinsame begrenzte Archivpipeline, lazy, schlanke Hooks, kein redundanter State/Client, CSS Modules/Tokens, keine neuen Bibliotheken oder Backend-/DB-Pfade; Enddiff prüfen. |
| B13 Ressourcen/Belastung | OFFEN | Kleine und grenznahe zulässige Archive tatsächlich messen, Abbruch/Scope/URL-Freigabe; Grenz- und Negativtests, R09, sporadischen PDF-Transfer-Befund bei erneutem Auftreten diagnostizieren. |
| B14 Abschlussdokumentation | teilweise implementiert | Tatsächliche Nachweise in AP02-VERIFICATION, Soll-Ist gegen V3/Ergänzung/MP/Tickets/DoD, offene Grenzen ehrlich kennzeichnen, Abschlussbericht und Git-Freigabe. |

Die Statusangaben sind ein konservativer Arbeitsstand, kein erneutes vollständiges Audit jedes B-Blocks. Alle B01–B14 sind im Abschlussbericht einzeln zu bestätigen bzw. als offen auszuweisen.

## 3. Reviewbefunde – nichts verlieren

| ID | Befund / Akzeptanz | Stand / Zuordnung |
| --- | --- | --- |
| R01 | Importiertes Thema nur informativ, keine automatische Themenverschiebung. | K1-03a korrigiert, Review PASS |
| R02 | Alle PDFs vor Transkriptzuordnung, keine vorübergehende Eindeutigkeit. | K1-03a korrigiert; fehlgeschlagenes gleichnamiges PDF bleibt B08 |
| R03 | Weitere Drops bei offenem Dialog sichtbar abweisen, ursprünglichen Import erhalten. | K1-03a korrigiert; Review PASS |
| R04 | Direkte PDF-Importe mit Scope-/Abort-Schutz; echte verspätete Ergebnisse bei weiterbestehender App. | K1-04 korrigiert, AUTO-PASS, gezieltes Review |
| R05 | Fokus nach Picker/Drop/Escape; bei body geeigneter Ersatzfokus. | K1-04 korrigiert, AUTO-PASS; R10 bleibt |
| R06 | B01-Nachweise korrekt dokumentieren (427/557). | K1-03a korrigiert; Review PASS |
| R07 | DemoTranscriptDialog/PendingTranscriptDialog: nicht unterstützte Drop-Dateien nicht still filtern; Word-/Typ-Hinweis. | OFFEN, K1-07 prüfen |
| R08 | useViewerDownload: alte Fehler/Busy bei Dokument-/Scopewechsel bereinigen; alte Ergebnisse ignorieren, eigene Download-URLs gezielt freigeben. Abbruch-/Wechseltests. | OFFEN, Abschlusskorrektur |
| R09 | Exporttests: Originalbytes, persistente Einzelaktionen, separater Viewer, Sessionwechsel. | OFFEN, B13/Browser |
| R10 | App: Fokussierung tatsächlich erfolgreich prüfen; deaktivierter/entfernter Trigger -> geeigneter Ersatzfokus. | OFFEN, Abschlusskorrektur |
| R11 | TranscriptImportGuide: statisches whiteSpace-Inline-Style in CSS Module überführen. | OFFEN, Abschlusskorrektur |
| R12 | Explizit erklären, dass versionierte Erweiterung nicht als KU-kompatibel vorausgesetzt werden darf. | OFFEN, Abschlusskorrektur |

Quellpositionen beim Review-Export: R07 DemoTranscriptDialog.tsx:145 / PendingTranscriptDialog.tsx:63; R08 useViewerDownload.ts:11–42; R10 App.tsx:671–674; R11 TranscriptImportGuide.tsx:28. Zeilennummern können sich durch K1-07 verschieben. Nicht blind anwenden; tatsächlichen Code prüfen. B02/B08-Restbefund separat bestätigen, auch wenn R02 geschlossen ist.

## 4. Verbindliche Archiv-/Formatregeln (V3 §3.1–3.5)

| Grenze | Wert |
| --- | --- |
| Gepackte ZIPs / fertiger Export inkl. Overhead | 100 MiB |
| Entpackte Ist-Summe je ZIP und Importvorgang | 200 MiB |
| PDFs je Vorgang | 100 |
| Alle Dateien/Einträge inkl. Ordner | 200 |
| Einzel-PDF | 25 MiB |
| Einzelne Textquelle inkl. Transkripte.md | 10 MiB UTF-8 |
| Transkriptseiten je Quelle / je Seite | 10.000 / 1 MiB UTF-8 |
| Pfad und Dateiname | je 255 Unicode-Codepoints |
| Kompressionsverhältnis je nichtleerem Eintrag | 100:1 |
| Gleichzeitige Archivjobs / Extraktionen / Downloads je Job | 1 / 1 / 1 |

MiB = 1.048.576 Bytes. Gemeinsame Budgets über mehrere ZIPs/lose Dateien; Export vorab/laufend/final. Einzel-PDF außerhalb der ZIP-Auswahlgrenze, unter Einzeldateigrenze. Keine automatische Aufteilung oder heimliche Limitreduktion.

- [ ] BlobReader, getEntriesGenerator mit früher Grenze, strikte lokale Header-/Überlappungsprüfung auch bei Skips; keine Dekompression für Word-/MacOS-Skips; CRC für tatsächlich extrahierte Inhalte. Keine CRC-Behauptung für unentpackte Skips. K1-06b deckt einen Teil ab (14 Archivtests); Gesamtintegration noch prüfen.
- [ ] Absolute/UNC/Laufwerks-/Traversal-/Backslash-/NUL-/Steuerzeichenpfade, Spezialdateien/Symlinks, verschlüsselte/gesplittete/verschachtelte ZIPs, unzulässige Typen, Datei-/Ordnerkonflikte und mehrdeutige normalisierte Basenames ablehnen. Keine Dateisystemextraktion.
- [ ] Sequenzielle Extraktion in begrenzenden WritableStream; deklarierte und tatsächlich ausgegebene Bytes prüfen. Vor fachlichen Writes Struktur validieren; bei Struktur/CRC/Limit keine Writes aus betroffenem Archiv. Gültige Struktur mit fachlichen Teilfehlern getrennt melden.
- [ ] Export: sequenzielle Original-PDFs, nur gezielte bestätigte Transkripte, keine ungespeicherten Viewer-Drafts, keine erfundene Snapshot-Garantie; erkannte Versionswechsel abbrechen; Store (level 0), finaler Download nur nach Erfolg, eigene URLs widerrufen.
- [ ] KU-Dateiname `MiniDoc_<sicherer Label>_<YYYY-MM-DD>.zip`; PDFs flach; `Transkripte.md` immer (leer = keine Transkripte); Kollisionsnamen identisch in ZIP/Markdown, Umbenennungen berichten.
- [ ] KU-Parser für Altformat unverändert; Export mit demselben Parser rückprüfen; Marker `<!-- VIA.MiniDocs transcript-format: 1 -->` nur für versionierte Grammatik, Metadaten JSON-Objekt mit exakt date/topic/title/tags (string/null), Seiten JSON-Strings pro Zeile, positive eindeutige Seiten, UTF-8-Limits und NUL-Ausschluss, unbekannte Version ablehnen. Unicode, CRLF, Leerraum, Steuerüberschriften, leere Seiten prüfen. Keine stille Veränderung.
- [ ] Metadatenregeln D7: Thema informativ, Datum nur bei fehlendem Datum, Titel nur bei Defaulttitel, Tags ergänzen nach Komma-/Semikolon-Grammatik. Nicht darstellbare Tags ausdrücklich melden; keine neue Tag-Grammatik. Inhaltsgleichheit von fachlicher Metadatenübernahme unterscheiden.
- [ ] Einzige neue direkte Abhängigkeit @zip.js/zip.js exakt 2.25.1, vorhandene API/Lockfile/Integrität und Audit-Nachweis prüfen. cross-spawn-Auflösung 7.1.0, `npm ls cross-spawn --all`, `npm audit`, `npm audit --omit=dev` sind im früheren AP02-VERIFICATION mit PASS/0 Befunden dokumentiert; nicht als neu ausgeführt ausgeben. Kein force-fix.

## 5. Funktions- und Browserabnahme (V3 + Ergänzung)

Isolierter Demo-/persistenter Testhost, keine Kundendaten. MiniDocs-Test.cmd Menü 6 bzw. 4 gemäß Ergänzungsauftrag, tatsächliche lokale URL verwenden. Browser, Version, Viewport, Theme, Teststand, Beleg dokumentieren. Keine Secrets in Berichten. Alle nachfolgenden Checkboxen sind bei Erstellung offen, auch wenn einzelne Unit-/React-Tests bereits erfolgreich sind.

- [ ] A01 Einzel-PDF: Liste/Kachel/Auswahl/Overlay/separater Viewer, Demo-Original und importierter Blob sowie persistenter Originalabruf; SHA256 der Originalbytes vergleichen. Kein Fremd-/Trash-Zugriff. R08/R09.
- [ ] A02 Synthetisches Demo-PDF: Kennzeichnung, Lesbarkeit, Seitenzahl/Text mit PDF.js, Streamlängen/XRef/Offsets/Escaping, Umlaute/ß/Euro, nicht darstellbare Zeichen/überlange Inhalte klar ablehnen. Kein synthetischer Ersatz fehlender Original-Demodateien.
- [ ] A03 Mehrfach-ZIP: PDF-Inhalte und Transkripte.md, Auswahl bleibt korrekt, kein Papierkorb/Fremdbestand; leere Begleitdatei und Fehler ohne fertigen Download.
- [ ] A04 Themen-ZIP: 0/1/n, Unterbaum inklusive paginierter Ergebnisse, unabhängiger Suchfilter; Kollisionen inkl. Suffixen, konsistente Header und Bericht.
- [ ] A05 Gemeinsamer Picker/Drop: PDF/ZIP/MD/MARKDOWN/TXT, Word-Hinweis direkt/im Archiv/im Dialog, unbekannte Typen, MacOS-Skip, Teilfehler und pro Quelle/Entry korrekte Status. Drop auf Papierkorb weiter abweisen.
- [ ] A06 Reimport ZIP in separaten Testworkspace: Original-PDF-Hashes, Transkriptinhalt/Seiten, zwei gleichnamige PDFs mit unterschiedlichen Transkripten, keine Überschreibung; D7-Metadatenregeln separat nachweisen.
- [ ] A07 KU-Altformat, Vorlage, versionierte Variante, Sonderfälle, unbekannte Version, nicht darstellbare Tags, keine stille Textveränderung, R12.
- [ ] A08 Pending: Transkript zuerst/PDF zuerst, fehlendes PDF, mehrere gleichnamige Kandidaten, fehlgeschlagenes PDF mit gleichnamigem Bestandsdokument, vorhandenes Transkript, expliziter Replace, Discard, Seitenzahl, atomare Übernahme. Suche/Viewer bleiben konsistent.
- [ ] A09 Demo-Reset nach Änderungen, Pending/Trash soweit vorhanden/Undo, aktive Suche/Filter/Viewer/Dialoge, verspätete Importe und alte Viewer-Tabs, Abbruch/mehrfacher Reset, Preferences erhalten; kein persistenter Reset.
- [ ] A10 Archiv-Negativfälle und alle Grenzen aus Abschnitt 4, Strukturfehler ohne fachlichen Write, gültige Struktur mit Teilfehlern; keine Dekompression von Skips.
- [ ] A11 Abbruch und Sessionwechsel, Unknown-Remote-Write: keine automatische Wiederholung, keine weiteren Writes, bestätigte Teiloperationen bleiben bestätigt; keine verspäteten UI-Updates oder unvollständiges ZIP als Erfolg. R08/R09.
- [ ] A12 Ressourcenprobe B13: kleines und grenznahes zulässiges Archiv, Ein-/Ausgabe-Bytes, Laufzeit, beobachteter Speicher (Messmethode/Umgebung/Peak bzw. nachvollziehbare Grenze), Abbruch, URL-/Reader-/Writer-/Blob-Freigabe und Wiederholbarkeit. Payload-Limit nicht als Heap-Limit ausgeben. Bei nicht tragfähiger Grenze Blocker melden, kein heimlicher Architektur-/Limitwechsel.
- [ ] A13 Accessibility/Design: Tastatur/Fokus einschließlich deaktiviertem Trigger und echtem Drop, Escape, sichtbare Statusmeldungen, Screenreader soweit DoD fordert, Light/Dark, KU-Referenz und dokumentierter Viewport; R10/R11. Keine unbelegte visuelle Gesamtfreigabe.
- [ ] A14 D7/AP01: beide ETags, 412/428, parallele Pending-Zuweisung und Seiten-/Replace-All-Konflikte, fremde/fehlende Kandidaten, Doppeleinreichung, Wiederanlauf/Teilfehler; atomare Metadaten-/Pending-Bereinigung, Suche, Papierkorb-Regressionsschutz. Bestehende API-/PostgreSQL-Nachweise zuordnen und notwendige gezielte Prüfungen ausführen.

## 6. Abschlussgates – Reihenfolge nach K1-07

- [x] G01 K1-07-Bericht und aktuellen gezielten Export prüfen. B08/B09, R07 sowie B02-Mischimport-Restbefund unabhängig reviewen; neue Befunde mit Datei, Ursache, Priorität und Abnahmekriterium ergänzen.
- [ ] G02 Restbefunde B04–B07/B12 und R07–R16 mit B13/B14 sinnvoll bündeln. Kein unnötiges Neuschreiben bereits bestandener Funktionalität. Sol 6.2 Gering bevorzugt; bei nachgewiesenen Problemen Modell/Denkintensität gezielt erhöhen. Jeder TAK selbstgeprüft, kein paralleler Schreibzugriff auf überlappende Dateien.
- [ ] G03 Vollständiger Soll-Ist-Abgleich V3 AP02.1–.6, Ergänzung, B01–B14, R01–R16, M7/D7/AP02-Tickets, AGENTS, Masterplan, DoD, Engineering-Standards und relevante Architektur/ADRs/KU-Inventar. Originalaufträge Codex tatsächlich verfügbar machen; nicht nur frühere Zusammenfassungen verwenden. AP02.1–.6 einzeln belegen. Abweichungen und unvollständige Tests offen ausweisen.
- [ ] G04 Gezielte Tests und abschließendes `npm run check` (Format, TypeScript, ESLint, Stylelint, Vitest, Vite-Build). Keine Tests abschwächen/überspringen. Aktuellen Gesamt-Diff und ungetrackte neue Dateien prüfen; keine Redundanz durch separate identische Gates.
- [ ] G05 Funktionaler Browserlauf `npm run test:e2e -- --functional` im Frontend, aktuelle Testumgebung gemäß Testvertrag, einschließlich neuen AP02-Szenarien. Aktueller K1-08a-Nachweis: 14/14 am 03.12.2026 (Abschnitt 9); AP01-Basis 13/13. Ergänzende manuelle A01–A14-Abnahme protokollieren.
- [ ] G06 Erforderliche projektweite Abschlussverifikation gemäß gültiger DoD und aktuellem Verifikationsvertrag. Backend-/API-/PostgreSQL-Pflichtprüfungen und Release-Nachweise im betroffenen Umfang; früherer 557er Debug-Nachweis ist kein aktueller Release-Nachweis. FULL bei vorgeschriebener Gesamtprüfung; FAST nicht als Ersatz. Keine mehrfachen identischen Backend-Zwischenläufe ohne Grund.
- [ ] G07 Unabhängiges Schlussreview am tatsächlichen Endstand, Qualität/Sicherheit/Session-/Mandantentrennung/Originaltreue/Ressourcen/Tests prüfen. Offene Findings nicht allein wegen Deadline schließen. Abschlussbericht mit tatsächlichen Befehlen, Exitcodes, Zahlen, Diff, SHA, Risiken und Abnahmen.
- [ ] G08 `docs/AP02-VERIFICATION.md`, Masterplan und Tickets aktualisieren: gültiger Iststand, keine Historie im Masterplan; AP01-Git-Status anhand Repository korrigieren, veraltete AP02-/M7-/D7-Aussagen nur nach Beleg ändern, reale Freigaben offen lassen. Chat-ABC-Optimierung mit gemessenem Nachweis, kein behaupteter gleichartiger FULL/FAST-Prüfumfang. AP02-Checkliste mit Abschlussnachweisen versehen.
- [ ] G09 Git-Abschluss erst nach ausdrücklicher Freigabe: Ausgangs-/Enddiff, vollständige explizite Freigabeliste inkl. neuer Dateien, Geheimnis-/Whitespace-Prüfung, keine lokalen Referenzen/Secrets/Testdaten; HEAD/main/Remote prüfen. Freigegebenen Commit/Merge/Push kontrolliert durchführen und tatsächliches Remote-main abgleichen. Keine eigenmächtige Git-Mutation.

## 7. Nicht mit AP02 verwechseln / nachgelagerte Arbeit

AP02-Abschluss bedeutet nicht vollständige V1-Produktivfreigabe. Laut Masterplan/Tickets bleiben u.a. AP03/AP04/UI-POLISH/M8, AP07-Skalierung, AP08-Gesamt-Accessibility, AP10/AP12-reale VIA.Docs-/Zielserverabnahme, DEPLOY-01, ADMIN-V1-Restpunkte, D8/SEC-01–15, Backup/Restore/Monitoring, PERF-01 und Betreiberfreigabe separat zu verfolgen. Die Bezeichnungen und deren aktueller Status sind im maßgeblichen Repository zu prüfen; keine zusätzliche Umsetzung im AP02-TAK beginnen. Keine echten Kundendaten, keine externen Writes/Produktivzugriffe ohne Freigabe. Demo und persistente Workspaces getrennt, VIA.Docs nur serverseitig.

- [ ] Nach AP02: vereinbarte KI-Entwicklungsstrategie in `docs/AI-DEVELOPMENT-STRATEGY.md` verankern, AGENTS-Referenz und TAK-/Effizienzbericht-Vorlagen prüfen (`CODEX-TASK-TEMPLATE.md`, `CODEX-EFFICIENCY-REPORT.md`); tatsächliche Messwerte, Fehlversuche und Nacharbeit statt unbelegter Kontingentversprechen. Eigener Dokumentationsumfang, nicht parallel zu Codex an denselben Dateien.
- [ ] Restplanung für das Gesamtprojekt anhand aktuellem Masterplan/Tickets separat aktualisieren; keine Behauptung, alle V1-Aufgaben seien durch AP02 geschlossen.

## 8. Quellen und Evidenzgrenzen

- `AP02-Codex-Auftrag-V3.md` (02.12.2026, §§1–7) und `AP02-Ergaenzung-und-Abnahme.md`: in dieser Erstellung direkt gelesen; genaue Anforderungen bleiben dort verbindlich.
- Chat-ABC-Export `VIA.MiniDocs.20261203-115456-372dc82cbdaa402f80bb0d117f3a1e51.chatabc.context.zip`: Manifest/169 Hashes/CRC geprüft; AP02-VERIFICATION, Masterplan, relevante Tickets und DoD gelesen. Export ist kein live Repository.
- Chat-ABC-Reports FULL-Vertragsinstallation und K1-06b (APPLIED, FINAL_TARGET_HASHES PASS, VERIFICATION-APPROVAL-STORAGE SAVED); Codex-Berichte K1-04/05; bisherige Reviewbefunde aus diesem Chat. K1-06b-Paket-SHA256: `a72dd454121e115c3094e6d6005d92ec723e71e492f39c63d4f40912e59492b5`.
- AP02-Ausgangsregression laut V3: 557 Backend, 390 Vitest, 13 funktionale Playwright-Tests. Historische Nachweise gemäß AP02-VERIFICATION, keine neuen Laufzeittests durch Erstellung dieser Liste.

Die Checkliste hält den damaligen Stand fest. Sie ersetzt weder den aktuellen Soll-Ist-Abgleich noch eine Produktabnahme. Die Statuswerte dieser Referenz werden bei späteren Übergaben nicht fortgeschrieben.

## 9. Historischer Übernahme- und Nachweisstand – K1-08a

Dieser Abschnitt hat bei Statuswidersprüchen Vorrang vor den historischen Angaben in Abschnitten 1–3 und 8. Er ist kein endgültiger Freigabevermerk.

### Nachweise

- K1-07: Codex meldete 470/470 Frontend-Tests (55 Dateien), gezielt 102/102 in 7 Dateien. Das unabhängige Review identifizierte R07 weiterhin offen sowie R13–R16.
- K1-08: Codex durch Kontingent unterbrochen; kein vollständiger Abschlussbericht. Export 03.12.2026 12:25:45 (278 Dateien) ist der überprüfte Zwischenstand. Keine Git-Mutation.
- K1-08a: Chat ABC APPLIED, Package-SHA256 `1fb81f35a611f6db5b428b7d559d0b8cf7788167c465fadbf783cb52ea9e8aab`; einzige Paketdatei `frontend/e2e/files.pw.ts`, Ziel-SHA256 `05e7cb061fe6b2eedfc7f199561c8fa3ddd0ee443afcec86a09ffb341730fb3e`. FAST mit konservativ umfassendem Prüfumfang, 284,098 s.
- Frontend `npm run check`: Exit 0, 482/482 Vitest in 57 Dateien; Format, TypeScript, ESLint, Stylelint und Produktionsbuild PASS. Backend Debug/Vertragscheck PASS; Baseline 556/557 (Exit 1), Post-Change 557/557 (Exit 0). Name/Ursache des Baseline-Fehlers nicht im Bericht. Kein Nachweis der Behebung durch die E2E-Dateiänderung; sporadischer Fehler bleibt zu diagnostizieren. Zielhash und zielbezogener Whitespace-Check PASS, kein Gesamt-Diff-Nachweis.
- `npm run test:e2e -- --functional`: erfolgreicher Abschluss, 14/14 Playwright in 52,0 s, xUnit-Wrapper 1/1, gesamter Build/Test 60,6 s. E2E-TypeScript vor Build gemäß Runner. Keine Wiederholung desselben Laufs ohne relevante Änderung oder konkrete Diagnose.
- Roundtrip: zwei unterschiedlich benannte PDFs, Originalbytes per Vergleich/SHA256, Export-Transkript, Reimport in separaten Testworkspace, neue IDs, bestätigte Pending-Zuordnung, gespeicherte Seiten und erneuter Originaldownload. Gleichnamige Originale mit unterschiedlichen Transkripten und vollständige D7-Metadatenprüfung dadurch nicht allein nachgewiesen.
- Browser-Fixture: eigener kurzlebiger PostgreSQL-Container, HTTPS-Loopback, VIA.Docs-Testdoubles. Kein realer VIA.Docs-Nachweis. Antiforgery-Cache-Warnungen beobachtet. Key-Ring-Startfehler und drei nicht unterstützte Protection-Envelopes beobachtet; Ursache nicht nachgewiesen. `docs/ENDSPURT-03-ACCEPTANCE.md` nennt die Key-Ring-Startmeldung bereits als offenen D8-Nachweis. Nicht ignorieren, keine produktive Security-Konfiguration ändern.

### Aktuelle Statusmatrix

| Bereich | Aktueller Status / Rest |
| --- | --- |
| B01–B03 | Implementiert, gemeinsames Frontend-Gate PASS; gezielte manuelle Abnahme offen. |
| B04–B07 | Exportkern implementiert, automatisierte Nachweise inkl. Roundtrip vorhanden; vollständiger Kollisions-/Metadaten-/Formatabgleich offen. |
| B08/B09 | Implementiert, gemeinsames Gate PASS, R13–R16 unten beachten; vollständiger Soll-Ist-Abgleich offen. |
| B10/B11 | Implementiert, gemeinsames Gate PASS, Teile des Originalbyte-Exports im Browser bestätigt; visuelle Abnahme und vollständige Aktionsmatrix offen. |
| B12 | Lazy-Loading und Archivpipeline implementiert; Enddiff und Architektur-Schlussreview offen. |
| B13 | Node-Ressourcenprobe PASS; Browser-Speichergrenze und vollständiger Freigabenachweis nicht aus diesen Werten ableitbar. |
| B14 | OFFEN: AP02-VERIFICATION, Masterplan, Tickets, vollständige Abschlusscheckliste nach Endabnahme aktualisieren. |
| R01–R06 | Vorherige Review-/Testnachweise gelten für den jeweiligen Stand; R02-Mischimport im K1-07-Test nachgewiesen. |
| R07 | Dateityp-/Word-Hinweise im K1-08-Zwischenstand korrigiert, Frontend-Gate PASS; Word-Hinweis im persistenten Picker im Browser bestätigt. |
| R08 | Downloadzustand/Abort/URL-Lebensdauer korrigiert, `useViewerDownload.test.tsx` 1/1; vollständige Scope-/Viewer-Aktionsmatrix noch prüfen. |
| R09 | Bytegenauer Einzel- und ZIP-Download/Reimport im Browser bestätigt; vollständige Viewer-/Session-Matrix offen. |
| R10 | Ersatzfokus für deaktivierte, entfernte und nicht fokussierbare Auslöser korrigiert; Regressionen PASS. |
| R11/R12 | CSS Module und KU-Kompatibilitätshinweis im Export vorhanden; Frontend-Gate PASS; Sichtprüfung offen. |
| R13 | Verschachtelte ZIPs strukturell ablehnen, auch Reporting; K1-08-Korrektur und Archivtests vorhanden, 19/19 PASS; kein Write bei Strukturfehler im Schlussreview prüfen. |
| R14 | Importherkunft ohne starke Retention der File-Objekte (WeakMap) implementiert; Freigabe/Retention im Schlussreview prüfen. |
| R15 | Bereits ermittelte Ergebnisse bei Vorbereitung, Fehler und Abbruch erhalten; K1-08 verbessert, abschließender Status-/Fehlerpfadreview offen. |
| R16 | Kompakte Importstatus statt vollständiger Transkriptobjekte; K1-08 implementiert, Korrelation und aktualisierte Begründung im Schlussreview prüfen. |

### B13 – gemessene Ressourcenprobe

Quelle: `archiveResources.test.ts` (Node-Vitest-Umgebung, process.memoryUsage, 5-ms-Sampling sowie Start-/Endmessung; gerundete MiB). Windows-Testlauf aus K1-08a. Künstliche PDF-Payloads mit PDF-Header, keine PDF-Rendering-Messung.

| Vorgang | PDF-/ZIP-Bytes | Zeit | RSS Start/Peak MiB | Heap/ArrayBuffers Peak MiB |
| --- | --- | --- | --- | --- |
| Export klein | 32768 / 33044 | 11 ms | 75 / 76 | 21 / 1 |
| Import klein | 32768 / 33044 | 5 ms | 76 / 76 | 22 / 1 |
| Export grenznah | 100663296 / 100663968 | 271 ms | 76 / 443 | 23 / 360 |
| Import grenznah | 100663296 / 100663968 | 276 ms | 443 / 443 | 20 / 360 |
| Importabbruch | grenznah | 6 ms | 410 / 412 | 17 / 327 |
| Exportabbruch nach erster PDF | 2 x 1 MiB vorgesehen | 13 ms | 412 / 412 | 17 / 327 |

Übergrößenablehnung und erneuter kleiner Job im selben Test PASS. Kein `AP02_AFTER_GC` im Bericht; keine Behauptung vollständiger Speicherfreigabe nach GC. Die beobachteten Peaks sind weder absolute Maxima noch garantierte Browsergrenzen. A12 bleibt bis zum vollständigen Ressourcenreview offen.

### Nächste Schritte

1. Manuelle AP02-Abnahme A01–A14 mit konkreten Teilnachweisen, zunächst Demo über Menü 6 von MiniDocs-Test.cmd, danach isolierter persistenter Host über Menü 4. Keine erneute Durchführung identischer bereits automatisiert belegter Teilfälle ohne Grund; visuelle und native Bedienabnahme separat.
2. Sporadischen Backend-Baseline-Fehler anhand vorhandener TRX-Diagnose identifizieren; wenn nicht verfügbar, fehlenden Nachweis protokollieren und bei reproduzierbarer Auffälligkeit gezielt diagnostizieren. Kein blindes Wiederholen.
3. G03/G07 Soll-Ist-/Schlussreview, G06 erforderliche Release-/Gesamtverifikation und G08 Dokumentationsabschluss. G05 funktionaler Browseranteil PASS, manuelle A01–A14 noch nicht vollständig.
4. G09 ausschließlich nach ausdrücklicher Git-Freigabe. AP02 und V1-Produktivfreigabe getrennt.
