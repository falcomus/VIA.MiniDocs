# SOL 2 – MP-REVIEW-02: Abschlussprüfung der Projektsteuerung

**VIA.MiniDocs V1.0 · Prüfdatum 03.12.2026**
**Gesamturteil: PASS MIT KORREKTUREN**
**Empfehlung: als Steuerungsentwurf geeignet; verbindliche Baseline-Übernahme erst nach den unten bezeichneten Korrekturen. Produktivfreigabe bleibt GESPERRT.**

## 1. Zusammenfassung

Der konsolidierte Masterplan ist eine wesentliche Verbesserung gegenüber meinem früheren Fortschrittsentwurf. Die getrennten Leistungsarten, die Anerkennung nachgewiesener historischer Teilabschlüsse, die verständlichen Aufgabenbeschreibungen, die eindeutige führende Tabelle und das vom Prozentwert unabhängige Freigabegate sind fachlich richtig. Es besteht kein Anlass für einen weiteren vollständigen Masterplan oder eine erneute vollständige Quellcodeanalyse.

Die Mathematik ist korrekt. Sämtliche 119 ursprünglichen IDs sind vorhanden; 12 zusätzliche IDs ergeben 131 Teilaufgaben. Alle 34 Gruppenwerte und sämtliche Cockpitwerte wurden aus den tatsächlich vorhandenen Zeilen errechnet. Die angezeigten 65,1 % sind **rechnerisch bestätigt, aber noch keine fachlich validierte Baseline**. Insbesondere wurden die Gewichte alter erledigter Aufgaben durchschnittlich wesentlich stärker erhöht als diejenigen alter unerledigter Aufgaben. Das ist erklärbar, aber nicht ausreichend unabhängig kalibriert. Eine Schönrechnung ist damit nicht bewiesen; eine solche Wirkung kann auch unabsichtlich entstehen.

Die Überführung der IDs ist vollständig; die verlustfreie Überführung **jedes** einzelnen Akzeptanzkriteriums dagegen ist noch nicht uneingeschränkt bestätigt. Konkrete Korrekturbedarfe betreffen Design-Scope, Recovery, Entscheidungen mit bedingter Folgearbeit, Git-DoD, Abhängigkeiten, Nachweisidentität und Gewichtung. Der eigentliche Codex-Soll-Ist-Abgleich ist nicht separat verfügbar; seine im Masterplan übernommenen Aussagen wurden als berichtete Evidenz, nicht als unabhängig verifizierter Originalbericht behandelt.

## 2. Prüfgrundlagen und Vorgehen

| Quelle | Verwendung |
|---|---|
| `MASTERPLAN(2).md`, 633 Zeilen | Ausschließlicher Prüfgegenstand, vollständige Datei |
| `SOL-2-FORTSCHRITTSVERWALTUNG-KORRIGIERT.md` | Unmittelbarer Vergleich der 119 alten Teilaufgaben und Gewichte; aus Dateibibliothek wiederhergestellt |
| `SOL-2-MASTERPLAN-ENTWURF.md` | Frühere technische Bewertung als Hintergrund, keine neue Baseline |
| `VIA.MiniDocs-SOL-Pruefgrundlage(1).zip` | Gezielter Dokumentenabgleich insbesondere `#TODO/VIA.MiniDocs-V1.0-Abschlussplan.md`, `docs/DEFINITION-OF-DONE.md`; keine erneute Codeanalyse |
| `VIA.MiniDocs-SOLL-IST-ABGLEICH.md` | Nur indirekt über die neuen Ticketzeilen und §7 verfügbar; nicht als separate Datei in den verfügbaren Unterlagen gefunden |

Prüfdatei SHA-256: `cadf22d390b507f2f7e99314c0de81fb222e9e6fff91d1b649f6f583552515b8`.

Alter Fortschrittsentwurf SHA-256: `e0ea4f748eccc062f1cc4c0bea0f61dd5ffee4247f323e3b4bceeffc4b54b860`.

Methodik: programmatischer Vergleich beider Ticketmengen, Status-/Scope-/Typauswertung, Summenprüfung je Gruppe, vergleichende Gewichtungsanalyse, fachlicher Abgleich kritischer Altanforderungen und modellhafte Prüfung von Arbeits- und Freigabeabläufen. Keine Änderung an Eingabedateien oder Repository. Keine neuen Anwendungstests.

## 3. Reproduzierbare Kontrollrechnung

### 3.1 Pflichtumfang

| Typ | Erledigte/alle Zeilen | Erledigte GP | Gesamt-GP | Rest-GP | Quote |
|---|---:|---:|---:|---:|---:|
| E | 26/37 | 179 | 207 | 28 | 86,5 % |
| L | 1/7 | 5 | 19 | 14 | 26,3 % |
| T | 21/51 | 78 | 151 | 73 | 51,7 % |
| F | 11/26 | 13 | 37 | 24 | 35,1 % |
| R | 1/7 | 1 | 10 | 9 | 10,0 % |
| **Gesamt** | 60/128 | 276 | 424 | 148 | 65,1 % |

| Status | Pflichtzeilen | GP | P0-Zeilen | P0-GP |
|---|---:|---:|---:|---:|
| ERLEDIGT | 60 | 276 | 23 | 125 |
| OFFEN | 50 | 107 | 22 | 49 |
| BLOCKIERT | 18 | 41 | 18 | 41 |
| IN_ARBEIT | 0 | 0 | 0 | 0 |

### 3.2 Kontrollrechnung aller Gruppen

