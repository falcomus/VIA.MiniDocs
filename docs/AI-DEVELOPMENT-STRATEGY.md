# KI-Entwicklungsstrategie

Ergänzt [AGENTS.md](../AGENTS.md), [Engineering-Standards](ENGINEERING-STANDARDS.md), [Definition of Done](DEFINITION-OF-DONE.md) und den führenden [Masterplan](MASTERPLAN.md). Keine Änderung der freigegebenen Architektur oder Ticketgewichte.

## Zusammenhängende Multi-TAKs

- Gemeinsame Planung bündelt fachlich zusammenhängende Aufgaben mit eindeutigen Voraussetzungen, Akzeptanzkriterien und Grenzen. Fachliche Entscheidungen und Freigaben bleiben beim Projektverantwortlichen.
- ChatGPT plant, prüft, reviewed und kann bei begrenztem Codex-Kontingent auf Basis aktueller Originale Änderungspakete vorbereiten. Codex übernimmt Repository-Analyse, Umsetzung und lokale Verifikation, sofern verfügbar. Chat ABC führt adressierte Exporte, kontrollierte Paketoperationen und lokale Prüfungen aus.
- Ausgangsstand und aktuelle Git-Diagnose sichern. Bei rekonstruierten Ständen ursprüngliche Hashkette und letzte lokale Nachweise prüfen; vor Anwendung aktuelle Zielhashes und Working Tree abgleichen. Bei Abweichung keine blinde Überschreibung, sondern gezielter neuer Export.
- Kleine zusammenhängende Pakete mit klarer Abhängigkeit und vollständigen Ausgangs-/Zielhashes bevorzugen. Alle Pakete vor Ausgabe auf ZIP-Integrität, Manifest, Pfade, Encoding/EOL, Whitespace, Bestandsschutz und übergreifende Hashkette prüfen. Keine parallelen Schreibzugriffe auf überlappende Dateien.
- Vorabprüfungen möglichst mit den tatsächlich im Projekt gepinnten Werkzeugen und Abhängigkeiten ausführen; insbesondere TypeScript-Typprüfung und neue Tests nicht durch bloße Syntaxprüfung ersetzen. Fehlende Laufzeit oder Abhängigkeiten offenlegen; lokale Prüfung ist dann zwingend. Docker/PostgreSQL-Testbereitschaft bei betroffenen Backend-Gates vorab prüfen.
- FAST bei geeignetem bestätigtem Verifikationsumfang. QUICK nur bei vom aktuellen Chat-ABC-Vertrag nachweislich unterstützten statischen Pflichtprüfungen und bestätigtem Geltungsbereich; keinen Rückstand aus einem ungültigen oder zurückgerollten Paket ableiten. Prettier bleibt optional, alle übrigen Pflicht-Gates unverändert. Konfigurations-/Vertragsänderungen konservativ umfassend verifizieren.
- Bei Fehler: konkrete Ursache anhand Diagnose bestimmen, minimal korrigieren, betroffene Hashkette erneut prüfen. Keine Testabschwächung oder spekulative Reparatur. Bei gescheitertem Apply den Rollback-Nachweis beachten; nur gültige Nachfolgepakete verwenden.
- Abschließend Nachweise, Restarbeit und Blocker im Masterplan pflegen; dessen Prüfsystem verwenden. Automatisierte Verifikation, Review, manuelle Abnahme, Git-Zwischenabschluss und Produktivfreigabe bleiben getrennt. Nur autorisierte Git-Operationen mit aktueller Vorschau, Dateifreigabe und Secret-/Artefakt-/Remote-Prüfung.

Ziel ist geringerer Gesamtaufwand einschließlich Benutzerinteraktion und Nacharbeit, nicht ein schnelleres PASS durch geringere Prüftiefe. Normaler Chat garantiert keine Hintergrundlaufzeit. Autonome Bearbeitung bedeutet möglichst wenige unnötige Zwischenfragen innerhalb tatsächlich verfügbarer Werkzeuge und Arbeitsläufe.
