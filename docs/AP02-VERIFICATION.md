# AP02 – Verifikationsnachweis

Stand: 03.12.2026
Branch: `codex/ap02-import-export`
Ausgangs-HEAD: `fe89bcf302f9ef4e77ed96628ee1917e5179adef`

## Ergebnis

**AP02-K1-03a / B02 – Reviewkorrekturen R01–R06:** Der lokale Demo-Transkriptimport, die automatische eindeutige Zuordnung in beiden Importreihenfolgen, die atomare manuelle Zuordnung und die Workspace-Scope-Absicherung sind umgesetzt. Der Mischimport verarbeitet alle PDFs vor der Transkriptzuordnung. Weitere Drops bei offenem Demo-Importdialog werden sichtbar abgewiesen. Direkte PDF-Importe verwenden denselben Abbruch- und Scope-Schutz wie Archivimporte. Escape gibt den Fokus an den Ausgangspunkt zurück.

AP02 insgesamt bleibt unvollständig. Die übrigen Reviewbefunde, unabhängige Prüfung und manuelle Abnahme sind durch diesen B02-Auftrag nicht abgeschlossen. Die Tests belegen den hier implementierten Frontendumfang; sie ersetzen diese Abnahmen nicht.

## AP02-K1-07 – Importorchestrierung und Importbericht (B08/B09)

- Unabhängiger Ausgangsnachweis K1-06b durch Chat ABC: 461/461 Frontend-Tests, vollständiges Frontend-Quality-Gate PASS, FAST-Verifikationsdauer 52,588 Sekunden.
- Picker und Fenster-Drop teilen in Demo und persistentem Modus einen Vorgang. Der vorhandene ZIP-Kern prüft Struktur und die gemeinsamen Budgets vor PDF- oder Transkriptwrites. Die strukturgeprüften Einträge behalten ihre Herkunft. macOS-Metadaten, Verzeichnisse, Word-Dateien und unbekannte Typen werden mit Grund übersprungen.
- Lesefehler einzelner PDFs oder Transkripte lassen unabhängige Dateien weiterlaufen. Blöcke für mitgelieferte, fehlgeschlagene PDFs bleiben im Bericht zur Klärung und werden erst nach einem gezielten erneuten Import zur Zuordnung angeboten. Gleichnamige Bestandsdokumente erhalten diese Transkripte nicht automatisch.
- Der Bericht zeigt die Ergebnisse je Quelle und Eintrag und trennt bestätigte Teilerfolge von Warnungen, Konflikten, Fehlern, übersprungenen, abgebrochenen, unbestätigten und nicht gestarteten Operationen. Die ursprüngliche Upload-Request-ID bleibt sichtbar. Ein ungeklärter Remote-Upload hält nachfolgende PDF- und Transkriptwrites an. Beim Benutzerabbruch wird ein bereits versandter Upload über den vorhandenen Statuspfad geklärt. Ein Sitzungswechsel oder Demo-Reset verwirft verspätete Ergebnisse.
- Gezielter Lauf: PASS, Exit 0, 102 Tests in 7 Dateien.
- Vollständiges Frontend-Gate: PASS, Exit 0, 470 Tests in 55 Dateien und Produktionsbuild. Git-Diff- und Whitespace-Prüfung einschließlich der betroffenen ungetrackten Dateien: PASS, Exit 0.
- Die Änderungen betreffen das Frontend und diese Dokumentation. Browser- und Produktabnahme einschließlich Prüfung in Light und Dark stehen aus.

## AP02-K1-05 – Importvorlage und Exportaktionen (B10/B11)

- B10: Demo- und persistenter Dialog erklären das KU-Format und das versionierte MiniDocs-Format. Die Markdown-Vorlage ist als Transkripte_Vorlage.md verfügbar und mit dem bestehenden Parser geprüft. Picker und Dialog-Drop verwenden den jeweiligen vorhandenen Importzustand.
- B11: Einzelaktionen in Liste und Kacheln sowie im Overlay und separaten Viewer laden ein PDF über den vorhandenen PDF-Leser. Dieser bevorzugt Originaldateien und erzeugt synthetische Demo-PDFs über den bestehenden Generator. Auswahl- und Themenexport behalten ihre ZIP-Regeln bei. Ein expliziter Themenexport erzeugt auch für ein Dokument ein ZIP.
- Gezielter Lauf: PASS, Exit 0, 44 Tests in 6 Dateien.
- Vollständiges Frontend-Gate: PASS, Exit 0, 457 Tests in 55 Dateien und Produktionsbuild. Git-Diff- und Whitespace-Prüfung einschließlich der betroffenen ungetrackten Dateien: PASS, Exit 0.
- Browser- und Produktabnahme stehen aus. Die Korrekturen betreffen ausschließlich das Frontend und diese Dokumentation.

## AP02-K1-04 – Demo-Reset (B03) und B02-Restbefunde

- „Demo-Daten neu laden“ steht in den Demo-Einstellungen zur Verfügung. Erst die Bestätigung stellt den Ausgangsbestand aus Dokumenten, Transkripten, Themen und Tags wieder her. Lokale Importe, Vormerkungen, Auswahl, Suche, Filter, Dialoge und Undo werden zurückgesetzt. Theme, Ansicht, Sortierung, Zoom und Öffnungsmodus bleiben erhalten.
- Der Reset wechselt die Demo-Sitzung innerhalb derselben App. Er bricht laufende Archivvorgänge ab, verwirft verspätete PDF- und Transkriptresultate und entwertet die Kennung früherer Viewer-Tabs. Entfernte PDF-Vorschauen werden abgemeldet, ausstehende Download-URLs widerrufen.
- B02 R04 ist durch verzögerte Importe bei weiterbestehender App geprüft. B02 R05 verwendet nach Escape das ausgewählte Thema als Ersatzfokus, wenn beim Drop der Dokumentkörper aktiv war.
- Der fehlgeschlagene PDF-Mischimport mit gleichnamigem Bestandsdokument bleibt B08 zugeordnet. Browser- und Produktabnahme stehen aus.
- Ausgangsstand laut unabhängigem Chat-ABC-Nachweis: 448 Frontend- und 557 Backend-Tests bestanden. Der aktuelle Änderungssatz betrifft ausschließlich Frontend und Dokumentation. Der Backend-Diff ist leer, der Verifikationsnachweis unter .chatabc blieb bytegleich.