| Gruppe | Erledigte/gesamt GP (Pflicht) | Quote | Abgleich |
|---|---:|---:|---|
| UI-M1 | 7/7 | 100,0 % | OK |
| UI-M2 | 10/10 | 100,0 % | OK |
| UI-M3 | 22/22 | 100,0 % | OK |
| UI-M6 | 20/22 | 90,9 % | OK |
| UI-DEMO | 5/5 | 100,0 % | OK |
| UI-KONTO | 3/4 | 75,0 % | OK |
| D6 | 17/17 | 100,0 % | OK |
| D5 | 17/17 | 100,0 % | OK |
| D7 | 16/18 | 88,9 % | OK |
| AP01 | 14/15 | 93,3 % | OK |
| AP02 | 25/36 | 69,4 % | OK |
| AP03 | 0/12 | 0,0 % | OK |
| D4 | 15/17 | 88,2 % | OK |
| ADMIN-V1 | 13/18 | 72,2 % | OK |
| T-013 | 0/1 | 0,0 % | OK |
| UI-POLISH | 4/6 | 66,7 % | OK |
| UI-M8 | 0/9 | 0,0 % | OK |
| D1 | 10/11 | 90,9 % | OK |
| D2 | 16/19 | 84,2 % | OK |
| D3 | 14/14 | 100,0 % | OK |
| T-002 | 10/14 | 71,4 % | OK |
| T-003 | 6/11 | 54,5 % | OK |
| T-004 | 9/15 | 60,0 % | OK |
| T-009 | 8/14 | 57,1 % | OK |
| T-001 | 0/3 | 0,0 % | OK |
| DEPLOY-01 | 5/12 | 41,7 % | OK |
| T-005 | 0/5 | 0,0 % | OK |
| T-007 | 0/7 | 0,0 % | OK |
| T-006 | 0/3 | 0,0 % | OK |
| T-008 | 0/12 | 0,0 % | OK |
| T-010 | 3/11 | 27,3 % | OK |
| PERF-01 | 0/12 | 0,0 % | OK |
| T-011 | 6/16 | 37,5 % | OK |
| T-012 | 1/9 | 11,1 % | OK |

Gegenprobe: 179+5+78+13+1 = 276; 207+19+151+37+10 = 424; 28+14+73+24+9 = 148; 276+107+41 = 424. Somit 276/424 = 65,0943396… %. Die 40 noch nicht erledigten P0-Pflichtzeilen (90 GP) sind 22 offene und 18 blockierte Leistungen, nicht 40 erwiesene Sicherheitsmängel.

Bedingt: UI-POLISH-03 (4 E), D1-04 (2 E), T-003-06 (2 L), alle BLOCKIERT. Vollständige Kontrollvariante: 276/(424+8) = 63,8888889… %; E = 179/(207+6) = 84,0375587… %. Beide Angaben stimmen. 60/128 = 46,875 % wäre die ungewichtete Anzahlquote, nicht die Fortschrittsquote. Sie darf nicht als Gegenbeweis gegen die Gewichtung benutzt werden.

### 3.3 Migration 119 → 131

Alte IDs: 119; neue IDs: 131; Schnittmenge: 119; fehlende IDs: 0; Duplikate: 0. Die 12 neuen IDs sind:

| Neue ID | GP | Typ | Status/Scope | Bewertung der Aufteilung |
|---|---:|---|---|---|
| AP02-06 | 1 | F | OFFEN/Pflicht | Grenzentscheidung sachgerecht |
| AP02-07 | 2 | E | BLOCKIERT/Pflicht | Delta oder Nichtbedarf, siehe Befund |
| AP02-08 | 1 | F | ERLEDIGT/Pflicht | Frühere Exportbedienproben separat anerkannt |
| AP02-09 | 3 | T | OFFEN/Pflicht | Browserressourcen eigenständiger Nachweis |
| AP03-05 | 2 | E | OFFEN/Pflicht | Batchrest von Transkriptstatus getrennt |
| AP03-06 | 1 | F | OFFEN/Pflicht | Fachentscheidungen vor Entwicklung |
| D1-03 | 1 | F | OFFEN/Pflicht | Swagger-Entscheidung |
| D1-04 | 2 | E | BLOCKIERT/bedingt | Swagger nur nach Freigabe |
| T-003-05 | 1 | F | OFFEN/Pflicht | Notfallweg entscheiden |
| T-003-06 | 2 | L | BLOCKIERT/bedingt | Umsetzung und Probe noch gemischt |
| T-011-06 | 2 | T | OFFEN/Pflicht | Q5 aus allgemeiner Qualität separiert |
| T-012-06 | 1 | R | OFFEN/Pflicht | Veröffentlichung von Kandidatenfreeze getrennt |

Neue Zeilen zusammen: 19 GP, davon 1 erledigt und 4 bedingt; 15 Pflicht-GP. Bei den 119 erhaltenen Zeilen ändern sich nur zwei Status: T-013-01 BLOCKIERT → OFFEN und UI-POLISH-03 OFFEN → BLOCKIERT. Letztere wechselt zusätzlich von ursprünglich Pflicht (kein Scope-Feld im alten Entwurf) zu BEDINGT. Kein alter erledigter Status wurde zurückgenommen. Sieben Altzeilen wechseln E → L: T-002-03, T-003-03, DEPLOY-01-01, DEPLOY-01-02, T-007-01, T-010-01, PERF-01-01. Die Trennung ist grundsätzlich sinnvoll, sofern enthaltene Entwicklungsanteile klar begrenzt bleiben.

Unabhängige Summengegenprobe über die Schnittmenge: 119 erhaltene Zeilen = 275/413 GP; plus 1/19 GP neue Zeilen = 276/432. Pflichtvariante: 275/409 aus erhaltenen Pflichtzeilen plus 1/15 aus neuen Pflichtzeilen = 276/424.

## 4. Kritische Gewichtungsprüfung

### 4.1 Messbarer Effekt der Umgewichtung

| Identischer alter ID-Bestand, nach **altem** Status gruppiert | Anzahl | Alte GP | Neue GP | Faktor |
|---|---:|---:|---:|---:|
| ERLEDIGT | 59 | 127 | 275 | 2,165 |
| OFFEN | 42 | 73 | 98 | 1,342 |
| BLOCKIERT | 18 | 35 | 40 | 1,143 |
| Nicht erledigt zusammen | 60 | 108 | 138 | 1,278 |
| Gesamt | 119 | 235 | 413 | 1,757 |

Allein bei den alten IDs steigt der gewichtete Wert damit von 127/235 = 54,04 % auf 275/413 = 66,59 %, obwohl keine der 59 alten erledigten Zeilen ihren Abschlussstatus geändert hat. Das ist eine Veränderung des Bewertungsmaßstabs, kein geleisteter Entwicklungsfortschritt. Die Aufwertung erledigter Arbeit ist relativ zu unerledigter Arbeit etwa 1,69-mal so stark. Neue Restzeilen kompensieren einen Teil davon; sie erklären nicht die ursprüngliche Asymmetrie. §1 weist zutreffend darauf hin, dass alte und neue Quoten nicht als Fortschrittszeitreihe vergleichbar sind.

