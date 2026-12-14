# VIA.MiniDocs – Masterplan V1.0

**Baseline MP-2026-12-03-B · ausdrücklich freigegeben am 04.12.2026 · unabhängiges Review PASS**

**Produktivfreigabe: GESPERRT.** Ziel 07.12.2026: eine sichere Version zur Ansicht, nicht die unbedingte Produktivfreigabe.

Dieser Masterplan führt seit der ausdrücklichen Freigabe am 04.12.2026 als einzige Übersicht Aufgaben und Status. Die Architekturentscheidungen und Repository-Regeln bleiben maßgeblich. Eine Kennzahl ist kein Laufzeit- oder Freigabenachweis.

**Legende** · ✅ ERLEDIGT · ⬜ OFFEN · 🔄 IN_ARBEIT · 🔴 BLOCKIERT · ➖ ENTFALLEN · 🟡 BEDINGT (Umfang) · 🎯 Akzeptanz · 📋 Nachweis oder Restarbeit · 🔗 direkte Voraussetzungen.

Gruppensymbol aus dem Pflichtumfang, in der Reihenfolge 🔴 bei mindestens einer blockierten, 🔄 bei mindestens einer laufenden, ⬜ bei mindestens einer offenen und ✅ bei vollständig erledigten Pflichtaufgaben. Ohne Pflichtaufgaben erscheint 🟡 bei bedingtem Umfang, sonst ➖. Jeder Balken hat 20 Felder, gerundet auf das nächste Feld, mit Aufrundung bei Gleichstand.

## 1. Cockpit

<!-- cockpit:start -->

**Gewichteter Liefer- und Nachweisfortschritt (Pflichtumfang)**  `█████████████░░░░░░░` 63,4 % (281/443 GP)

| Leistungsart | Erledigte / gesamte GP | Fortschritt |
|---|---:|---|
| E – Softwareentwicklung | 175/205 | `█████████████████░░░` 85,4 % |
| L – Liefer-/Betriebsartefakte | 5/22 | `█████░░░░░░░░░░░░░░░` 22,7 % |
| T – Technische Verifikation | 83/163 | `██████████░░░░░░░░░░` 50,9 % |
| F – Fachliche Abnahme / Entscheidung | 15/43 | `███████░░░░░░░░░░░░░` 34,9 % |
| R – Release / Freigabe | 3/10 | `██████░░░░░░░░░░░░░░` 30,0 % |

**Bearbeitungsstatus (alle 133 Tickets)** · ERLEDIGT 65 · OFFEN 42 · IN_ARBEIT 6 · BLOCKIERT 19 · ENTFALLEN 1

**Umfang** · PFLICHT 130 · BEDINGT 2 · ENTFALLEN 1

Bedingter Umfang separat: 3 GP (D1-04, D1-05).

### Gruppenfortschritt im Pflichtumfang

| Gruppe | Erledigte / gesamte GP | Fortschritt |
|---|---:|---|
| ✅ UI-M1 | 7/7 | `████████████████████` 100,0 % |
| ✅ UI-M2 | 10/10 | `████████████████████` 100,0 % |
| ✅ UI-M3 | 22/22 | `████████████████████` 100,0 % |
| ⬜ UI-M6 | 20/22 | `██████████████████░░` 90,9 % |
| ✅ UI-DEMO | 5/5 | `████████████████████` 100,0 % |
| ⬜ UI-KONTO | 3/4 | `███████████████░░░░░` 75,0 % |
| ✅ D6 | 17/17 | `████████████████████` 100,0 % |
| ✅ D5 | 17/17 | `████████████████████` 100,0 % |
| ⬜ D7 | 16/18 | `██████████████████░░` 88,9 % |
| ⬜ AP01 | 14/15 | `███████████████████░` 93,3 % |
| ⬜ AP02 | 26/33 | `████████████████░░░░` 78,8 % |
| ⬜ AP03 | 0/12 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| ⬜ D4 | 15/17 | `██████████████████░░` 88,2 % |
| ⬜ ADMIN-V1 | 12/17 | `██████████████░░░░░░` 70,6 % |
| ⬜ T-013 | 0/1 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔄 UI-POLISH | 4/10 | `████████░░░░░░░░░░░░` 40,0 % |
| ⬜ UI-M8 | 0/13 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| ✅ D1 | 11/11 | `████████████████████` 100,0 % |
| ✅ D2 | 19/19 | `████████████████████` 100,0 % |
| ✅ D3 | 14/14 | `████████████████████` 100,0 % |
| 🔴 T-002 | 10/14 | `██████████████░░░░░░` 71,4 % |
| 🔴 T-003 | 6/16 | `████████░░░░░░░░░░░░` 37,5 % |
| 🔴 T-004 | 9/16 | `███████████░░░░░░░░░` 56,3 % |
| 🔴 T-009 | 8/15 | `███████████░░░░░░░░░` 53,3 % |
| 🔴 T-001 | 0/3 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔴 DEPLOY-01 | 5/14 | `███████░░░░░░░░░░░░░` 35,7 % |
| 🔴 T-005 | 0/5 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔴 T-007 | 0/7 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔴 T-006 | 0/3 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔴 T-008 | 0/15 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| 🔴 T-010 | 3/13 | `█████░░░░░░░░░░░░░░░` 23,1 % |
| ⬜ PERF-01 | 0/12 | `░░░░░░░░░░░░░░░░░░░░` 0,0 % |
| ⬜ T-011 | 5/17 | `██████░░░░░░░░░░░░░░` 29,4 % |
| ⬜ T-012 | 3/9 | `███████░░░░░░░░░░░░░` 33,3 % |

<!-- cockpit:end -->

Die Gewichte sind eine neue relative Aufwandschätzung, keine erfassten Stunden und keine statistische Fertigstellungswahrscheinlichkeit. Der frühere Entwurf hatte 127/235 erledigte GP; davon betrafen 187 Gesamt-GP den technischen Teilumfang. Die Skalen sind nicht direkt vergleichbar. Der Wert kann sich bei einer autorisierten Scopeentscheidung ändern, ohne dass Code geändert wurde. Kein Vergleich mit früheren Prozentwerten als Projektfortschritt.

### Wesentliche Blocker

Zielserverdiagnose und sichere Zielinstallation (T-001, DEPLOY-01), Integrations- und Isolationsnachweise (T-006, T-008), Rücksicherung und Wiederanlauf (T-009, T-010) sowie unabhängige und persönliche Prüfungen für den Releasekandidaten (T-011, T-012) stehen aus. Bei ungeklärtem Bootstrap-Commit bleibt jeder Wiederholungsversuch gesperrt.

### Nächster konkreter Arbeitsschritt

**DE/EN-Mehrsprachigkeit (14.12.2026):** ML-01 R2, ML-02A, ML-02B R2, ML-02C und ML-03 R2 im Arbeitsbaum auf `codex/ap02-import-export` / Basis-HEAD `17a60cfb98fd8673cffa0913cc18016f0ebab088` eingespielt. `npm run check` Exit 0: 579/579 Vitest-Tests in 68 Dateien, TypeScript, ESLint, Stylelint und Vite-Build PASS; Zielhashes, Git-Diff-Prüfungen der Pakete und QUICK-Rückstand 0 bestätigt. Der Projektverantwortliche hat am 14.12.2026 die korrekte Übersetzung aller von ihm geprüften Oberflächentexte ausdrücklich bestätigt. Details unter UI-M8-03. K08 R2: Identity-/EF-Core-/Testpakete auf 10.0.16 angehoben, Locked Audit, Backend 564/564, OpenAPI-/Typecheck-/Negativ-Driftprüfung PASS; lokale ASP.NET-Core-Runtime 10.0.16 bestätigt. Funktionaler Chromium-Lauf erfolgreich. Nächster Schritt: autorisierter Git-Zwischenabschluss und reproduzierbares Update-Paket für Taraks bestehenden Testserver; vor dem Update die gepatchte ASP.NET-Core-Runtime (mindestens 10.0.16 innerhalb 10.0) und Bestandsschutz am Ziel bestätigen, danach Build-ID, Health, Login, getrennte Workspaces und DE/EN am Ziel prüfen. Keine Produktivfreigabe. Der konkrete DnD-Befund bei Tarak bleibt ohne nachgewiesene Ursachenklärung offen (UI-M8-02).

## 2. Ziel und verbindliche Produktregeln

MiniDocs ist ein persönlicher Arbeitsplatz für handschriftliche Besprechungsnotizen und andere PDFs. Der Anwender findet Dokumente schnell nach Thema, Datum, Tags, Titel und Text; sieht PDF und seitenweise Abschrift zusammen; importiert, korrigiert, verschiebt, exportiert und stellt versehentlich gelöschte Dokumente wieder her. Interne Nutzung zunächst, Zugriff auch von unterwegs; getrennte private Arbeitsplätze, nicht gemeinsame Projektrollen.

Verbindliche Entscheidungen aus KU-Original und späterer Freigabe: gleiche Dateinamen erlaubt (Dokument-ID zählt); unsichere Zuordnung sichtbar entscheiden; eindeutig sichere nicht überschreibende Zuordnung automatisch in beiden Modi; vorhandene Abschriften nur bewusst ersetzen; erfolgreiche Teilimporte behalten; nur leere Themen löschen, auch Papierkorbdokumente berücksichtigen; geschützter Systemknoten; Papierkorb und bewusste endgültige Löschung; kleine geprüfte Etappen. Kein OCR-/KI-Assistent, Word-Parser, gemeinsamer Mehrbenutzer-Arbeitsraum, eigenmächtiges Rebranding oder neue Plattform. Vorschläge aus KU-Anhang B/C sind nicht automatisch Soll.

**Mehrsprachigkeit (DE/EN, bestätigt 14.12.2026):** Deutsch als Standard; explizite persistierte Sprachwahl in Anmeldung und Einstellungen. Anwendungstexte, Beschriftungen, Dialoge, Validierungs-/Statusmeldungen und Datumsanzeige lokalisieren, technische IDs und Benutzerdaten unverändert lassen. KU-Transkriptimport akzeptiert `Seite`/`Page`, `Datum`/`Date`, `Titel`/`Title`, `Thema`/`Topic`; die Importvorlage folgt der Sprache. Das bestehende versionierte Austausch- und Exportformat bleibt kompatibel. Keine Backend-/Datenbankmigration oder neue Abhängigkeit für diesen Umfang.

Die lokale Demo dient als getrennte Bedienreferenz mit fiktiven 30 PDFs. Verbindliche Bestätigung des Projektverantwortlichen vom 04.12.2026: Demo und persistente Anwendung bieten dieselben fachlichen Funktionen und dieselbe Bedienoberfläche, soweit technisch und sicherheitsseitig möglich. Gemeinsame Komponenten und Fachregeln bevorzugen; Unterschiede nur bei Datenhaltung, Anmeldung/Autorisierung, tatsächlichen externen Diensten und Demo-Reset bzw. ausdrücklich begründeten technischen oder sicherheitsbezogenen Grenzen. Papierkorb, Wiederherstellen und bestätigtes endgültiges Löschen gehören auch zur Demo. Produktiv keine Demodaten und kein Demo-Reset. React/TypeScript strict/Vite/CSS Modules, ASP.NET Core/.NET 10, PostgreSQL 18, serverseitig VIA.Docs V1.2. Keine dauerhafte zweite PDF-Ablage. ADR-001–020 bleiben maßgeblich, ADR-020 präzisiert frühere Provisionierungswege. Linux/systemd, ein ASP.NET-Core-Prozess, Same-Origin-Release-wwwroot und Nginx/TLS gemäß ADR-013. Keine neuen Frameworks, getrennten Frontenddienste oder zusätzliche Infrastruktur ohne genehmigten Bedarf.