| Prüfung | Ergebnis |
| --- | --- |
| Gezielte Tests | PASS, Exit 0, 36 Tests in 5 Dateien |
| Frontend-Gate | PASS, Exit 0, 454 Tests in 55 Dateien und Produktionsbuild |
| Git-Diff und Whitespace einschließlich betroffener ungetrackter Dateien | PASS, Exit 0 |

## B02 – lokaler Demo-Transkriptimport

- Eindeutige, konfliktfreie Dateinamen werden unabhängig von Großschreibung und Unicode-Normalform automatisch zugeordnet, wenn Transkript oder PDF zuletzt eintrifft.
- Fehlende oder mehrdeutige PDFs, doppelte Transkriptköpfe, vorhandene Transkripte und nicht passende Seitenzahlen bleiben vorgemerkt. Manuelle Auswahl, ausdrückliche Ersetzbestätigung, Abbruch und Verwerfen bleiben verfügbar.
- Ein Pending-Eintrag wird zusammen mit der Dokumentänderung atomar übernommen. Veraltete Dokumentreferenzen, wiederholte Zuordnungen und gleichzeitige Einträge können weder Pending verlieren noch ein Dokument still überschreiben.
- Bekannte Metadaten werden verlustarm übernommen: gültiges Datum, Titel nur für den noch generischen Dateinamen-Titel sowie bekannte Tags. Das importierte Thema ist rein informativ und ändert die Themenzuordnung nicht. Seitenzahlen und Eingabereihenfolge werden erhalten und gemeinsam von Übersicht, Suche und Viewer verwendet.
- Dateilesen nach Dialogschluss oder Scopewechsel wird verworfen. Lokale Demo-Aktionen gehen ausschließlich durch den lokalen Workspace-Reducer; die persistente Importkomponente und der PDF-Transfer wurden nicht geändert. Es wurden keine Bibliotheken oder Styles ergänzt.

| Prüfung B02 | Ergebnis | Nachweis |
| --- | --- | --- |
| Gezielte Unit-/Komponententests | PASS, Exit 0 | 4 Dateien, 27 Tests einschließlich Mischimport mit zwei gleichnamigen PDFs, Ablehnung weiterer Drops, Escape-Fokusrückgabe und verspätetem PDF-Ergebnis |
| `npm run check` | PASS, Exit 0 | 55 Testdateien, 448 Tests; Format, TypeScript, ESLint, Stylelint und Produktionsbuild erfolgreich |
| `git diff --check` | PASS, Exit 0 | Nach dem Dokumentationsabgleich ausgeführt |

## Implementierter Umfang

- Mehrere PDFs und Transkripte als ZIP importieren und Dokumente in einem ZIP exportieren; Original-PDF-Bytes bleiben unverändert.
- Transkripte mit dem vorhandenen D7-Vertrag exportieren und importieren; bestehende KU-Altformate bleiben unterstützt.
- ZIP-Struktur, CRC, Pfade, Datei-/Verzeichnisüberschneidungen, Dateinamenskollisionen, Entry-Anzahl, Größen, Kompressionsverhältnis und Seitenzahl vor Übernahme begrenzen.
- Für synthetische Demo-Dokumente ohne Original-PDF ein kleines textbasiertes Demo-PDF erzeugen. Das PDF ist als generiert markiert; nicht unterstützbare Zeichen und überlange Inhalte werden ausdrücklich abgelehnt.
- `@zip.js/zip.js` 2.25.1 als direkte Abhängigkeit. Transitive `cross-spawn`-Auflösung auf 7.1.0 festgelegt.

## Korrekturstand AP02-K1

Der Exportkern wurde auf sequenziell geladene PDF-Quellen mit laufendem Größenbudget, deterministische Kollisionsnamen einschließlich Transkriptköpfen und eine bedarfsgeladene ZIP-Verarbeitung umgestellt. Die zuvor begonnene begrenzte PDF-Lesefunktion und die leere Store-Begleitdatei bleiben erhalten. Der korrigierte Exportkern wurde am 03.12.2026 per Chat ABC erfolgreich angewendet: 557/557 Backend-Tests vor und nach der Änderung, 416/416 Vitest-Tests, Formatierung, Typecheck, ESLint, Stylelint, Build, API-Vertragsprüfung und zielbezogener Git-Whitespace-Check bestanden. Die abschließenden Browser-, Ressourcen- und Produktprüfungen bleiben offen.

Der Themenexport (B01) nutzt den vollständigen lokalen Demo-Bestand bzw. die autorisierte Themenliste und begrenzte Cursor-Abfragen je Thema. Er verwendet den vorhandenen ZIP-Kern unabhängig von Suche und Auswahl, auch bei einem Dokument. Patch 02e wurde angewendet. 427 Frontend- und 557 Backend-Tests bestanden. Browser- und Produktabnahme stehen noch aus. Der im zweiten Themenexport-Paket sporadisch fehlgeschlagene PDF-Transfer-Test wird unverändert beibehalten; der Dokument-Snapshot für den BroadcastChannel wird im Layout-Effekt des Commits synchronisiert. Die Ursache des beobachteten Testfehlers ist noch nicht abschließend nachgewiesen.

## Frühere Prüfungen aus dem vorherigen AP02-K1-Stand

Die folgende Matrix bewahrt vorherige Nachweise. Sie ist kein aktueller Abschlussnachweis für B02 oder AP02 insgesamt.

