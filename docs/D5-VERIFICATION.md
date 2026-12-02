# D5 – Implementierungs- und Verifikationsstand

**Status: lokale technische Abnahme und bestätigte manuelle Prüfpunkte bestanden; D5 insgesamt PARTIAL.** Ausgangspunkt ist Commit `8f952aa242f1ecb2016c8168fd7ae344644d9c38` auf dem Arbeitsbranch `codex/d5-file-operations`. Reale Integration, gerenderte PNG-Vorschau, qualifizierter externer Löschbeweis, weitere Pflichtabnahmen und formeller Git-Abschluss stehen aus.

Der Projektverantwortliche bestätigt die manuelle Prüfung der lokalen Acceptance-Umgebung: Anmeldung, PDF-Einzel- und Mehrfachupload, integrierter und separater Viewer, Download, Reload-Persistenz, Ab- und erneute Anmeldung, Kontowechsel und Mandantentrennung sowie Hell- und Dunkelmodus sind bestanden. Das lokale Testdouble liefert keine gerenderte PNG-Vorschau. [Acceptance-Umgebung](ENDSPURT-03-ACCEPTANCE.md)

Die Abschlussentscheidung vom 30.11.2026 akzeptiert FINAL-FIX-01 bis 05 technisch. Sol 1 und Sol 2 bewerten je mit 1,3, Claude mit 1,4; ChatGPT bestätigt die lokale technische Abnahme mit PASS und 1,3. Der Durchschnitt der drei unabhängigen Gutachten beträgt 1,33. D5-R01a und D5-R02 sind geschlossen; weitere relevante Implementierungsbefunde sind nicht nachgewiesen. Die unabhängigen Gutachter werteten Quellcode und Originalnachweise aus, führten aber keine eigenen vollständigen Laufzeittests aus.

Die additive D3-Erweiterung übergibt `Last-Modified` nur, wenn VIA.Docs den Header tatsächlich liefert. Bei möglicherweise extern versandtem und ungeklärtem Upload sperrt eine additive D5-Migration weitere Uploads ausschließlich im betroffenen Workspace unter der bestehenden Workspace-Sperre. Die Sperre bleibt nach Neustart und Lease-Ablauf bestehen. Der vorhandene Request-ID-Status ist weiterhin abfragbar; andere Funktionen und Workspaces bleiben verfügbar. Der Schutz umfasst auch unmittelbar konkurrierende Uploads; ein unbekanntes Ergebnis löst keinen erneuten externen Schreibaufruf aus.

Die Upload-Orchestrierung reserviert und committet vor dem externen Aufruf, misst den tatsächlichen PDF-Stream und schließt eine Zuordnung erst nach separater Prüfung von Remote-ID, Größe und SHA-256 mit gültigem Fence ab. Ein bekannter Remote-Kandidat mit vollständig gespeichertem lokalem Vergleichspaar kann nach Lease-Ende ausschließlich lesend verifiziert und lokal abgeschlossen werden. Unbekannte oder unzureichend nachgewiesene Ergebnisse bleiben gesperrt. Technische Aufbewahrung wird in begrenzten, Workspace-gebundenen Wartungsläufen verarbeitet.

Upload und endgültige Löschung prüfen Fence und Lease unmittelbar vor dem externen Aufruf erneut. Dieser lokale Prüfpunkt ist nicht atomar mit HTTP; eine nach dieser Prüfung eintretende Sperre kann einen bereits autorisierten oder möglicherweise versandten Aufruf nicht rückwirkend verhindern. Solche Ergebnisse bleiben bis zur belegten Klärung gesperrt; verspätete Antworten können ohne gültigen Abschluss-Fence keinen lokalen Abschluss erwirken.

