# AP03 – Nachweis- und Abnahmematrix

Stand: 07.12.2026. Aufgabenstatus und Gewichtung ausschließlich im [Masterplan](MASTERPLAN.md). Dieses Dokument ist eine Prüfmatrix, keine Freigabe und keine zweite Statusliste.

## Tatsächlicher lokaler Integrationsnachweis 07.12.2026

Chat ABC Rückgaben: 06 FAST VERIFIED (525/525 Vitest, 14/14 Zielhashes); 07 FAST VERIFIED (526/526 Vitest, 559/559 .NET Post-Change, OpenAPI/Build PASS, 17/17 Zielhashes; einmaliger Baselinefehler 558/559, Ursache ungeklärt); 08-R2 FAST VERIFIED (535/535 Vitest, 14/14 Zielhashes, vorherigen Testmeldungsfehler korrigiert, Rollback des ersten Versuchs erfolgreich); 09 FAST VERIFIED (535/535 Vitest, 559/559 .NET vor und nach Paket, Debug 0 Fehler/0 Warnungen, OpenAPI/Typecheck/ESLint/Stylelint/Vite/Dateihashes/Git-Paketprüfung PASS, keine Verifikationsschulden). Backend-Prüfung bei 06 und 08-R2 aufgrund bestätigten unveränderten Backend-Scopes nicht erforderlich. Keine Release-, Playwright-, persönliche Abnahme- oder Produktivfreigabe behauptet. Masterplan-Skript, formelle Review-Buchung und Git-Abschluss ausstehend.

## Ausgangslage und vorbereitete Pakete (historische Vorbereitung vor den lokalen Nachweisen)

- AP03-06: Fachentscheidung am 07.12.2026 ausdrücklich genehmigt; genaue Regeln im Masterplan.
- Lokaler Ausgangsstand nach Paket 05: Chat ABC 520/520 Vitest, Debug/Vertrag/Build PASS, 4/4 Zielhashes. Separater lokaler `dotnet test backend/VIA.MiniDocs.sln`: 559/559 bestanden, 0 fehlgeschlagen, 0 übersprungen. Dieser Nachweis gilt für den Ausgangsstand, nicht für die neuen Pakete.
- Reihenfolge 06 Viewer-Metadaten, 07 Transkriptstatus, 08 Mehrfachaktionen, 09 Nachweisaktualisierung. Ausgangs- und Zielhashes jedes Pakets sowie ZIP-Integrität im rekonstruierten Export simuliert; tatsächliche lokale Rückgaben bleiben erforderlich.
- Keine neue Datenbankmigration und keine neuen Bibliotheken. Statusvertrag wird mit Paket 07 erweitert; dessen TypeScript-Abbild wurde statisch synchronisiert, nicht in der Exportumgebung aus dem laufenden .NET-Metadatenhost generiert.

## Vorläufige Exportprüfung

- TypeScript 5.8.3: `tsc -p backend/tsconfig.json` PASS; isolierter strikter TypeScript-Check für `documentOperations.ts`, `documentSummaryFromApi.ts`, `pdfTransfer.ts` einschließlich ihrer aufgelösten Fachlogikabhängigkeiten PASS. Syntaxparse aller 33 geänderten TS/TSX-Dateien PASS.
- Node-Smoke mit transpiliertem Originalquelltext: 0/1/100/101 Move und Undo, Metadatenvalidierung, veralteter erwarteter Stand, Broadcast-Metadatenvalidierung, kompakte DTO-Statusabbildung PASS.
- Kein Nachweis für vollständigen Frontend-Typecheck, ESLint, Stylelint, Vitest, Vite-Build, .NET-Build, PostgreSQL-Integration, frisch erzeugten OpenAPI-Vertrag, Playwright oder PowerShell-Masterplan-Skript in der Exportumgebung. Diese Prüfungen gehören in den Windows-Workspace. Die zum Projekt gehörenden Abhängigkeiten standen im Export nicht vollständig zur Verfügung.

## Lokale Integration und technische Abnahme (Integrationsfolge erfüllt; weitere Abnahmen offen)

Docker vollständig betriebsbereit halten; den manuell gestarteten MiniDocs-API-/Frontend-Host beenden. Im selben Workspace Pakete 06 bis 09 aufsteigend mittels Chat ABC FAST anwenden. Erst bei verifizierter Rückgabe das nächste Paket einspielen. Bei abgewiesenem Paket, Hashabweichung oder neuem Fehler anhalten; keine manuelle Umgehung, kein erneutes Einspielen bereits angewendeter Pakete. Bei einem unveränderten Baselinefehler Ursache gezielt beheben und betroffene Prüfung nachholen. Tatsächliche Testzahlen und Exitcodes aus den Rückgaben übernehmen.