| Prüfung | Ergebnis | Nachweis |
| --- | --- | --- |
| Gezielte Unit-/Komponententests | PASS, Exit 0 | 5 Dateien, 22 Tests: Archiv, Demo-PDF, Transkript-Import/-Export und SelectionBar |
| `npm run check` | PASS, Exit 0 | 404 Vitest-Tests; Format, TypeScript, ESLint, Stylelint und Vite-Produktionsbuild erfolgreich |
| E2E-TypeScript-Prüfung | PASS, Exit 0 | Vom `frontend/e2e/run.mjs` vor dem Browserlauf ausgeführt |
| Vite-Build im E2E-Starter | PASS, Exit 0 | Erzeugte statische App im `frontend/dist`-Buildpfad |
| Funktionale Playwright-Suite | PASS, Exit 0 | `npm run test:e2e -- --functional`, 14/14 Tests; lief mit lokaler Berechtigung für Docker Desktop und isoliertem PostgreSQL-Testcontainer |
| `npm ls cross-spawn --all` | PASS, Exit 0 | `eslint@9.39.5` löst `cross-spawn@7.1.0` auf |
| `npm audit` | PASS, Exit 0 | 0 Schwachstellen |
| `npm audit --omit=dev` | PASS, Exit 0 | 0 Schwachstellen |
| `git diff --check` | PASS, Exit 0 | Nach dem Dokumentationsabgleich erneut ausgeführt |

Der Browser-Test-Fixture erzeugte und entfernte einen eigens markierten kurzlebigen PostgreSQL-Testcontainer. Weder `minidocs_browser` noch ein VIA.Docs-Dienst wurde angesprochen. Ein erster Browserlauf deckte eine falsche Testannahme zum Status importierter Transkripte auf: sie bleiben bis zur ausdrücklichen Benutzerzuordnung wartend. Der Test wurde an diesen bestehenden Ablauf angepasst und danach im vollständigen Lauf bestanden.

## Abnahmegrenze

AP02-K1 einschließlich der übrigen B01–B14-Befunde, die abschließenden unabhängigen und manuellen Abnahmen sowie der Git-Abschluss stehen aus. Die beiden im Auftrag genannten Dateien `C:\Users\Claus\Downloads\AP02-Codex-Auftrag-V3.md` und `C:\Users\Claus\Downloads\AP02-Ergaenzung-und-Abnahme.md` waren in dieser Arbeitsumgebung nicht vorhanden; der technische B02-Umfang wurde anhand der vollständigen Aufgabenübergabe und der aktuellen Projektvorgaben umgesetzt. Ein abschließender Abgleich mit diesen Originaldateien bleibt offen.

## Ergänzender Nachweis vom 03.12.2026