Für D5-Uploads speichert die additive Migration außerdem einen einmalig bei Reservierung ermittelten SHA-256-Fingerabdruck der ursprünglichen, typisierten Upload-Metadaten. Seine versionierte binäre Kodierung umfasst Thema, normalisierten Titel, Dokumentart, Datum und Dateiname; PDF-Bytes sind nicht Teil dieses Fingerabdrucks. So verändert eine spätere Bearbeitung des Dokuments den Wiederholungsvergleich nicht. Ältere D2-Vorgänge ohne Fingerabdruck erlauben keine behauptete Gleichheitsbestätigung. Der Dateiinhaltsvergleich bleibt ein getrenntes, nur bei vollständigem serverseitigem Lesen ermitteltes Paar aus Länge und SHA-256. Spaltentyp, Constraint, Funktion und Rechte werden durch das versionierte Kataloggate geprüft.

**Versandgrenze und FINAL-FIX:** Die Versandautorisierung erfolgt nach lokaler Vorbereitung und Authentifizierung unmittelbar vor dem Datei-HTTP-Aufruf. Eine bestätigte lokale Reservierung allein erlaubt keinen POST; bei unklarer Commitbestätigung bleibt das Ergebnis konservativ. Eindeutige Kapazitäts- und Voraussetzungsmängel vor Reservierung erhalten eigene Fehlercodes; generische Fehler begründen keinen Nichtversand. Upload-Recovery ist nach neuer Sitzung workspacegebunden auffindbar. Eine DELETE-Korrelation bindet Status und Receipt an Workspace und Dokument; eine erneute Fence-Prüfung unmittelbar vor DELETE erteilt keine Wiederholungsberechtigung. Externer Löschbeweis und reale Integration bleiben offen.

Gezielte lokale Nachweise umfassen Upload und Konkurrenz über echtes isoliertes PostgreSQL, Blockierung nach Ablauf einer Lease, Wiederanlauf ohne zweiten Upload, Datei- und Range-Zugriff, Multipart-/Streamgrenzen, OpenAPI sowie einen HTTPS-Browsertest mit isoliertem VIA.Docs-Testdouble für Import, Reload, Download-Prüfsumme, PDF-Viewer, Seitenzahl und Sitzungsentzug. FINAL-FIX 04 und 05 schließen den Verlust eines sicheren Nichtversandbelegs sowie einen zu weiten unmittelbaren Freigabepfad; die unabhängige lokale technische Abschlussprüfung ist bestätigt.

## FINAL QUALITY GATE

Locked Restore mit NuGet-Audit, Debug und Release mit je 520 erfolgreichen Backendtests ohne Skips, der Frontendcheck mit 329 Vitest-Tests, E2E-Typecheck, 13 Playwright-Tests einschließlich drei visueller Referenzen sowie OpenAPI-Abgleich, Contract-Typecheck und negativer Drift-Test bestanden jeweils mit Exitcode 0. Die Testidentitäten aus D6 (475 Backend, 278 Vitest, 12 Playwright), dem vorherigen FINAL-FIX-Gate (520, 312, 13) und FIX-05 (329 Vitest) sind erhalten. Der Git-Index war leer; Branch und HEAD blieben unverändert.

Zwei gleichzeitig mit der Backendregression ausgeführte erste Frontendläufe scheiterten jeweils an einem bestehenden Fünf-Sekunden-Testtimeout. Ohne konkurrierende Vollregression bestanden Frontendcheck und JSON-Lauf; eine Lastursache ist plausibel, aber nicht bewiesen. Im erfolgreichen Browsertest protokollierte der Testhost beim Start eine Data-Protection-Key-Ring-Fehlermeldung; der isolierte Test lief anschließend mit 13/13 erfolgreich. Die konkrete Ursache der Logmeldung ist offen und unter D8 verbindlich nachzuweisen. Keine Änderung an Produktivcode, Testtimeouts oder Schlüsselregeln.