Die FAST-Prüfung muss die jeweils betroffenen lokalen Gates abdecken. Für den Vertragsschritt 07 insbesondere .NET-Host/PG und `npm --prefix backend run check` (echte Generierung/Drift), für alle Frontend-Deltas `npm --prefix frontend run check`. Bereits nachgewiesene gleichwertige Läufe nicht erneut starten. Für vollständige AP03-Abnahme die noch fehlenden funktionalen Browsernachweise mit `npm --prefix frontend run test:e2e -- --functional` erbringen. Kein automatischer Austausch visueller Referenzen.

Nach Integration im Repository:

```powershell
pwsh -NoProfile -File scripts/check-masterplan.ps1 -Update
if ($LASTEXITCODE -ne 0) { throw 'Masterplan-Aktualisierung fehlgeschlagen' }
pwsh -NoProfile -File scripts/check-masterplan.ps1
if ($LASTEXITCODE -ne 0) { throw 'Masterplan-Prüfung fehlgeschlagen' }
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Git-Diff-Prüfung fehlgeschlagen' }
git status --short --branch
```

Arbeitsbaum, vollständigen Enddiff, insbesondere bereits vorhandene Änderungen und untracked Dateien, sowie Geheimnis-/Artefaktgrenzen getrennt reviewen. Keine Git-Mutation ohne autorisierte Dateifreigabe. Keine Statusgutschrift ohne Review/Fachabnahme. Testserver-Paket erst auf geprüftem eingefrorenem Stand und nach Freigabe erstellen.

## Fachliche Prüffälle (beide Modi, sofern anwendbar)

| Kriterium | Konkreter Ablauf und erwarteter Befund |
|---|---|
| AP03-01 Metadaten | PDF öffnen, Titel ändern, Datum setzen/leeren; erst bestätigte Speicherung in Viewer, Liste, Kachel und Suche sichtbar. Ungültige Eingaben bleiben editierbar. Andere Felder bleiben unverändert. |
| AP03-01 Konflikte | In zwei Tabs denselben Datensatz öffnen; nach fremder Änderung mit altem ETag speichern. Keine Überschreibung, kein automatischer Retry, Entwurf bleibt erhalten. Bei unbestätigter Antwort Stand prüfen. |
| AP03-01 Entwurf | Ändern, Schließen/Nächster/Neuer Tab wählen; Speichern, Verwerfen, Abbrechen getrennt ausführen. Abbruch erhält Eingaben. F5/Browser-Schließen nach Nutzerinteraktion warnt soweit vom Browser unterstützt. Bei bestätigtem Verwerfen keine versteckte Mutation. |
| AP03-06 Zustand | Themewechsel erhält Arbeitszustand und vorhandenen Entwurf, Suche/Sortierung/Selektion bei vorübergehendem Papierkorbwechsel prüfen. Wechsel in ein anderes Thema behält bestehende fachliche Navigationsregel; Logout/Kontowechsel darf keinen Entwurf oder Zustand des vorherigen Kontos offenlegen. |
| AP03-02 Status | Fehlendes, importiertes, bearbeitetes und ersetztes Transkript in Liste/Kachel/Suche prüfen. Seitenlöschung nach bestehender Aggregatsemantik prüfen, vorgemerkte Zuordnung und Re-Login ebenfalls. Keine zusätzlichen Transkriptseiten-GETs beim Übersichtsaufbau. Fremder Workspace bleibt ausgeschlossen. |
| AP03-05 Grenzen | 0/1/100/101, Verschieben per Dialog und DnD, Undo, Tags anlegen/zuweisen, Papierkorb, Restore und endgültiges Löschen. >100 Auswahl möglich, Aktionen gesperrt mit verständlicher Meldung. Keine stillen Teilbatches; 100 bleiben zulässig. Keine globale Taglöschung versehentlich auf 100 Dokumente beschränken. |
| AP03-03 Browser | Fokus, Tastatur/Escape, Light/Dark, kleine Ansicht, separater Tab, Filter-/Listenrefresh, realer PostgreSQL-Host, ETag-Konflikt und Fremd-Workspace nachweisen. |

Der separate Demo-Tab benötigt die besitzende Übersicht zur bestätigten Metadatenübernahme; ein ownerloser Demo-Direktlink kann nicht verlässlich in die Übersicht zurückschreiben. Keine neue Dokumentart. Nicht reproduzierbarer weißer Bildschirm und Taraks sporadischer Drag-&-Drop-Befund bleiben bis zum neuen reproduzierbaren Befund offen; keine spekulative Reparatur.
