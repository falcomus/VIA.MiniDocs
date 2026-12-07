# Definition of Done

Gilt für alle Tickets. Seit der Baseline-Freigabe vom 04.12.2026 führt der [Masterplan](MASTERPLAN.md) den Status. Die [früheren Tickets](TICKETS.md) sind Detailreferenz. Ein belegter Teilabschluss ersetzt keine Git-, Release- oder Produktivfreigabe. Die [Arbeitsregeln](../AGENTS.md) bleiben verbindlich. Jedes Ticket dokumentiert konkrete Nachweise, Ergebnisse und gegebenenfalls ausdrücklich offene Punkte. Ein blockierter oder nicht ausgeführter Prüfschritt ist **nicht bestanden**. Ausnahme oder Verschiebung einer Abnahme nur als ausdrücklich dokumentierte Entscheidung; sie macht eine ausstehende Abnahme nicht grün.

## Allgemein

- Technische TAK-Ergebnisse einschließlich ausgeführter Prüfungen, Restarbeiten und Blocker direkt im Masterplan dokumentieren. Nach vollständiger technischer Verifikation vor der Review-Freigabe „Technisch abgeschlossen – Review ausstehend“ am Ticket eintragen und den bisherigen zulässigen Status beibehalten. Die steuernde ChatGPT-Zentraleinheit muss den Wechsel auf ERLEDIGT oder ENTFALLEN ausdrücklich freigeben. Eine erforderliche Anwenderabnahme muss ebenfalls vorliegen. Fortschrittsgutschrift erst beim freigegebenen Abschluss. Nach negativem Review betroffene Punkte korrigieren und erneut verifizieren. Gültige bestehende Abschlüsse bleiben anerkannt.

- Alle ticketbezogenen Akzeptanzkriterien erfüllt; vorhandene Funktionen bewahrt und Änderungen auf den Auftrag begrenzt.
- Architektur- und Sicherheitsregeln eingehalten; keine unnötigen Abhängigkeiten. Fehler und Grenzen nachvollziehbar dokumentiert.
- Für betroffene Frontend-Arbeit `npm run check` erfolgreich: TypeScript, ESLint, Stylelint (`npm run lint:css`), bestehende und erforderliche neue Vitest-Tests sowie Vite-Build. Bei CSS-Änderungen ist die erfolgreiche CSS-Lintprüfung Pflicht. Für API-/DB-Arbeit zusätzlich die im Ticket festgelegten projektspezifischen Build-, Lint- und Testbefehle erfolgreich; Befehle und Exitcodes festhalten.
- `git diff --check` erfolgreich. Den vorgemerkten Diff beim jeweiligen autorisierten Git-Abschluss prüfen. Keine Secrets, Zugangsdaten, lokalen Originalreferenzen, lokalen Hilfsdateien oder Build-/Testartefakte im Commit. Relevante Dokumentation und offene Entscheidungen aktualisiert.
- Seit der ausdrücklichen Baseline-Freigabe bezeichnet ERLEDIGT je Teilzeile den vollständig nachgewiesenen, abgegrenzten Leistungsabschluss. Technische Verifikation, fachliche Abnahme, Git-Abschluss und Produktivfreigabe bleiben getrennt. Sinnvolle ausdrücklich autorisierte Git-Zwischenabschlüsse sind erwünscht. Commit und Push sind je Teilzeile nicht erforderlich. Staging-, Diff-, Secret-, Remote- und Bestandsschutzprüfungen bleiben beim jeweils einschlägigen Git-Abschluss verpflichtend. T-012-02 fixiert den autorisierten Releasequellstand. T-012-06 veröffentlicht exakt den geprüften Kandidaten einschließlich tatsächlichem Remote-Abgleich.
- Bei Remote-Konflikt oder fehlender Berechtigung keinen Force-Push ausführen und keinen Git-Abschluss behaupten.

## UI zusätzlich

- Referenzzustände und Bedienverhalten gegen das Original bei dokumentierter gleicher Fenstergröße vergleichen; Farben, Typografie, Icons, Abstände, Fokus-, Hover-, Auswahl- und Scrollzustände prüfen und Abweichungen festhalten.
- Tastaturbedienung, Fokusführung, Dialog-/Escape-Verhalten und sinnvolle ARIA-Semantik für betroffene Interaktionen prüfen; passende automatisierte und Browser-Interaktionstests durchführen.
- Visuelle Abnahme durch eine zuständige Person dokumentieren. Ein Quellcodevergleich oder automatisierter Test ersetzt sie nicht. M1/M2 bleiben technisch abgeschlossen; ihre offenen visuellen Abnahmen werden in M8 gesondert erledigt.

## API zusätzlich