**Recovery-Klassifikation:** Die spezifischen 503-Codes `upload_capacity_unavailable` und `upload_prerequisite_unavailable`, `415 unsupported_media_type` sowie `409 state_conflict` belegen für den jeweiligen Aufruf Nichtversand und werden lokal an Scope und Request-ID gebunden gespeichert. Nur ein dazu passendes bestätigtes `404 operation_not_found` ohne zuvor beobachtete Operation erlaubt die lokale Freigabe. `400 validation_failed`, `409 operation_uncertain`, `413 payload_too_large`, generische Fehler und Transportabbrüche erlauben keinen solchen Schluss. Eine beobachtete Operation entkräftet den Beleg dauerhaft; es erfolgt kein automatischer POST-Retry. Die vollständige Kontrollflussmatrix und RED-/GREEN-Originalberichte sind im Reviewpaket enthalten.

## Automatisierte Prüfung

| Prüfung | Ergebnis | Exitcode |
| --- | --- | --- |
| `dotnet restore backend/VIA.MiniDocs.sln --locked-mode -p:NuGetAudit=true` | erfolgreich, keine Auditwarnung ausgegeben | 0 |
| `dotnet test backend/VIA.MiniDocs.sln --no-restore -c Debug -m:1 /p:UseSharedCompilation=false -v:q` | 520 bestanden, 0 übersprungen | 0 |
| gleicher Testlauf mit `-c Release` | 520 bestanden, 0 übersprungen | 0 |
| `npm run check` in `frontend` | Format, Typecheck, ESLint, CSS-Lint, 329 Vitest-Tests und Build bestanden | 0 |
| `npm run test:e2e` in `frontend` | 13 Playwright-Tests, darunter drei unveränderte visuelle Referenzen | 0 |
| `npm run check`, `npm run typecheck`, `npm run test:drift` in `backend` | generierter Vertrag stimmt, Typen geprüft, veralteter Vertrag abgewiesen | je 0 |

Ein früher Debug-Gesamtlauf meldete 493 bestandene und einen fehlgeschlagenen Test, weil dessen erwartete Anzahl freigegebener Datenbankfunktionen vor der neuen D5-Signatur noch 49 betrug. Die Erwartung wurde auf 50 aktualisiert, der Test einzeln und die vollständige Regression anschließend erneut erfolgreich ausgeführt. Ein paralleler negativer Drift-Test scheiterte zunächst beim Buildstart; die isolierte Wiederholung bestand. Diese Zwischenfehler sind durch die jeweils genannten erfolgreichen Wiederholungen nicht verdeckt.

Die Ergebnisnamen der D6- und Patch-06D-TRX sowie die Vitest-Testnamen wurden mit den aktuellen Ergebnissen verglichen: keine fehlenden Namen. Die Playwright-Discovery wurde über stabile Test-IDs verglichen: keine fehlenden IDs gegenüber D6 und Patch 06D. Die unabhängigen Gutachten werteten die vorgelegten Testnachweise aus, führten aber keine eigenen vollständigen Testläufe durch.

Vor der Dokumentationsaktualisierung stimmten alle 345 Dateien des FINAL-FIX-03-Manifests überein. `git diff --check` bestand; der Git-Index war leer. Branch und HEAD sind `codex/d5-file-operations` und `8f952aa242f1ecb2016c8168fd7ae344644d9c38`; Commit, Merge und Push wurden nicht ausgeführt. CSS und visuelle Referenzbilder entsprechen der Baseline. Ein begrenzter Musterscan ergab einen als Testkennwort identifizierten Treffer; ein solcher Scan ist kein vollständiger Geheimnisnachweis.

Die echte VIA.Docs-Integration einschließlich PageCount- und Preview-Nachweisen, PERF-01, M8, UI-POLISH, D7, D8, Betriebs- und Produktivfreigaben sowie die formale Git-Abnahme bleiben offen. Eine Papierkorboberfläche ist nicht Gegenstand der bestehenden UI und wird nicht hinzugefügt.

Der unveränderte Leerzustand der bestehenden Dokumentübersicht enthält weiterhin den historischen Hinweis „Upload folgt später“. Eine redaktionelle Änderung dieser Beschriftung ist durch den ausdrücklich angeordneten UI-Bestandsschutz nicht vorgenommen und bleibt eine gesonderte Produktentscheidung.

