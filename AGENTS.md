# Verbindliche Entwicklungsregeln

- React mit TypeScript und die vorhandene Vite-Struktur verwenden; keine parallele Anwendung oder unnötige Frameworkwechsel.
- Kleine Komponenten mit klarer Verantwortung; wiederverwendbare Fachlogik in Hooks und Services auslagern. Darstellung, Fachlogik, Zustand und Datenzugriff trennen.
- React-Rendering nicht durch direkte DOM-Manipulation umgehen. Für die Migration kein `dangerouslySetInnerHTML` verwenden. Browser-APIs über geeignete React-Refs und Effekte einsetzen.
- TypeScript strict beibehalten und nachvollziehbare Typen definieren; keine unnötigen Abhängigkeiten oder State-Bibliotheken einführen. Vorhandene CSS Modules bevorzugen.
- Wichtige Interaktionen sinnvoll testen und vorhandene funktionierende Implementierungen bewahren.
- Risikoarme Routineprobleme im freigegebenen Auftrag eigenständig analysieren und beheben; fehlgeschlagene Prüfungen nach Korrektur wiederholen. Bei tatsächlichen Blockern, notwendigen neuen Architekturentscheidungen oder erforderlichen externen Berechtigungen anhalten.
- Keine eigenmächtige UI-Neugestaltung: `.local-reference/MiniDoc_Prototyp.html` ist die verbindliche Referenz für Funktion, Bedienkonzept und Grundlayout. Gezielt freigegebene Verbesserungen von Kontrast, Tiefe, Lesbarkeit und visueller Qualität sind zulässig; Abweichungen kenntlich machen.
- Niemals Secrets oder produktive Zugangsdaten ins Frontend oder Git aufnehmen. Keine produktiven VIA.Docs-Zugriffe ohne gesonderten Testauftrag.
- Keine Änderungen außerhalb des Workspaces ohne ausdrückliche Freigabe. Lokale Originalreferenzen nicht veröffentlichen.

## Engineering-Standards

Bei jeder Implementierung [Engineering-Standards](docs/ENGINEERING-STANDARDS.md) berücksichtigen: bestehende Architektur respektieren, CSS-Struktur sauber halten, vermeidbare doppelte Styles vermeiden und Design-Tokens konsistent verwenden. Libraries nach nachgewiesenem Nutzen auswählen, Accessibility beachten, Änderungen auf Senior-Niveau prüfen und keine neuen vermeidbaren technischen Schulden einführen. Kommentierung und Dokumentation nach den dortigen Regeln pflegen.

Die dortigen Regeln zu CSS-Modulzuständigkeit, überprüfbaren Testaussagen, Lesbarkeit und fachlicher Kommentierung sind verbindlicher Bestandteil jeder Implementierungsprüfung. Offene manuelle Abnahmen dürfen nicht durch grüne Tests ersetzt werden. Prettier ist ein optionales Entwicklungswerkzeug, kein verpflichtendes Quality-Gate. Typecheck, ESLint, Stylelint, Tests und Builds bleiben gemäß DoD verbindlich. Keine separate Formatierung zwischen voneinander abhängigen Änderungspaketen.

Für Backendplanung und spätere Umsetzung gelten die [Backend-Architektur](docs/ARCHITECTURE.md), die [Architekturentscheidungen und ihr Freigabestatus](docs/DECISIONS.md) und die dort verlinkten Sicherheits- und Integrationsdokumente. Planung ist keine Implementierungsfreigabe.

Der [Dokumentationswegweiser](README.md#dokumentationswegweiser) unterscheidet aktuelle Regeln, offene Aufgaben und historische Nachweise. Vor einem neuen TAK Baseline-Freigabe, Branch, HEAD, Arbeitsbaum und einschlägige IDs im [Masterplan](docs/MASTERPLAN.md) prüfen. Seit der ausdrücklichen Baseline-Freigabe vom 04.12.2026 bezeichnet ERLEDIGT den vollständig nachgewiesenen abgegrenzten Leistungsabschluss. Sinnvolle autorisierte Git-Zwischenabschlüsse sind erwünscht. Commit und Push sind je Teilzeile nicht erforderlich. Die einschlägigen Staging-, Diff-, Secret-, Remote- und Bestandsschutzprüfungen bleiben Pflicht. T-012-02 fixiert den autorisierten Releasequellstand, T-012-06 veröffentlicht den geprüften Kandidaten. Historische Originalbeschreibungen überschreiben keine später bestätigten Entscheidungen oder den aktuellen Implementierungsstand.

## Verbindlicher Bestandsschutz

Bei jeder Änderung am [Masterplan](docs/MASTERPLAN.md) die Symbole, Gruppensummen und das Cockpit mit `pwsh -NoProfile -File scripts/check-masterplan.ps1 -Update` aus den Ticketmetadaten ableiten. Anschließend denselben Befehl ohne `-Update` ausführen und den Dokumentationsdiff prüfen.

Codex führt jeden TAK vollständig aus, prüft das Ergebnis und trägt Nachweise, Restarbeiten und Blocker direkt am betroffenen Ticket im Masterplan ein. Nach vollständiger technischer Verifikation und vor der ausdrücklichen Review-Freigabe durch die steuernde ChatGPT-Zentraleinheit bleibt der zulässige Ticketstatus bestehen. Im Nachweis steht „Technisch abgeschlossen – Review ausstehend“. Für ERLEDIGT oder ENTFALLEN ist die ausdrückliche Review-Freigabe erforderlich, zusätzlich die Anwenderabnahme, falls das Ticket sie verlangt. Fortschrittsgutschrift entsteht erst beim freigegebenen Abschluss. Die Abschlussbuchung nach Möglichkeit mit dem nächsten regulären TAK verbinden. Bei negativem Review gezielt nachbessern und erneut verifizieren. Bereits gültige Abschlüsse und Nachweise werden nur bei einem konkreten Grund wieder geöffnet.

- Vor Änderungen den bestehenden Funktions- und Teststand festhalten. Fehler möglichst zuerst mit einem fehlschlagenden Regressionstest reproduzieren.
- Testbestand vor und nach Änderungen vergleichen. Bestandstests nur mit ausdrücklicher fachlicher Begründung entfernen oder abschwächen.
- Freigegebene Designs und Bedienabläufe erhalten und Änderungen auf den Auftrag begrenzen.
- Fehlgeschlagene oder ausstehende Pflichtprüfungen sperren die Freigabe.
