# VIA.MiniDocs – Masterplan

Aktueller Stand und gültige Planung. Maßgeblich sind [AGENTS.md](../AGENTS.md), [Engineering-Standards](ENGINEERING-STANDARDS.md), [Definition of Done](DEFINITION-OF-DONE.md), [Ticketkatalog](TICKETS.md), [Architektur](ARCHITECTURE.md) und [ADRs](DECISIONS.md). Historische Nachweise verbleiben in den verlinkten Dokumenten und Git. Die lokale Original-HTML-Datei unter `.local-reference/` bleibt die verbindliche Design- und Verhaltensreferenz.

## Projektziel und Architektur

VIA.MiniDocs verwaltet handschriftliche Besprechungs- und persönliche Notizen als PDFs mit Themenhierarchie, Tags und seitenweise bearbeitbaren, durchsuchbaren Transkripten. React, TypeScript strict, Vite und CSS Modules bilden das Frontend; ASP.NET Core/.NET 10 und PostgreSQL 18 verwalten private Workspaces, Fachdaten und Benutzer. VIA.Docs V1.2 speichert PDFs und liefert Dateien und Vorschauen über die serverseitige REST-Anbindung. Keine dauerhafte PDF-Kopie in MiniDocs. Die lokale React-Demo bleibt als separate Referenz für Bedienung und Design erhalten.

Die freigegebene Hosting-Zielarchitektur (ADR-013) ist Linux/systemd mit einem ASP.NET-Core-Prozess, Same-Origin-React-Build und API, Nginx als TLS-Proxy, eigener Datenbank mit separaten Laufzeit-/Migrationsrollen und dauerhaftem X.509-geschütztem Data-Protection-Key-Ring. Die Zielumgebung und ihr Betrieb sind noch nicht abgenommen.

## Aktueller Entwicklungs- und Abnahmestand

| Bereich | Aktueller Stand |
| --- | --- |
| D1/D2 | Technische Grundlagen und PostgreSQL-Persistenz abgeschlossen. Betriebs-/Restore-Nachweise D8 bleiben offen. |
| D3/D4 | REST-Anbindung, Identity und Einladungsgrundlagen lokal technisch abgeschlossen. Reale Integrationsrestpunkte und vollständige Accessibility-Abnahme offen. |
| D5 | PDF-Upload, Download und Vorschau lokal technisch unabhängig abgenommen (Mittelwert 1,33); reale Uploads, Vorschau und Viewer bestätigt. Weitere reale Datei-/Range-/Lösch- und Abnahmenachweise sowie Git-Abschluss offen. |
| D6 | Themen-, Tag- und Metadatenpersistenz technisch und funktional abgenommen (1,3), auf `main` veröffentlicht. |
| D7 | Persistente Transkripte, Replace-All, Pending-Import und Volltextsuche implementiert. Realtest bestätigt Transkriptpersistenz über erneute Anmeldung und Suche. Vollständige aktuelle Browser-/Release-, Import-/Konflikt- und Git-Abnahme offen. |
| ADMIN-V1 | Automatische technische Einladungen, Registrierung und Speichereinrichtung implementiert; realer neuer Kundenablauf bestätigt. Restpunkte siehe Ticket. |
| UI-FIX-01 | Kontoanzeige und Leerzustand technisch verifiziert; Kontoanzeige im Browser bestätigt, visuelle Restprüfung offen. |
| DEPLOY-01 | Isolierter Linux-Testkandidat in Vorbereitung. Host-, Release-, Paket-, Installations- und Zielumgebungsnachweise offen. |
| D8 / PERF-01 | Vollständige Integrations-, Sicherheits-, Betriebs-, Restore- und Skalierungsabnahme offen; keine Produktivfreigabe. |

Aktueller nachgewiesener Testbestand vor DEPLOY-01: 555 Backendtests (Debug), 360 Vitest, OpenAPI-Vertragsprüfung und vollständiger Frontend-Check einschließlich Production-Build bestanden. Aktuelle Release- und Browserregression nach allen Änderungen stehen aus. D5/D7/ADMIN-V1/UI-FIX-01 sind im Entwicklungsbranch `codex/d5-file-operations` noch nicht veröffentlicht. Maßgeblich für den tatsächlichen Git-Stand bleibt das Repository.

