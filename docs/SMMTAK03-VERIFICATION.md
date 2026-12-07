# SMMTAK 03 – API, Swagger, Health and operational readiness

Stand: 07.12.2026. Scope: API discovery, D1-03–05, T-005-01–03. Der Masterplan ist die einzige Statusquelle. Keine Produktivfreigabe.

## Ausgangsnachweis

MMTAK 02, Chat ABC Paket 09: APPLIED – FAST VERIFIED, 535/535 Vitest, 559/559 .NET, OpenAPI-Vertrag identisch, Debug 0 Fehler/0 Warnungen, Typecheck, ESLint, Stylelint, Vite-Build, 2/2 Dateihashes, 0 Verifikationsschulden. Die funktionale AP03-Abnahme gemäß `AP03-VERIFICATION.md`, die Masterplan-Prüfung und der Git-Abschluss sind offen. Paket 07 hatte einen einmaligen Baseline-Testfehler, der im Post-Change-Lauf und den späteren 559/559-Läufen nicht auftrat; Ursache nicht belegt. Paket 08-R2 korrigierte die veraltete Fehlermeldungsassertion, nicht die Fachlogik.

## Server & Access URLs

Bekannter Testserver (Betreiber-/Chatangabe; keine neue Erreichbarkeitsprüfung, keine Produktivfreigabe):

| Zweck | URL / erwarteter Zustand nach Deployment |
|---|---|
| Web Application | https://87.106.59.178:13054/ |
| API discovery | https://87.106.59.178:13054/api/v1 – 200 JSON product + apiVersion |
| Swagger UI | https://87.106.59.178:13054/swagger/index.html – nur aktiviert + Administrator |
| OpenAPI | https://87.106.59.178:13054/openapi/v1.json – gleicher Schutz |
| Liveness | https://87.106.59.178:13054/health/live – 200 `alive` |
| Readiness | https://87.106.59.178:13054/health/ready – 200 `ready` oder 503 `not_ready` |
| VIA.Docs separate REST API | https://87.106.59.178:13052/api/v1 – eigener Dienst, kein MiniDocs-Endpunkt |

Keine bestätigte separate öffentliche Demo-URL. Die drei operativen Discovery-/Health-Routen sind bewusst vom generierten fachlichen Workspace-Clientvertrag ausgeschlossen; die vollständigen Arbeitsbereichs- und Admin-API-Routen bleiben im bestehenden OpenAPI-Vertrag.

## Swagger-Betrieb

`ApiDocumentation__Enabled=true` ausschließlich in einer ausdrücklich freigegebenen HTTPS-Umgebung setzen, danach kontrollierter Neustart. Default aus (404). In MiniDocs als Administrator anmelden, dann im gleichen Browserprofil Swagger öffnen. Kunden 403, ohne gültige Sitzung 401, HTTP 400; auch JavaScript-/CSS-Assets und OpenAPI geschützt. Keine CDN-Nutzung, keine externe Validator-Abfrage, keine Try-it-out-Aufrufe: interaktive Vertragsnavigation ohne CSRF- oder Schreiboberfläche. Keine Tokens/Secrets eingeben. Paket verwendet nur `Swashbuckle.AspNetCore.SwaggerUI` 11.0.1 (MIT, .NET 10, keine NuGet-Abhängigkeiten); ASP.NET Core bleibt Vertragsgenerator. NuGet-Lockdateien aus lokalem auditierten Restore erzeugen und Locked Restore verifizieren; keine erfundenen Hashes. ContractTests bleibt isoliert; keine Fixture-Endpunkte im normalen Host.

## Health-Betrieb

Liveness und Discovery vor Cookie-/Session-Middleware; weder Datenbank noch VIA.Docs erforderlich. Readiness ist bewusst lokale Bereitschaft: exakte Release-Migrationshistorie, lesender Katalogabgleich der EF-gemappten Tabellen und Spalten, funktionsfähige DB-Verbindung und aktueller lesbarer, verwendbarer geschützter Key-Ring. Kein Migrate, kein Bootstrap, kein Login, kein Protect/Rotation bei Probe. DB-Budget 4 Sekunden kooperativ, CommandTimeout 2 Sekunden, höchstens eine Readiness-Prüfung gleichzeitig; parallele Proben erhalten 503. Lokale Dateisystem-/Kryptooperationen sind synchron und haben keine harte Abbruchgarantie. Keine vertraulichen Details in Antworten. Proxy limitiert `/health/*` auf autorisierte Betriebsprüfer/Monitoring, Rate-Limits, Polling z. B. 30 s; keine künstlichen 200-Responses. Der Probe-Check von History und gemappten Spalten ersetzt nicht die separate vollständige SQL-Katalog-/Berechtigungsprüfung (`GrantRuntimePrivileges.sql`) oder die Bestands-/Restore-Abnahme T-004. Ein gültiger Prozess mit falscher Datenbankkonfiguration ist live, aber nicht ready.