- Versionierter, überprüfter Vertrag inklusive Eingaben, Ausgaben, Statuscodes und Fehlerfällen; Authentifizierung und Autorisierung für betroffene Endpunkte geklärt und getestet.
- Integrations-, Negativ- und Fehlerfalltests gegen kontrollierte Stubs bzw. freigegebene Testdienste, ohne produktive Daten; Timeouts und Fehlermeldungen geprüft. Keine produktiven VIA.Docs-Zugriffe ohne gesonderten Testauftrag.
- Für betroffene Backend-Tickets die freigegebenen [ADRs](DECISIONS.md) und einschlägigen [SEC-01–SEC-15-Anforderungen](ARCHITECTURE.md) nachweisen; sicherheitskritische Persistenz- und Isolationstests mit echtem PostgreSQL durchführen. Diese Anforderungen sind noch keine bestandenen Tests.

## Datenbank zusätzlich

- Versionierte Migration und passender Rollback bzw. dokumentierter Wiederherstellungsweg in Testumgebung erprobt; Datenintegrität, Beziehungen, Constraints und relevante Konfliktfälle getestet.
- Sicherung und Wiederherstellung für betroffene Daten nachgewiesen; irreversible Änderungen und Auswirkungen auf vorhandene Daten vor Ausführung geklärt.

## Deployment und Betrieb zusätzlich

- Freigegebene Konfiguration, Geheimnisverwaltung, Transport- und Zugriffsschutz geprüft; keine produktiven Zugangsdaten im Frontend oder Repository.
- Backup und Restore für alle beteiligten Daten einschließlich Zuständigkeiten und Konsistenz geprüft; Wiederherstellung praktisch nachgewiesen.
- Monitoring, aussagekräftige Logs ohne Secrets, Fehleralarmierung und Wiederanlauf nach Ausfall getestet; Betriebsanleitung und Zuständigkeiten dokumentiert. Deployment und produktive Zugriffe erfolgen nur im jeweils ausdrücklich autorisierten Rahmen.

## Architektur-, CSS- und Dokumentationsqualität

- [Engineering-Standards](ENGINEERING-STANDARDS.md) im Review anwenden: Verantwortlichkeiten und State-Struktur nachvollziehbar, TypeScript-Qualität sowie Fehler- und API-Grenzen geprüft.
- Keine vermeidbaren CSS-Duplikate, unbegründeten globalen Styles oder unnötigen `!important`-Overrides; bestehende Design-Tokens semantisch korrekt verwenden und Originaltreue prüfen.
- Accessibility für den betroffenen Umfang berücksichtigt; Tests und bestehende Funktionen intakt. Neue Dependencies fachlich begründet und freigegeben.
- Dokumentationsqualität geprüft: verständliche Namen und Verträge, bei Bedarf TSDoc, fachliche Begründungen und CSS-Ausnahmen korrekt und aktuell; bei relevanten Entscheidungen ADR, wenn Codeerklärung nicht ausreicht. Keine Codeleichen oder irreführenden Kommentare.

- Architekturgrenzen einschließlich CSS-Module-Imports explizit geprüft: keine fachfremde Klassenwiederverwendung ohne gemeinsame Zuständigkeit.
- Testtitel mit tatsächlichen Assertions abgeglichen; Integration und Callback-Tests korrekt eingeordnet, keine unbelegten Schutzbehauptungen.
- Lesbarkeit und nachvollziehbare Formatierung von Code/CSS sowie Kommentare zu fachlichen Entscheidungen geprüft; offene Qualitätsnachweise weiterhin ausgewiesen.

- Prettier kann freiwillig mit der lokal installierten Version und Projektkonfiguration verwendet werden (siehe [Engineering-Standards](ENGINEERING-STANDARDS.md#automatische-frontend-formatierung)). Reine Prettier-Abweichungen sind kein verpflichtendes Quality-Gate. Lesbarkeit, Code-/CSS-Qualitätsregeln und sämtliche übrigen Pflichtprüfungen bleiben verbindlich. Nach einer freigegebenen Formatierung den Diff und den betroffenen Prüfumfang kontrollieren.

## Verbindliche Regressionsfreigabe

- Funktions- und Teststand vor der Änderung ist dokumentiert. Ein Fehler wurde nach Möglichkeit vor der Korrektur mit einem fehlschlagenden Regressionstest belegt.
- Der Vergleich vor und nach der Änderung weist erhaltene Bestandstests nach. Entfernung oder Abschwächung ist ausdrücklich fachlich begründet.
- Freigegebene Designs und Bedienabläufe sind erhalten. Der Diff hält den beauftragten Umfang ein.
- Alle Pflichtprüfungen einschließlich der einschlägigen Browserregression sind erfolgreich. Visuelle Referenzen sind ausdrücklich abgenommen. Offene oder fehlgeschlagene Prüfungen sperren die Freigabe.