## Reale Kundenintegration

VIA.Docs-Betreiberupdate mit dediziertem technischem Einladungsschlüssel ist funktional bestätigt. Der Projektverantwortliche hat im freigegebenen Realtest am 01.12.2026 die Kundeneinladung, selbstständige Registrierung, automatische VIA.Docs-Speichereinrichtung, PDF-Upload zweier Kunden, sichtbare Vorschau/Seitenzahl, Viewer, Transkriptpersistenz und Volltextsuche bestätigt. Die Kunden sehen gegenseitig ihre Dokumente nicht. Direkte negative API- und VIA.Docs-Isolationsprüfungen, Byte-/Range- und qualifizierte Löschtests, vollständige Störungs-/Wiederanlaufnachweise und Deaktivierung im Realtest bleiben offen. Die bestätigte UI-Trennung ist kein vollständiger Nachweis der technischen Mandantenisolation.

## Gültige nächste Schritte

1. DEPLOY-01: Hosting-Funktion technisch prüfen, aktuelle Release-/Browsernachweise bündeln, Änderungen gezielt versionieren, aus eindeutigem Commit ein Linux-x64-Paket mit englischer Installationsanleitung und Hashmanifest erzeugen. Tarak erhält einen Testkandidaten, keine Produktivfreigabe.
2. Freitag: Testinstallation aktualisieren, echte API-/Datei-/Mandantentests und erforderliche Betriebsprüfungen durchführen. ADMIN-V1-Restpunkte, einschließlich vorgeschlagener endgültiger Kundenlöschung (ADMIN-V1-C), fachlich priorisieren und gesondert beauftragen.
3. Offene Bedienfunktionen und Abnahmen nach Ticketkatalog: Papierkorb-/Restore-Oberfläche, noch nicht abgenommene M7-Import-/Export-Funktionen, UI-POLISH (Light-/Dark-Studien vor Umsetzung freigeben), M8-Gesamtvergleich mit Original. M1–M6, Q1–Q4, Q6, Q8, Q10, UI-DEMO-30 und M7-B-PDF sind technisch umgesetzt; offene visuelle, native DnD-, Tastatur- und Screenreader-Nachweise bleiben einzeln bestehen. Q5 CSS-Typautomatisierung bleibt geplant.
4. D8 und PERF-01 abschließen, einschließlich PostgreSQL-/Key-Ring-/VIA.Docs-Backup und Restore, SEC-01–SEC-15, Monitoring, Last, Reaktionszeiten, Ressourcen und realer Integration. Skalierung mit 1.000, 10.000 und 50.000 Dokumenten je Workspace messen; Performanceziel 1,3, konkrete Grenzen vor der Abnahme vereinbaren. Keine Optimierung ohne Messbefund.
5. Erst nach allen Pflichtnachweisen, Betreiberfreigabe und unabhängiger Schlussprüfung Produktivfreigabe erteilen.

## Offene Entscheidungen und Risiken

Betreiber muss Zielhost, PostgreSQL, TLS-Proxy, Rollen, Schlüsselbestand, Kapazität, Backup-/Restore-Verantwortung und Betriebsverfahren bestätigen. Technische Einladung bei Ablauf und unklaren externen Ergebnissen kontrolliert behandeln; keine blinden Wiederholungen. Offene Data-Protection-Key-Ring-Logbefunde und Frontend-Testlaufzeit unter D8/PERF-01 untersuchen. Chat-ABC-Verifikation künftig nach Änderungsumfang optimieren; derzeitiges FAST führt vollständige Backend-/Frontend-Prüfungen durch. Diese Werkzeugoptimierung ist kein MiniDocs-Deployment-Gate.

Der Masterplan enthält ausschließlich aktuellen Stand und gültige Planung. Nachweise, offene Abnahmen und Akzeptanzkriterien stehen in [TICKETS.md](TICKETS.md); historische Details in den jeweiligen Nachweisdokumenten. Keine parallele Projektchronik.
