# D3-INTEGRATION · Reale Prüfung des bestehenden Kontos

**Betreiberbestätigung vom 30.11.2026:** Der Projektverantwortliche bestätigt VIA.Docs V1.2, Branch `v1.2-s3-storage`, Commit `ac991d9b58c4abd71b40a29e536a40e46f086af3` und die durch Tarak erfolgte Übernahme auf VIA.Server. Die Einladungsmigration sei angewandt; PageCount- und PNG-Vorschau-Korrekturen seien noch nicht veröffentlicht. Diese mögliche Diskrepanz zum Quellcommit ist vor dem nächsten Deployment anhand des tatsächlichen Git- und Build-Stands zu klären. Eine unabhängige technische Serververifikation liegt nicht vor. Für spätere reale Tests stehen `Claus_Demo` und `minidocs`, nicht `Klaus-Uwe-Demo`, zur Verfügung. Production-S3 bleibt laut Betreiber deaktiviert.

**Löschvertrag aus der gemeldeten Quellcodeanalyse:** 204 bestätigt die fachliche Löschung nach Datenbankcommit, nicht zwingend die nachgelagerte physische Providerbereinigung. 404 unterscheidet nicht zwischen fehlender und fremder Ressource; ungewisse Resultate rechtfertigen keinen automatischen DELETE-Retry. Die MiniDocs-Typen `LogicalDeletionConfirmed`, `NotVisibleOrMissing` und `UnknownOutcome` bilden diese Unterscheidung ab. Der reale Nachweis und gegebenenfalls ein gesonderter Storage-Nachweis bleiben offen. D3-INTEGRATION und D5 bleiben PARTIAL.

Stand 28.11.2026. MiniDocs-Checkpoint `88950d7e3722dc418884bc5a662b489bf7f17051` auf `fix/d4-d-fix2`. Freigegebenes Ziel `https://87.106.59.178:13052`, Konto `minidocs`, Application-ID `a2ecab6b-581c-4d4c-86b8-e377543a413e`. Der isolierte Runner benutzte die produktive D3-Clientregistrierung mit üblicher TLS-Prüfung und einer auf das Testkonto begrenzten Credential-Quelle. Der D4-Produktivprovider wurde unverändert belassen.

## Reale Ergebnisse

Es wurde genau ein synthetisches PDF mit einer Seite und 440 Bytes hochgeladen. SHA-256 der Quelldatei `6E4473A24CBF8D32C1955A1A25470C1BCFF02AD7CD984FDB43E2244E7812FF04`. Die vom Upload erhaltene Datei-ID war `e9e11965-af80-4a4c-84b4-d84b2a5dfd89`.

| Prüfung | Ergebnis |
| --- | --- |
| TLS und gebundener Login | Erfolgreich. Erwartete Application-ID und normalisierter Anwendungsname bestätigt. |
| PDF-Upload | Erfolgreich. Kandidaten-ID und übertragene Länge bestätigt. |
| Einzelmetadaten | ID, eindeutiger Testname, Größe und SHA-256 stimmen überein. PageCount separat unten. |
| Dokumentenliste | Eigener Testeintrag gefunden, Name, Größe und SHA-256 stimmen überein. PageCount separat unten. |
| Vollständiger Download | PDF-Medientyp und Bytegleichheit mit der gehashten Quelldatei bestätigt. |
| HEAD und Validator | Richtige Länge und kein Body. Bedingter GET ergab den typisierten 304-Erfolg. |
| Range | Geschlossener, offener und Suffix-Range ergaben 206 mit exakt erwarteten Bytes und Content-Range. Range ab EOF ergab 416 mit korrekter Gesamtlänge. |
| Vorschau | Der unveränderte Client lieferte den typisierten SVG-Fallback. Ein gerendertes PNG wurde in diesem Lauf nicht beobachtet. |
| Löschung | Logische Löschung des anhand von ID, Name, Größe und Hash zugeordneten Testdokuments bestätigt. Anschließender Metadatenabruf meldete Nicht-Sichtbarkeit. |

## PageCount-Abweichung

Erwartet war `1` für das synthetische PDF. Beobachtet wurde `null` in Einzelmetadaten und Dokumentenliste. Das Feld ist im D3-Vertrag nullable. Der Testbefund belegt die fehlende Seitenzahl in diesem Lauf. Eine Zuordnung zu einem bestimmten Server-Commit, Renderzustand oder Deployment-Fehler ist ohne Servernachweis offen. Die öffentliche Upload-Kandidatenstruktur enthält keine Seitenzahl und liefert dafür keinen separaten Nachweis. Es wurde kein clientseitiger Workaround eingesetzt.

Der reale Runner endete mit Exitcode 1 wegen PageCount und des fehlenden PNG-Nachweises. Es gab keinen wiederholten Upload oder DELETE. Die Löschung betraf ausschließlich die erzeugte Testdatei. Der Runner gab keine Secrets oder JWTs aus.

## Abnahmegrenze

Die Einzelkonto-Prüfung bestätigt den produktiven Client gegen den realen Zielhost für die dokumentierten Operationen. PNG-Nachweis, unabhängige technische Bestätigung von Build und Migration, technische Neuregistrierung, mandantenübergreifende Prüfung und gesonderte Grenztests bei 25 MiB bleiben außerhalb des bestätigten Umfangs. D3-INTEGRATION bleibt für diese verbleibenden Nachweise offen.

## Lokale Regression nach dem Integrationslauf

| Prüfung | Ergebnis | Exitcode |
| --- | --- | --- |
| Backend Debug und Release mit isoliertem PostgreSQL | Je 438 bestanden, keine Skips | je 0 |
| Frontend-Gesamtcheck | 266 Vitest-Tests und Produktionsbuild bestanden | 0 |
| Reguläres Playwright-Gate | 8 bestanden, einschließlich aller drei visuellen Vergleiche | 0 |

Die ersten Backend-Anläufe meldeten Exitcode 1, weil die lokale Docker-Engine nicht lief. Die vollständigen Wiederholungen nach dem Start der Engine waren erfolgreich. Der Produktivclient, das Frontend und die Referenzbilder sind unverändert.