## Dateiumfang und Zweck

Ergänzend zu den nachfolgenden D5-Ausgangsdateien enthält der FINAL-FIX-Stand Änderungen in `backend/contracts/contract-check.ts` (Vertragstests), `backend/src/VIA.MiniDocs.Infrastructure/ViaDocs/ViaDocsAuthentication.cs` und `ViaDocsFileWrites.cs` (transportnahe Autorisierung), `frontend/src/features/auth/AuthApp.tsx` und `AuthApp.test.tsx` (Sitzungs- und Recoverygrenze), `frontend/src/features/documents/PersistentApp.tsx` und `PersistentMetadata.test.tsx` (Workspace-Anbindung und Tests). Neu sind `frontend/src/features/documents/privatePreviewSession.ts`, `uploadRecovery.ts` und `usePersistentUploads.ts` für begrenzte Vorschau und Recovery. Der vollständige aktuelle Umfang wird zusätzlich im Reviewpaket inventarisiert.

Bestehende Projektdateien:

- `backend/contracts/fixture.generated.ts`: generierter D5-HTTP-Vertrag.
- `backend/src/VIA.MiniDocs.Api/Program.cs`: Routen- und OpenAPI-Anbindung.
- `backend/src/VIA.MiniDocs.Api/Security/SecurityRegistration.cs`: D5-Dienste registrieren.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceMetadataHttp.cs`: bestehende Routenklasse für additive D5-Teile öffnen.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceMetadataSchemas.cs`: Seitenzahl-Vertrag ergänzen.
- `backend/src/VIA.MiniDocs.Application/ViaDocsFiles.cs`: freigegebenes optionales `LastModified` ergänzen.
- `backend/src/VIA.MiniDocs.Infrastructure/ViaDocs/ViaDocsFileDownloads.cs`: tatsächlichen optionalen Header weitergeben.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/GrantRuntimePrivileges.sql`: D5-Funktionen, Trigger und Fingerabdruck-Constraint ins Kataloggate aufnehmen.
- `backend/src/VIA.MiniDocs.Infrastructure/VIA.MiniDocs.Infrastructure.csproj`: D5-SQL als Ressource einbinden.
- `backend/tests/VIA.MiniDocs.Tests/BrowserRegressionTests.cs`: isoliertes D5-Dateitestdouble im Browserhost einbinden und gezielte Testauswahl ermöglichen.
- `backend/tests/VIA.MiniDocs.Tests/PostgresFinalHardeningTests.cs`: erwartete Zahl erlaubter Funktionssignaturen erhöhen.
- `backend/tests/VIA.MiniDocs.Tests/PostgresRoleAndRestoreTests.cs`: neue Migration im Upgrade-/Restore-Inventar berücksichtigen.
- `backend/tests/VIA.MiniDocs.Tests/ViaDocsFilesTests.cs`: vorhandenen und fehlenden `Last-Modified` prüfen.
- `frontend/src/App.tsx`: vorhandene Import-, Viewer- und Seitenzahlpfade technisch anbinden.
- `frontend/src/components/AppShell.tsx`: Import aktivieren, ohne den bisherigen Titel des angemeldeten Modus zu ändern.
- `frontend/src/features/auth/api.ts`: denselben CSRF-geschützten Client für `FormData` verwenden.
- `frontend/src/features/auth/api.test.ts`: Multipart und CSRF ohne automatische Wiederholung prüfen.
- `frontend/src/features/documents/DocumentSummary.tsx`: vorhandene Vorschaufläche ohne zusätzlichen Blob-Cache an private PNG-Route anbinden.
- `frontend/src/features/documents/usePersistentWorkspace.ts`: Dateiimport, Inhaltspfad und Seitenzahl persistenter Dokumente anbinden.
- `docs/ARCHITECTURE.md`: freigegebene Workspace-Uploadsperre im Vertrag dokumentieren.
- `docs/DECISIONS.md`: ausdrückliche Entscheidung zur Workspace-Uploadsperre festhalten.
- `docs/MASTERPLAN.md`: D6-Git-Abschluss und D5-Arbeitsstand berichtigen.
- `docs/TICKETS.md`: D6-Git-Abschluss und offenen D5-Grenzfall nachführen.

Neue Projektdateien:

- `backend/src/VIA.MiniDocs.Api/Security/MeasuredPdfStream.cs`: begrenztes Streaming und vollständige Dateimessung.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceFileLocalHttp.cs`: lokale Status-, Papierkorb- und Seitenzahlrouten.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceFileOpenApi.cs`: Binär-, Header- und Statusverträge.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceFileReadHttp.cs`: autorisiertes Datei- und Vorschau-Streaming.
- `backend/src/VIA.MiniDocs.Api/Security/WorkspaceFileUploadHttp.cs`: begrenzter Multipart-HTTP-Eingang.
- `backend/src/VIA.MiniDocs.Application/WorkspaceFilePurge.cs`: einmalige externe Löschung mit Fence.
- `backend/src/VIA.MiniDocs.Application/WorkspaceFileReads.cs`: typisierte Grenze für Dateizugriff.
- `backend/src/VIA.MiniDocs.Application/WorkspaceFileUploads.cs`: Upload- und Wiederanlauforchestrierung.
- `backend/src/VIA.MiniDocs.Application/WorkspaceLocalFileWrites.cs`: Seitenzahl- und Papierkorbübergänge.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/Migrations/20261128120000_FileUploads.cs`: additive Migration registrieren.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/Migrations/D5/FileUploads.sql`: Workspace-Sperre und Fingerabdruck unter D2-Schreibgrenzen.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/WorkspaceFileMaintenance.cs`: begrenzte Aufbewahrung und Behandlung abgelaufener Uploads.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/WorkspaceFilePurgeStore.cs`: transaktionale Lösch-Fences und Receipts.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/WorkspaceFileReadStore.cs`: Workspace-gebundene technische Identität und Datei-ID auflösen.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/WorkspaceFileUploadStore.cs`: atomare Reservierung, Metadatenvergleich und Fences.
- `backend/src/VIA.MiniDocs.Infrastructure/Persistence/WorkspaceLocalFileWriteStore.cs`: lokale D2-Schreibkommandos transaktional aufrufen.
- `backend/tests/VIA.MiniDocs.Tests/BrowserFileDouble.cs`: isoliertes Workspace-gebundenes Browser-Dateitestdouble.
- `backend/tests/VIA.MiniDocs.Tests/D5OpenApiTests.cs`: D5-Vertragsmetadaten prüfen.
- `backend/tests/VIA.MiniDocs.Tests/MeasuredPdfStreamTests.cs`: Streamlänge, Signatur und Digest prüfen.
- `backend/tests/VIA.MiniDocs.Tests/PostgresD5UploadGuardTests.cs`: Workspace-Konkurrenz und negatives Kataloggate prüfen.
- `backend/tests/VIA.MiniDocs.Tests/WorkspaceFileLocalTests.cs`: lokale Dateiübergänge und Isolation prüfen.
- `backend/tests/VIA.MiniDocs.Tests/WorkspaceFileReadTests.cs`: Content, Range, Vorschau und endgültige Löschung prüfen.
- `backend/tests/VIA.MiniDocs.Tests/WorkspaceFileUploadTests.cs`: Upload, Fences, Wiederanlauf, Konkurrenz und Sperrmarken prüfen.
- `frontend/e2e/files.pw.ts`: persistenter PDF-Fluss im HTTPS-Browser mit Testdouble.
- `frontend/src/features/documents/PersistentFiles.test.tsx`: persistente Importanbindung prüfen.
- `frontend/src/features/documents/PrivatePdfThumbnail.test.tsx`: Route und Fallback prüfen.
- `docs/D5-VERIFICATION.md`: dieser Nachweis.