Eine neutrale Plausibilitätsprobe wäre eine statusblind einheitliche Skalierung aller alten Gewichte; sie ließe 54,04 % unverändert. Das ist **keine Empfehlung**, alte Gewichte unverändert zu übernehmen, sondern eine Kontrollgröße. Der alte Entwurf unterschätzte tatsächlich größere historische Implementierungspakete; kleine Restaufgaben sind naturgemäß oft weniger aufwendig. Deshalb ist ein höherer Fortschrittswert plausibel. Das Ausmaß ist dennoch mit dem Text allein nicht hinreichend belegt.

### 4.2 Konkrete Kalibrierung, ohne neue Punktvorgaben

| Ticket(s) | Gewicht | Kritische Bewertung |
|---|---:|---|
| D2-01, D5-01, D6-01, D7-01 | jeweils 10 | Sachgerecht als große zusammenhängende Architektur-/Funktionspakete, wenn gemeinsame Persistenz- und UI-Anteile abgegrenzt werden. |
| D1-01 / D3-01 / D4-01 / ADMIN-V1-01 | 7/9/9/8 | Plausible Staffelung; Auth-/Einladungs-/Provisionierungsarbeit darf nicht mehrfach eingepreist sein. |
| AP02-01/-02 | 9/10, zuvor 2/2 | Inhaltlich komplexe Archiv- und Importpipelines rechtfertigen hohe Gewichte. Besonders die nun enger abgegrenzte AP02-02 braucht wegen 5-facher Aufwertung eine Begründung je eigenständigem Implementierungsanteil. |
| AP02-03/-04/-09 | 5/3/3 | Historische K1-Läufe anerkennen. Restprüfung B/R/A/G und Browsergrenzmessungen nicht nach Testanzahl unterschätzen; -04 ist sehr breit für 3 GP, auch nach Auslagerung von -05/-09. |
| T-011-01/-05 | 4/3 | Einmaliger Toolchain-Aufbau und aktueller Gesamtregressionslauf sind verschieden. 3 GP für finale Regression nur bei funktionierenden Harnesses und ohne Fehlerbehebung plausibel. |
| T-002-01/-02, D2-01/-02, T-010-02 | 6/4, 10/6, 3 | Überschneidungen bei Rollen-, Restore- und PG-Prüfungen explizit aus den einzelnen Schätzungen herausrechnen. |
| DEPLOY-01-01/-02/-03, T-002-03, T-007-01 | 5/3/3, 2, 3 | Lokaler Harness bereits vorhanden; Linux-Lieferung verteilt. 8 GP Lieferrest für Paket/DB/Runbook ist nur zusammen bewertbar. Reale Fehlerdiagnose und Rollback nicht unterschätzen. |
| T-008-01/-02/-03/-04 | 4/2/3/3 | Mehrere reale Identitäten, Proxy, externer Dienst und sichere Negativproben sind aufwendig. Insbesondere -01 mit SEC-01–07/15 und INT-01/02 gegenüber historischen lokalen Testpaketen erneut kalibrieren. |
| T-010-01/-03/-04 | 2/4/2 | Koordinierter Systemrestore mit zwei Systemen, Rollen, Certs und Reconciliation ist ein komplexer Nachweis. Gewicht 4 erscheint eher knapp, wenn isolierte Infrastruktur erst bereitgestellt werden muss. |
| UI-M8-01–04 | 2/2/2/3 | 9 GP für vollständigen Originalvergleich, native Bedienung und Accessibility sind knapp, sofern alle Originalkriterien einschließlich Abweichungsentscheidung ernsthaft geprüft werden. Keine kosmetische Restarbeit. |
| PERF-01-01–04 | 2/3/4/3 | Angemessen bei vorhandenen Messwerkzeugen und begrenztem Optimierungsbedarf; eine große nachgewiesene Architekturkorrektur kann neue genehmigte Arbeit erfordern. Kein pauschales Umbauen. |

**Verfahren für die Freigabe der Gewichte:** dieselben Referenzgrößen über alle Leistungsarten benutzen (reiner Arbeitsaufwand einschließlich Setup, Diagnose, Auswertung und Dokumentation; keine Wartezeit), Status aus dem Schätzblatt ausblenden, Alt-/Restumfänge anhand des tatsächlich abgegrenzten Liefergegenstands schätzen, ähnliche Aufgaben gegeneinander prüfen, abweichende Größen schriftlich begründen. Insbesondere die großen Erhöhungen AP02-01/-02/-03, ADMIN-V1-02, T-011-01 sowie die niedrig gewichteten komplexen Zielabnahmen prüfen. Kein Zielprozent vorgeben. Einmalige Bestätigung vor Baseline, anschließend nur kontrollierte Scope-/Schätzkorrekturen mit Historie. Ich lege ausdrücklich keine Ersatzgewichte fest.

## 5. Konkrete Befunde und erforderliche Korrekturen

Schweregrade: **Hoch** = vor verbindlicher Baseline korrigieren; **Mittel** = vor oder mit Übernahme eindeutig klären; **Niedrig** = redaktionell/praktische Verbesserung. Dies sind Steuerungsbefunde, keine neuen nachgewiesenen Code-Schwachstellen.

### MP-R01 – Gewichtung nicht ausreichend unabhängig kalibriert (Hoch)

**Bezug:** §1, §3, alle Altzeilen; Zahlen und Beispiele in §4 dieses Gutachtens. **Befund:** asymmetrische Aufwertung, keine ticketbezogene Begründung der wichtigsten Abweichungen. Die Skala 1–10 allein reicht nicht aus. **Korrektur:** einmalige statusblinde Vergleichsschätzung der wesentlichen Pakete, Abgrenzung gemeinsamer Arbeit und dokumentierte Freigabe der Gewichte. Keine künstliche Senkung oder Erhöhung der Quote.