Der K1-12-Abschlussbericht meldet 557 Backend-, 494 Frontend- und 15 funktionale Browsertests sowie den Vertragsabgleich erfolgreich. Die anschließende Berichtkorrektur meldet 84 gezielte Tests, 494 Frontend-Tests und im Wiederholungslauf 15 funktionale Browsertests, jeweils Exit 0. Der erste Browserlauf hatte einen D7-Anmelde-Timeout. Die separate Backend-Suite wurde nach der reinen Frontend-Korrektur nicht wiederholt. Diese Angaben sind berichtete Laufresultate, keine neue Prüfung dieser Migration. Manuelle Nachabnahme und Zuordnung der ursprünglichen R17/R18-Quellen bleiben offen. Quellen und Abnahmekriterien stehen im [Masterplan](MASTERPLAN.md#51-ap02--verbindliche-grenzen-und-ablauf) und in der [Checkliste](AP02-ABSCHLUSSCHECKLISTE.md).

## AP02-06 – Importregeln und Nichtbedarf von AP02-07 (04.12.2026)

Der Projektverantwortliche hat die Regeln im TAK „AP02-06 / AP02-07 und Masterplan-Optimierung“ am 04.12.2026 freigegeben. Es gelten 10 MiB UTF-8 und 10.000 Transkriptseiten je Quelle und zusätzlich jeweils pro Importvorgang sowie 1 MiB UTF-8 pro Seite. Harmlose unbekannte Dateien und Archiveinträge werden mit einem Hinweis übersprungen. Die ZIP- und Sicherheitsgrenzen gelten weiter. [Masterplan §5.1](MASTERPLAN.md#51-ap02--verbindliche-grenzen-und-ablauf)

Picker und Fenster-Drop laufen in beiden Betriebsarten vor fachlichen Schreiboperationen durch dieselbe Archiv- und Transkriptprüfung. Die Importdialoge geben für ausschließlich nicht unterstützte Dateien direkt einen Hinweis. Unterstützte Quellen in einer gemischten Auswahl gelangen zusammen mit den übrigen Dateien in den gemeinsamen Ablauf. Der reine Zuordnungsdialog weist Dateidrops ab.

**Nachweis AP02-06-20261204-FE · PASS.** Codex, Windows, lokaler Arbeitsstand auf `codex/ap02-import-export`, HEAD `fe89bcf302f9ef4e77ed96628ee1917e5179adef` mit uncommitteten Änderungen. Der Diff dieses Auftrags enthält keine funktionale Änderung. Die autorisierte Bedingung für ENTFALLEN von AP02-07 ist erfüllt. Die ursprünglichen 2 GP bleiben am Ticket sichtbar und gehen mit 0 GP in die Fortschrittsrechnung ein.

| Prüfung | Ergebnis |
|---|---|
| `npx vitest run src/features/documents/documentArchive.test.ts src/features/documents/pdfImport.test.tsx src/features/documents/PersistentPendingImport.test.tsx src/features/documents/PersistentFiles.test.tsx` | PASS, Exit 0, 97 Tests in 4 Dateien |
| `npm run check` (Frontend) | PASS, Exit 0, 498 Tests in 57 Dateien, Format, TypeScript, ESLint, Stylelint und Produktionsbuild |

Ergänzt wurden exakte UTF-8-Grenzwertproben je Quelle, über lose Datei und ZIP gemeinsam sowie pro Seite, jeweils mit Überschreitung. Auch die Grenzen von 10.000 Seiten je Quelle und im Gesamtvorgang sind abgedeckt. Die ZIP-Skip-Probe verwendet beschädigte Nutzdaten mit intakter Archivstruktur: Der unbekannte Eintrag und die lose unbekannte Datei werden übersprungen. Ein weiterer Test prüft den verständlichen Bericht für einen ausschließlich unbekannten Fenster-Drop. Vorhandene Tests decken gemischte Typen, strukturelle Ablehnung vor einem fachlichen Import, automatische Zuordnung und den Stopp nach unbestätigten Remote-Writes ab.

Backend und API-Vertrag lagen außerhalb des Testdeltas. Die separate Backend-Suite und die funktionale Browsersuite wurden für diesen Nachweis nicht erneut ausgeführt. Die bisherigen Browserbelege bleiben ihrem jeweiligen Umfang zugeordnet. AP02-04 (unabhängiger technischer Abschluss), AP02-05 (persönliche Abnahme) und AP02-09 (Browser-Ressourcenmessung) bleiben offen.

## AP02-04 und AP02-09 – technischer Abgleich vom 04.12.2026

Nachweise `AP02-04-20261204-LOCAL` und `AP02-09-20261204-CHROMIUM`. Prüfer Codex, Branch `codex/ap02-import-export`, HEAD `fe89bcf302f9ef4e77ed96628ee1917e5179adef` mit uncommitteten Änderungen. Der aktuelle TAK ändert Test- und Dokumentationsdateien. Der D2-03-Nachweis wurde am 04.12.2026 von der steuernden ChatGPT-Zentraleinheit nach unabhängiger Prüfung des aktuellen Chat-ABC-Exports freigegeben. [D2-03-Verifikation](D2-03-VERIFICATION.md)

V3 und die Ergänzung wurden im Übergabepaket `11_VIA.MiniDocs_Abschluss_Wohlfuehlpaket.zip` unter `REFERENZEN/gutachten-zusatz` direkt gelesen. K1-08 und K1-12 liegen dort unter `REFERENZEN/review-evidence/requirements`. K1-11 ist durch die K1-12-Auftragsreferenz zur Archivherkunft und den Test der neuen Dokument-IDs nachvollziehbar. K1-12a ist durch den späteren Berichtkorrekturauftrag, dessen Laufnachweis oben und den Browserfall mit geöffneter Papierkorbansicht belegt. Für K1-11 und K1-12a lag im Paket kein eigener Auftragstext vor.

Das Paketverzeichnis, die einschlägigen Referenztexte, Repository-Dokumente und lokalen Textanhänge wurden gezielt auf R17/R18 geprüft. Gefunden wurden Verweise auf fehlende Originale, keine führenden Reviewbefunde mit Inhalt und Abnahmekriterien. R17/R18 bleiben eine konkrete Quellenlücke und sperren den technischen Abschluss von AP02-04. Die Nummern wurden keinem späteren TAK zugewiesen.

### B01–B14 und V3

| ID | Technischer Nachweis und Grenze |
|---|---|
| B01 | `topicArchive.test.ts` prüft autorisierten Unterbaum, Cursor, Suchunabhängigkeit und 0/1/n. Browserfall Themenexport prüft leere Meldung sowie ZIPs mit 1 und 2 PDFs. |
| B02 | `DemoTranscriptIntegration.test.tsx`, `DemoTranscriptDialog.test.tsx`, `pdfImport.test.tsx` und Demo-ZIP-Browserfall. NFC, Pending, beide Importreihenfolgen, Replace/Discard und sichere Zuordnung bei gleichnamigem Bestand sind abgedeckt. |
| B03 | Dieselben Integrationstests belegen Seed, Preferences und verspätete Ergebnisse. Browserfall pausiert ein Archiv innerhalb der Demo, führt Reset aus und prüft das Ausbleiben des alten Ergebnisses sowie anschließende Downloads. |
| B04 | `documentArchive.test.ts` prüft NFC, vorhandene Suffixe und gemeinsame Umbenennung. Browser-Roundtrip prüft zwei tatsächlich gleichnamige Originale mit unterschiedlichen Bytes und Seiten, unveränderte gespeicherte Namen und verschiedene Reimport-IDs. |
| B05 | `documentArchive.test.ts`, `documentArchiveDownload.test.ts` und Browserressourcenprobe. Vorabgrenzen, laufende Ist-Bytes, sequenzielle Verarbeitung, finale ZIP-Größe und Abbruch ohne Erfolgsdatei. |
| B06 | Komponententests begrenzen den PDF-Stream und prüfen gemeldete gegen tatsächliche Länge sowie Sessionabbruch. Persistente Browserdownloads vergleichen Originalbytes. Reale VIA.Docs-Anbindung gehört zur Zielabnahme. |
| B07 | `transcriptImport.test.ts`, `transcriptExport.test.ts`, `documentArchive.test.ts` und neuer Kollisions-Roundtrip. Beide Formate, Store, stets vorhandene Begleitdatei, Unicode, Markdown-Steuerzeilen, Klartext/CRLF, Metadaten, unzulässige Tags. D7-Fachmetadaten zusätzlich über D2-03. |
| B08 | AP02-06, `pdfImport.test.tsx`, `PersistentFiles.test.tsx`, Demo-/Persistenz-Browserfälle. Picker, Drop, unterstützte Formate und Skips, Struktur vor Writes, gleichnamiger Bestand und Stopp bei Unknown. |
| B09 | `pdfImport.test.tsx`, `PersistentFiles.test.tsx`, `PersistentPendingImport.test.tsx` mit Request-ID und bestätigten Teilerfolgen. ZIP-Browserfälle prüfen Bericht bei Vollerfolg und in der Papierkorbansicht. |
| B10 | `DemoTranscriptIntegration.test.tsx` und `PersistentPendingImport.test.tsx` belegen Parser-Vorlage/Picker/Drop. CSS Module und sichtbarer Hinweis zur KU-Kompatibilität im Quellcode. Persönliche Prüfung von Verständlichkeit und Darstellung bleibt AP02-05. |
| B11 | `DocumentActions.test.tsx`, `DemoTranscriptIntegration.test.tsx`, `TopicTree.test.tsx` und Browserfälle zu Auswahl-ZIP, Themenexport, Einzel- und separatem Viewer-Download. |
| B12 | App lädt `documentArchive.ts` erst in Import-/ZIP-Exportaktionen dynamisch. Der Vite-Build erzeugt einen getrennten Archiv-Chunk. `documentArchiveDownload.ts` trennt Binärleser und gezielten Transkriptabruf. Enddiff und vollständige neue Dateien geprüft. |
| B13 | Browserprobe AP02-09 unten. K1-08a-Node-Messung dient als zusätzlicher Vergleich für PERF-01. |
| B14 | Dieser Abgleich ergänzt die historischen Nachweise. R17/R18, unabhängiger Endreview, persönliche Abnahme und autorisierter Git-Abschluss bleiben separat offen. |

| Original | Zugeordnete Kriterien |
|---|---|
| AP02.1 | B07–B10, A05/A07. Parser, Metadaten, gemeinsamer Import und typisierte Ergebnisse. |
| AP02.2 | B01/B04–B07/B11/B12, A01–A04/A06/A11. Originale, synthetische Demo, Auswahl- und Themen-ZIP, sichere Grenzen. |
| AP02.3 | B05/B08/B09, A05/A10/A11. Struktur, Pfade, Limits, Teilfehler und Unknown. |
| AP02.4 | B02/B03/B09–B11, A08/A09/A13. Demo-Parität, Pending, Hilfe, Reset und Exporte. |
| AP02.5 | D2-03, B02/B08, A08/A14. D7-ETags, Workspace, Konkurrenz, Nichtüberschreiben, Persistenz und Suche. |
| AP02.6 | A01–A14 und G01–G09. Technische Läufe und ausstehende persönliche bzw. Release-Nachweise unten. |

### R01–R16

| ID | Geprüfte Referenz |
|---|---|
| R01 | `DemoTranscriptIntegration.test.tsx` und D2-03, Thema bleibt informativ. |
| R02 | `pdfImport.test.tsx`, alle PDFs vor Zuordnung, einschließlich fehlgeschlagenem gleichnamigem PDF. |
| R03 | `DemoTranscriptIntegration.test.tsx` und K1-03a, zusätzlicher Drop wird gemeldet. |
| R04 | `pdfImport.test.tsx` und neuer pausierter Archivdrop, derselbe App-Scope wechselt beim Reset. |
| R05 | `DemoTranscriptIntegration.test.tsx`, Fallback beim Body-Drop. Chromium prüft Tastaturaufruf und Escape mit Fokusrückgabe. |
| R06 | Historischer B01-Nachweis oben, Patch 02e und damalige 427/557 Tests. |
| R07 | Beide Dialoge und AP02-06, Word- und Typ-Hinweise. Persistenter ZIP-Browserfall enthält zusätzliche Word-Datei. |
| R08 | `useViewerDownload.test.tsx`, Lifecycle von Controller und URL. Separater Viewer verliert nach Abmeldung das Dokument. |
| R09 | Bytevergleiche in `files.pw.ts`, Einzel-, Auswahl-ZIP-, Viewer-Tab- und Reimport-Pfade. |
| R10 | `transcriptDialogFocus.ts` und `DemoTranscriptIntegration.test.tsx`, Ersatzfokus bei deaktiviertem, entferntem oder nicht fokussierbarem Auslöser. Native Sonderfälle bleiben AP02-05. |
| R11 | `TranscriptImportGuide.module.css`; visuelle Beurteilung bleibt AP02-05. |
| R12 | `TranscriptImportGuide.tsx`, sichtbarer Hinweis zur versionierten Erweiterung, Parser- und Vorlagentests. |
| R13 | `documentArchive.test.ts` blockiert verschachtelte Archive. `pdfImport.test.tsx` belegt bei Strukturfehler den ausbleibenden Write. |
| R14 | App-Herkunft ist eine WeakMap, Archivherkunft ist auf den laufenden Job begrenzt. AP02-09 prüft Freigabe und Wiederanlauf. |
| R15 | `App.tsx`, `pdfImport.test.tsx` und `PersistentFiles.test.tsx`, bekannte Teilresultate und Unknown bleiben getrennt. |
| R16 | `importResult.ts` hält kompakte Statusdaten. `PersistentPendingImport.test.tsx` prüft Zuordnung, Begründung und Versionskonflikte ohne Wiederholung. |

### A01–A14 und Abschlussgates

| ID | Automatisierte Abdeckung / ausstehende persönliche Prüfung |
|---|---|
| A01 | Originalbytes in Demo/Persistenz und separatem Tab. Persönlich Liste, Kachel, Auswahl und Overlay auf Vollständigkeit prüfen. |
| A02 | `demoPdfExport.test.ts` verwendet PDF.js für Kennzeichnung, Lesbarkeit, Seiten und Zeichen. Persönlich Ausgabe und Hinweistexte prüfen. |
| A03 | Auswahl-ZIP und Inhalt im Browser, leere Begleitdatei und Negative im Archivtest. Persönlich Auswahl, Fehlerreaktion und Papierkorbausschluss prüfen. |
| A04 | Demo-Browser 0/1/n sowie Cursor/Unterbaum im Themenarchivtest. Persönlich Unterthemen und aktive Suchfilter prüfen. |
| A05 | Picker und Drop, Word-/Typ-Skip, Teilfehler und Papierkorb in Browser- bzw. Integrationstests. Persönlich nativen Picker und Betriebssystem-Drop prüfen. |
| A06 | Persistenter Browser-Roundtrip in anderem Workspace, gleichnamige Originale mit unterschiedlichen Bytes und Texten. Persönlich Stimmen von Namen und Inhalt beurteilen. |
| A07 | Versions-, Vorlage-, Tag- und Parserregressionen. Persönlich Verständlichkeit beider Formate und Warnungen prüfen. |
| A08 | Pending, spätere Zuordnung, Konflikt, Replace und Discard in Demo-/D7-Tests. Persönlich Entscheidungsliste und Rückmeldungen prüfen. |
| A09 | Demo-Reset-Integration und Browser-Scopewechsel. Persönlich Preferences, wiederholten Reset und Alt-Tab prüfen. |
| A10 | Archivtests und AP02-06, Negativfälle und Gesamtbudgets. Persönlich Fehlerdarstellung prüfen. |
| A11 | Browser-Scopewechsel, Viewer-Logout und AP02-06/D2-03 für Unknown, Abbruch und Versionsschutz. Persönlich Wiederanlauf und Statusverständlichkeit prüfen. |
| A12 | Browser-Messung AP02-09. Browser- und Hardwarevarianten sind kein Teil einer Einzelmessung. |
| A13 | Tastaturaufruf/Escape im Chromium-Lauf, Fokusregressionen in React. Persönlich Light/Dark, Kontrast, Screenreader, native Picker und Drop sowie KU-Referenz prüfen. |
| A14 | D2-03 mit isoliertem PostgreSQL, Browser-D7/Suche und Papierkorb, Pending- und Replace-All-Tests. Persönlich Ende-zu-Ende-Ablauf prüfen. |

| Gate | Stand |
|---|---|
| G01 | K1-07/-08 und unabhängige Nachweise anerkannt, R07/R13–R16 mit Iststand abgeglichen. |
| G02 | B04–B07/B12–B14 und R07–R16 im technischen Delta geprüft. |
| G03 | V3/Ergänzung und AP02.1–.6 abgeglichen. Primärquellenlücke R17/R18 offen. |
| G04 | AP02-06 und D2-03 gelten für unveränderten Produktionsumfang. E2E-Differenz wurde getrennt kompiliert und ausgeführt. Enddiff einschließlich neuer Dateien geprüft. |
| G05 | Funktionaler lokaler Browserlauf unten. Persönliche AP02-05-Abnahme offen. |
| G06 | Finale Kandidatenregression bleibt T-011-05. |
| G07 | Unabhängiges Review des Endstands und übergreifende Betreiberabnahme stehen aus. |
| G08 | Technische Nachweise im Masterplan und hier verankert. Historische Detailreferenz bleibt erhalten. |
| G09 | Autorisierter Git- und Remote-Abschluss bleibt T-012-06. |

### Ausgeführte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npx tsc --noEmit -p e2e/tsconfig.json` | Exit 0 nach Umstellung der neuen Browser-Testbarrieren auf die vorhandene TypeScript-Zielplattform. |
| `npm run test:e2e -- --functional` | Final Exit 0, 18/18 Playwright, 1/1 xUnit-Wrapper. E2E-TypeScript und Vite-Build bestanden. |
| Frontend-`npm run check` und Backend-/Vertrags-Suite | Wiederverwendet: AP02-06 mit 498/498 Frontend-Tests, D2-03 mit 558/558 Backend-Tests und Vertragsprüfung. Produktionsquellen, Verträge und Gate-Konfigurationen blieben in diesem TAK bytegleich. |

Im ersten funktionalen Lauf (Exit 1) bestanden alle 15 bisherigen Fälle. Bei den drei neuen Fällen wurden eine Fehlerklasse über ihren fachlichen Quellenbezug statt über `Error.name` geprüft, Demo-Importe vor dem Themenexport ausdrücklich zugeordnet und der bestehende Dateiname über den Dokumentinhalt statt über einen separaten Textknoten geprüft. Der zweite Lauf bestand alle 18 Fälle. Im Host erschienen erneut die historisch dokumentierten Meldungen zu Key-Ring und drei nicht unterstützten Protection-Envelopes. Der funktionale Lauf blieb erfolgreich. Der zugehörige Zielbetriebsnachweis bleibt außerhalb des AP02-Scopes.

### AP02-09 – Browser-Ressourcenmessung

Headless Chromium 159.0.8154.6 auf Windows, 1440 × 1000, Geräteskalierung 1, Deutsch. Der funktionale Lauf nutzt einen isolierten HTTPS-Loopback-Host, Einweg-PostgreSQL 18.7 und serverseitige VIA.Docs-Testdoubles. Die Ressourcenprobe verwendet die tatsächliche Archivpipeline im Browser mit synthetischen PDF-Messbytes. Die separaten Bedienfälle verwenden vollständige PDF-Dateien und echte Downloads.

Zeit ist Browser-`performance.now()` um die jeweilige Archivoperation. CDP `Runtime.getHeapUsage` wurde im Seitenkontext vor und nach jedem Schritt sowie währenddessen mit angestrebten 20 ms Intervall abgefragt. Für kurze Vorgänge liegt teils nur die Abschlussprobe vor. `usedSize` ist der beobachtete JavaScript-Heap, `backingStorageSize` der vom Browser gemeldete Backing-Storage-Wert. Die Werte erfassen weder die gesamte Prozess-RSS noch alle Worker, Browserprozesse oder kurzlebigen Zwischenwerte. Sie sind Stichproben, keine garantierten Obergrenzen. Die Playwright-Ausgabe enthält Rohbytes. Das Attachment `ap02-browser-resources.json` enthält dieselben Messdaten für PERF-01.

| Vorgang | Eingabe → Ausgabe | Zeit | JS-Heap beob. Peak | Backing Storage beob. Peak | Proben nach Start |
|---|---:|---:|---:|---:|---:|
| Export klein | 32.768 PDF → 33.052 ZIP Byte | 48,5 ms | 5,78 MiB | 10,04 MiB | 3 |
| Import klein | 33.052 ZIP → 32.768 PDF Byte | 5,9 ms | 5,96 MiB | 10,17 MiB | 1 |
| Export grenznah | 103.809.024 PDF → 103.809.728 ZIP Byte | 407,3 ms | 6,74 MiB | 243,77 MiB | 15 |
| Import grenznah | 103.809.728 ZIP → 103.809.024 PDF Byte | 277,8 ms | 6,54 MiB | 306,24 MiB | 10 |

Ein ungültiges ZIP und ein übergroßes ZIP mit 105.906.880 Byte wurden abgewiesen. Auch die übergroße Exportauswahl wurde abgewiesen. Der Importabbruch wurde an einer beobachteten Blob-Leseoperation ausgelöst. Der Exportabbruch erfolgte am Start der zweiten PDF-Quelle. Zwei Reader-Schließungen und die Writer-Schließanforderung wurden beobachtet. Beide abgebrochenen Promises endeten mit `AbortError`; ein erneuter kleiner Export und Import im gleichen Browser gelangen. Ein zusätzlicher echter Demo-Reset während eines pausierten Drops verwarf das alte Ergebnis. Bei zwei nachfolgenden Themen-Downloads wurden beide eigenen ZIP-Object-URLs nach Verwendung widerrufen. Vollständige Garbage Collection und native Prozessspeicherfreigabe wurden nicht gemessen.

**Ergebnis.** Die ChatGPT-Zentraleinheit hat AP02-09 nach unabhängigem Review (PASS) am 04.12.2026 ausdrücklich zum Abschluss freigegeben. AP02-04 ist technisch geprüft. Sein Abschluss bleibt durch fehlende eindeutige R17/R18-Originale blockiert. AP02-05, der finale Kandidatenlauf, die reale Integrationsabnahme und der autorisierte Git-Abschluss bleiben offen.

## AP02-05 – Korrekturen zur persönlichen Abnahme vom 04.12.2026

Die Auftraggeberprüfung umfasst 64 manuelle Punkte in der Demo und im isolierten persistenten Browserbetrieb. Import, Export, ZIP-Roundtrip, Papierkorb, Wiederherstellung, Datenerhalt und sichtbare Kontentrennung funktionierten grundsätzlich. Die folgenden Befunde und Prüfgrenzen bleiben vom ursprünglichen Abnahmeprotokoll getrennt.

| Befund | Ursache und Behandlung |
|---|---|
| F01 | Die Demo behandelte jede vorhandene Seitenliste als bestehende Abschrift. Der PDF-Import selbst legt ein Dokument ohne Transkript an. Die automatische Demo-Zuordnung beim späteren Upload kann bereits ein echtes Transkript hinterlegt haben. Ein erneuter Import dafür bleibt ein Ersetzfall. Ein uneditierter leerer Platzhalter blockiert die Erstzuordnung nicht mehr. Gespeicherte explizit leere Importseiten und nichtleere Abschriften bleiben geschützt. Der genaue Zwischenzustand der früheren manuellen Sitzung ist nicht protokolliert. |
| F02 | Der echte Demo-Datensatz verwendet seinen eigenen Tag-Katalog. Die alte Demo-Zuordnung ignorierte unbekannte Namen, während der Server Tags ergänzte. Erfolgreiche Demo-Zuordnungen legen fehlende gültige Tags im selben Reducer-Schritt an und verknüpfen sie. Bestehende Daten und das informative Quellthema bleiben geschützt. |
| F03 | Ein neuer Import ersetzte noch offene Berichtszeilen. Zusätzlich behauptete der Stapelhinweis unabhängig vom Ergebnis offene Konflikte. Ausstehende Berichtszeilen werden in den Folgeimport übernommen und über die stabile Import-ID aktualisiert. Der Dialog zählt bereits im Bericht aktualisierte Zuordnungen nicht ein zweites Mal. Der Hinweis auf verbleibende Entscheidungen erscheint nur bei tatsächlich übrig gebliebener Auswahl. |
| F04 | `BrowserFileDouble.GetPreviewAsync` liefert grundsätzlich `ViaDocsPreview.Fallback`. `GetContentAsync` liefert dagegen das Original aus der isolierten Testablage. Das erklärt den reproduzierbaren Unterschied im lokalen Testbetrieb. Produktiver Speicherpfad unverändert. |
| F05 | Der Provisionierungs-Seed schreibt ein synthetisches Ein-Byte-Envelope. Die Inventur lehnt solche Fixtures als inkompatibel ab. Die Anzahl hängt von den aktiven Fixtures des Laufs ab. Die Startmeldung zum Schlüsselring betrifft eine Schlüsselabfrage bei deaktivierter automatischer Erzeugung. Der kontrollierte Zertifikatsring wird separat durch `KeyRingStartup` anhand von Protect/Unprotect geprüft. Die Login- und Sitzungsfälle prüfen den funktionierenden Testhost. Welcher Framework-Aufruf die frühe Meldung auslöst, ist mit der vorhandenen Logzeile allein nicht nachweisbar. Kein Eingriff in die produktive Schlüsselverwaltung. |

Der Bericht zeigt einen typisierten Zustand mit Lösungshinweis, sichtbaren Warnungen und eingeklappten Details. Request-IDs sind ausschließlich über „Technische Diagnose“ sichtbar. Zuordnungsoptionen zeigen verständliche PDF-Merkmale ohne interne IDs. Ersetzen und Verwerfen verwenden erklärende Anwendungsbestätigungen mit Fokus auf „Abbrechen“ und Escape-Abbruch. Die Einzelbearbeitung und sichere Mehrfachauswahl bleiben verfügbar.

**Gezielte Nachabnahme:** In beiden Modi die Vorlage vor und nach einer passenden PDF-Datei importieren, sichtbaren Tag „Projekt“ und Schutz einer vorhandenen Abschrift prüfen, einzeln und mehrfach zuordnen und verwerfen. Nachträgliche Zuordnung im Bericht mit null offenen Fällen kontrollieren. Word-Skip, Teilfehler sowie einen simulierten unbestätigten Vorgang prüfen. Tastatur, Escape, Screenreader und Kontrast in Hell/Dunkel persönlich abnehmen. Vorschau im lokalen Testbetrieb als dokumentierte Einschränkung beurteilen. AP02-05 bleibt bis Review und gezielter persönlicher Nachabnahme offen. AP02-04 bleibt durch R17/R18 blockiert.

### Nachabnahme und bestätigte Demo-Parität (04.12.2026)

- Übernommene lokale Logs: `ap05-target-final.log` 106/106 Vitest in sechs Dateien; `ap05-check-final.log` erfolgreicher Produktionsbuild nach `npm run check` (genaue Testzahl und Exitcode nicht separat im geposteten Auszug); `ap05-functional.log` 19/19 funktionale Playwright, Hosttest BrowserRegression 1/1 erfolgreich. Frühere fehlgeschlagene Läufe wurden durch spätere Läufe abgelöst. Keine eigenständige Wiederholung durch die Zentraleinheit.
- Demo-Nachabnahme (Option 6): Importdialog geöffnet; Vorlage ohne PDF vorgemerkt; späterer Import von Besprechung.pdf mit automatischer Zuordnung, Tag Projekt, Titel, Datum und zwei Seiten sichtbar. Bericht 1 PDF / 1 Transkript / 0 offene Zuordnungen / 0 Fehler; Dokument im Eingang Nicht zugeordnet. Erneuter Vorlagenimport zeigt Ersetzbedarf und keine automatische Zuordnung. Tatsächlicher Bestätigungs-/Abbruchpfad noch nicht persönlich nachgewiesen.
- Projektverantwortlicher bekräftigt: alle fachlich und sicherheitsseitig möglichen Funktionen und Bedienabläufe in Demo und persistenter Anwendung gleich. Papierkorb fehlt in Option 6 (keine Löschaktion, keine Papierkorbnavigation); persistenter Papierkorb bereits nachgewiesen. Demo-Papierkorb einschließlich Wiederherstellen und bestätigtem endgültigem Löschen ist eine offene funktionale Korrektur. Keine neuen Storage-/API-Aufrufe aus der Demo. Gemeinsame Ansicht und Interaktionskomponenten bevorzugen; Zustand im Arbeitsspeicher, Reset und Ressourcenfreigabe beachten. AP01-Altbelege bleiben auf ihren persistenten Umfang begrenzt; kein neuer GP-Abschluss aus dieser Feststellung.
- Dialoggestaltung: unnötige Fieldset-Rahmen entfernen, Abschlussaktion rechts unten, Singular korrigieren. Weitergehendes UI-Polishing bleibt separat; keine optische Gesamtfreigabe. Die Korrekturen sind erst nach Apply und lokaler Verifikation als umgesetzt zu werten.

AP02-05 bleibt OFFEN; kein Fortschrittsgewinn. Weitere gezielte persönliche Prüfung und technische Verifikation des Paritätsdeltas stehen aus. AP02-04 bleibt durch R17/R18 blockiert.
## Demo-Papierkorb und Parität

Nachweis `DEMO-TRASH-20261204`. Die bestätigte Demo-/Production-Parität aus Masterplan §2 gilt für Fachfunktionen, gemeinsame UI und Bedienabläufe. Die gemeinsame Ansicht `TrashView.tsx` verwendet dieselbe Liste, Mehrfachauswahl und Löschbestätigung. `TrashPanel.tsx` behält Statusabfragen und serverseitige Wiederanlaufkorrelation. `DemoTrashPanel.tsx` verwendet ausschließlich den lokalen Dokument-Reducer. Keine Änderungen an Backend, API-Verträgen, persistenter Autorisierung oder paralleler Filterdarstellung.

- Der Demo-Reducer hält aktive und gelöschte Dokumente getrennt. Wiederherstellung erhält Original-Blob, Transkript, Tags, Thema und Metadaten. Suche, Export und automatische Zuordnung verwenden nur aktive Dokumente. Die Themenlöschprüfung berücksichtigt beide Bestände. Auswahl und verschobene Undo-Einträge werden bereinigt.
- Drag-and-drop und Auswahlaktionen verwenden dieselbe Schaltfläche und dieselben Handler. Der Importbericht bleibt auch in der Papierkorbansicht verfügbar. Endgültige Löschung erfordert eine Bestätigung, bei Abbruch bleiben Dokumente erhalten.
- Beim Verschieben wird das Overlay des betroffenen Dokuments geschlossen. Ein separater, an die Demo-Sitzung gebundener Viewer-Tab gibt seine Dokumentansicht nach der Ungültigkeitsmeldung frei. Reset invalidiert alle Tabs der alten Demo-Sitzung, bereinigt die Ansicht und verwirft den temporären Papierkorb. Beim Verschieben werden laufende Vorschauen beendet. Bei endgültiger Löschung und Reset gibt der Reducer die zuletzt im Papierkorb gehaltenen Dokumentreferenzen frei. Der Zeitpunkt der Browser-Garbage-Collection ist nicht Gegenstand des Nachweises.
- Weiterer Paritätsbefund zur Nachabnahme: Ein späterer separater PDF-Upload kann in der Demo bereits wartende, eindeutig passende Transkripte zuordnen. Der persistente allgemeine Import verarbeitet in dieser Situation nur seine aktuellen Transkriptquellen. Eine Änderung benötigt einen abgegrenzten D7/AP02-Plan für workspacegefilterte Pending-Abfrage, Versionen, Konflikte und Unknown-Stop. Die Vorschau-Fallbacks des lokalen VIA.Docs-Testdoubles sind bereits unter F04 belegt.

Gezielter Vitest-Lauf mit Papierkorb, Drag-and-drop, Pending, PDF-Import und Viewer-Transfer: 61/61 in fünf Dateien, Exit 0. Abschließendes `npm run check`: 502/502 in 57 Dateien, Format, TypeScript, ESLint, Stylelint und Produktionsbuild bestanden, Exit 0. Die separate Backend-Suite wurde wegen der unveränderten Backend- und API-Dateien nicht wiederholt.

Der funktionale Browserlauf `npm run test:e2e -- --functional` bestand in 19 von 20 Fällen, darunter beide bestehenden persistenten Papierkorbfälle. Der neue Demo-Fall erwartete zunächst einen Dialog im separaten Viewer. Der korrigierte Browserfall deckte anschließend auf, dass der Drag-Handler auch lokal einen ETag verlangte. Der lokale Pfad verwendet jetzt die bestehende Drag-Sitzungsprüfung ohne ETag. Production behält die Versionspflicht. Nach Korrektur bestand der gezielt wiederholte Demo-Fall auf dem lokalen HTTPS-Demoserver, 1/1, Exit 0. Er belegt Drag-and-drop, Einzel- und Mehrfachaktionen, Importbericht, Bytegleichheit des wiederhergestellten PDFs, Transkript, Tags, Viewer-Invalidierung und bestätigtes endgültiges Löschen. Die persistente Versionsprüfung ist im abschließenden gezielten Vitest-Lauf enthalten.