**Server & Access URLs (Testserver, Betreiberangabe):** MiniDocs `https://87.106.59.178:13054/`, API-Basispfad `https://87.106.59.178:13054/api/v1`, VIA.Docs separat `https://87.106.59.178:13052/api/v1`. [Swagger, OpenAPI, Health, Zugriffsschutz und erwartete Antworten nach Deployment](SMMTAK03-VERIFICATION.md#server--access-urls). Keine separate öffentliche Demo-URL bestätigt; keine aktuelle Erreichbarkeits- oder Produktivfreigabe.

### Arbeitsgrundlage für neue Chats

- Repository `C:\VIA_DEVELOPMENT\PROJECTS\VIA.MiniDocs` ist Iststand. Bei jedem Auftrag Branch/HEAD/Working Tree und relevante Dateien aktuell prüfen. Zuletzt lokal bestätigter HEAD: Branch `codex/ap02-import-export`, Commit `17a60cfb98fd8673cffa0913cc18016f0ebab088` (Export 14.12.2026); DE/EN-Pakete und K08 R2 im Arbeitsbaum angewendet und verifiziert, noch nicht als neuer Releasequellstand fixiert. Lokale private Dateien bleiben ausgeschlossen. Korrekturpakete zunächst ohne Commit/Push/Merge; Enddiff, Secret-/Artefaktgrenzen und Remote-Stand vor autorisiertem Git-Abschluss prüfen. Keine Produktivfreigabe.
- Verbindliche Regeln: [AGENTS.md](../AGENTS.md), [ENGINEERING-STANDARDS.md](ENGINEERING-STANDARDS.md), [DEFINITION-OF-DONE.md](DEFINITION-OF-DONE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), [VIA-DOCS-API.md](VIA-DOCS-API.md). Original `.local-reference/MiniDoc_Prototyp.html` und spätere freigegebene Entscheidungen sind die fachliche Referenz. Bei Konflikten aktuelle Entscheidungen vor alten Vorschlägen; Code beschreibt Ist, nicht allein Soll.
- `TICKETS.md`, `TICKETS-ARCHIV.md`, AP02-Checkliste und Abschlussplan als eingefrorene Anforderungs-/Nachweisreferenz lesen. Bestehende Detail-DoD bleiben bindend. Aufgaben und Status ausschließlich hier führen. Alte Quellen und Git-Historie erhalten.
- Für einen TAK nur einschlägige Gruppe, konkrete IDs, betroffene Dateien, Akzeptanzkriterien und gültige Regeln laden. Mehrere zusammengehörige Teilaufgaben in einem Codex-TAK bündeln; keine Einzelaufträge für jede Teilzeile. ChatGPT plant und reviewed; Codex implementiert und verifiziert bei verfügbarem Kontingent; ChatGPT kann alternativ auf Basis verifizierter Originaldateien zusammenhängende Änderungspakete vorbereiten. Chat ABC führt kontrollierte Exporte/Operationen und lokale Verifikation aus. Siehe [KI-Entwicklungsstrategie](AI-DEVELOPMENT-STRATEGY.md). Keine parallelen Schreibzugriffe; Git-Mutationen nur autorisiert.
- Neue Chats dürfen fertige Arbeit nicht wegen geänderter Ticketstruktur neu implementieren. Technischer Befund → gezielter Delta-Fix. Unbekannte oder nicht freigegebene Anforderung → Entscheidung; nicht stillschweigend hinzufügen oder streichen.

## 3. Fortschrittsregeln

**Eine Zeile ist eine zählbare Leistung.** Gruppen sind nur Arbeitspakete; kein Zusatzgewicht. E = Softwareentwicklung, L = Liefer-/Betriebsartefakt (inkl. Setup und Runbook), T = technische Prüfung, F = Fachabnahme/Entscheidung, R = Release. Die Softwareentwicklungsquote umfasst auch Test-/Build-Infrastruktur als Code, nicht nur UI-Features. Für PFLICHT und BEDINGT sind OFFEN, IN_ARBEIT, BLOCKIERT und ERLEDIGT zulässig. ERLEDIGT bezeichnet den vollständig nachgewiesenen, abgegrenzten Leistungsabschluss gemäß Typ und Kriterien. Technische Verifikation, fachliche Abnahme, Git-Abschluss und Produktivfreigabe bleiben getrennt. Historische Nachweise gelten für ihren belegten Umfang, die finale Kandidatenregression bleibt separat. Die Leistungs-/Git-Regel gilt seit der ausdrücklichen Baseline-Freigabe vom 04.12.2026. Kein PASS durch Testcode allein.

Gewichtsskala (mit der Baseline freigegeben): 1 = kleiner einzelner Beschluss/Smoke; 2–3 = begrenzte Änderung oder mehrstufige Prüfung; 4–6 = größerer Funktions-/Betriebs-/Testkomplex; 7–8 = mehrere zusammenhängende schwierige Implementierungspfade; 9–10 = tragende mehrschichtige Funktionen mit erheblichem Entwicklungsaufwand. Relative Schätzung je Leistung anhand Umfang/Komplexität, nicht nach offen/erledigt. Beispielsweise DB-Schreibarchitektur, vollständige PDF-/Metadaten-/Transkript- und Archivpipeline erheblich aufwendiger als ein einzelner Health-Endpunkt. Aufwendige Restore-/Isolation-/Lastnachweise bleiben bewusst gewichtet. Automatisierte Prüfläufe nicht nach Anzahl der Tests gewichten; Setup, Diagnose und Auswertung zählen.

Ticketabschluss im Vier-Augen-Prinzip. Nach jedem TAK stehen tatsächliche Nachweise, Restarbeiten und Blocker am jeweiligen Ticket. Nach vollständiger technischer Verifikation bleibt der bisherige zulässige Status mit dem Vermerk „Technisch abgeschlossen – Review ausstehend“ bestehen. Erst nach ausdrücklicher Review-Freigabe durch die steuernde ChatGPT-Zentraleinheit und nach einer vom Ticket geforderten Anwenderabnahme darf der Status auf ERLEDIGT oder ENTFALLEN wechseln. Erst dann wird der Fortschritt entsprechend gebucht. Die Abschlussbuchung nach Möglichkeit mit dem nächsten regulären TAK verbinden. Negative Reviews erfordern gezielte Nachbesserung und erneute Verifikation. Gültige bestehende Abschlüsse bleiben anerkannt.

P0 = kritischer Sicherheits-/Betriebs-/Freigabepfad, P1 = verbindlicher Funktions-/Qualitätsumfang, P2 = nachrangig, aber bei bestätigtem Scope ebenfalls Pflicht. BEDINGT = noch nicht genehmigte Erweiterung, nicht bloß eine blockierte Pflichtaufgabe. Design und Recovery-Mindestweg bleiben Pflicht. Jeder Entscheidungsvorgang erhält Verantwortlichen, Datum, Quelle und Ergebnis GENEHMIGEN / ABLEHNEN / VERTAGEN. Bei GENEHMIGEN müssen alle notwendigen E/L/T/F-Folgezeilen und DoD vor Release in die Pflicht-Baseline übernommen sein; bis dahin Freigabe gesperrt. ABLEHNEN/VERTAGEN nur durch autorisierten Beschluss und soweit mit bestehendem Pflichtumfang vereinbar. Bei ausdrücklich autorisiertem Nichtbedarf gilt ausschließlich Umfang=ENTFALLEN mit Status=ENTFALLEN. Dieser Status ist nur mit diesem Umfang zulässig. ID, ursprüngliche GP, Kriterien und Nachweishistorie bleiben erhalten. Entscheidungsverantwortlichen, Datum, Begründung, Nachweis und alte/neue wirksame Gewichtung je Ticket, Gruppe, Typ und Gesamt protokollieren. Kein E-PASS und keine Gutschrift. Direkte Nachfolger auf die bestätigte Entscheidungs-/Mess-ID umstellen, weiterhin notwendige fachliche Voraussetzungen erhalten und doppelte Kanten zusammenführen. Ein verbliebener direkter Verweis auf ENTFALLEN oder eine unerfüllte Ersatzvoraussetzung sperrt den jeweiligen Abschluss. PERF-01-03 bleibt bis zu einem solchen Beschluss PFLICHT.

Berechnung: je Typ und Gesamt `100 × Summe(GP der ERLEDIGT-PFLICHT-Zeilen) / Summe(GP aller PFLICHT-Zeilen)`. ENTFALLEN zählt in Cockpit, Typ- und Gruppensummen weder im Zähler noch im Nenner. Bei einem Nenner von null keine Prozentzahl ausweisen. Rundung erst bei Ausgabe. Keine geschätzten Teilprozente, keine Punkte für blockierte/angefangene Zeilen, keine Doppelzählung gemeinsamer Nachweise. Bei Regression betroffene Leistungen und abhängige Nachweise wieder öffnen. Nach Baseline-Freigabe Gewichte stabil halten; nicht zur Ergebnisverbesserung ändern.

Freigabe: sämtliche anwendbaren Pflichtzeilen außer T-012-04 erledigt, einschließlich Veröffentlichung, Kandidat/Zielidentität und alle erforderlichen Nachweise gültig; danach ausdrückliche Freigabe T-012-04. Genehmigte, noch nicht überführte Folgearbeit sperrt ebenso. Dynamische Voraussetzungen werden aus dem aktuell autorisierten Pflichtumfang gebildet. ENTFALLEN gehört weder dazu noch zu den offenen Pflichtzeilen. T-012-03 wartet auf alle Pflichtzeilen außer sich selbst, T-012-06 und T-012-04, einschließlich finaler Zielinstallation; T-012-06 publiziert exakt den geprüften Commit, kein produktiver Rollout. Bedingte Scopeentscheidungen müssen vorher entschieden sein; ein genehmigter bedingter Umfang wird Pflicht. Offene Pflichtzeile sperrt Freigabe unabhängig von Prozent/Priorität. Demo ist getrennte Autorisierung.

Status, Nachweis und nächsten Schritt im Masterplan pflegen. Bei jeder Aktualisierung zuerst mit `pwsh -NoProfile -File scripts/check-masterplan.ps1 -Update` die Anzeigen neu ableiten und anschließend denselben Befehl ohne `-Update` zur Prüfung ausführen. Maßgebliche Parser-Eingabe für Tickets ist ausschließlich Abschnitt 4. Je Ticket eine Überschrift der Ebene 5 mit ID und Titel, genau eine Metadatenzeile als Blockzitat in der festen Reihenfolge Typ, GP, Priorität, Umfang, Status und je ein Absatz für Fertig wenn, Nachweis bzw. Restarbeit und Direkte Voraussetzungen. Gruppenzuordnung durch die unmittelbar übergeordnete Überschrift der Ebene 4; IDs/Typ/GP/P/Umfang/Status strikt prüfen, einschließlich der exklusiven Kombination ENTFALLEN/ENTFALLEN und ihres verlinkten Beschlusses. Unbekannte Zeilen, unerlaubte Kombinationen oder doppelte IDs → STOP. Referenzen müssen existieren und dürfen für aktive Nachfolger nicht auf ENTFALLEN verweisen, direkte Voraussetzungen azyklisch, gültige Evidence für ERLEDIGT. Atomare Aktualisierung mit erwartetem Dateihash und Altstatus; Chat ABC später ohne Modellaufruf. Direkte Voraussetzungen sind Abschlussbedingungen, kein Verbot vorgezogener unabhängiger Teilanalyse; externe Blocker stehen im Absatz Nachweis bzw. Restarbeit. T-012-01 setzt die ausdrückliche Baseline-Freigabe und den unabhängigen Übergabetest voraus. Schreibende Umsetzungs-TAK nach diesem Plan folgen erst nach Freigabe. Keine automatische Fach-/Releasefreigabe. Keine parallel gepflegten Listen. Nachweise mit stabiler Evidence-ID, abgegrenztem Kriterium, Datum, Stand/Quell-/Paket-/Zielhash, Umgebung, Befehl, Exitcode, Prüfer und PASS/FAIL/BLOCKED/NOT RUN referenzieren; bei historischen Berichten fehlende Rohwerte ausdrücklich kennzeichnen, nicht erfinden. Historische Leistung und aktuelle Kandidatengültigkeit getrennt behandeln. Gemeinsamen Lauf einmal speichern; gezielt betroffene Nachweise bei Änderung invalidieren. Für abgeschlossene Teilzeilen sind die angegebenen historischen Nachweise keine erneute Verifikation.

## 4. Führende Ticketübersicht

Jeder Ticketabschnitt zählt genau einmal. Der Absatz Fertig wenn beschreibt die verständliche Anforderung und ihren abgegrenzten Abschluss. Gemeinsame technische Detailkriterien in Abschnitt 5 sind Teil der DoD, keine zusätzlichen Punkte. Die Evidenz-/Restangabe kann technische Quellen enthalten. Die Baseline ist seit 04.12.2026 ausdrücklich freigegeben. Statusänderungen setzen den Nachweis der jeweiligen Leistung voraus.

### A. Produktfunktionen und Anwenderbedienung

#### ✅ UI-M1 – Grundlayout

Herkunft: M1/Q2.

##### ✅ UI-M1-01 · Übersichtliche Kopfzeile und Arbeitsfläche bereitstellen

> Typ=E; GP=5; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Bestehendes Grundlayout mit Header, Navigation, Such-/Kontozugang, Design-Tokens und Icons erhalten.

📋 **Nachweis bzw. Restarbeit.** TICKETS M1/Q2, Commit b8a657b

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M1-02 · Grundlayout und CSS lokal prüfen

> Typ=T; GP=2; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte M1/Q2-Technikprüfung; aktuelle visuelle Referenzabnahme separat M8.

📋 **Nachweis bzw. Restarbeit.** TICKETS M1/Q2; Archiv

🔗 **Direkte Voraussetzungen.** —


#### ✅ UI-M2 – Themenbaum

Herkunft: M2/Q1/Q6/Q7-FIX/Q8.

##### ✅ UI-M2-01 · Themenbaum bequem bedienen

> Typ=E; GP=7; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Hierarchie, Navigation, Expansion, Dropmarkierung, Löschregel und Tastaturalternative vorhanden; Datenhaltung separat D6. Systemknoten „Nicht zugeordnet“ und dessen Zähler erhalten.

📋 **Nachweis bzw. Restarbeit.** TICKETS M2/Q1/Q6/Q7-FIX/Q8

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M2-02 · Themenbaum technisch prüfen

> Typ=T; GP=3; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte M2/Q6/Q7/Q8-Korrekturprüfungen anerkennen; echte Mausgeste separat M8.

📋 **Nachweis bzw. Restarbeit.** TICKETS M2/Q6/Q7/Q8; Archiv

🔗 **Direkte Voraussetzungen.** —


#### ✅ UI-M3 – Dokumentübersicht, Suche und Mehrfachauswahl

Herkunft: M3/M4/M5.

##### ✅ UI-M3-01 · Dokumente als Liste oder Kacheln anzeigen

> Typ=E; GP=6; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Beide Ansichten mit Auswahl, Anzeige und Renderer vorhanden; persistente Daten D6.

📋 **Nachweis bzw. Restarbeit.** TICKETS M3/M4

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M3-02 · Mehrere Dokumente auswählen, sortieren und verschieben

> Typ=E; GP=7; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Klick-/Mehrfachauswahl, Sortierung, Zoom, Move/DnD und Undo vorhanden; Batch-/Zustandsrest AP03.

📋 **Nachweis bzw. Restarbeit.** TICKETS M4; D6-UX-01

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M3-03 · Suche, Datumsfilter und Tags bequem einstellen

> Typ=E; GP=5; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Suchmodi, Filter und Tags in der Oberfläche vorhanden; serverseitige Suchsemantik D7.

📋 **Nachweis bzw. Restarbeit.** TICKETS M5

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M3-04 · Listen-, Kachel- und Suchinteraktionen lokal prüfen

> Typ=T; GP=4; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Historisch dokumentierte M3–M5-Tests anerkennen; keine abgelaufenen Browserzugriffe als PASS werten.

📋 **Nachweis bzw. Restarbeit.** TICKETS M3/M4/M5 und Architekturvergleiche

🔗 **Direkte Voraussetzungen.** —


#### ⬜ UI-M6 – PDF-Viewer, Editor und Einstellungen

Herkunft: M6-A/B/C, M7-A/B-PDF, M7-C/D.

##### ✅ UI-M6-01 · PDF und seitenweise Abschrift nebeneinander bearbeiten

> Typ=E; GP=8; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Overlay/Tab, Editor, Seitennavigation, Zoom, Fokus, Splitter und seitenbezogene Kopplung vorhanden; Backend D5/D7. Reguläre Desktopansicht: PDF links, bearbeitbares seitenbezogenes Transkript rechts; gültige M6-C-/M7-B-Abgrenzung erhalten.

📋 **Nachweis bzw. Restarbeit.** TICKETS M6-A/B/C

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M6-02 · Fortlaufend durch echte PDFs scrollen

> Typ=E; GP=6; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Begrenztes PDF-Rendering, sichtbare Seite steuert aktive Karte und Nachführung; kein neuer Viewer oder Abschnittssynchronisierung gegen bestätigte Abgrenzung.

📋 **Nachweis bzw. Restarbeit.** TICKETS M7-A/M7-B-PDF

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M6-03 · PDF-Anzeige persönlich ausprobieren

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** 5/5 historische Browserbedienpunkte vom 24.11. bestätigt.

📋 **Nachweis bzw. Restarbeit.** TICKETS M7-B-PDF

🔗 **Direkte Voraussetzungen.** —

##### ⬜ UI-M6-04 · Noch fehlende Dialog- und Einstellungsfunktionen konkret feststellen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Bestehende Einstellungen, Theme, Öffnungspräferenz und Tagpflege anerkennen; M7-C/D und KU-Original vergleichen. Konkrete fehlende Pflichtfunktionen mit E/T/F-Folgeaufgaben erfassen, nicht den bloßen Abgleich als Entwicklung zählen. AP02-Import/Export/Reset nicht doppeln. Linke Adminnavigation gemeinsam mit Projektverantwortlichem konkret entscheiden (UI-KONTO-03).

📋 **Nachweis bzw. Restarbeit.** Als Scopeabgleich führen, nicht generische Neuentwicklung. Theme, Öffnungspräferenz und Tagverwaltung nicht nochmals bauen. Report/Reset/Dateiformate AP02. (Quelle: SettingsMenu.tsx; useTheme.ts; Settings.test.tsx; Viewer.test.tsx; TICKETS M7/Q10; KU)

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M6-05 · Viewer und Editor lokal technisch prüfen

> Typ=T; GP=4; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte M6/M7-A-Tests einschließlich relevanter PDF-Lade-/Abbruchpfade anerkennen.

📋 **Nachweis bzw. Restarbeit.** TICKETS M6/M7-A, M6-C-PDF-ENTSCHEIDUNG

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-M6-06 · Themenwechsel und Viewerbedienung persönlich bestätigen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** 5/5 Themenauswahlprüfungen und exemplarische lokale PDF-Bedienung vom 25.11. anerkennen.

📋 **Nachweis bzw. Restarbeit.** TICKETS M7-A-FIX und M6-C; Projektverantwortlicher

🔗 **Direkte Voraussetzungen.** —


#### ✅ UI-DEMO – Fiktive Demo

Herkunft: UI-DEMO-30.

##### ✅ UI-DEMO-01 · MiniDocs mit fiktiven Beispieldokumenten zeigen

> Typ=E; GP=4; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** 30 lokale Original-Demo-PDFs, passende Transkripte und Sonderfälle vorhanden; Produktionsbuild ohne Demodaten, separat im Paket prüfen.

📋 **Nachweis bzw. Restarbeit.** TICKETS UI-DEMO-30

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-DEMO-02 · Demo-Bedienung persönlich bestätigen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Kacheln, Miniaturen, Download und Verschieben im belegten Demo-Scope bestätigt.

📋 **Nachweis bzw. Restarbeit.** TICKETS UI-DEMO-30

🔗 **Direkte Voraussetzungen.** —


#### ⬜ UI-KONTO – Kontoanzeige und Verwaltungsnavigation

Herkunft: UI-FIX-01/AP04, ADR-008.

##### ✅ UI-KONTO-01 · Aktuelles Konto und leere Arbeitsplätze verständlich anzeigen

> Typ=E; GP=2; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Konto-/Statusanzeige aus aktueller Session, Bereitstellungs-/Leer-/Sperrzustände vorhanden.

📋 **Nachweis bzw. Restarbeit.** TICKETS UI-FIX-01

🔗 **Direkte Voraussetzungen.** —

##### ✅ UI-KONTO-02 · Kontoanzeige lokal technisch prüfen

> Typ=T; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierter UI-FIX-01-Nachweis anerkannt; visueller Rest M8.

📋 **Nachweis bzw. Restarbeit.** TICKETS UI-FIX-01

🔗 **Direkte Voraussetzungen.** —

##### ⬜ UI-KONTO-03 · Verwaltung und Dokumentübersicht sinnvoll wechseln

> Typ=E; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Vorhandene Umschaltung erhalten. Nur die tatsächlich gewünschte linke Navigation/Zustandserhaltung nach bestätigtem Ablauf ergänzen.

📋 **Nachweis bzw. Restarbeit.** Vorhandenen Schalter nicht erneut bauen. Nur fehlende linke Integration und Zustandserhalt auf vereinbartem Layout ergänzen. (Quelle: AuthApp.tsx:38,351,446; AdminPanel.tsx; AppShell.tsx; MASTERPLAN AP04)

🔗 **Direkte Voraussetzungen.** UI-M6-04


#### ✅ D6 – Themen, Tags und Metadaten

Herkunft: D6/D6-FUNC-01, ADR-017.

##### ✅ D6-01 · Themen, Tags und Dokumentdaten verwalten

> Typ=E; GP=10; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Anlegen, ändern, verschieben und zuordnen; nur leere Themen löschen, Systemknoten/Zyklen/fremde IDs schützen; Versionen und atomare Batches vorhanden. Geschützter Eingang „Nicht zugeordnet“; Tags mit Name, optionaler Kurzbeschreibung und Farbe.

📋 **Nachweis bzw. Restarbeit.** D6-VERIFICATION; WorkspaceMetadataHttp/Persistence, TopicSiblingNames  Snapshot-Quellen ergänzend: TagDialog.tsx startet Beschreibung leer; WorkspaceMetadataHttp.SaveTag erlaubt leere Beschreibung (max. 1000 Zeichen). Importziel im aktuellen Ablauf gesondert AP02-05 bestätigen. MMTAK 06.12.2026: Paket 03-R2 bietet zwölf Vorgabefarben und bewahrt individuelle Farben; auch automatische Taganlage verwendet die gemeinsame Palette. FAST mit umfassendem Prüfumfang, 519/519 Vitest und 559/559 Backend, OpenAPI-Vertrag PASS. Bestehende Abschlussgutschrift unverändert.

🔗 **Direkte Voraussetzungen.** —

##### ✅ D6-02 · Dokumentorganisation technisch prüfen

> Typ=T; GP=5; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte D6-Lokalprüfungen zu Metadaten, Namen, Tags, Cursor, Konflikten, Browser und PG bestanden.

📋 **Nachweis bzw. Restarbeit.** TICKETS D6; D6-VERIFICATION; Commit 8f952aa2

🔗 **Direkte Voraussetzungen.** —

##### ✅ D6-03 · Themen, Tags und Metadaten persönlich abnehmen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** D6-Funktionsabnahme inklusive vier Korrekturen und Tag-Konflikt am dokumentierten Stand bestätigt.

📋 **Nachweis bzw. Restarbeit.** TICKETS D6, D6-VERIFICATION

🔗 **Direkte Voraussetzungen.** —


#### ✅ D5 – PDF-Dateien

Herkunft: D5/M7-A/B-PDF.

##### ✅ D5-01 · PDFs speichern, ansehen und unverändert herunterladen

> Typ=E; GP=10; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** 25 MiB pro PDF, eindeutige ID, Größe/Hash, sichere Uploadzustände, Original-GET/HEAD/Range, Vorschau/Fallback und keine zweite dauerhafte PDF-Kopie.

📋 **Nachweis bzw. Restarbeit.** D5-VERIFICATION; SOL2 D5; WorkspaceFileUpload/Read und uploadRecovery

🔗 **Direkte Voraussetzungen.** —

##### ✅ D5-02 · PDF-Verarbeitung lokal technisch prüfen

> Typ=T; GP=5; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte D5-FINAL-FIX-Prüfungen mit echtem PG und Testdoubles bestanden; Proxy/Echtdienst getrennt.

📋 **Nachweis bzw. Restarbeit.** TICKETS D5; D5-VERIFICATION

🔗 **Direkte Voraussetzungen.** —

##### ✅ D5-03 · PDF-Bedienung persönlich ausprobieren

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Die bestätigten D5-Bedienpunkte am abgegrenzten Stand anerkennen.

📋 **Nachweis bzw. Restarbeit.** TICKETS D5, D5-VERIFICATION

🔗 **Direkte Voraussetzungen.** —

##### ✅ D5-04 · Echte PDFs im integrierten Standardablauf nutzen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Upload, Vorschau, Seitenzahl und Viewer am 01.12. persönlich bestätigt; Byte/Range/DELETE bleiben gesondert.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN Reale Kundenintegration

🔗 **Direkte Voraussetzungen.** —


#### ⬜ D7 – Transkripte und Suche

Herkunft: D7/M5/M6-B, ADR-017.

##### ✅ D7-01 · Transkripte speichern und nach Inhalten suchen

> Typ=E; GP=10; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Seiten bearbeiten, ersetzen, löschen, wartende Texte zuordnen oder verwerfen, Versionen/ETags und Suche mit stabilen Ergebnissen sowie Workspace-Schutz vorhanden.

📋 **Nachweis bzw. Restarbeit.** SOL2 D7, Transcript/Pending/SearchPersistence, WorkspacePendingTranscriptHostTests

🔗 **Direkte Voraussetzungen.** —

##### ✅ D7-02 · Transkripte und Suche lokal technisch prüfen

> Typ=T; GP=5; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte D7-Basis- und Pending-/Konkurrenzprüfungen für den jeweiligen Stand bestanden.

📋 **Nachweis bzw. Restarbeit.** TICKETS D7; chatabc-d7-*; SOL2 D7

🔗 **Direkte Voraussetzungen.** —

##### ✅ D7-03 · Transkripte nach erneuter Anmeldung wiederfinden

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Echte Persistenz und Volltextsuche am 01.12. persönlich bestätigt.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN Reale Kundenintegration

🔗 **Direkte Voraussetzungen.** —

##### ⬜ D7-04 · Such- und Zuordnungsregeln persönlich abnehmen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Operatoren, Phrasen, Filter, Trefferseiten, fehlende/mehrdeutige PDFs, bestätigtes Ersetzen und Discard verständlich und korrekt; Archivdetails in AP02. Bei Transkripttreffern Fundseite und vorgesehene sichtbare Trefferhervorhebung in Liste/Kachel und geöffnetem Viewer prüfen; genaue Ausschnittdarstellung nur gemäß bestätigter Referenz. Papierkorb aus normaler Suche ausschließen, Restore gemäß aktiven Filtern.

📋 **Nachweis bzw. Restarbeit.** Trefferseiten, Suchoperatoren, Filter, mehrere Kandidaten, fehlende PDFs, Ersetzen und Discard manuell abnehmen. Archivdetails einmal AP02. (Quelle: PersistentSearchUI.test.tsx; PersistentPendingImport.test.tsx; WorkspacePendingTranscriptHostTests)

🔗 **Direkte Voraussetzungen.** —


#### ⬜ AP01 – Papierkorb

Herkunft: Q9/AP01, ADR-018.

##### ✅ AP01-01 · Versehentlich gelöschte Dokumente zurückholen

> Typ=E; GP=8; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Papierkorb, Einzel-/Mehrfachaktion, Restore/Purge, ETags, Original/Metadaten-Erhalt und sichere Unknown-/Receipt-Grenzen vorhanden. Papierkorbdokumente fehlen in normaler Übersicht/Suche; Restore macht sie gemäß Thema und Filtern wieder sichtbar.

📋 **Nachweis bzw. Restarbeit.** SOL2 AP01; TrashPersistence, WorkspaceFilePurgeStore, TrashPanel; TICKETS AP01  Snapshot: WorkspaceSearchPersistence.cs filtert deleted_at IS NULL; aktueller kombinierter UI-/Restore-Nachweis AP01-04/D7-04.

🔗 **Direkte Voraussetzungen.** —

##### ✅ AP01-02 · Papierkorb und Wiederherstellung lokal prüfen

> Typ=T; GP=4; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte PG/HTTP/UI- und Konkurrenztests zeigen: Restore/Purge können nicht beide gewinnen; Metadaten bleiben erhalten.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN AP01; PostgresTrashTests, WorkspaceFileReadTests; 390 Vitest/13 Browser gemeldet

🔗 **Direkte Voraussetzungen.** —

##### ✅ AP01-03 · Papierkorb persönlich bedienen und abnehmen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** 20/20 bestätigte Bedienpunkte und bestätigte Screenreader-Bedienung anerkennen; unbekannte Browserumgebung separat ergänzen.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN AP01

🔗 **Direkte Voraussetzungen.** —

##### ⬜ AP01-04 · Noch nicht belegte Papierkorb-Bedienung nachweisen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Native Maus-/Tastatur-/Screenreader-Restfälle samt OS/Browser dokumentieren, vorhandene 20/20 nicht wiederholen. Importbericht separat in AP02. Suchausschluss und Restore-Sichtbarkeit nur nachholen, falls AP01-03/D7-04 diesen Fall nicht belegen.

📋 **Nachweis bzw. Restarbeit.** Technisch abgeschlossen – Review ausstehend für das Demo-Papierkorbdelta zur verbindlichen Paritätsregel in §2. Gemeinsame Ansicht und Bestätigung, lokale Aufbewahrung, Wiederherstellung und endgültige Löschung. Persistent bleiben die bestehenden Autorisierungs-, Versions- und Wiederanlaufregeln maßgeblich. Technische Nachweise im [Verifikationsbericht](AP02-VERIFICATION.md#demo-papierkorb-und-parität). Native Maus-/Tastatur-/Screenreader-Restfälle persönlich abnehmen. AP02-Bericht bei offener Ansicht gehört zusätzlich AP02-05. Ein gesonderter zusätzlicher E-Umfang von 2 GP für die Demo-Implementierung ist ein Vorschlag zur Entscheidung. Bestehende AP01-Abschlüsse, Gewichte und Status bleiben gültig. MMTAK 06.12.2026: Paket 01 ergänzt gemeinsame Papierkorbgrenzen und sichere Behandlung unbestätigter Löschungen. FAST: 511/511 Vitest, Zielhashes 10/10; Grenzfälle 99/100/101. Browser-/Anwenderrest bleibt offen.

🔗 **Direkte Voraussetzungen.** —


#### ⬜ AP02 – Dokumentimport und -export

Herkunft: AP02/M7-B-TRANSKRIPT, AP02-V3, Ergänzung, K1-08/K1-12.

##### ✅ AP02-01 · Einzelne PDFs, ausgewählte Dokumente und ganze Themen exportieren

> Typ=E; GP=8; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Gemeinsame Archivpipeline, begrenzte Originaldateileser, Format/Vorlage, deterministische Namen und konsistente PDF-/Text-Zuordnung vorhanden; technische Regeln unten.

📋 **Nachweis bzw. Restarbeit.** AP02-VERIFICATION K1-05; archivePolicy/documentArchive/topicArchive/transcriptExport

🔗 **Direkte Voraussetzungen.** —

##### ✅ AP02-02 · PDFs und Transkripte gemeinsam importieren und Ergebnis anzeigen

> Typ=E; GP=8; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Gemeinsamer Demo-/Realablauf, automatische sichere Nichtüberschreibung, Konfliktliste, Importbericht auch bei Erfolg/Papierkorb und Demo-Reset vorhanden. Limit-/Typregeln gemäß AP02-06 und §5.1. Die abschließenden Prüfungen stehen in AP02-04, AP02-05 und AP02-09.

📋 **Nachweis bzw. Restarbeit.** Codex Soll-Ist AP02-02/C-01, C-08; K1-12 und Berichtkorrektur; implementierte Grundfunktionen abgegrenzt; keine Aussage über Grenzpolitik.

🔗 **Direkte Voraussetzungen.** —

##### ✅ AP02-03 · Bereits ausgeführte Import-/Exportkorrekturen technisch nachweisen

> Typ=T; GP=4; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte gezielte K1-Läufe einschließlich 557/494/15 sowie Bericht-Nachkorrektur 84/494/15 anerkennen; erster Timeout bleibt offen, Backend nach Berichtfix nicht wiederholt.

📋 **Nachweis bzw. Restarbeit.** AP02-VERIFICATION; Zusatz 84/494/15 Wiederholung; TESTNACHWEISE

🔗 **Direkte Voraussetzungen.** —

##### ⬜ AP02-04 · Import und Export unabhängig technisch abschließend prüfen

> Typ=T; GP=5; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** B01–B14, R01–R16, getrennt K1-11/K1-12/K1-12a sowie noch nicht identifizierte R17/R18-Originale; Limits/Kollisionen/Originalbytes, Roundtrip, Scope-/Abbruch-/Fokus und Architektur gezielt nachweisen. Browserressourcen AP02-09, manuelle Fälle AP02-05, Pending-DB-Delta D2-03, finales Gate T-011-05.  Abschluss dieser Teilzeile setzt nicht die späteren G06/G07-Gesamt-, G08-Übernahme- oder G09-Git-Gates voraus; diese bleiben separat Pflicht.

📋 **Nachweis bzw. Restarbeit.** Technischer Abgleich AP02-04-20261204-LOCAL. Kollisions-/Metadaten-Roundtrip, Viewer und Scope, B-/R-/A-/G-Matrix und Enddiff geprüft. Funktionale Browsersuite 18/18, Exit 0. AP02-06 und der freigegebene D2-03-Nachweis wurden wiederverwendet. Abschlussblocker sind die fehlenden Originale R17/R18. Review und persönliche Abnahme bleiben getrennt. [Nachweismatrix](AP02-VERIFICATION.md#ap02-04-und-ap02-09--technischer-abgleich-vom-04122026)

🔗 **Direkte Voraussetzungen.** AP02-06, D2-03

##### ⬜ AP02-05 · Import, Export und Zuordnungsdialoge persönlich abnehmen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Rest der A01–A14: beide Modi, Erfolg/Teilfehler/Unknown, Konflikt/Ersetzen, 0/1/n, ZIP-Roundtrip, Papierkorb-Bericht, Vorlage/Unicode und Light/Dark/Tastatur. Bereits belegte Einzelexporte nicht erneut werten. Lose PDFs und ZIP zuerst im vereinbarten Eingang „Nicht zugeordnet“ finden und einzeln/mehrfach zuweisen; nur eine nachweislich später freigegebene Importzielregel hat Vorrang.

📋 **Nachweis bzw. Restarbeit.** 64 manuelle Prüfpunkte, anschließend Korrekturen und erfolgreiche gemeldete Läufe (106/106 gezielte Vitest, Frontendcheck bis erfolgreichem Build, 19/19 funktionale Playwright; keine separate erneute Ausführung durch die Zentraleinheit). Demo-Nachabnahme am 04.12.2026: fehlendes PDF bleibt vorgemerkt; späterer PDF-Import ordnet automatisch zu, Tag Projekt und Metadaten sichtbar, null offene Zuordnungen und Fehler; erneuter Transkriptimport zeigt Ersetzbedarf. Bestätigung/Abbruch noch nicht persönlich nachgewiesen. Demo-Papierkorbparität ist als AP01-Delta umgesetzt. Review und gezielte persönliche Nachabnahme, einschließlich Importbericht im Demo-Papierkorb, stehen aus. KU-Vorlage/Unicode, Teilfehler/Unknown, beide Modi, Papierkorb-Bericht, Light/Dark/Tastatur und Ziel-Data-Guard gemäß Restmatrix prüfen; gültige Altbelege wiederverwenden. [Nachweise](AP02-VERIFICATION.md#ap02-05--korrekturen-zur-persönlichen-abnahme-vom-04122026). MMTAK 06.12.2026: Paket 02 ergänzt sichere automatische Zuordnung vorgemerkter Transkripte nach späterem PDF-Import im persistenten Modus; FAST 517/517 Vitest, Zielhashes 6/6. Paket 03-R2 ergänzt einheitliche Tagfarben und einen Backend-Nachweistest (519/519 Vitest, 559/559 Backend). Persönliche Nachabnahme bleibt offen.

🔗 **Direkte Voraussetzungen.** AP02-06

##### ✅ AP02-06 · Eindeutige Importgrenzen und Behandlung unbekannter Dateien festlegen

> Typ=F; GP=1; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** V3 §3.2, K1-08 B13 und B08 zusammenführen: 10 MiB je Textquelle; K1-08 bestätigt zusätzlich bestehendes Text-Gesamtbudget; Geltungsbereich der 10.000 Seiten (V3 je Quelle, K1-08 nicht ausdrücklich) und genaue gemeinsame Budgetwerte entscheiden. ZIP-Gesamtgrenzen unverändert. Sonstige harmlose unbekannte Typen: explizite Skip- oder Archiv-Ablehnung entscheiden. Strukturell gefährliche Archive vor Writes komplett ablehnen.

📋 **Nachweis bzw. Restarbeit.** Der Projektverantwortliche hat am 04.12.2026 im TAK „AP02-06 / AP02-07 und Masterplan-Optimierung“ die Grenzwerte und das Überspringen harmloser unbekannter Typen genehmigt. Verbindliche Regel in §5.1, technischer Nachweis in [AP02-VERIFICATION.md](AP02-VERIFICATION.md#ap02-06--importregeln-und-nichtbedarf-von-ap02-07-04122026).

🔗 **Direkte Voraussetzungen.** —

##### ➖ AP02-07 · Bestätigte Importgrenzen und Fehlermeldungen umsetzen

> Typ=E; GP=2; Priorität=P0; Umfang=ENTFALLEN; Status=ENTFALLEN

🎯 **Fertig wenn.** Nach AP02-06 nur konkret abweichende Limits/Typregeln ändern, bestehende Ressourcengrenzen nicht ungefragt lockern. Unknown im Bericht verständlich sichtbar, niemals als Erfolg/Fehler umdeuten. Mehrquellen-Grenztests AP02-04. Falls keine Codeänderung nötig: Nichtbedarf dokumentieren und den Schätzumfang autorisiert korrigieren, keine E-Gutschrift allein für eine Entscheidung.

📋 **Nachweis bzw. Restarbeit.** Nichtbedarf gemäß ausdrücklicher Autorisierung des Projektverantwortlichen vom 04.12.2026 im TAK „AP02-06 / AP02-07 und Masterplan-Optimierung“. Die Implementierung entspricht der Entscheidung AP02-06. Ergänzt wurden ausschließlich Nachweistests. [Technischer Nachweis](AP02-VERIFICATION.md#ap02-06--importregeln-und-nichtbedarf-von-ap02-07-04122026). Ursprünglich 2 Pflicht-GP, jetzt 0 wirksame GP mit 0 Entwicklungsgutschrift. Wirksame Nenner allein durch den Entfall, vor Anrechnung der AP02-06-Entscheidung: AP02 35 → 33, E 207 → 205, Gesamt 445 → 443. Die Entscheidung erhöht den AP02-, F- und Gesamtzähler jeweils um 1 GP.

🔗 **Direkte Voraussetzungen.** AP02-06

##### ✅ AP02-08 · Bereits durchgeführte manuelle Exportproben anerkennen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Berichtete Einzel-PDF-, Auswahl- und Themenexport-Bedienproben; vier ZIP-Artefakte unabhängig auf Archivintegrität und PDF-Anzahl geprüft. Keine Aussage über UI-Auslöser oder Originalbytegleichheit allein aus ZIP.

📋 **Nachweis bzw. Restarbeit.** Projektverantwortlicher bestätigte frühere Bedienproben laut Projektkommunikation. ZIP-Artefakte mit SHA-256 siehe Quellenindex §7; CRC/PDF-Anzahl separat geprüft. Einzel-PDF-Datei und explizites aktuelles Freigabeprotokoll nicht verfügbar; Gutschrift nur für berichtete, historische Bedienprobe, nicht als unabhängig bestätigte UI-Gesamtabnahme.

🔗 **Direkte Voraussetzungen.** —

##### ✅ AP02-09 · Speicherbedarf und Abbruch bei großen Archiven im Browser messen

> Typ=T; GP=4; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Klein/grenznah, ungültige Archive, Abbruch, Wiederholung, Scopewechsel, Blob/URL/Reader/Writer-Freigabe, Laufzeit/Heap/Bytes/Messmethode. Node-Probe nicht als Browsernachweis ausgeben.

📋 **Nachweis bzw. Restarbeit.** Unabhängiges Review der ChatGPT-Zentraleinheit PASS und ausdrückliche Abschlussfreigabe vom 04.12.2026. AP02-09-20261204-CHROMIUM: kleines und grenznahes ZIP, bis 103.809.728 Byte, Import/Export, Ablehnung, Abbruch, Scopewechsel, Wiederanlauf und Ressourcenfreigabe im Browser geprüft. Messwerte und Grenzen sind für PERF-01 referenzierbar. [Browser-Ressourcenmessung](AP02-VERIFICATION.md#ap02-09--browser-ressourcenmessung)

🔗 **Direkte Voraussetzungen.** AP02-06


#### ⬜ AP03 – Viewer-Metadaten, Transkriptstatus und Mehrfachaktionen

Herkunft: AP03.1–5, M3/M4/M6, D6/D7.

##### ⬜ AP03-01 · Titel und Datum direkt im geöffneten Dokument ändern

> Typ=E; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Vorhandene API/ETags nutzen; Titel und Datum vollständig editierbar, Konflikte, Such-/Listen-/Kachelrefresh und Schutz ungespeicherter Eingaben bei Tabwechsel/F5 gemäß bestätigter Regel. Auch Themewechsel und Wechsel zur Papierkorbansicht gemäß AP03-06 ohne stillen Entwurfsverlust behandeln.

📋 **Nachweis bzw. Restarbeit.** Paket 06 angewendet und FAST VERIFIED: gemeinsamer Metadateneditor, versionierte PATCH-API, Konflikt- und Entwurfsschutz, bestätigte Übernahme im separaten Demo-Tab. 525/525 Frontend-Tests bestanden. Theme-/F5-/Tabwechsel im tatsächlichen Browser, Review und Abnahme stehen aus. Ownerloser Demo-Direktlink ohne angebundene Übersicht bleibt für Metadaten nicht editierbar. [AP03-Prüfmatrix](AP03-VERIFICATION.md).

🔗 **Direkte Voraussetzungen.** AP03-06

##### ⬜ AP03-02 · Auf einen Blick erkennen, welche PDFs transkribiert sind

> Typ=E; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Kompakter persistenter Status in Liste/Kachel nach Speichern/Ersetzen/Löschen/Zuordnung/Re-Login ohne Abruf sämtlicher Seiten. Batchrest separat AP03-05.

📋 **Nachweis bzw. Restarbeit.** Paket 07 angewendet und FAST VERIFIED: kompakter DTO-Status aus TranscriptPresent/TranscriptEdited, keine Migration oder zusätzlichen Seitenabrufe. Echte OpenAPI-Generierung/Drift PASS, 526/526 Frontend und 559/559 Backend im Post-Change-Lauf. Re-Login, fachlicher Refresh-Nachweis und Review stehen aus. [AP03-Prüfmatrix](AP03-VERIFICATION.md).

🔗 **Direkte Voraussetzungen.** AP03-06

##### ⬜ AP03-03 · Viewer-, Status- und Mehrfachänderungen gezielt testen

> Typ=T; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** 0/1/100/101, ETags, Tab/F5, Undo, Filter-/Listenrefresh und Fremd-Workspace prüfen; bei Vertrag/DB-Änderung Drift und echte PG-Tests. Themewechsel und Entwürfe mitprüfen.

📋 **Nachweis bzw. Restarbeit.** Pakete 06–08-R2 enthalten gezielte Grenz-, Versions-, Tab-, Status- und Mehrfachmutationsfälle. Gesamtlauf Paket 09: 535/535 Frontend, 559/559 Backend (isolierte PostgreSQL-Suite), OpenAPI-Driftprüfung PASS. Tatsächliche Browsernachweise und Review gemäß [AP03-Prüfmatrix](AP03-VERIFICATION.md) erbringen.

🔗 **Direkte Voraussetzungen.** AP03-01, AP03-02, AP03-05

##### ⬜ AP03-04 · Viewer und Mehrfachaktionen persönlich abnehmen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Titel/Datum, korrekter Transkriptstatus, verständliche Auswahl-/Limitmeldungen, Tab- und Reloadzustände anhand konkreter Bedienfälle bestätigt.

📋 **Nachweis bzw. Restarbeit.** Persönliche Abnahme nach erfolgreicher lokaler Integration anhand der [AP03-Prüfmatrix](AP03-VERIFICATION.md). Keine fachliche Gutschrift durch vorbereitete Pakete oder grüne Tests allein.

🔗 **Direkte Voraussetzungen.** AP03-01, AP03-02, AP03-05

##### ⬜ AP03-05 · Große Mehrfachauswahlen überall nachvollziehbar behandeln

> Typ=E; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Vorhandene Grenze 100 erhalten, konsistente DnD/Undo/Move/Tags/Papierkorb/Restore-Auslöser; fachlich bestätigtes >100-Feedback, keine stillen Teilbatches.

📋 **Nachweis bzw. Restarbeit.** Paket 01 vom 06.12.2026 deckt den Papierkorb-Teilumfang ab. Paket 08-R2 angewendet und FAST VERIFIED (535/535 Frontend-Tests): gemeinsame 100er-Regel für explizite Mehrfachaktionen, verständliche Sperrmeldung, Schutz vor übergroßen Drag-Sessions, keine Taganlage vor ungültiger Zuweisung, Move-/Undo-Schutz und Erhalt der Übersichtsauswahl bei temporärem Papierkorbwechsel. Bestehende serverseitige Grenzen bleiben erhalten. Fachliche Abnahme und Review ausstehend; [AP03-Prüfmatrix](AP03-VERIFICATION.md).

🔗 **Direkte Voraussetzungen.** AP03-06

##### ⬜ AP03-06 · Zustandsverhalten, Mehrfachauswahl und optionale Dokumentart festlegen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Entscheidung für >100, ungespeicherte Eingaben bei Tabwechsel/F5, Such-/Papierkorb-/Themenzustand und Dokumentart; kein stiller Datenverlust. Themewechsel ausdrücklich einbeziehen.

📋 **Nachweis bzw. Restarbeit.** GENEHMIGEN durch Projektverantwortlichen Claus am 07.12.2026 (Chat, ausdrückliche Antwort „P03-06 genehmigt“ auf die gemeinsame AP03-06-Entscheidungstabelle): >100 ablehnen, keine stillen Teilaktionen; ungespeicherte Eingaben vor Wechsel speichern/verwerfen/abbrechen; F5/Browser-Schließen mittels Browserwarnung soweit möglich; Themewechsel erhält Eingaben; temporäre Such-/Themen-/Papierkorbwechsel erhalten Zustand soweit fachlich möglich, niemals über Kontogrenzen; keine zusätzliche Dokumentart; gleiche fachliche Bedienung in Demo und persistentem Modus. Entscheidung dokumentiert, Abschlussbuchung nach gesondertem Review und Masterplan-Prüfung.

🔗 **Direkte Voraussetzungen.** —


#### ⬜ D4 – Anmeldung und private Arbeitsplätze

Herkunft: D4-A/B/D/FINAL, ADR-001–003/009/011/012.

##### ✅ D4-01 · Anmelden und private Arbeitsplätze sicher trennen

> Typ=E; GP=9; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Nur Eingeladene registrieren sich; sichere Cookie-Sitzung, CSRF, Sperre, Logout, geschlossene Registrierung und Administrator ohne privaten Dokumentzugriff funktionieren. MiniDocs-Kundeneinladung als Fragment-Link mit atomarem Einmalverbrauch; technischer VIA.Docs-Einladungsweg separat.

📋 **Nachweis bzw. Restarbeit.** D4-A/B/C/D/FIX/FINAL-VERIFICATION; TICKETS D4

🔗 **Direkte Voraussetzungen.** —

##### ✅ D4-02 · Anmeldung und Zugriffsschutz lokal verifizieren

> Typ=T; GP=5; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte D4-Lokalprüfungen einschließlich HTTPS, Cookie, CSRF, Sessionentzug und echter PG-Grenzen sind für ihren Stand bestanden.

📋 **Nachweis bzw. Restarbeit.** D4-FINAL-VERIFICATION; TESTNACHWEISE 436/436, Security 26/26; TICKETS D4

🔗 **Direkte Voraussetzungen.** —

##### ✅ D4-03 · Anmeldung persönlich ausprobieren

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Anmeldung mit Benutzername und Passwort am belegten D4-Stand bestätigt.

📋 **Nachweis bzw. Restarbeit.** TICKETS D4-D-Stand; D4-FINAL

🔗 **Direkte Voraussetzungen.** —

##### ⬜ D4-04 · Konto- und Einladungsdialoge aus Anwendersicht abnehmen

> Typ=F; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Registrierung, Einladung, Fokus, Escape, Tastatur, Status und Sperrzustände verständlich und manuell bestätigt; übergreifende UI-Prüfung nur einmal in M8.

📋 **Nachweis bzw. Restarbeit.** Einladungslink, Escape/Fokus, Bereitstellungs-/Sperrzustände und Tastatur/Screenreader als fachbezogene D4-Abnahme, UI-M8 nur übergreifend. (Quelle: AuthApp.test.tsx; AdminPanel.test.tsx; auth.pw.ts; D4-FINAL)

🔗 **Direkte Voraussetzungen.** —


#### ⬜ ADMIN-V1 – Kundeneinladung und Speicherbereitstellung

Herkunft: D4-C/ADMIN-V1/AP04.1–3/6, ADR-020.

##### ✅ ADMIN-V1-01 · Neue Kunden mit nur einem Link einladen

> Typ=E; GP=8; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Einladung, selbständige Registrierung, technische Speicherbereitstellung, Status, Historie und sichere Recovery-Grundlage vorhanden; keine doppelte Registrierung.

📋 **Nachweis bzw. Restarbeit.** TICKETS ADMIN-V1; ProvisioningWorker/Administration/Protection; SOL2

🔗 **Direkte Voraussetzungen.** —

##### ✅ ADMIN-V1-02 · Kundeneinrichtung lokal bei Fehlern prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte Tests zeigen geschützte Vorbereitung, höchstens eine Registrierung, LostCommit- und Scope-/Konkurrenzschutz.

📋 **Nachweis bzw. Restarbeit.** TechnicalProvisioningTests; TICKETS ADMIN-V1; D4/Quality-Nachweise

🔗 **Direkte Voraussetzungen.** —

##### ✅ ADMIN-V1-03 · Einen echten Kundenablauf persönlich bestätigen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Einladung, Selbstregistrierung und automatische Speicherbereitstellung am 01.12. bestätigt; nicht mit finaler Zielabnahme verwechseln.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN Reale Kundenintegration

🔗 **Direkte Voraussetzungen.** —

##### ⬜ ADMIN-V1-04 · Abgelaufene oder abgebrochene Einladungen verständlich behandeln

> Typ=E; GP=3; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** MiniDocs- und technische Einladungen getrennt; ungenutzte, veraltete technische Einladung sicher ersetzen/abbrechen nach bestätigt verfügbarem Vertrag. Unknown bleibt gesperrt.

📋 **Nachweis bzw. Restarbeit.** Kunden- und technische Einladung separat behandeln. Zulässiges Ersetzen und Abbrechen dokumentieren; keine erfundene Remote-Widerrufsfunktion oder Unknown-Wiederholung. (Quelle: AdministrationHttp.MapD4B/RevokeInvitationAsync; AdminPanel; ProvisioningWorker; AP04.1–.2)

🔗 **Direkte Voraussetzungen.** —

##### ⬜ ADMIN-V1-05 · Einladungs-Ausnahmen gezielt testen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Ablauf, Ersatz, Abbruch, Rollenwechsel, konkurrierende und verspätete Antworten sowie sichere Recovery für ergänzte Pfade geprüft.

📋 **Nachweis bzw. Restarbeit.** Nur delta-relevante technische Ausnahmefälle nach -04, explizit Versions-/Rollen-/Konkurrenzfehler und bewahrte Recovery-Sperre. (Quelle: TechnicalProvisioningTests; ProvisioningHostTests; AdminPanel.test.tsx; AP04.6)

🔗 **Direkte Voraussetzungen.** ADMIN-V1-04


#### ⬜ T-013 – Fachentscheidung Kundenlöschung

Herkunft: ADMIN-V1-C/AP04.4–5.

##### ⬜ T-013-01 · Entscheiden, ob ganze Kundenkonten endgültig gelöscht werden sollen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Schriftlicher Scopebeschluss mit Identität, Aufbewahrung, Backup, Verantwortlichkeit, bestätigtem externem Vertrag und Nachweis. Ohne Freigabe keine Löschimplementierung; Vertagung ist ein zulässiger Beschluss.

📋 **Nachweis bzw. Restarbeit.** Projektverantwortlicher kann Entscheidung vorbereiten; fehlender Betreibervertrag blockiert eine Umsetzung, nicht den Beschluss, zu vertagen. Nur nach Freigabe neue DoD für Löschumfang/Identität/Retention. (Quelle: TICKETS ADMIN-V1/DEPLOY-01; AP04.4/.5; ADR-018/020)

🔗 **Direkte Voraussetzungen.** —


#### 🔄 UI-POLISH – Optische Qualität

Herkunft: Q10/UI-POLISH/AP08.1–2.

##### ✅ UI-POLISH-01 · Hell-, Dunkel- und Systemdarstellung unterstützen

> Typ=E; GP=4; Priorität=P2; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Bestehende Einstellungen, Theme-Wechsel und Fokus vorhanden; neues Professional Design separat.

📋 **Nachweis bzw. Restarbeit.** TICKETS Q10

🔗 **Direkte Voraussetzungen.** —

##### 🔄 UI-POLISH-02 · Entscheiden, wie MiniDocs optisch verbessert werden soll

> Typ=F; GP=2; Priorität=P2; Umfang=PFLICHT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Repräsentative Light-/Dark-Designstudien, gewünschte Abweichungen und verbindlicher V1-Scope vom Projektverantwortlichen freigegeben.

📋 **Nachweis bzw. Restarbeit.** 07.12.2026: Projektverantwortlicher bestätigte kompaktes KU-orientiertes Layout, Stahlblau, sichtbare Auswahlzustände, klare Primary-/Secondary-/Danger-Hierarchie, Hauptaktion rechts und einheitliche Typografie. Gezeigte MainWindow-, Viewer- und Dialogzustände besprochen; Paket 18-R2 positiv bewertet und UI-Freeze für Testauslieferung vereinbart. Vollständige Light-/Dark- und Accessibility-Abnahme bleibt separat offen.

🔗 **Direkte Voraussetzungen.** —

##### 🔄 UI-POLISH-03 · Nur freigegebene optische Verbesserungen umsetzen

> Typ=E; GP=4; Priorität=P2; Umfang=PFLICHT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Genehmigte Typografie, Abstände, Kontrast, Farben und Interaktionszustände konsistent mit KU-Layout/CSS Modules/Tokens; keine neue Library. AP08.2 vollständig: Größen, Rahmen, Schatten, Icons, Menüs/Dialoge/Tooltips, Hover/Active/Selected/Focus/Disabled, prefers-reduced-motion, gemessener WCAG-AA-Kontrast; keine CSS-Duplikate/globalen Overrides. Visuelle Abnahme UI-M8-04.

📋 **Nachweis bzw. Restarbeit.** Pakete 14, 14B-R2, 15–18-R2 angewendet; kompakter Hauptbereich, Navigation, Filter, Viewer, Tagverwaltung, Transkriptimport, Dialogaktionen und Typografie. Letzter lokaler Frontend-Lauf 539/539, Typecheck/ESLint/Stylelint/Vite PASS, Zielhashes 19/19. Gezeigte UI positiv bewertet. Vollständiger WCAG-AA-/Interaktions-/Dark-Mode-Nachweis und UI-M8-04 bleiben offen. Keine weiteren kosmetischen Änderungen vor Testauslieferung.

🔗 **Direkte Voraussetzungen.** UI-POLISH-02


#### ⬜ UI-M8 – Originalvergleich und Bedienabnahme

Herkunft: M8/Q1–Q10/AP08.3–5/7.

##### ⬜ UI-M8-01 · Kopfzeile, Navigation und Themenbaum mit KU vergleichen

> Typ=F; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Gleiche dokumentierte Fenstergröße, Referenzzustände und native Bauminteraktion; nur offenen Originalvergleich durchführen. Importziel und Zähler im Themenbaum mit AP02-05 gemeinsam bestätigen.

📋 **Nachweis bzw. Restarbeit.** Gleicher Viewport, Light/Dark, DnD/Tastaturalternative und Systemknoten vergleichen. Autorisierte Abweichungen protokollieren. (Quelle: TICKETS M8/Q1/Q2/Q6/Q7/Q8; KU-UI-INVENTORY; KU) Ergänzung 07.12.2026: Hauptfenster, Themenbaum, Kopfzeile und Filter anhand Screenshots positiv bewertet; kein vollständiger Nachweis aller Viewports, Tastatur-/Drag- und Dark-Mode-Zustände.

🔗 **Direkte Voraussetzungen.** —

##### ⬜ UI-M8-02 · Listen, Kacheln, Suche und Auswahl mit KU vergleichen

> Typ=F; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Originalsortierung, Zoom, Filter/Tag-UND, Treffer, Auswahl, DnD und Undo im offenen Vergleich bestätigt; D6 nicht doppelt prüfen. Fundseite, direkte Öffnung und Suchwortmarkierung gemeinsam mit D7-04 prüfen.

📋 **Nachweis bzw. Restarbeit.** UI-M8-02-DND-20261204 (Codex, Basis-HEAD `fe89bcf302f9ef4e77ed96628ee1917e5179adef` mit Arbeitsbaum, Windows, isoliertes PostgreSQL). Chrome-Vorherlauf 2/2 fehlgeschlagen (Exit 1): Der native Bild-Drag führte neben dem internen MIME-Typ auch `Files`. Am Ziel war `dragover` mit `preventDefault()` und `move` wirksam, aber beim Drop fing die globale Dateiimport-Capture den Vorgang vor dem Themenhandler ab. Demo- und persistente PDF-Vorschaubilder delegieren den Drag jetzt an die vorhandene Dokumentzeile bzw. Kachel. Playwright `MINIDOCS_E2E_TEST=documentDrag.pw.ts npm run test:e2e -- --functional` mit `MINIDOCS_E2E_BROWSER` je `chromium`, `chrome`, `firefox`, `msedge`: jeweils 2/2 PASS (Exit 0). Geprüft sind Einzelverschiebung aus der Kachel auf ein Thema, Mehrfachverschiebung aus der Liste auf ein Unterthema, Undo und der Dateityp im nativen Drop. Prüffassung SHA-256 (Präfix): Test 625377ac5233, Demo-Vorschau 7cefe677c824, persistente Vorschau 37a7bcc7d39d. `npm run check`: PASS, 57/57 Dateien, 504/504 Tests und Produktionsbuild (Exit 0). P1-Korrektur technisch abgeschlossen – Review ausstehend. Die Zielserver-Nachprüfung und der KU-Vergleich sind offen. UI-M8-02-NAV-20261204 (Codex, dieselbe Basis, Windows, lokaler Produktionsbuild mit isoliertem PostgreSQL, Playwright-Test `frontend/e2e/workspaceNavigation.pw.ts`, SHA-256-Präfix 5e9426c16692): Leerer Bildschirm nicht reproduziert. `MINIDOCS_E2E_TEST=workspaceNavigation.pw.ts npm run test:e2e -- --functional` mit Browsern `chrome`, `msedge`, `firefox`, je Exit 0. Jeder Lauf prüfte zwölf schnelle Themen-/Such-/Filterwechsel, 13 erfolgreiche Suchantworten und eine beim Themenwechsel zurückgehaltene Antwort. Kein leerer React-Root, pageerror, unbehandelter Promise-Fehler, Browserabsturz oder unerwarteter Requestfehler. Beobachtete Konsolen- und Netzwerkereignisse betrafen den erwarteten Voranmelde-401, die fehlende Vorschau des lokalen Metadatensatzes, den optionalen Favicon-404 und abgebrochene Vorschau-/Suchrequests. Der Vorschau-Fallback blieb sichtbar. Die Klickpfade benötigen keinen Drop und lieferten keinen Hinweis auf eine Kopplung an den vorherigen Bild-Drag. Taraks Serverstand, Daten, Browserprofil und die Fehlerursache bleiben ungeklärt. UI-M8-02-LOCALE-20261206 (Codex, Basis-HEAD `fe89bcf302f9ef4e77ed96628ee1917e5179adef` plus Arbeitsbaum): Die Trefferanzeige normalisiert den ganzen Text wie die Suche. Vorher wurde griechisches Schluss-Sigma im gefundenen Wort nicht markiert (gezielter Vitest-Vorherlauf Exit 1). Chromium am lokalen Demo-Host, `playwright test demoLocale.pw.ts --project=functional`: 3/3 PASS (Exit 0) für Deutsch/Berlin, Englisch/Los Angeles und Türkisch/Istanbul. Belegt sind Treffer und Markierungen nach PDF-Import sowie der lokale Kalendertag der beiden Datumsvorgaben am UTC-Jahreswechsel. ISO-Dokumentdaten werden weiterhin deutsch und zeitzonenstabil angezeigt. `npm run check`: 505/505 Tests und Produktionsbuild PASS (Exit 0). Locale-Korrektur technisch abgeschlossen – Review ausstehend. Der Befund zum sporadischen leeren Bildschirm bleibt getrennt offen. (Quelle: `frontend/e2e/documentDrag.pw.ts`; TICKETS M8; M3/M4-DESIGNVERGLEICH; AP08.3; KU) Taraks Rückmeldung vom 06.12.2026: In privaten Browserfenstern keine weiße Seite mehr und Drag & Drop funktioniert; Firefox, Chrome und Brave wurden getestet. Ursache nicht belegt; bei erneutem Auftreten Reproduktionsschritte erfassen. Kein Fehlerabschluss und keine Zielserverfreigabe daraus ableiten. Ergänzung 07.12.2026: kompakte Filterleiste, Listen-/Kachelgestaltung und Auswahlzustände in Paketen 14–18-R2 überarbeitet; sichtbare Hauptansicht positiv bewertet. Zielserverregression und sporadischer leerer Bildschirm bleiben getrennt offen. K01 (09.12.2026): Tarak bestätigt Browserübersetzung und `NotFoundError` (`removeChild`); passende Frontend-Build-ID, vollständiger Deployment-Nachweis offen. `Highlight` und bedingte Dateinamenanzeige als konkrete DOM-Risikomuster bestätigt. Korrekturkandidat kapselt dynamische Textsegmente, ergänzt eine zentrale zweisprachige Fehleranzeige und gezielte DOM-Regressionsprüfungen. Keine globale Übersetzungssperre: Quellstand enthält keine integrierte englische Sprachumschaltung; Produktentscheidung offen. Vergleichstest und tatsächliche Fehlerursache auf Zielbrowser offen. Tarak meldet am 09.12.2026: Ohne Browserübersetzung kein beobachteter Blank Screen mehr; Drag & Drop weiterhin fehlerhaft, keine Konsolenexception. Noch kein Nachweis des korrigierten Releases auf dem Server. K01-Laufzeitnachweis: gezielter jsdom-Vorherlauf mit DOM-Ausnahme (Exit 1); npm run check 543/543 PASS (Exit 0); gezielter Browserlauf translationDom.pw.ts PASS (Exit 0). Technischer Teilnachweis – Review und Zielbrowserabnahme ausstehend; keine Status- oder GP-Gutschrift. K02 (09.12.2026): Korrekturkandidat für konkurrierende Dokument-Drops und Navigation nach erfolgreicher Persistierung mit fehlgeschlagenem Reload. Der synchrone bestehende Mutation-/Aktualitätsguard bleibt maßgeblich; Dragstart, Hover und Drop geben eine nachvollziehbare Ablehnung, und automatische Navigation setzt einen wieder aktuellen Snapshot voraus. Keine Warteschlange, keine Wiederholung von Writes, keine Änderung des API-Vertrags. Fünf ergänzende Regressionstests (Busy vor React-Render, reguläre Persistierung, Reload-Fehler, verspätete Navigation, ETag-Konflikt). K02-Laufzeitnachweis: gezielter Vorherlauf 2 erwartete Fehler / 3 bestanden (Exit 1); npm run check 548/548 PASS (Exit 0); documentDrag.pw.ts 2/2 PASS (Exit 0). Technischer Teilnachweis – Review und Zielserverabnahme ausstehend; keine Status- oder GP-Gutschrift. Taraks ursprünglicher Drop-Fehler und Zielserverabnahme bleiben offen; keine Status- oder GP-Gutschrift.

**K06-R2 (09.12.2026, ChatGPT/Chat ABC, ohne Codex):** Die globale Dateiimport-Capture priorisiert nicht mehr pauschal `Files`, wenn zugleich interne MIME-Typen vorhanden sind. Gemischte Dokument-Transfers werden nur an gekennzeichnete Dokument-Drop-Ziele weitergeleitet und dort durch die vorhandenen Session-, Payload- und Schreibschutzprüfungen validiert; sonstige Mischtransfers werden abgefangen und die betreffenden Drag-Sessions beendet. Papierkorb, Transkriptdialog und reine externe Dateiimporte bleiben in ihrem bisherigen Funktionsumfang erhalten. Keine Backend-, API- oder Abhängigkeitsänderung. Sechs Frontend-Dateien, zwölf zusätzliche Regressionstestfälle. K06-R2-Paket SHA-256 `b79feb3f3f68e4b856c8597efa6cc77616c61e447f10a8a44990959409645a36`: Chat ABC APPLIED/FAST VERIFIED, bestätigter gezielter Verifikationsvertrag, `npm run check` Exit 0 (Typecheck, ESLint, Stylelint, Vitest 561/561 in 64 Dateien, Produktionsbuild), Zielhashes 6/6 und `git diff --check` der sechs Zieldateien PASS, QUICK-Rückstand 0. Unbetroffene Backend-Quality-Gates NOT REQUIRED. Funktionaler Lauf `npm run test:e2e -- --functional`: 27/27 Playwright PASS in Chromium, einschließlich nativer Einzel-/Mehrfachverschiebung in Demo und persistentem Workspace, Undo/Reload, Papierkorb und ZIP-Import/-Export; umschließender .NET-BrowserRegression-Test 1/1 PASS, Backend-Build erfolgreich. Navigation: kein leerer Root, pageerror, Absturz oder unbehandelter Promise-Fehler. Keyring-/Provisionierungs- und Antiforgery-Meldungen im Testlog ohne Testabbruch; nicht als behobene Betriebsbefunde bewerten. Der isolierte Handler-Vorher-Nachher-Test ersetzt keinen Vorherlauf in der gerenderten App. Synthetische Mischtransfer-Regressionen erfolgreich; ein nativer Lauf mit tatsächlich gemischten MIME-Typen, lokale manuelle Abnahme, Zielbrowserdiagnose und Zielserverabnahme bleiben offen. Technischer Teilnachweis; UI-M8-02 bleibt OFFEN, keine GP-Gutschrift. Taraks konkrete Fehlerursache ist nicht bestätigt.

🔗 **Direkte Voraussetzungen.** AP03-02, AP03-05

##### ⬜ UI-M8-03 · Viewer, Dialoge und Einstellungen mit KU vergleichen

> Typ=F; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Offene Originaltreue, Fokus, Splitter, Zoom, Tab und Synchronisierung, Einstellungen/Downloadbedienung bestätigt; AP02/AP03 separat. PDF links, Transkript rechts; nachvollziehbare Nachführung der aktiven Seite; Fundseitenöffnung und Trefferhervorhebung mit D7-04/UI-M8-02 einmal abnehmen.

📋 **Nachweis bzw. Restarbeit.** Offene Originaltreue, Fokus, Splitter und Layoutzustände prüfen. AP02-Roundtrip und AP03-Feldedit separat. (Quelle: TICKETS M6/M7/M8; M6-C-PDF-ENTSCHEIDUNG; KU) Ergänzung 07.12.2026: Viewer und Tag-/Transkriptdialoge anhand KU-Screenshots überarbeitet (17, 18-R2); gezeigte Zustände positiv bewertet. Kein vollständiger Nachweis aller Dialoge, separaten Tabs, Dark Mode und Einstellungen.

**DE/EN-Teilnachweis (14.12.2026, ChatGPT/Chat ABC):** 752 zweisprachige Schlüssel, 18 zusätzliche Tests gegenüber 561 Bestandstests. Fünf erfolgreiche Pakete, 86 unterschiedliche Zieldateien (ML-01 R2 `642b14dc4305`, ML-02A `a69374447023`, ML-02B R2 `c64393318778`, ML-02C `8ba270d434d5`, ML-03 R2 `136ad2eef885`, jeweils SHA-256-Präfix). Letzter Quality-Gate: 579/579 Tests, 68/68 Dateien, Exit 0; Typecheck, ESLint, Stylelint, Vite-Build, Zielhashes und Git-Diff-Prüfung PASS, QUICK 0. Manuelle Sprachabnahme durch Projektverantwortlichen: alle von ihm geprüften Texte korrekt übersetzt. Separate Originalvergleiche, visuelle Referenzregression, vollständige Produktfreigabe und Zielservernachweise sind damit nicht erledigt. Bereits erzeugte Berichte können die beim Vorgang verwendete Sprache behalten; kein Nachweis einer lückenlosen Live-Umschaltung aller historischen Meldungen. Ticketstatus und GP bleiben unverändert.

🔗 **Direkte Voraussetzungen.** AP03-01, UI-M6-04

##### ⬜ UI-M8-04 · Bedienbarkeit für unterschiedliche Fenster, Tastatur und Screenreader prüfen

> Typ=F; GP=4; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Browser/OS/Version/Screenreader, Fokus/Escape, ARIA, Kontrast WCAG-AA, Zoom, Light/Dark/Flash, schmale Fenster, native DnD und reduzierte Bewegung. Touch-Ausnahme wie beschlossen, mobile Nutzung nicht streichen. UI-FIX-01 Konto-/Leerzustände, Adminnavigation, Lade-/Fehlerzustände und freigegebenes Design ausdrücklich visuell abnehmen; AP08.3–.7 und DoD UI.

📋 **Nachweis bzw. Restarbeit.** Ein koordinierter Durchgang mit AP01/AP02/D4; gemeinsame Nachweise wiederverwenden, nicht dieselbe Prüfung mehrfach zählen. (Quelle: DoD UI; TICKETS Q1/M8/UI-FIX-01/UI-POLISH; AP08.4/.5)

🔗 **Direkte Voraussetzungen.** UI-POLISH-03, UI-KONTO-03


### B. Architektur, Sicherheit und Datenhaltung

#### ✅ D1 – API und Architektur

Herkunft: B0-DOC/B0.5/B0.7/D1, ADR-014–016.

##### ✅ D1-01 · Einheitliche Schnittstelle zwischen Oberfläche und Server

> Typ=E; GP=7; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Vier getrennte Schichten, definierte API-Datentypen, ProblemDetails und automatisch erzeugte TypeScript-Verträge; keine direkten VIA.Docs-Aufrufe im Browser.

📋 **Nachweis bzw. Restarbeit.** TICKETS D1; SOL2 §5 D1, Program.cs, SafeExceptionHandler, contracts/scripts

🔗 **Direkte Voraussetzungen.** —

##### ✅ D1-02 · Schnittstellen und Fehlerbehandlung lokal prüfen

> Typ=T; GP=3; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Vertragsprüfung inklusive absichtlich erzeugter Abweichung und sicherer Fehlercodes am abgegrenzten D1/D4-Stand bestanden.

📋 **Nachweis bzw. Restarbeit.** TICKETS D1/D4, 25.11., 11 Backend/225 Frontend, D4-Nachweise

🔗 **Direkte Voraussetzungen.** —

##### ✅ D1-03 · Entscheiden, ob und wo Swagger zur API-Diagnose verfügbar sein soll

> Typ=F; GP=1; Priorität=P2; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Vorhandenes OpenAPI und Swagger UI unterscheiden. Zugriffsumgebung und Sicherheitsgrenzen ausdrücklich festlegen; ADR-015 fordert keine öffentliche Swagger UI.

📋 **Nachweis bzw. Restarbeit.** Freigabe Projektverantwortlicher 07.12.2026: Swagger UI und OpenAPI als ausdrücklich aktivierbares, HTTPS- und Administrator-geschütztes Diagnoseangebot; standardmäßig deaktiviert. Kein ungeschütztes öffentliches Interface. SMMTAK 03; Nachweis in `docs/SMMTAK03-VERIFICATION.md`. Freigabe vom 07.12.2026 in SMMTAK 03 dokumentiert; Entscheidung zum standardmäßig deaktivierten, HTTPS-/Administrator-geschützten Diagnoseangebot fachlich eindeutig. Review des abgegrenzten Entscheidungsumfangs am 07.12.2026: PASS. Umsetzung und technische Abnahme separat D1-04/05.

🔗 **Direkte Voraussetzungen.** —

##### 🔄 🟡 D1-04 · Bei Freigabe eine sichere Swagger-Oberfläche bereitstellen

> Typ=E; GP=2; Priorität=P2; Umfang=BEDINGT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Nur bestätigte Umgebung, Auth/CSRF/Secrets-Grenzen, vorhandenen Vertrag verwenden; keine neue API. Technischer Abschluss D1-05.

📋 **Nachweis bzw. Restarbeit.** SMMTAK 03: vorhandener ASP.NET-OpenAPI-Vertrag als einzige Quelle; selbst gehostete Swagger UI, HTTPS + bestehende Administrator-Sitzung, keine Try-it-out-Aufrufe oder externe Validierung. NuGet-Lockdateien lokal aus Paketrestore erzeugen. Abschließendes Review ausstehend. Paket 11-R2 angewendet und FAST VERIFIED: 561/561 Backend, 535/535 Frontend; OpenAPI-Vertrag identisch, Locked Restore im Vertragslauf erfolgreich. Keine neue API-Quelle, keine Try-it-out-Funktion; technische Teilnachweise D1-05. Browser-/Zielumgebungsnachweis und abschließendes Review offen.

🔗 **Direkte Voraussetzungen.** D1-03

##### 🔄 🟡 D1-05 · Freigegebenen Swagger-Zugriff technisch prüfen

> Typ=T; GP=1; Priorität=P2; Umfang=BEDINGT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Vertragsdarstellung, autorisierter Zugriff und Produktions-Negativtest für nicht freigegebene Umgebungen.

📋 **Nachweis bzw. Restarbeit.** SMMTAK 03: Hosttests für deaktiviert/aktiviert, HTTPS, 401/403, Administrator, UI-Assets, JSON-Vertrag und widerrufene Sitzung vorbereitet. Browserabnahme ausstehend. Paket 11-R2: 561/561 Backend, 535/535 Frontend und Vertragsprüfung PASS; Paket 13: 563/563 Backend, 535/535 Frontend. Hosttests für Zugriffsschutz und Deaktivierung enthalten. Separate Browser-/Zielserverabnahme und Review offen.

🔗 **Direkte Voraussetzungen.** D1-04


#### ✅ D2 – Datenintegrität

Herkunft: B0.6/D2/D2-05/D2-06, ADR-017/019.

##### ✅ D2-01 · Daten vor Vermischung und konkurrierenden Änderungen schützen

> Typ=E; GP=10; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Workspace-Beziehungen, Versionskontrollen, Transaktionen, begrenzte Schreibfunktionen, Sperren und Leases/Fencing verhindern falsche und partielle Änderungen.

📋 **Nachweis bzw. Restarbeit.** D2-06; SOL2 D2, MiniDocsDbContext, LocalWriteTransaction

🔗 **Direkte Voraussetzungen.** —

##### ✅ D2-02 · Datenintegrität und Konkurrenz lokal prüfen

> Typ=T; GP=6; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte echte PG-Positiv-/Negativ- und Konkurrenzprüfungen im abgegrenzten D2-06-Stand sind bestanden; keine bloßen Sleeps als Konkurrenznachweis.

📋 **Nachweis bzw. Restarbeit.** D2-06-VERIFICATION, TICKETS D2; PostgresIntegrity/Isolation/WriteBoundary/FinalHardeningTests

🔗 **Direkte Voraussetzungen.** —

##### ✅ D2-03 · Neue Schreibpfade auf Sicherheitslücken prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Nur das Delta D5–D7/AP02 prüfen: Bulk, Unicode, Scope, entfilterte Abfragen, beide ETags, Lease/Fence und Konkurrenz. Vorhandene Pending-Prüfbelege einmal verwenden.

📋 **Nachweis bzw. Restarbeit.** Die steuernde ChatGPT-Zentraleinheit hat D2-03 am 04.12.2026 nach unabhängiger Prüfung des aktuellen Chat-ABC-Exports ausdrücklich freigegeben. Lokaler Nachweis D2-03-20261204-LOCAL: 106 gezielte und 558 Backend-Tests mit isoliertem PostgreSQL, Build und API-Vertragsprüfung bestanden. Der Hosttest belegt die Unicode-Kollision nach beobachteter Datenbanksperre, unveränderte ETags bei Ablehnung und explizites Ersetzen. AP02-04 und D7 verwenden den [gemeinsamen Nachweis](D2-03-VERIFICATION.md).

🔗 **Direkte Voraussetzungen.** —


#### ✅ D3 – VIA.Docs-Anbindung

Herkunft: B0-FINAL-C/D3-01–05/D3-A/B/C, ADR-004–007/020.

##### ✅ D3-01 · Dateien ausschließlich über den richtigen VIA.Docs-Zugang verwalten

> Typ=E; GP=9; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Serverseitiger Client, HTTPS, getrennte technische Konten/Token-Caches, begrenzte Reads/Streams und keine ungesicherten Schreibwiederholungen.

📋 **Nachweis bzw. Restarbeit.** D3-A/B/C-VERIFICATION; SOL2 D3, ViaDocsAuthentication/Files

🔗 **Direkte Voraussetzungen.** —

##### ✅ D3-02 · VIA.Docs-Anbindung lokal prüfen

> Typ=T; GP=5; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierte unabhängige D3-Clientprüfung mit Testdoubles bestanden; noch kein echter Dienstnachweis.

📋 **Nachweis bzw. Restarbeit.** TICKETS D3; D3-C-VERIFICATION

🔗 **Direkte Voraussetzungen.** —


#### 🔴 T-002 – PostgreSQL-Installation

Herkunft: D2-05/06/AP09.2/DEPLOY-01.

##### ✅ T-002-01 · Datenbank sicher einrichten können

> Typ=E; GP=6; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Vier getrennte Rollen, versionierte Migrationen, lesendes Kataloggate und Restore-CONNECT-Skript sind vorhanden; keine unzulässigen Runtime-Schreibrechte.

📋 **Nachweis bzw. Restarbeit.** SOL2 T-002; PrepareDatabaseRoles.sql, GrantRuntimePrivileges.sql, RestoreDatabaseConnect.sql; D2-06

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-002-02 · Datenbankrechte und Updates lokal prüfen

> Typ=T; GP=4; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Echte PostgreSQL-Prüfungen zeigen: Migration und Upgrade funktionieren, Laufzeitrolle kann kein DDL ausführen und Rechteabweichungen werden erkannt.

📋 **Nachweis bzw. Restarbeit.** D2-06-VERIFICATION; PostgresRoleAndRestoreTests; D6-VERIFICATION

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-002-03 · Datenbankeinrichtung für das Release vorbereiten

> Typ=L; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Passende SQL-Dateien, vollständige erwartete History, sicherer DB-Selektor, Fehlerstopp und lesendes Gate sind Teil des einen Installationspakets. Kein zweiter Installer.

📋 **Nachweis bzw. Restarbeit.** Vorhandenes Paket prüfen, nur DB-Teil in DEPLOY-01-02 ergänzen. (Quelle: scripts/integration-local-offline.ps1; DesignTimeDbContextFactory; SecurityRegistration; ADR-013)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-002-04 · Datenbankinstallation unter Linux prüfen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Frische und bestehende freigegebene DB lassen sich korrekt aufsetzen/aktualisieren; falsche Rollen, DB, History und Rechte führen zum sicheren Stopp.

📋 **Nachweis bzw. Restarbeit.** Auf freigegebener dedizierter DB am tatsächlich belegten Testinstallationsstand Neuaufbau/Upgrade, PG18, UTF-8/ICU, volle History und Gate belegen. T-001 und DB-Releasepfad. (Quelle: GrantRuntimePrivileges.sql; D6/TopicSiblingNames.sql; D2-06; ZB)

🔗 **Direkte Voraussetzungen.** T-001-02, T-002-03, DEPLOY-01-03


#### 🔴 T-003 – Administrator-Erstanlage und Notfallweg

Herkunft: D4-A/ADR-012/AP09.

##### ✅ T-003-01 · Den ersten Administrator sicher anlegen

> Typ=E; GP=4; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Lokaler Einmalbefehl mit geschützter Eingabe, separater DB-Rolle und atomarem Konto-/Rollen-/Markerzustand vorhanden.

📋 **Nachweis bzw. Restarbeit.** SOL2 T-003, LocalSecurityOperations.cs, AdministratorAccounts.cs, SessionSecurity.sql

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-003-02 · Erstanlage lokal testen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Passwortregeln, Admin-only, zweite Ablehnung und Marker-Erhalt im lokalen D4/PG-Scope nachgewiesen.

📋 **Nachweis bzw. Restarbeit.** SessionHostTests.BootstrapUsesIdentityPasswordPolicyAndCreatesAnAdminOnlyLogin; PostgresSessionTests; D4-FINAL

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-003-03 · Bei der Erstanlage verständlich erkennen, was passiert ist

> Typ=L; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Bestehenden CLI-/Wrappervertrag verständlich dokumentieren, geschützte Eingabe, Fehlerklassen und lesende Commitklärung nachweisen. Nur bestätigte Diagnoselücken ergänzen; Letztadmin-Recovery separat.

📋 **Nachweis bzw. Restarbeit.** Lesende Zustandsentscheidung und Credentialweg dokumentieren. Letztadmin-Wiederherstellung separat fachlich/sicherheitsseitig festlegen; keine Marker-Manipulation. Neue CLI-Statusgründe nur bei Befund. (Quelle: LocalSecurityOperations.RunAsync; AdministratorBootstrap; ADR-012; T-001-02)

🔗 **Direkte Voraussetzungen.** T-001-02

##### 🔴 T-003-04 · Erstanlage unter Linux nachweisen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Mit genau dem freigegebenen Paket und separater DB-Rolle einmalige Anlage bzw. konsistent vorhandenen Admin und Login belegen; unklarer Ausgang sperrt Wiederholung.

📋 **Nachweis bzw. Restarbeit.** Nach T-001 und bestätigtem PG-Gate isolierte einmalige Einrichtung oder konsistent vorhandenen Admin nachweisen. Recovery separat bestätigen, nie vorhandenen Marker für Test löschen. (Quelle: BrowserRegressionTests.BrowserRegression; SessionSecurity.sql; ZB)

🔗 **Direkte Voraussetzungen.** T-002-04, T-003-03

##### ⬜ T-003-05 · Notfallweg für den letzten Administrator festlegen

> Typ=F; GP=1; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Zuständigkeit, sichere Identitätsprüfung und freigegebener Recoveryweg mit unverändertem Einmalmarker, Audit und Sessionentzug; keine Bootstrap-Wiederholung. Sicherer Mindest-Notfallweg bleibt Pflicht; nur zusätzliche Implementierung ist entscheidungsabhängig.

📋 **Nachweis bzw. Restarbeit.** Entscheidung mit Betreiber; vorhandene Möglichkeiten prüfen. (Quelle: Codex C-04; Letztadmin-Recovery nicht nachgewiesen.)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-003-06 · Sicheren Administrator-Notfallweg bereitstellen

> Typ=L; GP=2; Priorität=P1; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Autorisiertes Runbook mit Identitätsprüfung, Zuständigkeit, Audit, Sessionentzug und Erhalt des Einmalmarkers. Bestehende sichere Mittel bevorzugen; zusätzlicher Code nur als genehmigter E/T-Folgeumfang, kein erneuter Erstbootstrap.

📋 **Nachweis bzw. Restarbeit.** Nach T-003-05; Betreiberweg praktisch nach T-003-07 bestätigen. Quelle: Abschlussplan AP09, bisheriger SOL2 T-003-03/-04; ADR-012; Soll-Ist C-04.

🔗 **Direkte Voraussetzungen.** T-003-05

##### 🔴 T-003-07 · Administrator-Notfallweg praktisch prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Autorisierter isolierter Wiederherstellungsfall gemäß T-003-05/-06; kein Markerreset, keine Rechteausweitung, keine fremden Konten; Login/Sessionentzug/Audit belegt.

📋 **Nachweis bzw. Restarbeit.** Nach genehmigtem Runbook, Ziel-/DB-Gate und Testidentität. Vorhandener lokaler Erstbootstrap ist kein Recovery-Nachweis.

🔗 **Direkte Voraussetzungen.** T-003-06, T-003-04


#### 🔴 T-004 – Schlüssel und Bestandsdaten

Herkunft: AP05/D4-A/C, ADR-010.

##### ✅ T-004-01 · Zugangsdaten sicher verschlüsselt aufbewahren

> Typ=E; GP=6; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Persistenter geschützter X.509-Schlüsselring außerhalb des Releases, restriktive Pfade, Zweck-/Identitätsbindung und keine Klartextweitergabe.

📋 **Nachweis bzw. Restarbeit.** SOL2 T-004; ProtectedKeyRing, KeyRingPath, ProvisioningProtection

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-004-02 · Schlüssel und Verschlüsselung lokal prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Lokale dokumentierte Neustart-, Fremdring-, Zertifikats- und Scope-Prüfungen anerkennen; offene historische Warnungen nicht als behoben ausgeben.

📋 **Nachweis bzw. Restarbeit.** SessionHostTests.RingSurvivesRestartAndNewWriterButForeignRingRejectsOldCookies; ProvisioningProtectionTests; D4-Nachweise

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-004-03 · Auch alte gespeicherte Zugangsdaten nach Neustart lesen können

> Typ=E; GP=4; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Bestandsprobe oder gleichwertiger Beweis vor Bereitschaft; falsche Identität/Ring/Cert stoppt sicher. Altbestand, Erstinstallation, Upgrade und Restore getrennt; Meldungen 49/48 und unsupported Envelopes einordnen, keine stille Reparatur.

📋 **Nachweis bzw. Restarbeit.** Gültigen Altbestand vor Betriebsbereitschaft mit harmloser bestehender Referenz prüfen. Neuinstallation, Upgrade, Restore und Fremdring getrennt; Diagnose ohne XML-/Secret-Ausgabe. (Quelle: ProtectedKeyRing.KeyRingStartup; ProvisioningReadStore; TechnicalProvisioningTests.UpgradeKeepsLegacyCredentialsByteIdenticalAndBlocksTheirDispatchAfterRestore; ARCHITECTURE Betrieb)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-004-04 · Schlüssel am Zielserver und beim Zertifikatswechsel prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Unter tatsächlicher Dienst-UID Neustart und Rotation mit bestehenden geschützten Referenzen nachweisen; falscher Ring scheitert, alte Certs bleiben nutzbar (SEC-12/13).

📋 **Nachweis bzw. Restarbeit.** Am tatsächlich belegten Testinstallationsstand unter realer Service-UID Neustart und Rotation mit alter Testreferenz, unzulässigen Fremdring und Produktionspfade belegen. Abhängig von -03 und Zielbereitstellung. (Quelle: KeyRingPath; ProtectedKeyRing; D4-Nachweise; ADR-013)

🔗 **Direkte Voraussetzungen.** T-004-03, T-001-02, DEPLOY-01-03


#### 🔴 T-009 – Wiederanlauf und Wartung

Herkunft: AP06/D8, ADR-017/019.

##### ✅ T-009-01 · Grundlagen für sichere Wartung und Wiederanlauf bereitstellen

> Typ=E; GP=5; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Session-Cleanup, Receipt-/Sperrmarken-Retention und Workspace-Wartung vorhanden; bereits in D5/ADMIN-V1 gewichtete Operationen nicht doppelt zählen.

📋 **Nachweis bzw. Restarbeit.** SOL2 T-009; D5/ADMIN-V1, WorkspaceFileMaintenance, ProvisioningWorker

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-009-02 · Wartung und Aufbewahrung lokal prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Begrenzte Sessionbereinigung, Receipt-Ablauf, dauerhafte Request-ID-Sperren und kein Entfernen ungeklärter Vorgänge in dokumentierten lokalen Fällen geprüft.

📋 **Nachweis bzw. Restarbeit.** PostgresSessionTests.RenewalCannotResurrectRevocationAndCleanupIsBounded; D5-VERIFICATION, WorkspaceFileReadTests.ExpiredDeleteStatusRecoversWithoutAnotherRemoteWrite

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-009-03 · Festgefahrene Vorgänge kontrolliert klären und regelmäßig warten

> Typ=E; GP=4; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Vorhandene Recovery nutzen; beweisbare Identität, autorisierte versionierte Entscheidung, Audit, begrenzte Wartung auch inaktiver Workspaces, Session-Timer. Keine blinden externen Wiederholungen oder SQL-Handkorrektur.

📋 **Nachweis bzw. Restarbeit.** Ist-APIs/CLI verwenden, Timer oder fehlenden autorisierten Unknown-Klärungsschritt nur gezielt ergänzen. 15-Minuten-Lease, Retention, Request-ID/Keine-Wiederholung erhalten. (Quelle: WorkspaceFileUploadHttp; WorkspaceFileMaintenance; ProvisioningWorker; AP06; ADR-017/019)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-009-04 · Wiederanlauf und Wartung bei Störungen nachweisen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** SEC-10/INT-04/06/11, kontrollierte Ausfälle bzw. Testdouble gemäß Matrix, alte Leases, kein Doppelwrite, begrenzter Scheduler/Alarm und dokumentierte Klärung.

📋 **Nachweis bzw. Restarbeit.** SEC-10/INT-04/06/11 mit verantworteter Testumgebung: Remote-Identität belegen, alte Fences dürfen nicht committen, keine Doppelwrites, Alarm/Wartung protokollieren. (Quelle: TechnicalProvisioningTests; WorkspaceFileReadTests; VIA-DOCS-API; AP06/AP10)

🔗 **Direkte Voraussetzungen.** T-009-03, T-003-04, T-006-01


### C. Installation, Integration und Betrieb

#### 🔴 T-001 – Zielserverdiagnose

Herkunft: AP09/DEPLOY-01, Betreiberbefund 03.12..

##### ⬜ T-001-01 · Feststellen, was auf Taraks Server wirklich läuft

> Typ=T; GP=1; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Version und Paket-Hash, Dienst, Nutzer, Runtime, Datenbank, Proxy und bereinigte Konfiguration stimmen nachvollziehbar überein.

📋 **Nachweis bzw. Restarbeit.** Paketmanifest, PID/Unit, Runtime, DB-Identität und bereinigtes Loopback-/Proxy-Ergebnis erfassen. Nur betroffenen Pfad vertiefen. (Quelle: Program.cs:224–263; ZB)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-001-02 · Klären, ob der erste Administrator bereits angelegt wurde

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** DB-Ziel, Rollen, vollständige Migrationen, Marker/Konto/Rolle und vorhandene Prozessmeldung lesend prüfen. Konsistenter Commit → Login; nachweislich leer + Ursache behoben → einmaliger freigegebener Versuch; sonst STOP.

📋 **Nachweis bzw. Restarbeit.** Autorisierter DBA gleicht Marker, Rolle, Mitgliedschaft, Ziel und History lesend ab. Priorisierte Hypothesen genügen; kein Retry bei Ungewissheit. (Quelle: LocalSecurityOperations.RunAsync; AdministratorBootstrap.CreateAsync; SessionSecurity.sql; ZB)

🔗 **Direkte Voraussetzungen.** T-001-01


#### 🔴 DEPLOY-01 – Installationspaket

Herkunft: B0.8/DEPLOY-01/AP09/AP12.5, ADR-013.

##### ✅ DEPLOY-01-01 · Reproduzierbare lokale Testinstallation bereitstellen

> Typ=L; GP=5; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Production-Same-Origin-Host und Windows-Offline-Harness mit isolierter DB/Rollen/Zertifikat/Neustart vorhanden; kein Linux-PASS.

📋 **Nachweis bzw. Restarbeit.** Program.cs; ENDSPURT-04-INTEGRATION; integration-local-offline.ps1

🔗 **Direkte Voraussetzungen.** —

##### ⬜ DEPLOY-01-02 · Ein installierbares Linux-Paket mit englischer Anleitung bereitstellen

> Typ=L; GP=4; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Vorhandenes Paket identifizieren und nur Lücken ergänzen. Ein Linux-x64-Paket mit BUILD-INFO, Hashmanifest, Release-wwwroot, SQL/Gate und klaren Check/Erstinstallation/Upgrade/Verify-Abläufen. Keine SDK-/Node-Builds am Ziel.

📋 **Nachweis bzw. Restarbeit.** Vorhandenes Paket identifizieren und prüfen, erst dann fehlende Install/Upgrade/Diagnose-Teile ergänzen. Ein DB-Schritt T-002-03 statt eigener zweiter Installer. (Quelle: TICKETS DEPLOY-01; MASTERPLAN; ADR-013; Program.cs; ZB) K03 (09.12.2026): Vorgängerpaket vom 07.12. mit vollständigem Release, Hashmanifest, Migrations-Gate und englischem Runbook analysiert. Installer jetzt als `scripts/update-testserver.sh` mit expliziten Prüfschritt-/Abbruchmeldungen, Hashabgleich vor und nach Austausch sowie dokumentiertem Rückweg; englische Anleitung `docs/TESTSERVER-UPDATE.md`. Einbindung in nächstes Release und Linux-Laufzeitnachweis offen.

🔗 **Direkte Voraussetzungen.** T-002-03, T-007-01, T-003-03

##### ⬜ DEPLOY-01-03 · Installation und Update auf sauberem Linux ausprobieren

> Typ=T; GP=4; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Genau dieses Paket in isolierter Umgebung unter Service-UID starten, Fehlerstopp und Upgrade nach Runbook nachweisen. Rückweg mit T-010-04 gemeinsam prüfen. Paketierter Production-Host ohne Testfixture/StartupFilter, vorerzeugten Admin, Vite oder VIA.Docs-Double als Ersatz für den Echtdienstnachweis; echtes wwwroot, Bootstrap und Proxy getrennt belegen.

📋 **Nachweis bzw. Restarbeit.** Exaktes Paket ohne Vite/Testfixture unter Production ausführen, dann reproduzierbaren Versionswechsel. Fehlerfälle als sichere Stops protokollieren. (Quelle: Program.cs; BrowserRegressionTests; DEPLOY-01; ARCHITECTURE Betrieb) K03: Tarak berichtet Abbruch bzw. ausbleibenden Austausch im alten Installer und anschließendes manuelles Kopieren. Konkreter alter Abbruchgrund unbekannt. Sicherheitsgrenzen bleiben erhalten. K03-Laufzeitnachweis: gezielter Production-Host-Vorherlauf 404 (1 erwarteter Fehler); nach Korrektur 2/2 Static-Host-Tests PASS, einschließlich No-Store und geschützter Pfade; Installer-Tests lokal simuliert, reale Linux-Abnahme offen. Technischer Teilnachweis – Review ausstehend; keine GP-Gutschrift. Echter Linux-Update-/Rollback-Test und koordinierte Datensicherung bleiben offen.

🔗 **Direkte Voraussetzungen.** DEPLOY-01-02

##### 🔴 DEPLOY-01-04 · Installierten finalen Releasekandidaten eindeutig nachweisen

> Typ=R; GP=1; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Der am Ziel installierte Paket-Hash stimmt mit dem über T-012-02 eingefrorenen und durch T-011-05 verifizierten Releasekandidaten überein. Installationsschritte, Zielumgebung, Datum und Identität sind belegt. Bei identischem bereits installiertem Paket genügt der Identitätsnachweis. Die Produktivfreigabe folgt separat.

📋 **Nachweis bzw. Restarbeit.** Frühe autorisierte Testinstallationen nach T-001-02 und DEPLOY-01-03 mit Paketidentität, Umgebung und Datum dokumentieren. Sie sind Basis für frühe Zielnachweise, aber kein Abschluss von DEPLOY-01-04. Gültige frühere Zielnachweise anerkennen; bei verändertem Kandidaten nur betroffene Nachweise erneuern. (Quelle: ZB; EXPORT-INFO; MASTERPLAN DEPLOY-01) K03: Taraks Frontend-Build-ID `0aa32f5d-0233-4c38-a8c4-e659fb903e9a` stimmt mit dem Testrelease überein; `/health/live` und `/health/ready` gemeldet erfolgreich. 404 von `/build-info.json` durch fehlende explizite Static-Files-Pfadfreigabe in Program.cs erklärbar; gezielte Freigabe mit No-Store und Negativtest für nicht freigegebene Dateien. Vollständiger installierter Backend-/Frontend-Stand und Proxy-Nachweis bleiben offen.

🔗 **Direkte Voraussetzungen.** T-001-02, DEPLOY-01-03, T-011-05


#### 🔴 T-005 – Health und Bereitschaft

Herkunft: AP09.4/D8, ARCHITECTURE Hosting.

##### 🔄 T-005-01 · Anzeigen, ob MiniDocs läuft und einsatzbereit ist

> Typ=E; GP=2; Priorität=P0; Umfang=PFLICHT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Echte /health/live und /health/ready, DB/Release-Schema und Schlüsselbereitschaft, externe Abhängigkeit getrennt; begrenzt, lesend, keine Secrets oder Writes. Kein 200-Ersatz im Proxy.

📋 **Nachweis bzw. Restarbeit.** SMMTAK 03: echte Live-/Ready-Probes, lokale Release-Migrationshistorie und Katalogabgleich gemappter Tabellen/Spalten, lesender Key-Ring-Check, begrenzte DB-Prüfung, keine Nutzer-/Remote-Writes. VIA.Docs separat prüfen; kein erfundener Remote-Health-Vertrag. Abschließendes Review ausstehend. Paket 12 angewendet und FAST VERIFIED: 563/563 Backend und 535/535 Frontend; Health-Endpunkte implementiert, lokale Vertragsprüfung PASS. Keine automatische Migration oder VIA.Docs-Probe. Bestandskey-/Zielservernachweise und Review offen.

🔗 **Direkte Voraussetzungen.** —

##### 🔄 T-005-02 · Zustandsprüfung bei Fehlern lokal testen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=IN_ARBEIT

🎯 **Fertig wenn.** Live/Ready unterscheidet Normalbetrieb, DB-Ausfall, alte History, Schlüssel-/Bestandsfehler und Remote-Ausfall; keine Seiteneffekte.

📋 **Nachweis bzw. Restarbeit.** SMMTAK 03: Hosttests für gesunde DB, unvollständige Migrationen, fehlende Modellspalte, Verbindungsfehler, entfernte Schlüssel und Erholung vorbereitet. Bestands-Prüfwert gemäß T-004-03 sowie externer Dienstnachweis bleiben offen. Review ausstehend. Paket 12 und Gesamtlauf Paket 13: 563/563 Backend, 535/535 Frontend, Vertragsprüfung PASS. HealthHostTests enthalten; externe Störung, Bestands-Prüfwert und Zielserverprüfung nicht als nachgewiesen behandeln. Review offen.

🔗 **Direkte Voraussetzungen.** T-005-01, T-004-03

##### 🔴 T-005-03 · Zustandsprüfung auf dem Zielserver nachweisen

> Typ=T; GP=1; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Loopback und HTTPS-Proxy am gleichen Build: definierte 200/503-Zustände und Erholung; echter Startup-Fail wird nicht durch künstliches 200 kaschiert.

📋 **Nachweis bzw. Restarbeit.** Zielserver: `https://87.106.59.178:13054/health/live` und `/health/ready` nach autorisiertem Deployment prüfen (nicht als bereits erreichbar behaupten); Proxy-Zugriff, identischer Build, 200/503 und Erholung separat nachweisen.

🔗 **Direkte Voraussetzungen.** T-005-02, T-001-02, DEPLOY-01-03


#### 🔴 T-007 – Sicherer Serverbetrieb

Herkunft: AP09.3–6/ADR-013.

##### ⬜ T-007-01 · Serverbetrieb einfach und sicher konfigurieren

> Typ=L; GP=3; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Mit DEPLOY-01-02 ein Runbook/Unit/Proxy liefern: Service-UID, Loopback, TLS, Host/Trust, Temp, geschützte Credentials, Requestlimits, Logs und Alarmierung. Kein zweites Installationswerkzeug.

📋 **Nachweis bzw. Restarbeit.** Gemeinsame Lieferung DEPLOY-01-02, hier nur Dienst-/Proxy-/Credential-/Monitoring-Konfiguration; nicht doppelt schreiben. (Quelle: SecurityRegistration; KeyRingPath; ViaDocsRegistration; ADR-013; AP09)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-007-02 · HTTPS, Proxy und Schutzgrenzen am Ziel prüfen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** TLS-Kette, Trust/Forwarded Headers, Bindings, Hostfilter, Cookies/CSRF, private Antworten ohne Proxycache, Limits und keine Secrets in Logs/Artefakten nachgewiesen.

📋 **Nachweis bzw. Restarbeit.** Am tatsächlich belegten Testinstallationsstand Servicebindung, Scheme, Cookie, Forwarded-Trust, tatsächliche TLS-Kette und effective multipart+25 MiB, Log-/Secretgrenzen verifizieren. Mit T-008-03 denselben Proxytransport einmal messen. (Quelle: SecurityRegistration:66–105; WorkspaceFileUploadHttp; BrowserRegressionTests; ZB; SEC-11)

🔗 **Direkte Voraussetzungen.** T-001-02, DEPLOY-01-03

##### 🔴 T-007-03 · Neustart, Überwachung und Alarmierung ausprobieren

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Echter Dienstrestart, Health-Alarm, Wiederanlauf, Logrotation und begrenzte Ressourcen praktisch geprüft; keine separate doppelte Health-Abnahme.

📋 **Nachweis bzw. Restarbeit.** Nach T-005-03 und T-007-02 echte Restart/Alarm/Rückkehr, logrotate und disk-/temp-Limits. Keine zweite Health-Abnahme. (Quelle: SafeExceptionHandler; ProvisioningWorker; ENDSPURT-04-INTEGRATION; AP09.4–.6)

🔗 **Direkte Voraussetzungen.** T-005-03, T-007-02


#### 🔴 T-006 – VIA.Docs-Zielvertrag

Herkunft: D3-INTEGRATION/AP10.1–2, ADR-020.

##### 🔴 T-006-01 · Feststellen, welche VIA.Docs-Version tatsächlich läuft

> Typ=T; GP=1; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Build/Migration, TLS, aktive Funktionen, Einladungsweg, Preview-Worker und zugelassene Testidentitäten bestätigt.

📋 **Nachweis bzw. Restarbeit.** Freigegebenen Dienstfingerabdruck, aktiven Einladungsvertrag, Netzwerk-/TLS-Trust und Testidentitäten erheben. (Quelle: docs/VIA-DOCS-API.md; D3-INTEGRATION-VERIFICATION; MASTERPLAN Reale Kundenintegration)

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-006-02 · Echte Einladungen und PDF-Vorschauen prüfen

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** 24h/Einmalverbrauch atomar, dedizierter Einladungsschlüssel, tatsächliches PNG/MIME/PageCount und Fehlerzustände am identifizierten Dienst (INT-03/09).

📋 **Nachweis bzw. Restarbeit.** INT-03 und 09 am autorisierten Dienst prüfen. 401 des historischen Admin-Schlüssels vom technischen ADR-020-Pfad unterscheiden. (Quelle: ViaDocsOptions; ViaDocsRegistration; WorkspaceFileReadHttp; ADR-020; VIA-DOCS-API Matrix)

🔗 **Direkte Voraussetzungen.** T-006-01


#### 🔴 T-008 – Reale Integration und Mandantenschutz

Herkunft: D8/D3-INTEGRATION/AP10, SEC/INT.

##### 🔴 T-008-01 · Nachweisen, dass zwei ausdrücklich freigegebene getrennte Testidentitäten niemals fremde Daten sehen oder ändern

> Typ=T; GP=6; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** SEC-01–07/15 und INT-01/02: eigene/fremde IDs, direkter API-/Remote-Zugriff, Änderungen, Tags/Themen, Transkript, Trash/DELETE und Tokenisolation nach Matrix.

📋 **Nachweis bzw. Restarbeit.** Zwei genehmigte Testidentitäten, eigene und fremde Lesen/Ändern/Zuordnen/Löschen und Auth-/Cachegrenzen über vorgesehenen Dienst prüfen. SEC-01–07/15, INT-01/02. (Quelle: WorkspaceAuthorization; PostgresIsolationTests; WorkspaceFileReadTests; MASTERPLAN Reale Kundenintegration)

🔗 **Direkte Voraussetzungen.** T-006-01, T-003-04, T-007-02

##### 🔴 T-008-02 · Nachweisen, dass Administratoren und gesperrte Kunden keinen unerlaubten Zugriff erhalten

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** SEC-08/09: kein privater Zugriff als Admin-only, alte Sessions bei Sperre ungültig, Reaktivierung belebt sie nicht.

📋 **Nachweis bzw. Restarbeit.** Genehmigter Ziel-Smoke mit alter Sitzung nach Sperre, Reaktivierung und privatem Zugriff als Admin-only. SEC-08/09. (Quelle: SessionMiddleware; AdministrationHttp; SessionHostTests; MASTERPLAN)

🔗 **Direkte Voraussetzungen.** T-003-04, T-007-02

##### 🔴 T-008-03 · Echte PDF-Größen, Originalbytes und Downloads prüfen

> Typ=T; GP=4; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** INT-05/08/13: 25 MiB/Übergröße, Fehlercodes, GET/HEAD/200/206/304/416, Byte-/Hash-/Headergleichheit und Zugriffsschutz am echten Dienst/Proxy.

📋 **Nachweis bzw. Restarbeit.** Echtdienst mit autorisierter Testdatei, Max/Übergröße, tatsächliches Ergebnis 200/206/304/416 bzw erwartete Statusfälle, Originalhash und Schutz belegen. Proxy-Messung mit T-007-02 teilen. (Quelle: WorkspaceFileReadTests.FileReadsUseBoundWorkspaceAndForwardRangeHeaders; D5-VERIFICATION; VIA-DOCS-API)

🔗 **Direkte Voraussetzungen.** T-006-01, T-007-02

##### 🔴 T-008-04 · Endgültige Löschung und gleichzeitige Wiederherstellung sicher prüfen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** INT-10: autorisierter Test mit Receipt, LostACK, Restore-Sperre und keiner Doppeloperation; 204/404 nicht als physischer Löschbeweis ausgeben.

📋 **Nachweis bzw. Restarbeit.** Nur freigegebene temporäre Testdaten. Remote-DELETE/Restore/Unknown mit Beleg und Kontrollzustand, kein Replay und keine physische Zusage ohne Nachweis. (Quelle: WorkspaceFilePurge; PostgresTrashTests; WorkspaceFileReadTests; D3-INTEGRATION-VERIFICATION; INT-10)

🔗 **Direkte Voraussetzungen.** T-006-01, T-003-04


#### 🔴 T-010 – Sicherung und Wiederherstellung

Herkunft: D2-06/AP11/D8, ADR-010/013.

##### ⬜ T-010-01 · Gemeinsamen Sicherungs- und Wiederherstellungsweg vereinbaren

> Typ=L; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** DB, Rollen/ACLs, Ring/Cert/Identity und VIA.Docs DB/Storage mit Verantwortlichen, Konsistenzfenster, RPO/RTO, Aufbewahrung und Rollback dokumentiert.

📋 **Nachweis bzw. Restarbeit.** Konsistenten Zeitschnitt, MiniDocs-DB/Rollen, VIA.Docs DB/Storage, Ring/Alt-Certs, Identitäten, Verschlüsselung, Zugriff, Aufbewahrung und Restore-/Rollback-Weg ausdrücklich festlegen. (Quelle: ARCHITECTURE Betrieb; AP11; RestoreDatabaseConnect.sql)

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-010-02 · Lokale Datenbankrücksicherung anerkennen

> Typ=T; GP=3; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Dokumentierter lokaler Restore erhält ACLs, Marker, Datenintegrität und Kataloggate; Schlüssel und externer Dienst separat.

📋 **Nachweis bzw. Restarbeit.** PostgresRoleAndRestoreTests, PostgresSessionTests; D2/D6-Verifikation

🔗 **Direkte Voraussetzungen.** —

##### 🔴 T-010-03 · Das gesamte System aus Sicherungen wiederherstellen

> Typ=T; GP=6; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** SEC-14/INT-12: isolierter gemeinsamer Restore, richtige Rollen/History, alte Credentials, identische PDF-Referenzen/Bytes, gesperrte Writes bis Klärung. AP11.2–.4: Objekt-ACLs, Besitzer und Default-ACLs aus Archiv unverändert lassen; nur DB-CONNECT gemäß D8 ergänzen, lesendes D2-06-Gate, Datenintegrität, Beziehungen und Workspace-Isolation. Kein automatisches Reparieren oder Übernehmen mehrdeutiger Dateien.

📋 **Nachweis bzw. Restarbeit.** Nach -01/T-004-03 isoliert wiederherstellen, ACL/History vor Korrektur, Bestandsreferenz, Erhalt sicherer Identitätsbindung, Hash und gesperrte Writes bis Abgleich. SEC-14/INT-12. (Quelle: D2-06; ENDSPURT-04-INTEGRATION; AP11; VIA-DOCS-API)

🔗 **Direkte Voraussetzungen.** T-010-01, T-004-04, T-006-01

##### 🔴 T-010-04 · Nach einem fehlerhaften Update sicher zurückkehren

> Typ=T; GP=2; Priorität=P0; Umfang=PFLICHT; Status=BLOCKIERT

🎯 **Fertig wenn.** Praktische Update-/Rückkehr-/Restoreprobe, Datenkonsistenz und gemessene Ist-RPO/RTO; bei Schemawechsel kein ungeprüfter Downgrade. Gemeinsamen DEPLOY-01-03-Beleg nutzen.

📋 **Nachweis bzw. Restarbeit.** Gemeinsam mit DEPLOY-01-03 ausführen und denselben Update-/Rollback-Nachweis referenzieren. (Quelle: ARCHITECTURE Betrieb; AP09.5/AP11/AP12; ENDSPURT-04)

🔗 **Direkte Voraussetzungen.** T-010-03, DEPLOY-01-03


### D. Qualität, Performance und Freigabe

#### ⬜ PERF-01 – Performance und Ressourcen

Herkunft: PERF-01/AP07/D8.

##### ⬜ PERF-01-01 · Messbaren Lasttest für große Bestände vorbereiten

> Typ=L; GP=2; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Reproduzierbarer Seed 1k/10k/50k je Workspace, mehrere Workspaces, repräsentative Daten/Last; Hardware und Grenzwerte vor Abnahme vereinbaren.

📋 **Nachweis bzw. Restarbeit.** 1k/10k/50k je Workspace, parallele Identitäten, repräsentative Texte, warm/kalt und Limits für Latenz, Fehler, Ressource vorab festlegen. (Quelle: TICKETS PERF-01; AP07.1/.2)

🔗 **Direkte Voraussetzungen.** —

##### ⬜ PERF-01-02 · Messen, wo die Anwendung tatsächlich langsam oder speicherintensiv wird

> Typ=T; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Listen/Reload/Suche/Filter/Batches/Undo, PDF/Proxy/Preview, SQL/Locks und Browser getrennt messen; Full-Snapshot als Kandidat, kein bereits erwiesener Engpass.

📋 **Nachweis bzw. Restarbeit.** Nach -01 round trips, Locks, UI-Render, Verlauf von RAM/CPU, Proxy-/VIA.Docs-Puffer und Browsermessung getrennt erfassen. B13 nicht nochmals als Lastlauf wiegen. (Quelle: usePersistentWorkspace.ts:571 ff.; archiveResources.test.ts; TICKETS PERF-01; AP07/AP02 §9)

🔗 **Direkte Voraussetzungen.** PERF-01-01

##### ⬜ PERF-01-03 · Nur tatsächlich gemessene Engpässe korrigieren

> Typ=E; GP=4; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Bei Befund gezielte Pagination/Updates/Virtualisierung/Indexanpassung mit unveränderter Auswahl/Suche/Undo/Isolation. Bei erfüllten Grenzwerten Nichtbedarf dokumentieren und geschätzten E-Umfang autorisiert korrigieren; kein E-PASS allein durch Messung oder Risikoakzeptanz.

📋 **Nachweis bzw. Restarbeit.** Bei Messbefund gezielt korrigieren, bei eingehaltenen Grenzen begründeter Abschluss ohne Codeumbau. Auswahl/Suche/Undo und Isolation erhalten. (Quelle: usePersistentWorkspace.readSnapshot; TICKETS PERF-01; AP07.4/.5)  Bei bestätigtem Nichtbedarf autorisiert aus zählbarem Pflichtumfang herausnehmen, ID als nicht zählbare Referenz erhalten und direkte Nachfolger auf bestätigte Entscheidungs-/Mess-ID umstellen; keine Gutschrift.

🔗 **Direkte Voraussetzungen.** PERF-01-02

##### ⬜ PERF-01-04 · Alle drei Bestandsgrößen abschließend messen und abnehmen

> Typ=T; GP=3; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** 1k/10k/50k erfüllen vorab bestätigte Limits; Vorher/Nachher, Rohwerte, Reproduzierbarkeit und ausdrückliche Abnahme des Messberichts dokumentiert.

📋 **Nachweis bzw. Restarbeit.** Rohwerte, Messbefehle und Vorher/Nachher nach -02/-03 für alle Größen dokumentieren. Eine Teilmessung kann einen vorhandenen Nachweis weiterverwenden. (Quelle: TICKETS PERF-01; AP07.6/.7; INT-07)

🔗 **Direkte Voraussetzungen.** PERF-01-02, PERF-01-03


#### ⬜ T-011 – Qualität und Regression

Herkunft: Q3/Q4/Q5/Q6/AP12.2–3, Engineering Standards.

##### ✅ T-011-01 · Einheitliche Entwicklungs- und Testwerkzeuge bereitstellen

> Typ=E; GP=3; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Strict TypeScript, optionales Formatierungswerkzeug, ESLint, Stylelint, Vitest, Vite, Backend-/PG-/Contract- und Browserwerkzeuge vorhanden.

📋 **Nachweis bzw. Restarbeit.** AGENTS, ENGINEERING-STANDARDS, package.json, .chatabc/verification.json; Q4

🔗 **Direkte Voraussetzungen.** —

##### ✅ T-011-02 · Automatische Formatierung und deren Prüfung anerkennen

> Typ=T; GP=2; Priorität=P1; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Einführung und ursprüngliche Prüfung gemäß Q4 nachgewiesen; Prettier gemäß aktueller Entscheidung nur freiwillig, kein verpflichtender Formatcheck und kein erneuter globaler Formatterlauf ohne Auftrag.

📋 **Nachweis bzw. Restarbeit.** TICKETS Q4, TICKETS-ARCHIV Q4 (historischer Nachweis bleibt gültig). Aktuelle Formatierungsstrategie: ENGINEERING-STANDARDS und DEFINITION-OF-DONE; Paket 00 am 06.12.2026 angewendet; der geänderte Frontend-Quality-Gate lief mit 505/505 Tests erfolgreich. Der zunächst fehlgeschlagene Backend-Lauf hatte 301 unveränderte Baselinefehler; nach Start von Docker liefen die Backend-Baseline (558/558) sowie der Stand nach Paket 04 (559/559) erfolgreich. Kein Nachweis der Einzelursache aller früheren Fehler; kein offener QUICK-Rückstand.

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-011-03 · Sporadische Testfehler wirklich verstehen

> Typ=T; GP=4; Priorität=P1; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** PDF-Transfer, D7-Login und Backend 556/557 getrennt anhand Trace, Startbereitschaft, Ressourcen und Assertions untersuchen; Ursache beheben oder belegtes Restrisiko entscheiden, kein Retry-until-green.

📋 **Nachweis bzw. Restarbeit.** PDF-Transfer, D7-Login und Backend-Baseline als getrennte Ereignisse behandeln. Vorhandene Fehlerartefakte auswerten, bei fehlendem Signal gezielt bei Wiederauftreten. Kein Retry-until-green. (Quelle: K12; AP02-ABSCHLUSSCHECKLISTE §9; D5-VERIFICATION; BrowserRegressionTests) Paket 18-R1: 3 Testfehler, Rollback 17/17; R2 präzisierte Tag-Abfrage und Abbrechen-Assertion und isolierte Testpräferenzen. R2: 539/539 PASS, kein offener Paket-Rückstand. Das ist kein Abschluss der separaten sporadischen Altbefunde. K04: FINAL-02A-R3 mit 25/26 Browserprüfungen; `workspaceNavigation.pw.ts` scheiterte vor der fachlichen Navigation am Locator „Nicht zugeordnet“. K04 trennt den Navigationstest vom mutierenden D6-Testworkspace, akzeptiert beide fachlichen Systemknotennamen und prüft das leere Zielthema. Zusätzlicher deterministischer A→B→A-Suchtest mit gleicher Sitzung; keine Änderung der produktiven Concurrency-Architektur. K04-Laufzeitnachweis: Navigation einzeln PASS, Backend Debug 564/564, Contract/Typecheck/Drift PASS, Frontend 549/549, funktionale Browserregression 27/27. Lokaler technischer Teilnachweis; Release-Build, visuelle und Zielserver-Abnahme offen, keine Produktivfreigabe und keine GP-Gutschrift; keine Timeout-Erhöhung. K01-DOM-Regressionsnachweise separat unter UI-M8-02.

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-011-04 · Offene Code- und Abhängigkeitsqualität abschließend prüfen

> Typ=T; GP=2; Priorität=P2; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Nur verbleibende Q3/Q6-Befunde, aktuelle Lockfiles, Audit, Secret-/Artefaktgrenzen, CSS-Modulzuständigkeit und Aussagekraft relevanter Tests prüfen; Q5 separat.

📋 **Nachweis bzw. Restarbeit.** Gezielte Delta-/Lockfile-/Secretprüfung; Q5 als eigener Beschluss; Abschlussprüfung nicht duplizieren. (Quelle: TICKETS Q3/Q5/Q6; AP02-ABSCHLUSSCHECKLISTE; ENGINEERING-STANDARDS)

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-011-05 · Den endgültigen Releasekandidaten vollständig testen

> Typ=T; GP=4; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Eindeutig eingefrorener Kandidat: echte PG-Backend-Prüfungen Debug/Release, Contract/Drift, npm check, funktionale und passende visuelle Browserregression; Befehle/Exitcodes/Skips/Hashes.

📋 **Nachweis bzw. Restarbeit.** Nach T-012-02 genau einen koordinierten Release-/PG-/Contract-/Frontend-/Browserlauf planen. Visuelle Abnahme getrennt referenzieren. K1-12-Backend Debug nicht in Release umdeuten. (Quelle: DoD; AP12.3; K12; .chatabc/verification.json) Ergänzender lokaler DE/EN-Zwischenstand (14.12.2026): Frontend-Quality-Gate (579/579) und K08 R2: aktualisierte Microsoft-Pakete 10.0.16, NuGet Locked Audit, Debug-Build, Backend 564/564 (keine fehlgeschlagenen/übersprungenen Tests), OpenAPI-Contract/Typecheck/Negativ-Driftprüfung erfolgreich; funktionaler Chromium-Browserlauf (Exit 0) auf hashgeprüftem Stand. Betroffene Identity-Sicherheitshinweise GHSA-47j5-f64q-w7xc und GHSA-fq9x-gv3c-8fxr; Identity.Core/Stores im Infrastructure-Projekt durch aktualisiertes Shared Framework bereitgestellt. Zielserver-Runtime und Deployment ausstehend; kein eingefrorener finaler Produktivkandidat. Release-/visuelle und weitere Browser-/Zielnachweise bleiben separat offen.

🔗 **Direkte Voraussetzungen.** T-012-02, T-011-03

##### ⬜ T-011-06 · Typisierte CSS Modules gezielt evaluieren

> Typ=T; GP=2; Priorität=P2; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Q5: Nutzen und Negativ-/Positivprobe für fehlende Klassen/Deklarationen, Aktualität vor TypeScript, Vite-/Generator-/Commitstrategie; Einführung nur nach ausdrücklicher Freigabe. Schriftlich dokumentierter Beschluss (einführen, ablehnen oder vertagen); genehmigte Einführung mit E/T-Folgeumfang und DoD in Baseline aufnehmen.

📋 **Nachweis bzw. Restarbeit.** Evaluation abschließen; kein neues Paket ohne Freigabe. (Quelle: TICKETS Q5/AP08.6.)

🔗 **Direkte Voraussetzungen.** —


#### ⬜ T-012 – Release und Freigabe

Herkunft: AP00/AP12/D8/DEPLOY-01, DoD.

##### ✅ T-012-01 · Einen widerspruchsfreien Masterplan verbindlich machen

> Typ=R; GP=2; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** Alle Altanforderungen, DoD, Original, Status, Gewichtung und Entscheidungen abgeglichen; offene Grenzen dokumentiert, Projektverantwortlicher bestätigt Baseline und Dokumentationswegweiser.

📋 **Nachweis bzw. Restarbeit.** Freigabenachweis vom 04.12.2026: Der Projektverantwortliche hat MP-2026-12-03-B einschließlich DoD-Präzisierung ausdrücklich genehmigt und das unabhängige Review mit PASS bestätigt (TAK „T-012-01 abschließen und AP02-06 vorbereiten“). Der unabhängige Übergabetest im neuen Chat einschließlich der acht Zusatzfragen war bereits mit PASS bestätigt.

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-012-02 · Einen unverwechselbaren Releasekandidaten festlegen

> Typ=R; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Autorisierter lokaler Quellcommit aus freigegebener Dateiliste, sauberer Quellstand ohne uncommittete Releasequellen, Source-/Build-/Paketmanifest und SHA-256. Genau daraus bauen und Kandidat vor Abschlussprüfungen fixieren; Veröffentlichung separat.

📋 **Nachweis bzw. Restarbeit.** Dateifreigabeliste für staged/untracked, Secret-/Artefaktcheck, Commit/Remote-Abgleich nur autorisiert. Source-/Paketmanifest und Build identifizieren vor T-011-05. (Quelle: git status, rev-parse und log; AP00/AP12.4/.5; DoD) Paket 04 ergänzt die Frontend-Buildkennung in Kopfzeile, Einstellungen, HTML-Metadaten und `build-info.json`; FAST mit umfassendem Prüfumfang: 520/520 Vitest, 559/559 Backend, Typecheck, ESLint, Stylelint, Vite-Build, .NET-Debug-Build und OpenAPI-Vertrag PASS; 7/7 Zielhashes. Kein eingefrorener Releasekandidat, kein Release-Build und keine neue Browser-/Zielserverabnahme nachgewiesen. Paket 05 vom 07.12.2026 korrigierte die Vite-JSON-Importwarnung; Chat ABC meldete Vite-Build ohne diese Warnung, 520/520 Vitest, 4/4 Zielhashes, OpenAPI-Vertrag und Debug-Build PASS. Backend zunächst 257/559 mit 302 unveränderten Baselinefehlern; später lokaler Nachlauf `dotnet test backend/VIA.MiniDocs.sln` bei laufendem Docker und beendetem API-Host 559/559 bestanden, 0 Fehler/0 übersprungen (Projektverantwortlicher, 07.12.2026). Kein Beweis der Einzelursache aller vorherigen Fehler. AP03-Kandidatenregression und Git-Abschluss bleiben offen. FINAL-01A-R2: 115/115 Paket-Zielhashes (22/22 Backend), Git-Index leer, `git diff --check` PASS. Alt-Update vom 04.12.2026 gefunden; kein neuer Release gebaut. Expliziter Git-Abschluss, Source-Manifest und Paketprüfung ausstehend; private Dateien/Dumps/Altarchive nicht aufnehmen.

🔗 **Direkte Voraussetzungen.** UI-KONTO-03, AP02-06, AP03-01, AP03-02, AP03-05, ADMIN-V1-04, UI-POLISH-03, T-002-03, T-003-03, T-003-06, T-004-03, T-009-03, T-005-01, T-007-01, T-010-01, PERF-01-01, PERF-01-03, T-012-01, DEPLOY-01-02, AP03-06, UI-M6-04, UI-POLISH-02, D1-03, T-003-05, T-013-01, T-011-06, T-011-03

##### ⬜ T-012-03 · Unabhängigen Schlussreview und Betreiberabnahme durchführen

> Typ=R; GP=2; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Alle anwendbaren Nachweise außer diesem Abschluss, nachfolgender Veröffentlichung und Freigabe vollständig; identischer Zielbuild, dokumentierte Abnahme, offene Pflichtbefunde wieder öffnen. Finaler Kandidat vor Schlussreview installiert und Zielidentität belegt; dieser Abschluss, Veröffentlichung und Freigabe sind keine eigenen Voraussetzungen.

📋 **Nachweis bzw. Restarbeit.** Nach T-011-05, allen anwendbaren Fach-/Ziel-/Betriebsnachweisen; dieses Ticket und nachfolgende R-Tickets aus eigener Voraussetzung ausnehmen. (Quelle: AP12.6/.7; TICKETS D8; DoD)

🔗 **Direkte Voraussetzungen.** T-011-05, DEPLOY-01-04

##### ⬜ T-012-04 · Produktivbetrieb ausdrücklich freigeben

> Typ=R; GP=1; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Alle Pflichtzeilen außer dieser erledigt, Kandidat-/Zielidentität gültig, autorisierte Betreiber- und Projektfreigabe dokumentiert. Prozentwert hat keine Freigabewirkung.

📋 **Nachweis bzw. Restarbeit.** Ausdrückliche Freigabe durch berechtigte Stellen nach allen geltenden Pflichtnachweisen. Demo oder isolierter Testkandidat bleibt eigene Entscheidung. (Quelle: ADR-013; AP12.7; DoD; MASTERPLAN)

🔗 **Direkte Voraussetzungen.** T-012-06

##### ✅ T-012-05 · Bereits gesicherten Ausgangsstand anerkennen

> Typ=R; GP=1; Priorität=P0; Umfang=PFLICHT; Status=ERLEDIGT

🎯 **Fertig wenn.** AP00-Ausgangssicherung ist als abgegrenzter Liefergegenstand belegt; keine Behauptung über heutigen Remote oder Produktivrelease.

📋 **Nachweis bzw. Restarbeit.** MASTERPLAN AP00; Commit 7f2fea97, Abschlussplan AP00

🔗 **Direkte Voraussetzungen.** —

##### ⬜ T-012-06 · Den bestandenen Releasekandidaten autorisiert veröffentlichen

> Typ=R; GP=1; Priorität=P0; Umfang=PFLICHT; Status=OFFEN

🎯 **Fertig wenn.** Nach Schlussreview exakt den eingefrorenen Commit per zulässigem FF und regulärem Push integrieren; tatsächliches origin/main und unveränderte Paketidentität belegen. Kein neuer Buildcommit oder Force. Geänderte Identität erfordert erneuten Freeze und betroffene Nachweise.

📋 **Nachweis bzw. Restarbeit.** Nach T-011-05 und T-012-03; danach T-012-04. (Quelle: DoD Allgemein, AP12.4/.5; lokaler HEAD/main/origin/main laut Codex, tatsächliches Remote nicht geprüft.)

🔗 **Direkte Voraussetzungen.** T-012-03


## 5. Technische Abnahmekriterien und Verlustkontrolle

### 5.1 AP02 – verbindliche Grenzen und Ablauf

Quellen: freigegebener V3 §3.2–3.5, Ergänzung, K1-08, K1-12, AP02-Abschlusscheckliste und die Entscheidung AP02-06 vom 04.12.2026. Die Text- und Seitenbudgets gelten gemeinsam für alle losen und archivierten Textquellen eines Importvorgangs in Demo und persistentem Modus.

| Grenze | Verbindlicher Wert / Entscheidung |
|---|---|
| Gepackte ZIPs bzw. fertiger Export inkl. Overhead | 100 MiB |
| Tatsächlich entpackte Summe je ZIP und Importvorgang | 200 MiB |
| PDFs / Dateien und Einträge inkl. Ordner | 100 / 200 |
| Einzel-PDF | 25 MiB |
| Einzelne Textquelle inkl. Transkripte.md | 10 MiB UTF-8 |
| Transkriptseiten pro Quelle / je Seite | 10.000 / 1 MiB UTF-8 |
| Gesamtbudget Text / Gesamtzahl Transkriptseiten | 10 MiB UTF-8 / 10.000 |
| Pfad/Dateiname | jeweils 255 Unicode-Codepoints |
| Kompressionsverhältnis | max. 100:1 pro nichtleerem Eintrag |
| Jobs/Extraktionen/Downloads je Job | 1/1/1, sequenziell |

MiB = 1.048.576 Bytes. Gemeinsame ZIP-/Ausgabebudgets über Picker/Drop/lose Dateien; keine stillen Teilarchive, keine automatische Aufteilung oder heimliche Limitreduktion. Export Store 0, flache PDFs, immer `Transkripte.md` (leer zulässig). Sichere `MiniDoc_<Label>_<YYYY-MM-DD>.zip`-Namen, konsistente NFC-/case-insensitive Kollisionssuffixe inklusive vorhandener Suffixe, Originalnamen nicht verändern. Im Import mehrdeutige Archivnamen nicht automatisch umbenennen. Keine nested ZIPs, verschlüsselten/gesplitteten/Symlink-/Spezialdateien, Traversal, absoluten/UNC-/Laufwerks-/Backslash-/NUL-/Steuerzeichenpfade. Header/Overlap auch Skips vor Writes, CRC für extrahierte Inhalte; Harmlose unbekannte lose Dateien und ZIP-Einträge werden verständlich als übersprungen gemeldet. Unbekannte ZIP-Einträge sowie Word- und macOS-Einträge werden ohne Extraktion gemeldet. Allgemeiner Picker und Drop nutzen denselben Importpfad. Transkript-Importdialoge geben bei ausschließlich unbekannten Dateien einen lokalen Hinweis. Der reine Zuordnungsdialog weist Dateidrops ab. Strukturelle Fehler vor fachlichen Writes komplett abweisen, fachliche Teilfehler einzeln melden. BlobReader, getEntriesGenerator, begrenzte Chunks, keine vollständige unlimitierte Dekompression, echte Bytezählung, Reader/Writer/URLs bei Abort freigeben. Direkte ZIP-Abhängigkeit `@zip.js/zip.js` 2.25.1; Lockfile/Audit gezielt prüfen, kein force-fix.

KU-Textformat `# Dateiname.pdf`, optionale Datum/Thema/Titel/Tags, `## Seite n`; Parser-Rückvergleich, bei nicht verlustfrei darstellbarem Inhalt freigegebene versionierte Markdown-Erweiterung mit Marker und JSON-String-Werten gemäß V3, nicht als KU-kompatibel ausgeben. Unbekannte Version/ungültige Meta/Seiten ablehnen; Titel nur bei Defaulttitel, Datum nur falls fehlend, Thema informativ, Tags gemäß bestehender Grammatik; nicht darstellbare Werte melden. PDF-Originale bytegleich, synthetisches Demo-PDF nur wenn kein Original.

Ein gemeinsamer Import per Picker/Drop für PDF/ZIP/MD/MARKDOWN/TXT. PDFs zuerst, neue Archiv-ID sicher zuordnen; Bestand mit gleichem Namen nicht überschreiben. Eindeutige konfliktfreie Zuordnung automatisch (Demo/persistent), Konfliktliste mit Gründen und sicherer Mehrfachbestätigung, explizite Replace-Bestätigung, keine doppelte Dateiauswahl. Beide ETags/only_unique serverseitig. Nach unbestätigtem externen Write keine weiteren Writes; bestätigte Teilergebnisse bleiben. Importbericht immer, auch bei Erfolg und geöffneter Papierkorbansicht; direkte Ablage auf Papierkorbknopf bleibt gesperrt. Bericht je Quelle/Eintrag: bestätigt, Warnung, Konflikt/wartend, fehlgeschlagen, übersprungen, abgebrochen, unbestätigt, nicht gestartet; Request-ID, keine Textheuristik. Unknown klar anzeigen. Reset nur Demo, Seed/Arbeitszustand zurück, Preferences erhalten, alte Scopes/Tabs/URLs/Jobs invalidieren.

**B/R/A/G-Abdeckung** (Kriterien von AP02, keine eigene Statusliste). Aktuelle Prüfergebnisse und verbleibende persönliche Abnahmen stehen in der [Nachweismatrix](AP02-VERIFICATION.md#ap02-04-und-ap02-09--technischer-abgleich-vom-04122026).

- **B01 Themenexport:** Gesamter autorisierter aktiver Unterbaum unabhängig von Filter, Auswahl und Pagination; 0/1/n, begrenzte Cursor, keine Fremd-/Trash-Daten. 0 mit Meldung, 1 ebenfalls ZIP.
- **B02 Demo-Transkriptimport:** Eindeutige NFC-/case-insensitive Zuordnung vor/nach PDF, Pending, Mehrdeutigkeit, vorhandenes Transkript, Replace-Bestätigung, Discard, atomare Übernahme, Seiten und Metadaten; R07/R10 und Mischimport: Mechanismen und Regressionstests vorhanden; noch nicht belegte manuelle bzw. abschließende Prüfungen offen.
- **B03 Demo-Reset:** Seed für Dokumente/Transkripte/Themen/Tags, ggf. Trash, Auswahl, Ausgangsthema, Suche/Filter, Viewer, Dialoge, Pending/Undo zurücksetzen; Preferences erhalten; Bestätigungsabbruch, wiederholter Reset, alte Scopes/Tabs/URLs/Jobs bereinigen; kein persistenter Reset.
- **B04 Namenskollisionen:** Deterministische sichere NFC-/case-insensitive Namen inkl. vorhandener Suffixe; identische Markdown-Header, Umbenennungsbericht, Originalnamen unangetastet, zwei gleichnamige PDFs mit verschiedenen Transkripten im Reimport nachweisen.
- **B05 Exportbudgets:** Vorab Anzahl/Metadaten und laufende Ist-Bytes, sequenzielle Quellen, begrenzter Ausgabesink, final inkl. Overhead; keine Teil-ZIP als Erfolg; Grenz- und Abbruchprobe B13.
- **B06 PDF-Leser:** Originalbytegleichheit, Status/Content-Type, deklarierte und tatsächliche Länge, Abort/Session, sichere Route; keine unbeschränkte Pufferung. Reale VIA.Docs-Abnahme separat.
- **B07 Format/Roundtrip:** Store level 0, flache PDFs, immer Transkripte.md (leer zulässig), sicherer KU-ZIP-Name, Parser-Rückvergleich, verlustfreie Version, separate Reimport-/Metadatenprüfung und Tag-Grenzen.
- **B08 Importworkflow:** Picker/Drop (auch Dialoge), PDF/ZIP/MD/MARKDOWN/TXT, DOC/DOCX Hinweis, unbekannte Typen, MacOS-Skip, gemeinsame Limits; Struktur vor Writes, Teilfehler; kein Transkript zum falschen gleichnamigen Bestand nach gescheitertem PDF; bei Unknown keine weiteren Writes. R07.
- **B09 Ergebnisbericht:** Typisierte pro Quelle/Eintrag: bestätigt, mit Warnung, Konflikt/wartend, nachweislich fehlgeschlagen, übersprungen, abgebrochen, unbestätigt, nicht gestartet. Original-Request-ID, keine Textheuristik oder zweite Uploadschleife; bestätigte Teilerfolge erhalten.
- **B10 Vorlage/Dialog:** KU-Beispiel, Transkripte_Vorlage.md, beide Formate und Picker/Drop, Parser liest Vorlage; R07/R11/R12, visuell Light/Dark/Tastatur offen.
- **B11 Exportaktionen:** Liste/Kachel/Auswahl/Overlay/separater Viewer/Topic, ein PDF bzw. mehrere als ZIP, Originale bevorzugt; synthetisches Demo-PDF nur wenn kein Original.
- **B12 Architektur/Lazy Loading:** Gemeinsame begrenzte Archivpipeline, lazy, schlanke Hooks, kein redundanter State/Client, CSS Modules/Tokens, keine weiteren nicht freigegebenen Bibliotheken oder Backend-/DB-Pfade; vorhandene direkte ZIP-Abhängigkeit und K1-12-Vertrag erhalten (beide ETags, Archiv-ID mit cancel; only_unique ausschließlich bei ungebundener eindeutiger Zuordnung). Enddiff prüfen; keine daraus abgeleitete Schemaänderung.
- **B13 Ressourcen/Belastung:** Kleine und grenznahe zulässige Archive tatsächlich messen, Abbruch/Scope/URL-Freigabe; Grenz- und Negativtests, R09, sporadischen PDF-Transfer-Befund bei erneutem Auftreten diagnostizieren. Historische Node-Probe ist kein Browsernachweis.
- **B14 Abschlussdokumentation:** Tatsächliche Nachweise in datiertem AP02-VERIFICATION, Soll-Ist gegen V3/Ergänzung/alte Detail-DoD, offene Grenzen ehrlich kennzeichnen, Abschlussbericht und autorisierter Git-Abschluss. Nach genehmigter Übernahme nur MP als aktive Statusübersicht; alte Checkliste/Detailtickets als eingefrorene Soll-/Nachweisreferenz erhalten. Bis dahin bisherige Repository-Regeln.
- **R01:** Thema nur informativ, nicht automatisch verschieben. D7-Metadatenregeln gesondert am Roundtrip prüfen.
- **R02:** PDF-Stufe vor Transkriptzuordnung. Fehlgeschlagenes gleichnamiges PDF ist im Testcode abgedeckt. Konfliktfall in aktueller Abnahmematrix beibehalten.
- **R03:** App lehnt zusätzlichen Drop bei ausstehendem Dialog sichtbar ab. Bestehende Auswahl bleibt erhalten.
- **R04:** AbortController/Gültigkeit der aktuellen Arbeitsumgebung und verspätete Ergebnisse gezielt geprüft. Kein Übertrag auf allgemeine Prozessabbrüche.
- **R05:** Fokusrestauration und Picker/Drop/Escape lesbar vorhanden. Manuelle Fokusprobe und R10 behalten.
- **R06:** Historischer B01-Nachweis korrigiert laut Checkliste; Zahlen nur dem benannten Stand zuordnen.
- **R07:** Word-/Typ-Hinweis und Reportpfad prüfen; für harmlose unbekannte Archiveinträge gilt die freigegebene Skip-Regel AP02-06.
- **R08:** Viewer-Download-Zustand und Freigabe der eigenen Ressourcen im K1-08a-Nachweis partiell geprüft. Vollständige Scopewechselmatrix nicht belegt.
- **R09:** Bytegleichen Single-/ZIP-Transfer und Rückimport einschließlich separatem Viewer und Sitzungswechsel prüfen. Persönliche Prüfung aller Exportauslöser in AP02-05.
- **R10:** Fallback-Fokus bei nicht erreichbar/deaktiviertem Trigger laut Checkliste und aktueller Fokuslogik vorhanden. Praktisch im Zielbrowser prüfen.
- **R11:** Anleitung verwendet CSS Module. Light/Dark/Lesbarkeit bleiben sichtbare Abnahme.
- **R12:** Klarstellung zu KU und versionierter Erweiterung vorhanden. Vorlage, Legacy-Nutzerverständnis und problematische Tag-Namen fachlich abnehmen.
- **R13:** Verschachtelte ZIP auch im Report-Pfad strukturell verboten, Regression in documentArchive.test.ts. Keine Writes vor erfolgreicher betroffener Strukturprüfung bestätigen.
- **R14:** Importherkunft in WeakMap, Retention-/Freigabe separat B13.
- **R15:** Bis zum Fehler/Abbruch ermittelte Ergebnisse tragen zum Bericht bei. Teil-/Unknown-/Scope-Grenzen der realen Nutzerabläufe bleiben relevant.
- **R16:** Kompakte ImportResult/Outcome-Typen und Request-Korrelation im Code. Aktualisierte Lösch-/Pending-/Fehlerzustände (keine doppelten Resultate) gezielt belegen.
- **Noch nicht identifizierte R17/R18:** Originalprotokolle/IDs fehlen. Nicht mit K1-Korrekturen gleichsetzen, keine Nummern erfinden; verbleibende Kriterien bei Auffinden eindeutig zuordnen.
- **K1-11:** Neue gleichnamige PDFs/Transkripte aus demselben ZIP anhand Archivherkunft sicher verknüpfen, Bestand unverändert. **K1-12:** Gemeinsame automatische sichere Zuordnung in Demo/persistent. **K1-12a:** Bericht bei offenem Papierkorb. Gemeldete technische Ergebnisse anerkennen, manuelle Nachabnahme offen.
- **A01–A14:** Einzel-/Auswahl-/Themen-/Einzeldokumentexport, 0/1/n, Importworkflow, Roundtrip inkl. zwei gleichnamiger Originale mit verschiedenen Transkripten, Format/Tags, Pending, Reset, Struktur/Grenzen, Abbruch/Unknown, Browserressourcen, Accessibility und beide ETags/AP01/D7. Vorhandene manuelle Exportbelege anerkennen, noch offene Importprobe mit fünf PDFs/fünf Transkripten in beiden Modi, 0 Pending bei sicherer Zuordnung, Bestand unverändert.
- **G01–G09:** Reviewstände und Restbefunde, vollständiger Soll-Ist-Abgleich, lokale gezielte Prüfungen, Browser/finales Gate, unabhängiger Schlussreview, Dokumentation und autorisierter Git-Abschluss. G04 lokale Gates AP02-04; G05 funktionale Browserfälle AP02-04 (A12 allein AP02-09); G06 finale Regression T-011-05; G07 AP02-04 plus übergreifender T-012-03; G08 AP02-04/T-012-01; G09 T-012-06. Keine erneute Durchführung eines bereits gültigen gemeinsamen Laufs. Alle konkreten Prüffälle aus AP02-ABSCHLUSSCHECKLISTE §§5–6 bleiben verbindlich; Zuordnung AP02-04/05/09, T-011-05 und T-012 statt neue Punkte.

### 5.2 Installation, Rollen und Bootstrap

Erst T-001; tatsächlichen Serverzustand nicht aus UI/401/404 ableiten. UI erreichbar, anonyme 401 erwartbar, Health-404 mit fehlenden Routen vereinbar. Wrappertext beweist keinen Exitcode oder Commit. Kein blindes Wiederholen.

| Datenbankrolle | LOGIN | Aufgabe |
|---|---|---|
| minidocs_migrator | ja | Migration, Schemaowner, SET-only zum command_owner |
| minidocs_runtime | ja | normaler Dienst, nur freigegebene Lese-/Spalten-/Funktionsrechte |
| minidocs_bootstrap | ja | einmalige Administratoranlage, kein normaler Dienst |
| minidocs_command_owner | nein | begrenzter SECURITY DEFINER-Funktionsbesitzer |

Alle NOINHERIT, keine erhöhten Rollenattribute und keine DB-Eigentümerschaft; getrennte DBA-Aufgaben. PostgreSQL 18.x, lokale Fixture 18.7, UTF-8/ICU für aktive Unicode-Pfade. `PrepareDatabaseRoles.sql` nur bei autorisierter frischer DB, notwendige LOGIN-Rollen vorab bereitstellen. `GrantRuntimePrivileges.sql` ist ein lesendes Kataloggate, keine Reparatur; vollständige Release-Migrationshistorie separat abgleichen (aktuell neun Migrationen bis PendingTranscriptIntake). EF DesignTime `MINIDOCS_DB_CONNECTION` vs. Runtime/Bootstrap `ConnectionStrings:MiniDocs`; explizites Ziel, kein Fallback auf falsche DB.

CLI: genau `--bootstrap-administrator` als einziges Argument, umgeleitetes stdin mit Benutzername und Passwort, 30-s-Deadline. DB prüft tatsächlichen `session_user`, SET ROLE genügt nicht. 0 + `Administrator bootstrap committed.` bestätigt; 1 kontrollierte Ablehnung; 2 bzw. anderer Exit/Abbruch/fehlende Bestätigung unklar. DBA liest Marker/AdminOnly/Rolle/Zuordnung und Migrationen; konsistenter vorhandener Admin → autorisierter Login, kein Retry. Nachweislich leer + beendeter Vorgang + Ursache geklärt → ausdrücklich freigegebener Einmalaufruf. Widerspruch/Ungewissheit → STOP. Keine Marker-Löschung, keine pauschalen GRANTs, Bootstrap nicht auf NOLOGIN umstellen; Bootstrap-Credential aus normalem Runtime-Kanal entfernen. Key-Ring-Startup im CLI-Lokalmodus nicht aktiv; getrennte Betriebsdiagnose.

Ein Linux-Paket, framework-dependent Linux-x64 mit ASP.NET Core 10 als bestehendes Ziel (andere Paketart nur begründet und freigegeben). Version/Manifest/Build-Info, gepacktes wwwroot ohne Demodaten/Fixtures, SQL/Gate, englisches Runbook, systemd-/Nginx-Beispiele, read-only Check, explizite Erstinstallation und Upgrade, Verify. Service-UID unprivilegiert, Release read-only, stabile echte Ringpfade ohne Symlinks im geprüften Ringpfad, RSA-PFX und alte Zertifikate, stabiler ApplicationName/Environment, geschütztes Temp. systemd LoadCredential allein bindet .NET-Config nicht; geprüfter Adapter oder freigegebener restriktiver Kanal. Kestrel Loopback, bekannte Proxy-IP, symmetrische Forwarded Headers, Host-Allowlist, keine Secrets in Logs/Args/Paket. Separates Health live/ready und externe Degradation ohne Writes; voller ACL-Check beim Install/Upgrade, kein teurer Katalogcheck bei jedem Poll. Kein künstliches 200.

Wartung/Recovery: bestehende Zustandsgrenzen, max. Lease 15 Minuten, 2 Uploadslots im Single Process, begrenzter Session-Cleanup 500 und Workspace-Wartung 64 soweit passend; 30-Tage-Aufbewahrung bestätigter Receipts/Uploadstatus nach geltendem ADR, inhaltsfreie dauerhafte Request-ID-Sperrmarke, Unknown bis Klärung erhalten. Kein automatischer Papierkorb-Purge. Nachweis physischer Löschung nur nach tatsächlich bestätigtem Providervertrag.

### 5.3 Reale Sicherheits- und Integrationsmatrix

Jede Zeile bleibt als Kriterium der zugeordneten Tickets erhalten, nicht als zusätzliche Gewichtung. Testdaten/Identitäten und externe Writes vorher ausdrücklich genehmigen. Keine produktiven Daten oder ungefragte Nutzung privater Konten. Negative Tests mit kontrollierten Doubles/echtem PG und dort, wo gefordert, echter Testdienst/Proxy. Keine gefährliche reale Fehlerinjektion allein für einen Tabellenhaken.

| SEC | Erwartetes Verhalten | Primärnachweis |
|---|---|---|
| SEC-01 | Zugriff auf eigene Dokumente möglich. | T-008-01 |
| SEC-02 | Fremde Dokumente nicht lesbar. | T-008-01 |
| SEC-03 | Fremde Dokumente nicht veränderbar. | T-008-01 |
| SEC-04 | Fremde Dokumente nicht löschbar. | T-008-01 |
| SEC-05 | Workspace-übergreifende Themenzuordnung scheitert. | T-008-01 |
| SEC-06 | Workspace-übergreifende Tagzuordnung scheitert. | T-008-01 |
| SEC-07 | Fremde Transkripte nicht abrufbar. | T-008-01 |
| SEC-08 | Administrator besitzt keinen automatischen Dokumentzugriff. | T-008-02 |
| SEC-09 | Gesperrte Benutzer verlieren ihren Zugriff einschließlich bestehender Sitzungen. | T-008-02 |
| SEC-10 | Parallele Provisionierung erzeugt keine Doppelregistrierung. | T-009-04 |
| SEC-11 | Secrets erscheinen nicht in API-Antworten und Logs. | T-007-02 |
| SEC-12 | Secrets bleiben nach Neustart verfügbar. | T-004-04 |
| SEC-13 | Secrets bleiben nach Schlüsselrotation verfügbar. | T-004-04 |
| SEC-14 | Backup und Restore erhalten die technische Identität. | T-010-03 |
| SEC-15 | Parallele Anfragen verschiedener Workspaces vermischen keine JWTs. | T-008-01 |

| INT | Erwartetes Verhalten und Umgebung | Primärnachweis |
|---|---|---|
| INT-01 | Zwei ausdrücklich freigegebene getrennte Testidentitäten und Dokumentbestände; Testdoubles + isoliertes VIA.Docs: je Identität nur eigene IDs/Inhalte sichtbar. | T-008-01 |
| INT-02 | Fremd-ID/JWT und Cacheisolation; deaktivierte oder widerrufene Identität abweisen; Testdoubles + realer Dienst: Cross-Tenant-GET/HEAD/Preview/DELETE abgewiesen, Cache nie gemischt, Sperre wirksam | T-008-01 |
| INT-03 | Technische Einladung: 24 h, einmalig, atomar; kein Adminschlüssel im Regelbetrieb; PostgreSQL + freigegebener Dienst: Ablauf/Parallelverbrauch genau einmal und Migration/aktive Routen bestätigt | T-006-02 |
| INT-04 | Provisionierung: gespeicherte Zugangsdaten, kontrollierter Wiederanlauf nach Timeout; Testdouble an jedem Commit-/HTTP-Übergang; realer Test nur gesondert: keine Doppelregistrierung, Unknown bleibt gesperrt | T-009-04 |
| INT-05 | PDF-Upload: zulässiger Typ, ID, Metadaten und effektives Größenlimit; Testdouble und Dienst: Test-PDF innerhalb genehmigtem Limit abrufbar; Überschreitung reproduzierbar abgewiesen; Limitkonflikt entschieden | T-008-03 |
| INT-06 | Gleichzeitige Request-ID, verlorene Antwort, abgebrochener Upload; Testdouble + PostgreSQL, getrennt reale Fehlerinjektion: maximal ein Remote-POST, Unknown gesperrt; keine Identität aus Dateinamen ableiten | T-009-04 |
| INT-07 | Streaming, große PDF, Proxy-/VIA.Docs-Puffer und Cancellation; Zielähnliche isolierte Umgebung: Speicher/temporäre Dateien messen, Limits/Abbruch kontrolliert; keine Ende-zu-Ende-Ungepuffert-Zusage | PERF-01-04 |
| INT-08 | Original GET/HEAD, 200/206/304/416, ETag und Range; Testdouble + echter Dienst und vorgesehener Proxy: Bytes, Header, Mandantenschutz und Cancellation stimmen | T-008-03 |
| INT-09 | PDF-Preview und Zustände; Isolierter Dienst mit Renderer: Pending/Ready/Failed und MIME prüfen, SVG als Fallback zählen | T-006-02 |
| INT-10 | DELETE und Restore-Konkurrenz, 204/404 und verlorenes ACK; Testdouble + PostgreSQL + freigegebener Dienst: Receipt atomar, kein Restore bei laufendem/ungeklärtem DELETE, 404 nicht als physischer Löschbeweis | T-008-04 |
| INT-11 | Neustart/Lease-Fencing und verzögerte externe Antwort; Testdouble + PostgreSQL: veraltete Lease kann lokal nicht committen; keine neue externe Aktion allein durch Neustart/Leaseablauf | T-009-04 |
| INT-12 | Systemübergreifender Restore mit Schlüsselring und externen Referenzen; Isoliertes Restore-Umfeld: DB/Keys/Konten prüfen, externe Writes bis Klärung gesperrt, mehrdeutige Dateien nicht automatisch übernehmen | T-010-03 |
| INT-13 | Fehlervertrag, 401/404/409/413/415/429/500 und temporäre Nichtverfügbarkeit; Testdouble + Dienst: korrekte Status-/Codeabbildung ohne Secret-Leak, sichere Backoff-Regeln | T-008-03 (T-007-02 für Betrieb) |

### 5.4 Original- und UX-Abnahme

Originalinventar aus `docs/architecture/KU-UI-INVENTORY.md` auf die führenden Gruppen abgebildet. Keine alten Prototypregeln entgegen späteren Beschlüssen übernehmen. Prüfen, ob ein Nutzer die Schritte erwartet, Meldungen versteht und keine unnötigen Wiederholungen, Auswahlvorgänge oder Bestätigungen benötigt. Fachlich begründete bessere Lösung vorschlagen, Abweichung vom Original nur mit Freigabe.

| Originalbeobachtung / gültige Vergleichsfläche (spätere Entscheidungen haben Vorrang) | Verantwortliche Gruppe(n) |
|---|---|
| Kopfzeile, Logo, Layout – Marke, globale Aktionen, Sidebar und Arbeitsfläche | UI-M1/UI-M8-01 |
| Suche, „Titel“/„Volltext“ – Suchbegriffe und Phrasen, ohne Akzente/Großschreibung; alle Begriffe müssen passen, Titel stärker gewichtet | UI-M3/D7/UI-M8-02 |
| Filterleiste – Von/bis, „12 Monate“, „dieses Jahr“, Tags mit UND, alle Themen oder aktuelles Thema inkl. Unterthemen, Zurücksetzen | UI-M3/D7/UI-M8-02 |
| Themenbaum, Zähler, Statistik – Hierarchie, Ein-/Ausklappen, Auswahl, rekursive Dokumentzahlen, Gesamtstatistik, geschützter Eingang „Nicht zugeordnet“ | UI-M2/D6/UI-M8-01 |
| Themen-Kontextmenü – neues Unterthema, Umbenennen, ZIP, Löschen nur wenn leer (spätere KU/Q8-Regel statt Umhängen gelöschter Teilbäume). | D6/AP01/AP02/UI-M8-01 |
| Themen verschieben – Baumknoten per Drag-and-drop umhängen, auch auf Wurzel; Zyklen/Systemknoten verhindern | UI-M2/D6/UI-M8-01 |
| Breadcrumb und Ordner – Pfadnavigation; direkte Unterthemen als Ordner in der aktuellen Ansicht öffnen | UI-M2/UI-M3/UI-M8-01 |
| Listenansicht – Titel/Dateiname, Datum, Seiten, Tags, Transkriptstatus, Aktionen, Suchtreffer und Themenpfad | UI-M3/AP03/UI-M8-02 |
| Kachelansicht und Zoom – Vorschau, Metadaten, Tags, Aktionen; Slider 110–380 px in 10er-Schritten | UI-M3/UI-M8-02 |
| Sortierung – Datum neu/alt, Titel A–Z; Suchrelevanz bei Suchtext; Listenkopf | UI-M3/D7/UI-M8-02 |
| Auswahl und Sammelaktionen – Klick, Strg/Meta, Shift, Checkbox, alle/keine; öffnen, Tags, verschieben, Download | UI-M3/AP03/UI-M8-02 |
| Dokumente verschieben – Einzelne oder ausgewählte Dokumente auf Baum/Ordner ziehen oder Zieldialog; Toast mit Rückgängig | UI-M3/D6/AP03 |
| Tag-Chips und Auswahl – Farbige Chips, einzelnes oder gemeinsames Zuordnen, teilweise Auswahl anzeigen | UI-M3/D6 |
| Einstellungen – Tags mit Name, optionaler Kurzbeschreibung, Farbe und Anzahl bearbeiten/löschen; Öffnungsmodus und Demo zurücksetzen | UI-M6/UI-POLISH |
| Upload und Importbericht – Button oder Datei-Drop aufs Fenster; PDF, ZIP, MD/TXT; pro Datei Status, Duplikate; Word-Hinweis; neu importierte PDFs zunächst „Nicht zugeordnet“, sofern kein später autorisiertes anderes Importziel | AP02 |
| Transkriptimport und Vorlage – Markdown/TXT: `# Dateiname.pdf`, `## Seite n`, optionale Metadaten; Abgleich ohne Beachtung der Groß-/Kleinschreibung; Rückfrage bei bearbeitetem Transkript; eindeutige nicht überschreibende Auto-Zuordnung gemäß späterer Entscheidung. | AP02/D7 |
| „Transkripte ohne PDF“ – Wartende Transkripte ansehen, passendes PDF hochladen, verwerfen; spätere Zuordnung | D7/AP02 |
| Downloads – Original hochgeladener PDFs; Demo-PDF aus Text; ZIP mit PDFs und Transkripte.md | D5/AP02 |
| Viewer und Tab – Doppelklick öffnet je Einstellung Overlay oder Tab; Strg/Meta-Doppelklick, Mittelklick und Symbol öffnen Tab; Trefferseite; Fundseite und vorgesehene Suchwortmarkierung in Ergebnis und Viewer | UI-M6/D5/D7/UI-M8-02/03 |
| Viewer-Metadaten und Tags – Titel, Datum, Thema, Tags bearbeiten; Download, Tab, vorheriges/nächstes Dokument | AP03/UI-M6/D6 |
| Transkript-Editor – Seitenweise bearbeiten/anlegen, Finden/alle ersetzen, Trefferzahl, Seitensprung und verschiebbare Trennung; Original: synchrones Scrollen. Gültig: M6-C seitenbezogene Kopplung, keine abschnittsgenaue proportionale Synchronisation; M7-B fortlaufende Nachführung (5/5 abgenommen), PDF links/Transkript rechts | UI-M6/D7 |
| Viewer-Zoom – Original: Demo-Seiten 50–200 %, Strg-Mausrad, Browser-PDF-Viewer; gültig bleibt freigegebener React-PDF-Pfad gemäß M6-C-PDF-ENTSCHEIDUNG und M7-B; keine Renderer-Neuentwicklung aus Originalbeobachtung | UI-M6 |
| Dialoge, Popover, Toasts – Bestätigungen, Texteingaben, Importbericht, Tag- und Kontextmenüs, Meldungen/Rückgängig | UI-M6/UI-M8 |
| Tastatur – Escape schließt Popover/Dialog/Viewer bzw. Auswahl; `/` Suche, Strg/Meta+A Auswahl, Enter öffnet, Pfeile im Viewer | UI-M8 |
| Demodaten und Vorschauen – freigegebene 30 fiktive Original-PDFs statt ursprünglicher synthetischer 67er-Demo, keine Produktionsdaten. | UI-DEMO/AP02 |

### 5.5 Gemeinsame DoD und Altanforderungen

DoD bleibt vollständig verbindlich, einschließlich Bestandsschutz, Lesbarkeit und nachvollziehbarer Formatierung (Prettier optional), TypeScript/ESLint/Stylelint/Vitest/Vite, betroffene API-/PG-/Contract-/Drift- und Browserprüfungen, echte Isolation, UI-Referenzvergleich/Accessibility, kontrollierte Fehlerfälle, keine Secrets/Artefakte, Diff/Staging/autorisiertem Git-Abschluss, Backup/Restore, Monitoring und Freigabe. Teilzeilen haben abgegrenzte DoD; finaler gemeinsamer Gate T-011/T-012 einmal am Kandidaten. Ein Teilabschluss ersetzt keine projektweite Freigabe. Seit der ausdrücklichen Baseline-Freigabe gilt ERLEDIGT als vollständig belegter Leistungsabschluss. Sinnvolle ausdrücklich autorisierte Git-Zwischenabschlüsse sind erwünscht. Ein Commit oder Push je Teilzeile ist nicht erforderlich. Staging-, Diff-, Secret-, Remote- und Bestandsschutzprüfungen bleiben beim jeweils einschlägigen Git-Abschluss verpflichtend. T-012-02 fixiert den autorisierten Releasequellstand; T-012-06 veröffentlicht exakt den geprüften Kandidaten. Diese Präzisierung gilt zusammen mit DoD und AGENTS.md.

| Abschlussplan / Audit | Zählbare Gruppen (kein Zusatzgewicht) |
|---|---|
| AP00 | T-012-05/T-012-02/T-001 |
| AP01, AUD-F01 | AP01/T-008-04 |
| AP02, AUD-F02/F05, Audit-02 3.2/3.3/3.8/3.9 | AP02/D7/T-011/T-012 |
| AP03, AUD-F03/F04/F06, Audit-02 3.5–3.7 | AP03/D6/D7 |
| AP04, AUD-A01/A02, Claude P1-2/P0-6 | ADMIN-V1/D4/UI-KONTO/T-006/T-008/T-013 |
| AP05, AUD-S01/S02, Claude B-02/P1-1/P0-2 | T-004/T-007/T-010 |
| AP06, AUD-I01/I02, Claude B-01/B-03 | T-009/D5/AP01/ADMIN-V1/T-008/PERF-01 |
| AP07, AUD-P01/02/03, Claude P0-3/B-04 | PERF-01/T-011 |
| AP08, Claude P2-1–4 | UI-M1/M2/M3/M6/M8/KONTO/DEMO/POLISH, T-011-06 |
| AP09, AUD-O01/O02, Claude P0-5 | T-001/002/003/004/005/007, DEPLOY-01/T-010 |
| AP10, vollständige SEC/INT | T-006/T-008/T-009/T-004/T-007/T-010/PERF-01 |
| AP11, AUD-O02 | T-010/T-004/T-009 |
| AP12, AUD-O03, Claude B-05 | T-011/T-012/DEPLOY-01 |
| Audit-02 3.1–3.9/24 Restarbeiten, Claude P0–P3 | Über die oben abgebildeten AP01–AP12; Originalgutachten bei Verfügbarkeit Einzelabgleich, keine pauschale Streichung. |

### 5.6 Gemeinsame Prüffamilien (ein Lauf, mehrere Kriterien)

| Primärverantwortlicher | Eigenständige Arbeit und referenzierende Zeilen |
|---|---|
| T-002-02 / T-002-04 | Rollen, Upgrade und Kataloggate; D2-02 nur Integritäts-/Konkurrenzfälle, T-010-02 nur Rücksicherung und deren Datenvergleich. |
| D5-02 | PDF-Verarbeitung und Originalleser; AP01-02 nur Trash/Restore/Purge, T-009-02 nur Retention/Wartung. Keine erneute Gutschrift der gleichen Ausführung. |
| D2-03 | [Gemeinsamer Nachweis](D2-03-VERIFICATION.md) für Pending, ETags, Workspace, Bulk, Transaktionen und Schreibkonkurrenz. AP02-04 und D7 prüfen zusätzlich ihren eigenen Archiv-, UI- und Suchumfang. |
| T-007-02 | Proxy/TLS/Cookie/Betriebsgrenzen; T-008-03 ergänzt reale Bytes/Range/Fehlervertrag; PERF-01 ergänzt Messprofil/Ressourcen, ein gemeinsamer Transportlauf wenn passend. |
| DEPLOY-01-03 | Installations-/Upgradeprobe; T-010-04 ergänzt Rückkehr/Restore/RPO/RTO, gemeinsam durchführen ohne wechselseitige Abschlussbedingung. |
| UI-M8-01–04 | Koordinierte Umgebung/Referenzprüfung; AP01-04 nur fehlende Trash-Fälle, D4-04 nur Konto-/Einladung, AP02-05 nur Import/Export und Zuordnung. Gemeinsame native DnD-/A11y-Fälle einmal. |
| AP02-09 | [Browser-Archivressourcen A12](AP02-VERIFICATION.md#ap02-09--browser-ressourcenmessung). PERF-01 ergänzt Last-/Workspace-/PDF-/Proxy-Messung. T-011-05 prüft den finalen Kandidaten. |

GP schätzen ausschließlich die jeweilige unterscheidbare Arbeit einschließlich Vorbereitung und Auswertung, nicht das Kopieren eines gemeinsamen Nachweises. Vorab bereits gültige Fälle identifizieren, Prüfbefehle und Lauf-ID gemeinsam festlegen.

### 5.7 Verbindliche Detailzuordnung für die Übernahme

Die Leistungs-/Git-Regel aus §§3 und 5.5 gilt seit der ausdrücklichen Baseline-Freigabe vom 04.12.2026. Teilzeilen werden nach ihren eigenen Nachweisen abgeschlossen. Autorisierte Git-Zwischenabschlüsse bündeln Leistungen sinnvoll; T-012-02/-06 sichern Freeze und Veröffentlichung des geprüften Kandidaten.

Die bisherige 119-Zeilen-DoD bleibt pro gleichnamiger ID als Alt-Referenz erhalten; die folgenden Deltas verschieben nur Zuständigkeit. Alle anderen Kriterien aus der jeweiligen Altzeile und den Repository-Detailtickets gelten weiter, soweit keine ausdrückliche spätere Entscheidung sie ersetzt. Bei einem Konflikt anhalten und autorisierte Regel belegen; keine implizite Streichung. Die Altquelle ist ein eingefrorener Prüfbeleg, keine zweite aktive Statusliste. Vollständiger Einzelabgleich der älteren nicht verfügbaren Auditberichte bleibt offen, nicht PASS.

| Altumfang | Primäre aktuelle DoD |
|---|---|
| AP02-02/04/05, AP02.1–.6 | Grundimport AP02-02; Limits/Typen AP02-06; technische B/R/A/G AP02-04; manuelle AP02-05/08; Ressourcen AP02-09. |
| AP03.1/.2 | AP03-01/-06, AP03-03/-04; Titel/Datum/ETag, Tab/Theme/F5/Entwurf, Such-/Filter-/Papierkorbzustand. |
| AP03.3 | AP03-02/-03, vollständiger Listenstatus ohne Vollseitenabruf; Vertrag/Drift. |
| AP03.4/.5 | AP03-05/-06/-03/-04, alle 100er-Guards, Undo, 0/1/100/101, Fremd-Workspace. |
| D4-01/-04 | Fragment-Link, Einmalverbrauch MiniDocs, geschlossene Registrierung, Fokus/A11y; technische Fremdeinladung gesondert ADMIN-V1/T-006. |
| T-003-03/-04 | Erstbootstrap T-003-03/-04; Mindest-Notfallweg T-003-05/-06/-07. |
| AP08.1/.2/.7 | UI-POLISH-02/-03; UI-M8-04 Designabnahme; T-011-05 Regression. |
| AP08.3/.4/.5 | UI-M8-01–04 plus fachbezogene AP01/AP02/D4, UI-FIX-01, Q10, UI-DEMO; Originalinventar vollständig. |
| AP08.6/Q5 | T-011-06 Evaluation und Beschluss; bei Genehmigung Umsetzungs-/Prüfzeilen. |
| AP11.1–.5 | T-010-01/-03/-04, T-004-04, T-009-04; ACL/Besitzer/Default-ACL unverändert, nur CONNECT ergänzen; lesendes Gate und isolierter Restore. |
| AP12.1–.7 | T-012-01/-02, T-011-05, DEPLOY-01-04, T-012-03/-06/-04. Kein uncommitteter Releasequellstand; alle Pflichtnachweise gültig. |

## 6. Arbeitsreihenfolge und Freigabegrenzen

Keine starre Reihenfolge sämtlicher Teilzeilen. Parallel nur nachweislich unabhängige Aufgaben; Codex-Aufträge bündeln Implementierung, gezielte Tests, Dokumentation und eigenständige Korrektur eines klar abgegrenzten Pakets.

1. **Zielserverdiagnose (T-001)** mit Tarak; T-001-01/-02 läuft unabhängig mit Tarak weiter. Lokale nächste Schritte stehen im Cockpit. Bei unbekanntem Bootstrap kein Retry.
2. **Kleinster reproduzierbarer Installationspfad**: vorhandenes Paket/Runbook identifizieren, T-002/T-003/DEPLOY-01, T-004/T-005/T-007. Health und Bestandskey als konkrete Lücken behandeln; kein neues Deployment-System. Sichere Testinstallation darf vor vollständiger Produktabnahme erfolgen.
3. **Funktionale Restarbeit:** AP02 nur bestätigte Limit-/Typ-/Berichtslücken und Restabnahme, AP03 Titel/Datum/Status/Batch, ADMIN-V1-Ausnahmen und Navigation. AP01/D7 überwiegend Restabnahme. Unabhängige UI-Vergleichs- und UX-Arbeit bündeln. Entscheidungen zu Swagger, Kundenlöschung, Dokumentart, Q5, Design und Notfallweg vor entsprechender Umsetzung.
4. **Zielplanung bis Montag, 07.12.2026, ohne Fertigstellungszusage.** sichere klar gekennzeichnete lokale Demo mit fiktiven Daten und bestätigtem Grundablauf als Rückfall. Persistenter isolierter Testkandidat nur mit autorisiertem Paket, bestätigtem DB-/Rollen-/Key-/Login-/Proxy-Schutz, zwei ausdrücklich genehmigten getrennten Testidentitäten/Workspaces und mindestens direktem negativem Isolations-Smoke. Kein unsicherer öffentlicher Test und keine private Bestandsübernahme bei unklaren Schlüsseln. Vorführung gesondert schriftlich autorisieren: Stand/Hash, Modus, erlaubte Abläufe (Vorschlag: PDF+Transkript importieren, Thema/Tags, Volltextsuche, Fundseite/Editor, vereinbarter Export/Papierkorb), Testdaten/Identitäten, bekannte Einschränkungen, Fallback und zuständiger Freigeber. Genau vereinbarten Ablauf kurz vorab ausführen. Kein Versprechen über von KU nicht bestätigte Funktionen.
5. **Produktivabschluss:** echte SEC-/INT-Matrix, Wartung/Wiederanlauf, gemeinsamer Restore, repräsentative 1k/10k/50k-Messungen und fachliche Abnahmen. Nach Abschluss relevanter Änderungen autorisierten sauberen Quellcommit fixieren, daraus reproduzierbar Paket bauen und Hash/Manifest einfrieren (T-012-02). Genau diesen Kandidaten vollständig prüfen T-011-05 und installieren, Zielidentität und betroffene Zielgates bestätigen; gültige frühere Nachweise wiederverwenden. Schlussreview T-012-03, Veröffentlichung exakt dieses Commits/Artefakts T-012-06, ausdrückliche Produktivfreigabe T-012-04. Bei geänderten Quellen/Paket erneuter Freeze und betroffene Nachweise; keine neue Quellversion zwischen bestandenem Gate und Veröffentlichung. Falls Releasekandidat geändert, betroffene Nachweise erneut prüfen. Keine doppelte Vollsuite ohne Anlass.

## 7. Quellen, Nachweise und kontrollierte Übernahme

Die Dokumentationsmigration ist im Repository vorbereitet. Der unabhängige Übergabetest einschließlich der acht Zusatzfragen ist durch den Projektverantwortlichen mit PASS bestätigt. Die Baseline einschließlich DoD-Präzisierung wurde am 04.12.2026 ausdrücklich freigegeben. Historisch geprüfter Live-Iststand laut Codex-Soll-Ist und Delta-Bericht, vor der Dokumentationsmigration: Repository-Fingerabdruck `23487386C0F578D6C4D3B04A11AC19EA881CE0024E1EE2E40FCD6AD523759953`, HEAD wie §2. Kein neuer Testlauf, kein eigener Server-/Remotezugriff. Die vorausgegangenen Gutachten und alle drei Endprüfungen sind Entscheidungsbelege, keine Laufzeitabnahme.

### Quellenindex für neue Chats

- Relative Repository-Pfade beziehen sich auf das Ziel `docs/MASTERPLAN.md`. Downloadfassung relativ zum Repository auflösen; niemals lokale private absolute Quellenpfade in Git übernehmen. Technische Dateien gemäß Codepfaden im Soll-Ist-Bericht auflösen; bei Mehrdeutigkeit gezielt suchen.
- Prüfgrundlage `VIA.MiniDocs-SOL-Pruefgrundlage.zip` (SHA-256 `2c3275f223fc54ca5944eb5bdaab8a30e4805099ff39fe627d4377ec78b21625`): `review-evidence/requirements/MiniDoc - Anfrage und Antwort - 17nov26.txt` (Originalfrage und getrennte Ideen), `.local-reference/MiniDoc_Prototyp.html`, `docs/architecture/KU-UI-INVENTORY.md`, `gutachten-zusatz/MiniDoc_Klaus-Uwe_Entscheidungen.json` (23.11.), `gutachten-zusatz/KU-Kommunikation.md`, `#TODO/VIA.MiniDocs-V1.0-Abschlussplan.md`, `docs/TICKETS.md`, `docs/TICKETS-ARCHIV.md`, `docs/DEFINITION-OF-DONE.md`, `docs/AP02-ABSCHLUSSCHECKLISTE.md`, `docs/AP02-VERIFICATION.md`. Historische Quelldateien aus dem ZIP nicht als aktuellen Code ausgeben.
- AP02-V3 = `gutachten-zusatz/AP02-Codex-Auftrag-V3.md`, Ergänzung = `gutachten-zusatz/AP02-Ergaenzung-und-Abnahme.md`, K1-08 = `review-evidence/requirements/AP02-K1-08.md`, K12 = `review-evidence/requirements/AP02-K1-12.md` und `review-evidence/TESTNACHWEISE.md`, ZB = `gutachten-zusatz/Aktuelle-Betriebs-und-Abnahmebefunde.md` vom 03.12.; D7-Berichte unter `review-evidence/chatabc-d7-*/RESULT.md`. K1-12a und Zielangaben sind dokumentierte Berichte, nicht eigene Laufzeitprüfungen.
- `SOL-2-FORTSCHRITTSVERWALTUNG-KORRIGIERT.md` §4 (SHA-256 `e0ea4f748eccc062f1cc4c0be0a0f61dd5ffee4247f323e3b4bceeffc4b54b860`): ursprüngliche 119 Zeilen und DoD, pro gleichnamiger ID Alt-Referenz. `SOL-2-MASTERPLAN-ENTWURF.md` und `SOL-2-MASTERPLAN-ENDFASSUNG.md` sind technische Entwürfe, keine autorisierten neuen Vorgaben.
- `VIA.MiniDocs-SOLL-IST-ABGLEICH.md` vom 03.12., §B pro ID, §C C-01–C-10, AP02-Anhang; `SOL-1-MP-REVIEW.md` F-01–F-07; `CODEX-MASTERPLAN-ENDPRUEFUNG.md` §§1–6; `SOL-2-MP-REVIEW.md` MP-R01–R12. Die drei Endprüfungen betreffen Baseline-A; dieser korrigierte Entwurf wurde nicht erneut durch diese Modelle geprüft.


**Identität der Prüfberichte:**

- `VIA.MiniDocs-SOLL-IST-ABGLEICH.md`: SHA-256 `930436fc6e7b5a6e81c9373d9a9405d9aa5399f7dadc93cc02f3c46fe4ba4c7c`.
- `SOL-1-MP-REVIEW.md`: SHA-256 `650e1d2e3e65790722b3495f6dc4b4d6ca715f71c9166699fde4279050767028`.
- `CODEX-MASTERPLAN-ENDPRUEFUNG.md`: SHA-256 `141a480b8fc31c46acced96d6ce195f423c6249829b163c21d233d0773e23a5a`.
- `SOL-2-MP-REVIEW.md`: SHA-256 `f1c6be974c4b93bc66dbee9ca6628d5a5591af991be55b008462ade3a4152d55`.

### AP02-08 – konkrete Artefakte (03.12.)

| Archivdatei | PDFs | Einträge | SHA-256 | Ergebnis |
|---|---:|---:|---|---|
| MiniDoc_Auswahl_2026-12-03.zip | 2 | 3 | `46a19d60ce46583422b95f12590070d073a5f8cea36cc00980b529094556bcdd` | CRC PASS, Transkripte.md vorhanden |
| MiniDoc_Finanzen_2026-12-03.zip | 6 | 7 | `d7a6ba01aa145c33fc892fa436f4ac1328680f1ad2c1d2527ddf06ccd46cc869` | CRC PASS, Transkripte.md vorhanden |
| MiniDoc_Projekte_2026-12-03.zip | 5 | 6 | `2abada6a37e504e9778173893718c85c0f5280882328c80e22792794c4a743e6` | CRC PASS, Transkripte.md vorhanden |
| MiniDoc_Verwaltung_2026-12-03.zip | 1 | 2 | `f6fe3f6b013cd512b32b7c953f167119aa8c5353a7e7a2f0db8f949de542c8b3` | CRC PASS, Transkripte.md vorhanden |

Artefakte im Prüfkontext vorhanden und erneut gelesen; keine unabhängige Bestätigung des UI-Auslösers, des Einzel-PDF-Downloads oder Originalbytevergleichs allein aus diesen Archiven. Berichtete Bedienbestätigung bleibt historischer Teilnachweis; exakte Freigabezuordnung nachholen, falls für aktuelle Abnahme benötigt. Nicht erneut blind alles exportieren.

### Gewichtskalibrierung zur Freigabe (Schätzung, keine erfasste Arbeitszeit)

Die vorherigen 424 GP waren nicht ausreichend kalibriert. Die Korrektur nutzt Vergleichsleistungen nach Umfang, nicht eine angestrebte Quote. Referenzen: einzelner Beschluss/Smoke 1; isolierte kleine Änderung 2–3; komplexe Prüfung/mehrstufige Lieferung 4–6; mehrschichtige Kernfunktion 7–10. Große DB-/PDF-/Metadaten-/Transkript-Kernpakete bleiben 10; D1/D3/D4/ADMIN-Basis 7/9/9/8. Archiv-/Importpipeline je 8 wegen eigenständiger komplexer Pfade, aber gemeinsame Mechanismen nicht doppelt gewichten. AP02-K1-Altprüfung 4, unabhängiger B/R/A/G-Schlussabgleich 5, Browserressourcen 4. Lokale Provisionierungsprüfung 3 und Toolchain-Aufbau 3; finaler koordinierter Gate-Lauf 4 einschließlich Setup/Auswertung. Reale Isolation 6, PDF-Vertrag 4 und Systemrestore 6 wegen echter Infrastruktur, autorisierter Identitäten, negativer Fälle und Auswertung. Linux-Paket und Installationsprobe je 4; DB-/Proxy-Teile bleiben separat klar abgegrenzt. UI-M8 3/3/3/4 statt zu knappem Gesamtvergleich; Schlüssel-/Wartungsdelta je 4 und Flake-Diagnose 4 wegen Risiken/mehrstufiger Untersuchung. Historische Alt-Gewichte und neue Rest-Gewichte wurden nicht mechanisch skaliert. Unveränderte Zeilen behalten die vorläufige Referenzschätzung. Keine unabhängige empirische Aufwandserhebung; Projektverantwortlicher bestätigt oder korrigiert die Schätzungen einmal vor Freeze. Wartezeit auf Betreiber zählt nicht als Entwicklungsarbeit. Keine künstliche Fortschrittssteigerung durch reine Nichtbedarfsbeschlüsse.

### Dokumentierte Übernahme (T-012-01)

1. Der Projektverantwortliche hat Pflichtumfang, bedingte Erweiterungen, Schätzwerte und Leistungs-/Git-Regel mit der Baseline am 04.12.2026 freigegeben. Ungeklärte Produktentscheidungen bleiben als konkrete Tickets; kein erfundener Beschluss. Fehlende ältere Audit-/R17/R18-Originale und genaue historische Rohbelege als Quellenlücken markieren. Keine vollständige Neuentwicklung oder erneute pauschale Gutachtenrunde.
2. Durchgeführte Dokumentationsmigration (damaliger Umfang und Nachweispflichten): `docs/MASTERPLAN.md` ersetzen; `AGENTS.md`/`README.md` Wegweiser und Rangfolge; `docs/TICKETS.md`, `docs/TICKETS-ARCHIV.md`, Abschlussplan und AP02-Checkliste als eingefrorene Soll-/Nachweisreferenzen mit Alt→Neu-Verweisen markieren, keine Löschung. `docs/DEFINITION-OF-DONE.md`/`docs/ENGINEERING-STANDARDS.md` auf neuen führenden Plan und Leistungsabschluss vs. Git-/Releaseabschluss präzisieren, Schutzregeln unverändert. `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/VIA-DOCS-API.md` nur bestätigte ID-/Vertragsbezüge; ADR-013/015/020, B0.7/only_unique, SEC-/INT-Matrix bewahren. Keine unfreigegebene Architekturentscheidung. AP02-VERIFICATION mit datierten K1-12/-12a-Belegen fortschreiben, alte D4/D5/D6/D7/DEPLOY-Nachweise nur anhand bestätigter Deltas ergänzen. Quellen außerhalb Git geschützt verfügbar machen, keine Secrets/privaten Originale committen. Ausgangs-/Zielhashes, Diff, Bestandsschutz und relevante Dokumentationsprüfungen nachweisen. Kein automatischer Commit/Push.
3. Übergabetest in neuem Chat ohne bisherige Gesprächshistorie: vom Projektverantwortlichen einschließlich der acht Zusatzfragen mit PASS bestätigt. Mit der ausdrücklichen Baseline-Freigabe vom 04.12.2026 ist T-012-01 abgeschlossen.
4. T-001-01/-02 läuft unabhängig lesend mit Tarak weiter. Lokale nächste Schritte stehen im Cockpit. Kein Bootstrap-Retry bei ungeklärtem Commit. Restarbeiten gebündelt gemäß §6. Kein Rebranding, kein neues Chat-ABC-Projekt im V1-Scope.

### Prüfgrenzen

Keine neuen Anwendungstests oder Git-/Serveränderungen. Historische Rohprotokolle, vollständige ältere Auditbefunde, R17/R18-Originalnummern, konkrete Zielinstallation und einige spätere Originalfreigaben fehlen. Originalanforderung, vorhandene KU-Entscheidungsdatei, AP02-V3/K1-08 und Abschlussplan gezielt abgeglichen; kein lückenloser semantischer Einzelbeweis aller historischen Kriterien und Testassertions. Endprüfungen von SOL1/SOL2/Codex begrenzen den Korrekturbedarf, bestätigen aber nicht automatisch diese neue Fassung. Der unabhängige neue Chat-Test ist bestätigt. Die ausdrückliche Baseline-Freigabe vom 04.12.2026 liegt vor. Produktivfreigabe gesperrt.

### Abschließende Konsistenzkontrolle dieser Fassung

- Historischer Durchgang vor dem Abschluss von T-012-01 – Struktur/Rechnung: 133 eindeutige IDs (alle 119 Alt-IDs, alle 131 aus Baseline A, zwei neue Zeilen T-003-07 und D1-05), 34 Gruppensummen, Typ-/Status-/Scope-Summen und Cockpit programmatisch aus den Ticketdaten bestätigt. 270/445 Pflicht-GP.
- Durchgang 2 – gezielter Anforderungs-/Nachweisabgleich: drei Endberichte ausgewertet, zentrale Korrekturen im Plan verankert; ursprüngliches 532-Einträge-Prüf-ZIP mit CRC und SHA-256 sowie vier Exportarchive erneut geprüft. Alle 15 SEC- und 13 INT-IDs genau einmal mit existierender Primärzuordnung. Fehlende Primärbelege bleiben ausdrücklich offen; kein vollständiger neuer Codeaudit.
- Durchgang 3 – Ablauf/Freigabe: direkte Vorgänger einschließlich der dynamischen Pflichtkanten des Schlussreviews und der Freigabe programmatisch auf existierende IDs und Zyklen geprüft. Sieben modellhafte Gate-Fälle geprüft (0 %, fast fertig, 100 % mit falscher Identität, ohne Freigabe, nicht überführter Scope, vollständiger gültiger Fall und wieder geöffneter Recovery-Nachweis). Diese Kontrolle ist keine ausgeführte Produktivfreigabe.

Die drei Durchgänge sind interne Konsistenz- und Quellenprüfungen, keine drei neuen unabhängigen Modellgutachten. Der bestätigte Übergabetest und die ausdrückliche Baseline-Freigabe vom 04.12.2026 schließen T-012-01 ab.