### MP-R02 – Design ist geplant und nicht bloß fakultativ (Hoch)

**Bezug:** UI-POLISH-02/-03, §1/3; alter Entwurf UI-POLISH-03; Abschlussplan AP08.1/.2/.7 und Widerspruchsklärung am Ende der Audit-Zuordnung (Zeile 267). **Befund:** der alte Abschlussplan bezeichnet UI-POLISH ausdrücklich als verbindlich geplant, wenn auch unter Designfreigabevorbehalt. Ein ausstehendes Design ist keine autorisierte Scope-Vertagung. BEDINGT entfernt 4 GP aus dem Pflichtnenner. Der Text „kein stiller Scopeverlust“ ist richtig, aber nicht hinreichend, um die Einstufung zu legitimieren. **Korrektur:** Pflichtumfang mit blockierter Umsetzung von einer erst noch zu genehmigenden Erweiterung unterscheiden; eine Verschiebung aus V1 explizit vom Projektverantwortlichen entscheiden lassen. Bis dahin beide Rechenvarianten nur als Vorschlag ausweisen. Keine eigenmächtige Designimplementierung.

### MP-R03 – Letztadmin-Recovery nicht durch Vertagung unbemerkt verlieren (Hoch)

**Bezug:** T-003-03/-04/-05/-06. **Befund:** ursprüngliche -03/-04 enthielten autorisierten Recoveryweg und praktische Recovery-Verifikation. Neue -04 prüft nur Erstanlage; -06 ist bedingt und bündelt Runbook, mögliche Implementierung und praktische Prüfung. Damit kann eine bloße Entscheidung einen vorherigen Recovery-Nachweis aus dem Pflichtumfang entfernen. **Korrektur:** festlegen, welcher bereits vorhandene sichere Notfallweg mindestens praktisch nachzuweisen ist. Nur zusätzliche Implementierung bei bestätigtem Bedarf konditionieren. E/L/T getrennt bewerten, sofern tatsächlich mehrere Leistungen entstehen. Nie erneuten Bootstrap durch Marker-Manipulation zulassen.

### MP-R04 – Fachliche Beschlüsse mit Folgearbeit nicht als Sackgasse modellieren (Hoch)

**Bezug:** AP03-06, T-013-01, T-011-06, D1-03/-04, UI-POLISH-02/-03. **Befund:** Dokumentart, Kundenlöschung und Q5 besitzen Entscheidungs-/Evaluationsaufgaben, aber keine durchgehend explizite Beziehung zu aus einer Zustimmung resultierender Umsetzung und Verifikation. D1-04 enthält sogar Produktions-Negativtest innerhalb E. T-013-01 erlaubt Vertagung zu Recht; eine positive Entscheidung darf nicht ohne Folgezeilen zu einer freigabefähigen Baseline führen. **Korrektur:** jede Entscheidung mit einem verbindlichen Ergebnis (ABLEHNEN, VERTAGEN, GENEHMIGEN) und bei GENEHMIGEN einer expliziten Folge-Scope-Änderung samt DoD und Testzuordnung erfassen. Nicht jedes optionale Thema braucht vorab geschätzte Umsetzungstickets. Freigabegate muss auch genehmigte, noch nicht in die führende Liste übernommene Arbeit sperren. Q5 ausdrücklich mit dokumentiertem Beschluss beenden, nicht nur mit einer Evaluation.

### MP-R05 – Release-/Git-DoD und historische Teilabschlüsse eindeutig vereinbaren (Hoch)

**Bezug:** §2/3/5.5, T-012-01/-02/-03/-04/-06, DEPLOY-01-02/-04, T-011-05; Original-DoD Z. 10–11, AP12.4–.6. **Befund:** neue -03 nimmt spätere Veröffentlichung und Freigabe ausdrücklich aus ihrer Voraussetzung aus; der offensichtliche Zirkelschluss ist damit beseitigt. Aber alte DoD verlangt Commit und regulären Push nach origin/main für einen Ticketabschluss. Gleichzeitig sollen neue Teilzeilen vor Veröffentlichung ERLEDIGT sein, und §5.5 erklärt die alte Git-DoD uneingeschränkt bindend. Kandidatenfreeze nennt Commit nur autorisiert, während -06 erst nach Schlussreview einen „Commit/Push“ zulässt. AP12.5 verlangt einen Build aus identifizierbarem Commit ohne uncommittete Quellen. Das ist ein praktischer Identitäts-/Abschlusskonflikt, kein nachgewiesener expliziter Graphzyklus. **Korrektur:** autorisiert festlegen, dass ERLEDIGT im Steuerungsplan abgegrenzte Leistung bedeutet, während Git-/Paketabschluss eine eigene verpflichtende Releaseleistung ist; alte DoD-Verweise entsprechend genehmigt präzisieren. Lokalen autorisierten Kandidatencommit und Manifest vor finalem Build/Tests/Installation fixieren; spätere Veröffentlichung exakt dieses Commits/Artefakts, kein neuer Commit ohne Nachweisinvalidierung. Installation des finalen Kandidaten ausdrücklich vor -03; -06 nicht als produktiven Rollout interpretieren. -04 erteilt die Produktivfreigabe, nicht umgekehrt. Bei verweigerter Git-Autorisierung bleibt das Gate offen.

### MP-R06 – Anforderungszuordnung zu grob für nachweislich verlustfreie Migration (Hoch)

**Bezug:** §5.4/5.5, D4-01, AP03-01/-06, UI-M8-04, UI-POLISH-03, ADMIN-V1-01, T-002-01, T-010-03. **Befund:** Gruppenmapping und Alt-ID-Erhalt sind gut, aber kein vollständiger Akzeptanzkriterien-Crosswalk. Konkrete Beispiele:

- Alter D4-01 nennt ausdrücklich Fragment-Link und Einmaligkeit der Einladung; neue D4-01 nennt nur „Nur Eingeladene“ und geschlossene Registrierung. D4-04/T-006-02 können Teile erfassen, technische Einladung ist aber nicht identisch mit MiniDocs-Kundeneinladung. Fragmenttransport und MiniDocs-Einmalverbrauch als konkrete DoD zuordnen.
- Alter AP03-01 nennt Zustand bei F5/Theme/Papierkorb-Auswahl. Neue -01/-06 decken Tab/F5/Such-/Papierkorb-/Themenzustand ab; Theme-Wechsel als Zustandswechsel fehlt explizit. UI-M8 prüft Themes, aber nicht zwingend ungespeicherte Eingaben beim Wechsel. Ergänzen bzw. autorisierte Abgrenzung dokumentieren.
- Alter UI-M8-04 enthält ausdrücklich UI-FIX-01-Leerzustände, Adminnavigation und Designabnahme; neue -04 enthält allgemeine Accessibility, nicht diese drei spezifischen Endabnahmekriterien. D4-04/UI-KONTO-03/UI-POLISH-02 helfen, ersetzen aber nicht automatisch die fachliche Abnahme einer implementierten Änderung. AP08.4/.5/.7 ausdrücklich zuordnen.
- AP08.2 verlangt auch Rahmen/Schatten, Menüs/Dialoge/Tooltips, Zustände, reduced motion und WCAG-AA; die neue Designzeile ist knapper. §5.5 bindet Alt-DoD, dennoch die Detailkriterien referenzieren statt nur generisch „konsistent“ zu schreiben.
- AP11.2/.3 fordert Objekt-ACLs, Besitzer und Default-ACLs aus Archiv unverändert, nur CONNECT ergänzen; -03 verweist auf ACL/History vor Korrektur. Das präzise Nichtreparatur-/Integritäts-/Isolationskriterium explizit an -03 binden. Keine zusätzlichen Punkte erforderlich.

**Korrektur:** vorhandene Alt-DoD/Anlagen nicht abschreiben; je betroffener Altanforderung genaue Primär-ID bzw. Unterkriterium mit Quellpfad und Abschnitt benennen. Alle 119 alten Kriterien und die AP-Unterpunkte durch einen einmaligen Delta-Crosswalk bestätigen. Fehlende Originalauditberichte als noch ungeprüfte Quelle kennzeichnen, nicht pauschal PASS. Die jetzige Gruppenmatrix bleibt nützlich.

### MP-R07 – Gemeinsame Nachweise und Arbeitsumfang noch nicht vollständig dedupliziert (Mittel)

**Bezug:** D2-02/T-002-02/T-010-02; D5-02/AP01-02/T-009-02; D7-02/D2-03/AP02-04; T-007-02/T-008-03; DEPLOY-01-03/T-010-04; AP01-04/UI-M8-04/D4-04/AP02-05; AP02-09/PERF-01-02/-04. **Befund:** zahlreiche ausdrückliche Nicht-Doppelzählungsregeln sind vorbildlich. Trotzdem referenzieren mehrere gewichtete Zeilen identische Testklassen oder gemeinsame Läufe. Ein Beleg kann mehrere unterschiedliche Anforderungen stützen; daraus folgt keine Doppelzählung, sofern nur unterscheidbare Arbeit gewichtet ist. Der Text beweist das derzeit nicht für jedes Paket. Besonders AP01-04 native DnD und UI-M8-04 native DnD, gemeinsame Restore-/Rollback-Ausführung sowie die Prüfungen der Pending-Zuordnung benötigen präzisere Grenzen. **Korrektur:** pro gemeinsamer Prüffamilie einen Primärverantwortlichen für Durchführung/Setup festlegen; andere Tickets referenzieren denselben Lauf und erhalten nur eigenständigen Aufwand für zusätzliche Fälle/Auswertung. Keine GP für bloßes Verlinken. Lokale historische Prüfung und neue reale Kandidatenprüfung dagegen sind eigenständige Leistungen.

### MP-R08 – Abhängigkeiten nicht vollständig operationalisiert (Mittel)

**Bezug:** §6, AP02-04/-05/-06/-07/-09, AP03-01–06, UI-KONTO-03, ADMIN-V1-04/-05, T-001-02, T-002-04, T-003-04, DEPLOY-01-03/-04, T-010-03/-04. **Befund:** natürliche Arbeitsreihenfolge ist sinnvoll, doch strukturierte Voraussetzungen fehlen. AP03-03/-04 nennen -01/-02, müssen auch Batchrest -05 berücksichtigen. AP02-Grenztests folgen -06/-07; historisch mögliche Teilprüfungen dürfen vorher erfolgen. T-001-02 ist blockiert, im Cockpit aber als nächster Schritt gemeinsam mit -01 angekündigt; die konkrete Freischaltung (DBA/lesender Zugang/Paketidentifikation) fehlt als eindeutiger Zustandsübergang. T-010-04 und DEPLOY-01-03 sollen gemeinsam ausgeführt werden, ohne sich gegenseitig als bereits abgeschlossen vorauszusetzen. **Korrektur:** pro noch nicht erledigter Zeile nur direkte harte Vorgänger-IDs bzw. externe Blocker kennzeichnen. AP03-06 → -01/-02/-05 → -03/-04; AP02-06 → -07 → relevante -04/-05/-09; UI-KONTO-03 nach bestätigtem Navigationsablauf; T-001-01 → -02 nach Zugriff, T-002-04 und T-003-03 → T-003-04. Gemeinsamen Lauf als Beleg, nicht als wechselseitige Abschlussabhängigkeit abbilden. Für endgültige Freigabe siehe R05. Der aktuelle Text enthält keinen sicher bestätigten formalen Zirkelschluss, aber mangels vollständiger Kantenliste ist Zyklusfreiheit nicht maschinell beweisbar.

### MP-R09 – Nichtbedarf, gemischte Leistungsarten und offene Fehlerbefunde (Mittel)