VIA.Docs ist eine getrennte Abhängigkeit: kein automatisch behauptetes Remote-Healthy und kein unfreigegebener Remote-Request. Separater Betreiber- und kontrollierter Storage-Smoke-Test erforderlich; konkrete Remote-Health-Route im freigegebenen VIA.Docs-Vertrag vor automatischer Integration nachweisen. Readiness-Entscheidung für lokale Funktionen bei Remote-Ausfall: lokal weiter verfügbar, remote Fehler wie bisher kontrolliert behandeln. Diese Entscheidung und T-004/T-005-Restnachweise vor Produktionsfreigabe bestätigen.

## Ausführung und Nachweise

1. Docker bereit, manuell gestartete API stoppen. Paket 10 installieren. Swagger-Paket 11 erst mit lokalem Erzeugungsskript und echtem NuGet-Lock erzeugen; danach installieren, dann 12 und 13. Bei Abweichung keine manuelle Umgehung; Report zurückgeben.
2. Nach jedem Paket Chat ABC FAST, alle betroffenen Gates; insbesondere .NET-Host/PG, `npm --prefix backend run check` und Frontend-Quality-Gate. Keine Releasefreigabe aus Debug ableiten. Swagger-Abhängigkeit per `dotnet restore backend/VIA.MiniDocs.sln --locked-mode -p:NuGetAudit=true -p:NuGetAuditMode=all -warnaserror` nachweisen.
3. Masterplan: `pwsh -NoProfile -File scripts/check-masterplan.ps1 -Update`, anschließend ohne `-Update`, beide Exitcodes und Diff prüfen. Keine Fortschrittsgutschrift vor Review/Fachabnahme.
4. Browser: Anmeldung als Admin, Swagger und JSON, Suche/Aufklappen, keine Try-it-out-Funktion, keine externe Validatoranfrage; normale Benutzer und ausgeloggte Sitzung abweisen. Testserver: identische Build-ID, HTTPS/Proxy und Live-/Ready-Status einschließlich 503/Erholung unter kontrolliertem Ausfall (keine Störung produktiver Daten). Externer VIA.Docs-Smoke separat. Unbekannte API-Pfade weiterhin 404.
5. Git-Gesamtdiff, Secret-/Artefaktgrenzen, Endzustand und Nachweisdokumente reviewen; kein Commit/Push/Deployment ohne Freigabe.

Vorbereitung im rekonstruierten Export: Paketbytes und Hashkette statisch geprüft; .NET SDK, echte NuGet-Restore-Umgebung, PostgreSQL, PowerShell und Browser stehen hier nicht zur Verfügung. Tests, Builds, Locked Restore, Masterplan-Skript und Serverabnahme sind bis zu den lokalen Nachweisen nicht bestanden. Keine erfundenen Testzahlen.

## Lokaler Nachweis 07.12.2026

Pakete 10, 11-R2, 12 und 13 wurden von Chat ABC angewendet und FAST verifiziert (umfassender Prüfumfang). Paket 10: 560/560 Backend, 535/535 Frontend; 11-R2: 561/561 Backend, 535/535 Frontend, OpenAPI identisch; 12 und 13: 563/563 Backend, 535/535 Frontend, Vertragsprüfung, Debug und Frontend-Quality-Gate PASS. Paket 11-R1 scheiterte am veralteten Restore-Zustand der Vertragsprüfung; Rollback, R2 mit Locked Restore erfolgreich. Keine Produktivfreigabe aus diesen Läufen. Paket 18-R2 enthält ausschließlich Frontend-/Teständerungen; 539/539 Frontend, 19/19 Zielhashes, null Verifikationsschulden. FINAL-01A-R2 bestätigt 115/115 Paket-Zielhashes einschließlich 22/22 Backend-Dateien und einen leeren Git-Index. Die tatsächlichen Browser-/Zielserver-/Bestandskey-/Betriebsnachweise und der autorisierte Quellcommit bleiben offen.