**Bezug:** UI-M6-04, AP02-07, PERF-01-03, T-003-03/-06, T-011-03, PERF-01-01/-04, T-010-01. **Befund:** die Trennung E/L/T/F/R ist deutlich besser. Einige Zeilen zählen jedoch Scopeabgleich als E, eventuell nicht nötige Implementierung als E, mögliche Codekorrektur als L oder T und fachlichen Beschluss innerhalb T/L. Eine Zeile mit 4 E-GP durch bloßen Nichtbedarf zu schließen kann die Entwicklungsquote erhöhen, obwohl keine Entwicklung stattgefunden hat. Das ist nur legitim, wenn der abgegrenzte und geschätzte Liefergegenstand tatsächlich die Engpassbehandlung einschließlich Untersuchung ist, nicht hypothetisches Coding. **Korrektur:** Pflicht-Entscheidung/Diagnose von noch unbestimmter bedingter Umsetzung unterscheiden. Für kleine kombinierte Leistungen primäre Leistungsart eindeutig festlegen; für erhebliche Folgearbeit nach Befund genehmigte Delta-Zeilen und Baseline-Historie verwenden. Keine doppelte Gutschrift der Untersuchung. Nichtbedarf mit Begründung, zuständigem Entscheider und Nachweis abschließen; verpflichtende Leistungsziele nicht durch bloße Risikoakzeptanz als PASS umetikettieren.

### MP-R10 – Nachweisbindung und Aktualität für tägliche Nutzung präzisieren (Mittel)

**Bezug:** §3, §4, T-012-02/-03/-04/-06, AP02-03. **Befund:** gute Vorgaben für Hash, Umgebung, Befehl, Exitcode und Prüfer. Die meisten erledigten Zeilen verweisen noch auf Dokument-/Testfamilien statt genaue Abschnitts-/Run-IDs. Historischer Nachweis ist nicht automatisch für den späteren Kandidaten gültig. AP02-03 grenzt den Timeout und nicht erneut ausgeführten Backend-Lauf ehrlich ab; das darf nicht später als aktuelle Full-Suite interpretiert werden. **Korrektur:** Evidence-ID mit geprüftem Scope, Quell-/Paket-/Zielidentität, Datum, Ergebnis und Referenz, optional Rohartefakt-Hash. Bei Kandidatenänderung anhand betroffener Kriterien invalidieren, nicht pauschal alles erneut öffnen. Historische Leistung und aktuelle Gültigkeit getrennt erfassen. Fehlendes Laufprotokoll als Grenze markieren, nicht nachträglich erfinden. Genaue Nachweiszuordnung insbesondere für 59 historische Abschlüsse bei Baseline-Übernahme nachziehen, soweit nötig.

### MP-R11 – Datenmodell und Parser benötigen fail-closed Validierung (Mittel)

**Bezug:** §3/4, §5.3–5.5. **Befund:** Tabellen besitzen stabile Kernfelder, aber Referenzen, Blocker, Kriterien und Zuständigkeit sind unstrukturiert. Markdown-Parsing ohne Bereichs-/Spaltengrenzen könnte Tabellenanhänge irrtümlich als Tickets zählen oder fehlerhafte Zeilen übergehen. Keine Darstellung allein darf die Freigabe autorisieren. **Korrektur:** einfacher deterministischer Parser ausschließlich für führende Tickettabellen; feste Header, keine unescaped Pipes in Freitext, strikte Enum-/ID-/GP-/Scope-/Statusprüfung, Duplikate oder unbekannte Zeilen → STOP, Referenzen auf existierende IDs, DAG-Prüfung, gültige Evidence für ERLEDIGT. Cockpit und Gruppenwerte generiert, keine manuelle Nachpflege. Ein atomarer Statuswechsel mit erwartetem Dateihash und Altstatus verhindert veraltete KI-Aufträge. Erst nach praktischer Bewährung in eine Projektdatenbank übernehmen (siehe §7).

### MP-R12 – Falsche historische Vergleichszahl (Niedrig)

**Bezug:** §1 Satz „Die alten 187/235 Punkte wurden nicht mechanisch übernommen.“ **Befund:** der alte konsolidierte 119-Zeilen-Entwurf enthält 127/235 erledigte GP. 187 war die Gesamt-GP-Zahl des früheren technischen Teilumfangs, nicht die erledigte GP-Zahl. **Korrektur:** falls der frühere Gesamtfortschritt gemeint ist, „127/235“ schreiben. Falls der Teilumfang gemeint ist, ausdrücklich 187 von insgesamt 235 Gesamt-GP benennen. Kein Einfluss auf neue Rechnung.

## 6. Freigabelogik und praktische Arbeitsreihenfolge

### 6.1 Positive Bewertung

Die Trennung von lokaler Demo, isoliertem Testkandidaten und Produktivfreigabe ist richtig. Die Vorführung am 07.12.2026 darf keinen Sicherheitsnachweis ersetzen. T-001 zuerst lesend, insbesondere bei unbekanntem Bootstrap-Ausgang, ist der fachlich richtige nächste Serverauftrag. AP02-Fachentscheidung kann unabhängig parallel vorbereitet werden. Keine zweite Installationspipeline. Historische lokale Tests nicht als Linux-/Echtdienstbeleg interpretieren.

### 6.2 Logikprüfung

| Modellfall | Erwartetes Ergebnis |
|---|---|
| Aktueller Stand 276/424 | GESPERRT |
| Nur noch T-012-04 offen, sonst alle Pflichtzeilen erledigt | 423/424 = 99,8 %, trotzdem GESPERRT |
| Nur noch P0-Ticket T-008-01 und T-012-04 offen | 419/424 = 98,8 %, GESPERRT |
| Pflichtarbeit vollständig, T-012-04 fälschlich als erledigt ohne autorisierte Freigabe | GESPERRT, ungültige Evidenz |
| 100 %, aber anderer Zielpakethash | GESPERRT, betroffene Nachweise erneut prüfen |
| Bedingte Erweiterung genehmigt, aber noch nicht im Pflichtumfang übernommen | GESPERRT bis Scope-Konsolidierung |
| Bedingte Erweiterung ausdrücklich und zulässig vertagt, übrige Gates gültig | Kein zusätzlicher Blocker aus dieser Erweiterung |
| Demo ausdrücklich genehmigt, Produktivgates offen | Nur genehmigte isolierte Demo erlaubt |

Die Beispiele sind mathematische bzw. logische Prüffälle, keine tatsächlich ausgeführten Releasevorgänge. Das Modell muss den Gatezustand jederzeit aus aktueller Baseline, Pflichtstatus, gültigen Nachweisen, offenen Scopeentscheidungen und autorisierter Freigabe ermitteln. Bei fehlenden Informationen kein optimistisches PASS. T-012-04 ist das einzige abschließende Produktiv-Go; seine eigenen Voraussetzungen schließen genau diese Zeile aus. T-012-03 schließt sich selbst und -06/-04 aus, wartet aber auf alle davor erforderlichen Leistungsnachweise. T-012-06 publiziert den geprüften identischen Kandidaten. Der Prozentwert ist eine abgeleitete Kennzahl, kein Gate-Eingang.

### 6.3 Praktische Reihenfolge (Validierung, kein neuer Masterplan)

1. Lesende Identifikation und DB-/Bootstrap-Klärung T-001, externe Blocker explizit erfassen. Keine Rechteerweiterung oder Wiederholung bei unbekanntem Commit.
2. Reproduzierbares isoliertes Installations-/Upgradepaket, DB- und Betriebs-/Key-Gates. T-006-Vertragsidentität unabhängig erheben, sobald Betreiberzugang vorliegt.
3. Unabhängige fachliche Entscheidungen, funktionale Deltaarbeit, gezielte Prüfungen und Bedienabnahmen. AP02/AP03 und UI-Arbeit nur im bestätigten Restumfang; Befundkorrektur statt Neubau.
4. Reale Integrations-, Wiederanlauf-, Restore- und Ressourcenproben unter genehmigten Bedingungen. Gemeinsame Testdurchgänge koordinieren. Fehlerbehebung und daraus betroffene Nachweise verfolgen.
5. Autorisiert unverwechselbaren finalen Quellstand fixieren, finales Paket bauen, Regression ausführen und genau den Kandidaten auf autorisiertem Ziel installieren/prüfen; gültige unveränderte Nachweise wiederverwenden. Schlussreview, Veröffentlichung desselben Kandidaten, ausdrückliche Freigabe. Details der Git-DoD gemäß R05 vorab klären.

## 7. Alltagstauglichkeit für ChatGPT, Codex und Chat ABC

**Urteil: gut als Arbeitsgrundlage, nach kleinen strukturellen Ergänzungen sehr gut automatisierbar.** Der Masterplan ist lesbar, Ticket-IDs stabil und Aufträge nach zusammengehörigem Leistungsumfang bündelbar. Kein Zwang, 131 einzelne Codex-Aufträge zu erzeugen. Das spart Kontext, Prüfaufwand und unnötige Schleifen. Ein neuer Chat braucht nur relevante Ticketgruppe, aktuelle Dateien, DoD und Nachweise statt vollständigem Repository bei jeder Aufgabe.

Empfohlener minimaler Ablauf (keine neue Implementierungsaufgabe): ChatGPT formuliert begrenzten TAK mit IDs und Kriterien → Codex bearbeitet autorisierten Scope und liefert Nachweise → ChatGPT prüft Delta und vorgeschlagene Statuswechsel → Chat ABC validiert Hash/Altstatus/Scope und übernimmt autorisierte Änderung → Cockpit, Gruppen und Freigabestatus deterministisch berechnen. Fachabnahmen, Scopebeschlüsse, Git-Publikation und Produktiv-Go bleiben bei berechtigten Personen. Kein grüner Testlauf schließt automatisch alle zugehörigen F-/R-Zeilen.

Für eine spätere Datenbank genügt zunächst ein kleines relationales Modell:

| Objekt | Wesentliche Felder |
|---|---|
| Projekt/Baseline | Projekt-ID, Baseline-ID, Vorgänger, Genehmigung, Quellhash, Gültigkeit |
| Ticketrevision | Ticket-ID, Gruppe, Typ, GP, Priorität, Scope, Status, DoD, Quelle, Revision |
| Abhängigkeit | Vorgänger-ID, Nachfolger-ID, Art (hart/extern bzw. gemeinsame Durchführung getrennt) |
| Anforderung | Quellen-ID, Abschnitt/Kriterium, Primär-Ticket-ID; weitere referenzierende IDs |
| Evidence | Evidence-ID, Kandidat-/Zielidentität, Datum, Prüfer, Methode, Ergebnis, Artefaktreferenz |
| TicketEvidence | Ticket-ID, Evidence-ID, abgedecktes Kriterium, Gültigkeit; gemeinsame Läufe nur einmal speichern |
| Entscheidung | Ticket-ID, Beschluss, Genehmiger, Datum, Begründung, ggf. Folge-Scope |
| Statusereignis | Ticket-ID, Alt-/Neustatus, Alt-/Neurevision, Autor, Evidence-ID, Zeit, erwarteter Hash |
| Release | Kandidatenidentität, Artefakthash, Ziel, Gateergebnis, Freigabeautorisation |

Unique-Schlüssel für Ticket-ID pro Baseline, positive ganzzahlige GP, gültige Typ-/Status-/Scope-Werte, Fremdschlüssel, transaktionale Revision und unveränderliche Historie. Gesamtfortschritt immer aus derselben führenden Datenquelle abfragen; nicht zusätzlich dauerhaft als manuelle Prozentwerte pflegen. Bei späterem Import entweder Markdown oder Datenbank als führend festlegen, nie beide gleichzeitig als unabhängig beschreibbare Statuslisten. Dieses Modell ist eine Empfehlung für die spätere Übernahme, keine neue Baseline und kein zusätzliches MiniDocs-Ticket.

## 8. Reproduktionscode für die Kontrollrechnung

Python 3, Standardbibliothek; beide Originaldateien im Arbeitsverzeichnis. Dieser kompakte Kontrollparser ist bewusst auf die vorliegenden Tabellen zugeschnitten und kein freigegebener allgemeiner Markdown-Parser. Er prüft Ticketspalten, IDs, 34 Gruppenwerte und sämtliche Kernsummen. In einer späteren produktiven Implementierung zusätzlich den Abschnitt strikt begrenzen und alle unbekannten Zeilen/Spalten fail-closed behandeln (R11).

```python
from pathlib import Path
from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP
import re

old_file = Path('SOL-2-FORTSCHRITTSVERWALTUNG-KORRIGIERT.md')
new_file = Path('MASTERPLAN(2).md')  # ggf. Originalname MASTERPLAN.md
pattern = re.compile(r'^\| [A-Z][A-Z0-9-]*-\d\d \| [ELTFR] \| \d+ \| P[012] \|')

def read(path, old=False):
    rows, declared = {}, {}
    group = None
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        if line.startswith('#### '):
            group = line.split()[1]
        m = re.search(r'Pflichtleistung: (\d+)/(\d+) GP \(([\d,]+) %\)', line)
        if m:
            declared[group] = m.groups()
        if not pattern.match(line):
            continue
        c = [x.strip() for x in line.strip('|').split('|')]
        ticket, typ, gp, priority = c[:4]
        scope, status = ('PFLICHT', c[4]) if old else c[4:6]
        assert ticket not in rows and int(gp) > 0
        assert scope in ('PFLICHT', 'BEDINGT')
        assert status in ('OFFEN', 'IN_ARBEIT', 'BLOCKIERT', 'ERLEDIGT')
        rows[ticket] = (typ, int(gp), priority, scope, status, group)
    return rows, declared

def calc(rows):
    rows = list(rows)
    return (len(rows), sum(r[1] for r in rows if r[4] == 'ERLEDIGT'),
            sum(r[1] for r in rows))

def quote(a, b):
    return (Decimal(100) * a / b).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)

old, _ = read(old_file, True)
new, declared = read(new_file)
assert len(old) == 119 and len(new) == 131
assert not old.keys() - new.keys()
assert len(new.keys() - old.keys()) == 12
assert calc(old.values()) == (119, 127, 235)
assert calc(new.values()) == (131, 276, 432)
mandatory = [r for r in new.values() if r[3] == 'PFLICHT']
assert calc(mandatory) == (128, 276, 424)
assert calc(r for r in new.values() if r[3] == 'BEDINGT') == (3, 0, 8)
assert Counter(r[4] for r in mandatory) == Counter(ERLEDIGT=60, OFFEN=50, BLOCKIERT=18)
expected = {'E': (37,179,207), 'L': (7,5,19), 'T': (51,78,151),
            'F': (26,13,37), 'R': (7,1,10)}
for typ, value in expected.items():
    actual = calc(r for r in mandatory if r[0] == typ)
    assert actual == value
    print(typ, actual, quote(actual[1], actual[2]))
assert len(declared) == 34
for group, (done, total, pct) in declared.items():
    _, a, b = calc(r for r in mandatory if r[5] == group)
    assert (a, b) == (int(done), int(total))
    assert quote(a, b) == Decimal(pct.replace(',', '.'))
for status in ('ERLEDIGT', 'OFFEN', 'BLOCKIERT'):
    ids = [k for k in old if old[k][4] == status]
    print(status, len(ids), sum(old[k][1] for k in ids), sum(new[k][1] for k in ids))
print('Added:', sorted(new.keys() - old.keys()))
print('Status changes:', [(k, old[k][4], new[k][4]) for k in old if old[k][4] != new[k][4]])
print('PASS: ID migration, core totals and group arithmetic')
```

## 9. Abschließende Selbstkontrolle und Prüfgrenzen

- **Mathematik:** Zeilenweise Einlesung und Gruppensummenprüfung, unabhängige Summen über Typen/Status und über Schnittmenge plus neue IDs; kein Widerspruch. Rundung erst am Ende. Alle 34 Gruppen stimmen.
- **Migration:** Mengenvergleich der IDs bestätigt 119+12; manuelle Prüfung der wesentlichen Splits, Status- und Typänderungen bestätigt Struktur. Vollständiger semantischer Einzelabgleich aller Originalauditbefunde bleibt wegen fehlender Originalquellen und des nicht separat verfügbaren Codex-Berichts begrenzt. Konkrete Abweichungen sind oben dokumentiert.
- **Logik:** Release-Selbstbezug grundsätzlich vermieden; Git-/Kandidatenidentität und noch fehlende explizite Vorgängerkanten bleiben Korrekturpunkte. Gedankliche Prüfung von Negativfällen bei 99,8 % und 100 % ohne gültige Freigabe bestätigt die notwendige unabhängige Sperre.
- **Praktikabilität:** keine weitere parallele Ticketliste, keine neue Infrastruktur nötig; eine kleine strukturierte Erweiterung der bestehenden Tabelle genügt. Die Datenbank ist späterer Migrationspfad, nicht Voraussetzung.
- **Prüfgrenzen:** keine Quellcode-Neuanalyse, keine Testausführung von MiniDocs, kein Git-Remote, kein Zugriff auf Taraks Server. Historische Tests, Codex-Befunde und persönliche Bedienabnahmen werden nicht erneut als unabhängig ausgeführt ausgegeben. Keine vollständige unabhängige Aussage über den aktuellen Laufzeitstand oder sämtliche Rohbelege. Keine neue Baseline oder neue Gewichte festgelegt.

## 10. Schlussurteil

**PASS MIT KORREKTUREN.** Die neue Struktur ist im Grundsatz fachlich tragfähig und mathematisch fehlerfrei. Sie ist erheblich geeigneter für die tägliche Arbeit als die frühere grobe Gewichtung. Bereits nachgewiesene Entwicklungsleistungen werden wesentlich besser sichtbar; dies ist ausdrücklich positiv. Die neue Quote darf aber erst nach statusunabhängiger Kalibrierung, autorisierter Scope-Klärung, eindeutiger Git-/Release-Logik und dem gezielten Anforderungs-/Nachweisabgleich als verbindlich gelten.

Kein weiterer Masterplan-Entwurf notwendig. Die Befunde MP-R01 bis MP-R06 sind vor verbindlicher Übernahme zu korrigieren, MP-R07 bis MP-R11 bei der Operationalisierung verbindlich zu klären, MP-R12 redaktionell zu berichtigen. Dazu genügt ein begrenzter Delta-Auftrag am vorhandenen Dokument; kein erneuter Gesamtaudit des Codes.

**Bestätigt:** 131 eindeutige Teilaufgaben, alle 119 Alt-IDs erhalten; 276/424 GP = 65,1 % vorläufig; Softwareentwicklung 179/207 GP = 86,5 % vorläufig; Produktivfreigabe GESPERRT. Diese Aussagen bestätigen die aktuelle Dokumentrechnung, nicht die Freigabe der Gewichtung oder der Anwendung.
