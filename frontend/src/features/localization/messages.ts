import type { Language } from './language';

/** UI resources only: never translate filenames, user text, IDs or protocol values. */
export const messages = {
  'admin.active': {
    de: 'Aktiv',
    en: 'Active',
  },
  'admin.adminAccount': {
    de: 'Administrationskonto',
    en: 'Administrator account',
  },
  'admin.chooseUser': {
    de: 'Benutzer auswählen',
    en: 'Select user',
  },
  'admin.closeTechnical': {
    de: 'Technische Optionen schließen',
    en: 'Close technical options',
  },
  'admin.confirmProcessing': {
    de: 'Verarbeitung bestätigen',
    en: 'Confirm processing',
  },
  'admin.confirmTechnical': {
    de: 'Ich bestätige die Übergabe oder den Austausch der technischen Einladung.',
    en: 'I confirm the submission or replacement of the technical invitation.',
  },
  'admin.confirmVerification': {
    de: 'Überprüfung bestätigen',
    en: 'Confirm verification',
  },
  'admin.copyFailed': {
    de: 'Kopieren nicht möglich. Bitte den vollständigen Text markieren und kopieren.',
    en: 'Copying failed. Select and copy the full text manually.',
  },
  'admin.copyLink': {
    de: 'Einladungslink kopieren',
    en: 'Copy invitation link',
  },
  'admin.copyToken': {
    de: 'Token kopieren',
    en: 'Copy token',
  },
  'admin.createInvitation': {
    de: 'Einladung erstellen',
    en: 'Create invitation',
  },
  'admin.disable': {
    de: 'Deaktivieren',
    en: 'Disable',
  },
  'admin.disabled': {
    de: 'Deaktiviert',
    en: 'Disabled',
  },
  'admin.discardInput': {
    de: 'Eingabe verwerfen',
    en: 'Discard input',
  },
  'admin.enable': {
    de: 'Freigeben',
    en: 'Enable',
  },
  'admin.exceptionHint': {
    de: 'Nur für kontrollierte Ausnahmefälle, nicht für die normale Kundeneinrichtung.',
    en: 'For controlled exceptional cases only, not for normal customer setup.',
  },
  'admin.expired': {
    de: 'Abgelaufen',
    en: 'Expired',
  },
  'admin.invalidTechnical': {
    de: 'Die technische Einladung ist unvollständig oder ungültig.',
    en: 'The technical invitation is incomplete or invalid.',
  },
  'admin.invitations': {
    de: 'Einladungen',
    en: 'Invitations',
  },
  'admin.inviteHint': {
    de: 'Einladungslink an den Kunden senden. Nach seiner Registrierung wird der Speicher automatisch eingerichtet.',
    en: 'Send the invitation link to the customer. Storage is set up automatically after registration.',
  },
  'admin.lastAdmin': {
    de: 'Das letzte aktive Administratorkonto kann nicht deaktiviert werden.',
    en: 'The last active administrator account cannot be disabled.',
  },
  'admin.linkCopied': {
    de: 'Einladungslink kopiert.',
    en: 'Invitation link copied.',
  },
  'admin.linkCopyFailed': {
    de: 'Einladungslink konnte nicht kopiert werden. Versuche es erneut.',
    en: 'Could not copy the invitation link. Try again.',
  },
  'admin.moreInvitations': {
    de: 'Weitere Einladungen',
    en: 'More invitations',
  },
  'admin.moreProvisioning': {
    de: 'Weitere Bereitstellungen',
    en: 'More provisioning records',
  },
  'admin.moreUsers': {
    de: 'Weitere Benutzer',
    en: 'More users',
  },
  'admin.noInvitations': {
    de: 'Keine Einladungen in dieser Ansicht.',
    en: 'No invitations in this view.',
  },
  'admin.noProvisioning': {
    de: 'Keine Bereitstellungen vorhanden.',
    en: 'No provisioning records available.',
  },
  'admin.noUsers': {
    de: 'Keine Benutzer vorhanden.',
    en: 'No users available.',
  },
  'admin.oneTimeToken': {
    de: 'Einmaliges Einladungstoken',
    en: 'One-time invitation token',
  },
  'admin.pleaseChoose': {
    de: 'Bitte auswählen',
    en: 'Please select',
  },
  'admin.processingAccepted': {
    de: 'Die Verarbeitung wurde angenommen. Der Abschluss steht noch aus.',
    en: 'Processing was accepted. Completion is still pending.',
  },
  'admin.provisioning': {
    de: 'Speichereinrichtung',
    en: 'Storage setup',
  },
  'admin.provisioningHint': {
    de: 'Neue Kunden werden automatisch eingerichtet. Der Status wird regelmäßig aktualisiert.',
    en: 'New customers are set up automatically. The status is refreshed regularly.',
  },
  'admin.redeemed': {
    de: 'Eingelöst',
    en: 'Redeemed',
  },
  'admin.refreshStatus': {
    de: 'Status aktualisieren',
    en: 'Refresh status',
  },
  'admin.refreshUsers': {
    de: 'Benutzerliste aktualisieren',
    en: 'Refresh user list',
  },
  'admin.revoke': {
    de: 'Widerrufen',
    en: 'Revoke',
  },
  'admin.revoked': {
    de: 'Widerrufen',
    en: 'Revoked',
  },
  'admin.sections': {
    de: 'Administrationsbereiche',
    en: 'Administration sections',
  },
  'admin.showHistory': {
    de: 'Auch erledigte und abgelaufene Einladungen anzeigen',
    en: 'Also show completed and expired invitations',
  },
  'admin.stateActive': {
    de: 'Technisch aktiv',
    en: 'Technically active',
  },
  'admin.stateCancelled': {
    de: 'Abgebrochen',
    en: 'Cancelled',
  },
  'admin.statePending': {
    de: 'Einrichtung ausstehend',
    en: 'Setup pending',
  },
  'admin.stateReady': {
    de: 'Bereit zur Verarbeitung',
    en: 'Ready for processing',
  },
  'admin.stateRecovery': {
    de: 'Überprüfung erforderlich',
    en: 'Verification required',
  },
  'admin.stateRegistering': {
    de: 'Registrierung läuft',
    en: 'Registration in progress',
  },
  'admin.submitInvitation': {
    de: 'Einladung hinterlegen',
    en: 'Submit invitation',
  },
  'admin.technicalHint': {
    de: 'Die Einladung benötigt genau 64 Hexadezimalzeichen.',
    en: 'The invitation must contain exactly 64 hexadecimal characters.',
  },
  'admin.technicalInvitation': {
    de: 'Technische Einladung',
    en: 'Technical invitation',
  },
  'admin.technicalOptions': {
    de: 'Technische Optionen (Notfall)',
    en: 'Technical options (emergency)',
  },
  'admin.tokenCopied': {
    de: 'Token kopiert.',
    en: 'Token copied.',
  },
  'admin.tokenHint': {
    de: 'Wird nur jetzt angezeigt. Kopiere es und bewahre es sicher auf.',
    en: 'Shown only now. Copy it and keep it secure.',
  },
  'admin.userAccount': {
    de: 'Benutzerkonto',
    en: 'User account',
  },
  'admin.users': {
    de: 'Benutzer',
    en: 'Users',
  },
  'admin.validUntil': {
    de: 'Gültig bis',
    en: 'Valid until',
  },
  'api.conflict': {
    de: 'Der Zustand hat sich geändert oder der Vorgang muss geprüft werden.',
    en: 'The state has changed or the operation needs to be checked.',
  },
  'api.connection': {
    de: 'Die Verbindung ist fehlgeschlagen. Bitte prüfe den Status, bevor du erneut speicherst.',
    en: 'The connection failed. Check the status before saving again.',
  },
  'api.failure': {
    de: 'Die Anfrage konnte nicht verarbeitet werden.',
    en: 'The request could not be processed.',
  },
  'api.forbidden': {
    de: 'Die Berechtigung oder der Sicherheitstoken ist nicht mehr gültig.',
    en: 'The permission or security token is no longer valid.',
  },
  'api.inviteExpired': {
    de: 'Die Einladung ist nicht mehr gültig.',
    en: 'The invitation is no longer valid.',
  },
  'api.locked': {
    de: 'Das Konto ist vorübergehend gesperrt.',
    en: 'The account is temporarily locked.',
  },
  'api.precondition': {
    de: 'Der Eintrag wurde zwischenzeitlich geändert. Bitte lade die Liste erneut.',
    en: 'The item has been changed in the meantime. Reload the list.',
  },
  'api.rateLimit': {
    de: 'Zu viele Anfragen. Bitte versuche es später erneut.',
    en: 'Too many requests. Try again later.',
  },
  'api.unauthorized': {
    de: 'Die Anmeldung ist ungültig oder die Sitzung abgelaufen.',
    en: 'The sign-in is invalid or the session has expired.',
  },
  'api.unavailable': {
    de: 'Der Dienst ist nicht verfügbar. Das Ergebnis kann unklar sein.',
    en: 'The service is unavailable. The outcome may be uncertain.',
  },
  'api.versionMissing': {
    de: 'Die Versionsangabe fehlt. Bitte lade die Liste erneut.',
    en: 'The version is missing. Reload the list.',
  },
  'auth.adminOnly': {
    de: 'Dieses Administrationskonto hat keinen privaten Workspace.',
    en: 'This administrator account has no private workspace.',
  },
  'auth.alreadySignedIn': {
    de: 'Du bist bereits angemeldet. Melde dich ab und öffne den Einladungslink erneut, um ein neues Konto zu erstellen.',
    en: 'You are already signed in. Sign out and open the invitation link again to create a new account.',
  },
  'auth.backToLogin': {
    de: 'Zur Anmeldung',
    en: 'Back to sign-in',
  },
  'auth.backendUnavailable': {
    de: 'Die Verbindung zum MiniDocs-Backend ist fehlgeschlagen. Prüfe, ob MiniDocs gestartet ist, bevor du es erneut versuchst.',
    en: 'The connection to the MiniDocs backend failed. Check whether MiniDocs is running before trying again.',
  },
  'auth.documentOverview': {
    de: 'Dokumentübersicht',
    en: 'Document overview',
  },
  'auth.invalidInvite': {
    de: 'Der Einladungslink ist ungültig. Du kannst einen Einladungsschlüssel manuell eingeben.',
    en: 'The invitation link is invalid. You can enter an invitation token manually.',
  },
  'auth.inviteHint': {
    de: 'Das Einladungstoken besteht aus 43 Zeichen. Bitte vollständig einfügen.',
    en: 'The invitation token has 43 characters. Enter it in full.',
  },
  'auth.inviteToken': {
    de: 'Einladungstoken',
    en: 'Invitation token',
  },
  'auth.loginIntro': {
    de: 'Dein Zugang zum digitalen Dokumentenarchiv.',
    en: 'Your gateway to the digital document archive.',
  },
  'auth.logoutChecking': {
    de: 'Abmeldung wird geprüft',
    en: 'Checking sign-out',
  },
  'auth.logoutUnconfirmed': {
    de: 'Die serverseitige Abmeldung wurde noch nicht bestätigt.',
    en: 'Server-side sign-out has not yet been confirmed.',
  },
  'auth.passwordHint': {
    de: '12 bis 128 Zeichen. Kein häufig verwendetes Passwort und nicht der Benutzername.',
    en: '12 to 128 characters. Do not use a commonly used password or your username.',
  },
  'auth.register': {
    de: 'Registrieren',
    en: 'Register',
  },
  'auth.registerWithInvite': {
    de: 'Mit Einladung registrieren',
    en: 'Register with an invitation',
  },
  'auth.registered': {
    de: 'Registrierung abgeschlossen. Bitte melde dich an. Dein Speicher wird automatisch eingerichtet.',
    en: 'Registration complete. Please sign in. Your storage will be set up automatically.',
  },
  'auth.registrationIntro': {
    de: 'Erstelle deinen persönlichen Zugang zu MiniDocs.',
    en: 'Create your personal MiniDocs account.',
  },
  'auth.registrationRejected': {
    de: 'Die Registrierung wurde abgelehnt. Prüfe das vollständige Einladungstoken, den Benutzernamen und die Passwortregeln.',
    en: 'Registration was rejected. Check the complete invitation token, the username and the password requirements.',
  },
  'auth.sessionChecking': {
    de: 'Sitzung wird geprüft …',
    en: 'Checking session …',
  },
  'auth.signInAgain': {
    de: 'Erneut anmelden',
    en: 'Sign in again',
  },
  'auth.statusUnavailable': {
    de: 'Der Einrichtungsstatus ist momentan nicht erreichbar. Er wird automatisch erneut geprüft.',
    en: 'The setup status is currently unavailable. It will be checked again automatically.',
  },
  'auth.welcome': {
    de: 'Willkommen,',
    en: 'Welcome,',
  },
  'auth.workspaceLoading': {
    de: 'Dein Workspace ist aktiv. Die Dokumentübersicht wird geladen.',
    en: 'Your workspace is active. Loading the document overview.',
  },
  'auth.workspacePending': {
    de: 'Dein Workspace wird eingerichtet. Der Speicher wird automatisch verbunden.',
    en: 'Your workspace is being set up. Storage will be connected automatically.',
  },
  'auth.workspacePendingHint': {
    de: 'Sobald die Einrichtung abgeschlossen ist, öffnet sich die Dokumentübersicht. Du brauchst keine weitere Einladung.',
    en: 'The document overview opens once setup is complete. You do not need another invitation.',
  },
  'auth.workspaceSuspended': {
    de: 'Dein Workspace ist gesperrt. Bitte wende dich an die Administration.',
    en: 'Your workspace is suspended. Contact the administrator.',
  },
  'common.administration': {
    de: 'Administration',
    en: 'Administration',
  },
  'common.appearance': {
    de: 'Darstellung',
    en: 'Appearance',
  },
  'common.archive': {
    de: 'Notizen-Archiv',
    en: 'Notes archive',
  },
  'common.build': {
    de: 'Frontend-Version',
    en: 'Frontend version',
  },
  'common.close': {
    de: 'Schließen',
    en: 'Close',
  },
  'common.dark': {
    de: 'Dunkel',
    en: 'Dark',
  },
  'common.language': {
    de: 'Sprache',
    en: 'Language',
  },
  'common.light': {
    de: 'Hell',
    en: 'Light',
  },
  'common.loadingDemo': {
    de: 'Demo wird geladen …',
    en: 'Loading demo …',
  },
  'common.login': {
    de: 'Anmelden',
    en: 'Sign in',
  },
  'common.logout': {
    de: 'Abmelden',
    en: 'Sign out',
  },
  'common.password': {
    de: 'Passwort',
    en: 'Password',
  },
  'common.prototype': {
    de: 'Prototyp · Notizen-Archiv',
    en: 'Prototype · Notes archive',
  },
  'common.settings': {
    de: 'Einstellungen',
    en: 'Settings',
  },
  'common.system': {
    de: 'System',
    en: 'System',
  },
  'common.userName': {
    de: 'Benutzername',
    en: 'Username',
  },
  'settings.manageTags': {
    de: 'Tags verwalten',
    en: 'Manage tags',
  },
  'settings.openDocuments': {
    de: 'Dokumente öffnen',
    en: 'Open documents',
  },
  'settings.overlay': {
    de: 'Im Overlay',
    en: 'In overlay',
  },
  'settings.resetDemo': {
    de: 'Demo-Daten neu laden',
    en: 'Reload demo data',
  },
  'settings.tab': {
    de: 'In neuem Tab',
    en: 'In a new tab',
  },
  'workspace.12_months': {
    de: '12 Monate',
    en: '12 months',
  },
  'workspace.actions': {
    de: 'Aktionen',
    en: 'Actions',
  },
  'workspace.active': {
    de: 'aktiv',
    en: 'active',
  },
  'workspace.all_assigned': {
    de: 'Alle zugeordnet',
    en: 'All assigned',
  },
  'workspace.export_topic_zip': {
    de: 'Alle Dokumente als ZIP (inkl. Unterthemen)',
    en: 'All documents as ZIP (incl. subtopics)',
  },
  'workspace.all_topics': {
    de: 'Alle Themen',
    en: 'All topics',
  },
  'workspace.assign_tags': {
    de: 'Tags zuweisen',
    en: 'Assign tags',
  },
  'workspace.back': {
    de: 'Zurück',
    en: 'Back',
  },
  'workspace.cancel': {
    de: 'Abbrechen',
    en: 'Cancel',
  },
  'workspace.cancel_import': {
    de: 'Import abbrechen',
    en: 'Cancel import',
  },
  'workspace.clear_search_text': {
    de: 'Suchtext löschen',
    en: 'Clear search text',
  },
  'workspace.clear_selection': {
    de: 'Auswahl aufheben',
    en: 'Clear selection',
  },
  'workspace.selection_hint': {
    de: 'Klick wählt aus · Strg/⇧-Klick für Mehrfachauswahl · Auswahl auf ein Thema links ziehen ordnet zu',
    en: 'Click to select · Ctrl/⇧-click for multiple selection · Drag selection onto a topic on the left to assign it',
  },
  'workspace.close_menu': {
    de: 'Menü schließen',
    en: 'Close menu',
  },
  'workspace.collapse': {
    de: 'einklappen',
    en: 'collapse',
  },
  'workspace.current_topic_scope': {
    de: 'Aktuelles Thema inkl. Unterthemen',
    en: 'Current topic incl. subtopics',
  },
  'workspace.date': {
    de: 'Datum',
    en: 'Date',
  },
  'workspace.date_newest_first': {
    de: 'Datum – neueste zuerst',
    en: 'Date – newest first',
  },
  'workspace.date_oldest_first': {
    de: 'Datum – älteste zuerst',
    en: 'Date – oldest first',
  },
  'workspace.date_range': {
    de: 'Zeitraum',
    en: 'Date range',
  },
  'workspace.delete': {
    de: 'Löschen',
    en: 'Delete',
  },
  'workspace.delete_topic': {
    de: 'Thema löschen',
    en: 'Delete topic',
  },
  'workspace.delete_topic_named': {
    de: '„{name}“ löschen?',
    en: 'Delete “{name}”?',
  },
  'workspace.doc': {
    de: 'Dok.',
    en: 'Doc.',
  },
  'workspace.document': {
    de: 'Dokument',
    en: 'document',
  },
  'workspace.document_overview': {
    de: 'Dokumentübersicht',
    en: 'Document overview',
  },
  'workspace.document_selection': {
    de: 'Dokumentauswahl',
    en: 'Document selection',
  },
  'workspace.documents': {
    de: 'Dokumente',
    en: 'documents',
  },
  'workspace.documents_label': {
    de: 'Dokumente ·',
    en: 'documents ·',
  },
  'workspace.download': {
    de: 'Herunterladen',
    en: 'Download',
  },
  'workspace.download_as_zip': {
    de: 'Als ZIP herunterladen',
    en: 'Download as ZIP',
  },
  'workspace.download_unavailable': {
    de: 'Herunterladen nicht verfügbar',
    en: 'Download unavailable',
  },
  'workspace.end_search': {
    de: 'Suche beenden',
    en: 'End search',
  },
  'workspace.expand': {
    de: 'aufklappen',
    en: 'expand',
  },
  'workspace.filter_active': {
    de: 'Filter aktiv',
    en: 'Filter active',
  },
  'workspace.from': {
    de: 'Von',
    en: 'From',
  },
  'workspace.full_text': {
    de: 'Volltext inkl. Transkripte',
    en: 'Full text incl. transcripts',
  },
  'workspace.grid_view': {
    de: 'Kachelansicht',
    en: 'Grid view',
  },
  'workspace.hit_p': {
    de: 'Treffer S.',
    en: 'Hit p.',
  },
  'workspace.import_files_hint': {
    de: 'PDF, ZIP und Transkriptdateien (MD, MARKDOWN, TXT) importieren',
    en: 'Import PDF, ZIP and transcript files (MD, MARKDOWN, TXT)',
  },
  'workspace.import_transcripts': {
    de: 'Transkripte importieren',
    en: 'Import transcripts',
  },
  'workspace.known_pages': {
    de: 'bekannte Seiten',
    en: 'known pages',
  },
  'workspace.last_confirmed': {
    de: 'Zuletzt bestätigt: {label}',
    en: 'Last confirmed: {label}',
  },
  'workspace.list_view': {
    de: 'Listenansicht',
    en: 'List view',
  },
  'workspace.loading_preview': {
    de: 'Vorschau wird geladen …',
    en: 'Loading preview …',
  },
  'workspace.many_selected': {
    de: '{count} Dokumente ausgewählt',
    en: '{count} documents selected',
  },
  'workspace.move': {
    de: 'Verschieben',
    en: 'Move',
  },
  'workspace.move_documents': {
    de: '{count} {documents} verschieben nach …',
    en: 'Move {count} {documents} to …',
  },
  'workspace.move_ellipsis': {
    de: 'Verschieben…',
    en: 'Move…',
  },
  'workspace.move_to': {
    de: 'Verschieben nach …',
    en: 'Move to …',
  },
  'workspace.move_to_trash': {
    de: 'In den Papierkorb',
    en: 'Move to trash',
  },
  'workspace.move_topic_named': {
    de: '„{name}“ verschieben',
    en: 'Move “{name}”',
  },
  'workspace.name': {
    de: 'Name',
    en: 'Name',
  },
  'workspace.new_subtopic': {
    de: 'Neues Unterthema',
    en: 'New subtopic',
  },
  'workspace.new_subtopic_in': {
    de: 'Neues Unterthema in „{name}“',
    en: 'New subtopic in “{name}”',
  },
  'workspace.new_top_level_topic': {
    de: 'Neues Thema auf oberster Ebene',
    en: 'New top-level topic',
  },
  'workspace.new_topic': {
    de: 'Neues Thema',
    en: 'New topic',
  },
  'workspace.next': {
    de: 'Weiter',
    en: 'Next',
  },
  'workspace.next_results_page': {
    de: 'Nächste Trefferseite',
    en: 'Next results page',
  },
  'workspace.no_date': {
    de: 'ohne Datum',
    en: 'no date',
  },
  'workspace.no_documents_in_this_topic': {
    de: 'Keine Dokumente in diesem Thema',
    en: 'No documents in this topic',
  },
  'workspace.no_results': {
    de: 'Keine Treffer',
    en: 'No results',
  },
  'workspace.no_topics_yet': {
    de: 'Noch keine Themen vorhanden.',
    en: 'No topics yet.',
  },
  'workspace.no_transcript_yet': {
    de: 'Noch kein Transkript',
    en: 'No transcript yet',
  },
  'workspace.one_selected': {
    de: '{count} Dokument ausgewählt',
    en: '{count} document selected',
  },
  'workspace.open': {
    de: 'Öffnen',
    en: 'Open',
  },
  'workspace.open_in_new_tab': {
    de: 'In neuem Tab öffnen',
    en: 'Open in new tab',
  },
  'workspace.page_count_unknown': {
    de: 'Seitenzahl unbekannt',
    en: 'Page count unknown',
  },
  'workspace.page_short': {
    de: '{count} S.',
    en: '{count} p.',
  },
  'workspace.page_count_label': {
    de: 'Seiten',
    en: 'pages',
  },
  'workspace.pages': {
    de: 'Seiten',
    en: 'Pages',
  },
  'workspace.pdf_preview_first_page': {
    de: 'PDF-Vorschau, erste Seite',
    en: 'PDF preview, first page',
  },
  'workspace.preparing': {
    de: 'Wird vorbereitet …',
    en: 'Preparing …',
  },
  'workspace.preview': {
    de: 'Vorschau',
    en: 'Preview',
  },
  'workspace.preview_unavailable': {
    de: 'Vorschau nicht verfügbar',
    en: 'Preview unavailable',
  },
  'workspace.previous_results_page': {
    de: 'Vorherige Trefferseite',
    en: 'Previous results page',
  },
  'workspace.demo_storage_hint': {
    de: 'Prototyp – Daten nur im Browser, Reload setzt zurück',
    en: 'Prototype – data only in the browser, reload resets it',
  },
  'workspace.relevance': {
    de: 'Relevanz',
    en: 'Relevance',
  },
  'workspace.reload': {
    de: 'Neu laden',
    en: 'Reload',
  },
  'workspace.rename': {
    de: 'Umbenennen',
    en: 'Rename',
  },
  'workspace.rename_topic': {
    de: 'Thema umbenennen',
    en: 'Rename topic',
  },
  'workspace.reset_filters': {
    de: 'Filter zurücksetzen',
    en: 'Reset filters',
  },
  'workspace.result_page': {
    de: '{count} Treffer auf Seite {page}',
    en: '{count} results on page {page}',
  },
  'workspace.results': {
    de: 'Treffer',
    en: 'Results',
  },
  'workspace.retry_search': {
    de: 'Suche erneut ausführen',
    en: 'Retry search',
  },
  'workspace.scope': {
    de: 'Bereich',
    en: 'Scope',
  },
  'workspace.search_documents': {
    de: 'Dokumente suchen',
    en: 'Search documents',
  },
  'workspace.search_placeholder': {
    de: 'Dokumente suchen …  (Taste /)',
    en: 'Search documents …  (key /)',
  },
  'workspace.search_failed': {
    de: 'Suche fehlgeschlagen',
    en: 'Search failed',
  },
  'workspace.search_mode': {
    de: 'Suchmodus',
    en: 'Search mode',
  },
  'workspace.search_results': {
    de: 'Suchergebnisse',
    en: 'Search results',
  },
  'workspace.searching': {
    de: 'Suche läuft …',
    en: 'Searching …',
  },
  'workspace.select_all': {
    de: 'Alle auswählen',
    en: 'Select all',
  },
  'workspace.select_document': {
    de: '{name} auswählen',
    en: 'Select {name}',
  },
  'workspace.selected': {
    de: 'ausgewählt',
    en: 'selected',
  },
  'workspace.selection_limit': {
    de: 'Bitte höchstens {count} Dokumente auswählen.',
    en: 'Select no more than {count} documents.',
  },
  'workspace.sort_order': {
    de: 'Sortierung',
    en: 'Sort order',
  },
  'workspace.status_message': {
    de: 'Statusmeldung',
    en: 'Status message',
  },
  'workspace.synthetic_demo_preview': {
    de: 'Synthetische Demovorschau',
    en: 'Synthetic demo preview',
  },
  'workspace.tags_all_must_match': {
    de: 'Tags (alle müssen passen)',
    en: 'Tags (all must match)',
  },
  'workspace.target_topic': {
    de: 'Zielthema',
    en: 'Target topic',
  },
  'workspace.the_start_date_is_after_the_end_date': {
    de: 'Das Startdatum liegt nach dem Enddatum.',
    en: 'The start date is after the end date.',
  },
  'workspace.this_year': {
    de: 'Dieses Jahr',
    en: 'This year',
  },
  'workspace.tile_width': {
    de: '{width} Pixel Kachelbreite',
    en: '{width} pixel tile width',
  },
  'workspace.title': {
    de: 'Titel',
    en: 'Title',
  },
  'workspace.title_a_z': {
    de: 'Titel A–Z',
    en: 'Title A–Z',
  },
  'workspace.title_only': {
    de: 'Nur Titel',
    en: 'Title only',
  },
  'workspace.to': {
    de: 'Bis',
    en: 'To',
  },
  'workspace.top_level': {
    de: 'Oberste Ebene',
    en: 'Top level',
  },
  'workspace.topic': {
    de: 'Thema',
    en: 'Topic',
  },
  'workspace.topic_context': {
    de: 'Kontextmenü {name}',
    en: 'Context menu {name}',
  },
  'workspace.topic_document_count': {
    de: '{count} {documents} einschließlich Unterthemen',
    en: '{count} {documents} including subtopics',
  },
  'workspace.topic_expand': {
    de: '{name}: Unterthemen {action}',
    en: '{name}: {action} subtopics',
  },
  'workspace.topics': {
    de: 'Themen',
    en: 'Topics',
  },
  'workspace.transcript': {
    de: 'Transkript',
    en: 'Transcript',
  },
  'workspace.transcript_available': {
    de: 'Transkript vorhanden',
    en: 'Transcript available',
  },
  'workspace.transcript_available_edited': {
    de: 'Transkript vorhanden (bearbeitet)',
    en: 'Transcript available (edited)',
  },
  'workspace.transcript_edited': {
    de: 'Transkript bearbeitet',
    en: 'Transcript edited',
  },
  'workspace.transcript_missing': {
    de: 'Transkript fehlt',
    en: 'Transcript missing',
  },
  'workspace.transcript_status_not_loaded_yet': {
    de: 'Transkriptstatus noch nicht geladen',
    en: 'Transcript status not loaded yet',
  },
  'workspace.trash': {
    de: 'Papierkorb',
    en: 'Trash',
  },
  'workspace.trash_count': {
    de: '{count} {documents} im Papierkorb',
    en: '{count} {documents} in trash',
  },
  'workspace.trash_count_not_yet_confirmed': {
    de: 'Papierkorbanzahl noch nicht bestätigt',
    en: 'Trash count not yet confirmed',
  },
  'workspace.empty_search_hint': {
    de: 'Andere Suchbegriffe versuchen oder Filter anpassen.',
    en: 'Try different search terms or adjust the filters.',
  },
  'workspace.unassigned': {
    de: 'Nicht zugeordnet',
    en: 'Unassigned',
  },
  'workspace.undo': {
    de: 'Rückgängig',
    en: 'Undo',
  },
  'workspace.unknown': {
    de: 'Unbekannt',
    en: 'Unknown',
  },
  'workspace.unknown_lower': {
    de: 'unbekannt',
    en: 'unknown',
  },
  'workspace.unknown_topic': {
    de: 'Unbekanntes Thema',
    en: 'Unknown topic',
  },
  'workspace.upload': {
    de: 'Hochladen',
    en: 'Upload',
  },
  'workspace.upload_pdf_files': {
    de: 'PDF-Dateien hochladen',
    en: 'Upload PDF files',
  },
  'workspace.empty_topic_hint': {
    de: 'Lade PDF-Dateien hoch, um dein Archiv zu füllen. Vorhandene Dokumente kannst du über den Verschiebedialog diesem Thema zuordnen.',
    en: 'Upload PDF files to fill your archive. You can assign existing documents to this topic using the move dialog.',
  },
  'workspace.view': {
    de: 'Ansicht',
    en: 'View',
  },
  'workspace.view_controls': {
    de: 'Ansichtssteuerung',
    en: 'View controls',
  },
  'viewer.add_new_tag': {
    de: '+ Neuer Tag',
    en: '+ New tag',
  },
  'viewer.available': {
    de: 'Vorhanden',
    en: 'Available',
  },
  'viewer.back_to_document_overview': {
    de: 'Zur Dokumentübersicht',
    en: 'Back to document overview',
  },
  'viewer.changes_are_sent_to_the_open_document_overview_they_are_not_saved_permanently': {
    de: 'Änderungen werden an die offene Dokumentübersicht übertragen; sie sind nicht dauerhaft gespeichert.',
    en: 'Changes are sent to the open document overview; they are not saved permanently.',
  },
  'viewer.changes_are_still_being_sent_to_the_document_overview': {
    de: 'Änderungen werden noch an die Dokumentübersicht übertragen …',
    en: 'Changes are still being sent to the document overview …',
  },
  'viewer.changes_from_other_tabs_are_not_applied_and_are_not_saved_permanently': {
    de: 'Änderungen aus anderen Tabs werden nicht übernommen und sind nicht dauerhaft gespeichert.',
    en: 'Changes from other tabs are not applied and are not saved permanently.',
  },
  'viewer.changes_take_effect_in_memory_immediately_and_are_lost_on_reload': {
    de: 'Änderungen gelten sofort im Arbeitsspeicher und gehen beim Neuladen verloren.',
    en: 'Changes take effect in memory immediately and are lost on reload.',
  },
  'viewer.character_count': {
    de: '{count} Zeichen',
    en: '{count} characters',
  },
  'viewer.click_to_toggle_the_tag_for_all_visible_selected_documents': {
    de: 'Klick schaltet die Zuordnung für alle sichtbaren ausgewählten Dokumente um.',
    en: 'Click to toggle the tag for all visible selected documents.',
  },
  'viewer.close_escape': {
    de: 'Schließen (Esc)',
    en: 'Close (Esc)',
  },
  'viewer.color': {
    de: 'Farbe',
    en: 'Color',
  },
  'viewer.color_blue': {
    de: 'Blau',
    en: 'Blue',
  },
  'viewer.color_brown': {
    de: 'Braun',
    en: 'Brown',
  },
  'viewer.color_dark_blue': {
    de: 'Dunkelblau',
    en: 'Dark blue',
  },
  'viewer.color_emerald': {
    de: 'Smaragd',
    en: 'Emerald',
  },
  'viewer.color_green': {
    de: 'Grün',
    en: 'Green',
  },
  'viewer.color_ochre': {
    de: 'Ocker',
    en: 'Ochre',
  },
  'viewer.color_orange': {
    de: 'Orange',
    en: 'Orange',
  },
  'viewer.color_pink': {
    de: 'Pink',
    en: 'Pink',
  },
  'viewer.color_purple': {
    de: 'Violett',
    en: 'Purple',
  },
  'viewer.color_red': {
    de: 'Rot',
    en: 'Red',
  },
  'viewer.color_slate': {
    de: 'Schiefer',
    en: 'Slate',
  },
  'viewer.color_teal': {
    de: 'Petrol',
    en: 'Teal',
  },
  'viewer.copy_any_unconfirmed_drafts_before_reloading_the_server_version': {
    de: 'Bitte sichere nicht bestätigte Entwürfe durch Kopieren, bevor du den Serverstand neu lädst.',
    en: 'Copy any unconfirmed drafts before reloading the server version.',
  },
  'viewer.date_invalid': {
    de: 'Bitte ein gültiges Datum eingeben.',
    en: 'Enter a valid date.',
  },
  'viewer.delete_permanently': {
    de: 'Endgültig löschen',
    en: 'Delete permanently',
  },
  'viewer.delete_tag_confirm': {
    de: '„{name}“ löschen? Der Tag wird aus {count} Dokumenten und aktiven Filtern entfernt.',
    en: 'Delete “{name}”? The tag will be removed from {count} documents and active filters.',
  },
  'viewer.delete_tag_named': {
    de: '{name} löschen',
    en: 'Delete {name}',
  },
  'viewer.description': {
    de: 'Beschreibung',
    en: 'Description',
  },
  'viewer.discard': {
    de: 'Verwerfen',
    en: 'Discard',
  },
  'viewer.docs': {
    de: 'Dok.',
    en: 'Docs.',
  },
  'viewer.document_counter': {
    de: 'Dokument {index} von {count}',
    en: 'Document {index} of {count}',
  },
  'viewer.document_date': {
    de: 'Dokumentdatum',
    en: 'Document date',
  },
  'viewer.document_navigation': {
    de: 'Dokumentnavigation',
    en: 'Document navigation',
  },
  'viewer.document_not_found': {
    de: 'Dokument nicht gefunden',
    en: 'Document not found',
  },
  'viewer.document_pane': {
    de: 'Dokumentbereich',
    en: 'Document pane',
  },
  'viewer.document_pane_width': {
    de: 'Breite des Dokumentbereichs',
    en: 'Document pane width',
  },
  'viewer.document_unavailable': {
    de: 'Dokument nicht verfügbar',
    en: 'Document unavailable',
  },
  'viewer.document_view': {
    de: 'Dokumentansicht',
    en: 'Document view',
  },
  'viewer.done': {
    de: 'Fertig',
    en: 'Done',
  },
  'viewer.download_pdf': {
    de: 'PDF herunterladen',
    en: 'Download PDF',
  },
  'viewer.draft_missing_page': {
    de: 'Seite {page} ist im aktuellen PDF nicht verfügbar. Bitte sichere den Entwurf durch Kopieren.',
    en: 'Page {page} is not available in the current PDF. Copy the draft to preserve it.',
  },
  'viewer.draft_page': {
    de: 'Entwurf Seite {page}',
    en: 'Draft page {page}',
  },
  'viewer.edit_document_metadata': {
    de: 'Dokumentmetadaten bearbeiten',
    en: 'Edit document metadata',
  },
  'viewer.edit_tag': {
    de: 'Tag bearbeiten',
    en: 'Edit tag',
  },
  'viewer.edit_tag_named': {
    de: '{name} bearbeiten',
    en: 'Edit {name}',
  },
  'viewer.edit_title_and_date': {
    de: 'Titel und Datum bearbeiten',
    en: 'Edit title and date',
  },
  'viewer.edited': {
    de: 'Bearbeitet',
    en: 'Edited',
  },
  'viewer.edited_this_session_only': {
    de: 'Bearbeitet · nur in dieser Sitzung',
    en: 'Edited · this session only',
  },
  'viewer.loading_pdf': {
    de: 'PDF wird geladen …',
    en: 'Loading PDF …',
  },
  'viewer.loading_pdf_page': {
    de: 'PDF-Seite wird geladen …',
    en: 'Loading PDF page …',
  },
  'viewer.loading_pdf_the_page_count_is_not_known_yet': {
    de: 'PDF wird geladen; die Seitenzahl ist noch unbekannt.',
    en: 'Loading PDF; the page count is not known yet.',
  },
  'viewer.loading_transcript': {
    de: 'Transkript wird geladen …',
    en: 'Loading transcript …',
  },
  'viewer.manage_tags_ellipsis': {
    de: 'Tags verwalten …',
    en: 'Manage tags …',
  },
  'viewer.match_replaced_if_the_text_changed': {
    de: 'Treffer ersetzt, sofern sich der Text geändert hat.',
    en: 'Match replaced if the text changed.',
  },
  'viewer.matches': {
    de: 'Treffer',
    en: 'Matches',
  },
  'viewer.new_tab': {
    de: 'Neuer Tab',
    en: 'New tab',
  },
  'viewer.new_tag': {
    de: 'Neuer Tag',
    en: 'New tag',
  },
  'viewer.next_document': {
    de: 'Nächstes Dokument',
    en: 'Next document',
  },
  'viewer.next_match': {
    de: 'Nächster Treffer',
    en: 'Next match',
  },
  'viewer.next_page': {
    de: 'Nächste Seite',
    en: 'Next page',
  },
  'viewer.no_exact_matches_to_replace': {
    de: 'Keine wörtlichen Treffer zum Ersetzen.',
    en: 'No exact matches to replace.',
  },
  'viewer.no_overview_ack': {
    de: 'Keine Bestätigung von der Dokumentübersicht. Bitte diesen Tab geöffnet lassen und die Übersicht prüfen.',
    en: 'No confirmation from the document overview. Keep this tab open and check the overview.',
  },
  'viewer.no_pdf_source_available': {
    de: 'Keine PDF-Quelle vorhanden.',
    en: 'No PDF source available.',
  },
  'viewer.none_of_the_selected_documents_are_still_visible': {
    de: 'Keine der ausgewählten Dokumente sind noch sichtbar.',
    en: 'None of the selected documents are still visible.',
  },
  'viewer.of': {
    de: 'von',
    en: 'of',
  },
  'viewer.page': {
    de: 'Seite',
    en: 'Page',
  },
  'viewer.page_lazy': {
    de: 'Seite {page} wird bei Bedarf geladen.',
    en: 'Page {page} will load when needed.',
  },
  'viewer.page_number': {
    de: 'Seite {page}',
    en: 'Page {page}',
  },
  'viewer.pages_count': {
    de: '{count} Seiten',
    en: '{count} pages',
  },
  'viewer.pdf_document': {
    de: 'PDF-Dokument',
    en: 'PDF document',
  },
  'viewer.pending_changes': {
    de: '{count} Änderung(en) warten auf Bestätigung.',
    en: '{count} change(s) awaiting confirmation.',
  },
  'viewer.preset_colors': {
    de: 'Vorgabefarben',
    en: 'Preset colors',
  },
  'viewer.previous_document': {
    de: 'Vorheriges Dokument',
    en: 'Previous document',
  },
  'viewer.previous_match': {
    de: 'Vorheriger Treffer',
    en: 'Previous match',
  },
  'viewer.previous_page': {
    de: 'Vorherige Seite',
    en: 'Previous page',
  },
  'viewer.replace': {
    de: 'Ersetzen',
    en: 'Replace',
  },
  'viewer.replace_all': {
    de: 'Alle ersetzen',
    en: 'Replace all',
  },
  'viewer.replace_count_many': {
    de: '{count} Stellen ersetzt.',
    en: '{count} matches replaced.',
  },
  'viewer.replace_count_one': {
    de: '{count} Stelle ersetzt.',
    en: '{count} match replaced.',
  },
  'viewer.replace_transcript_text': {
    de: 'Transkript ersetzen',
    en: 'Replace transcript text',
  },
  'viewer.replace_with': {
    de: 'Ersetzen durch',
    en: 'Replace with',
  },
  'viewer.requesting_document_from_the_overview_tab': {
    de: 'Dokument wird aus dem Hauptfenster angefordert …',
    en: 'Requesting document from the overview tab …',
  },
  'viewer.return_to_overview_tab': {
    de: 'Bitte zum weiterhin geöffneten Übersichtstab zurückkehren.',
    en: 'Return to the overview tab that is still open.',
  },
  'viewer.save': {
    de: 'Speichern',
    en: 'Save',
  },
  'viewer.save_not_confirmed_your_draft_is_retained': {
    de: 'Speicherung nicht bestätigt. Entwurf bleibt erhalten.',
    en: 'Save not confirmed. Your draft is retained.',
  },
  'viewer.save_not_confirmed_your_draft_is_retained_check_the_current_version_before_saving_again': {
    de: 'Speicherung nicht bestätigt. Entwurf bleibt erhalten. Vor erneutem Speichern den aktuellen Stand prüfen.',
    en: 'Save not confirmed. Your draft is retained. Check the current version before saving again.',
  },
  'viewer.save_transcript': {
    de: 'Transkript speichern',
    en: 'Save transcript',
  },
  'viewer.saving': {
    de: 'Speichert …',
    en: 'Saving …',
  },
  'viewer.saving_transcript': {
    de: 'Transkript wird gespeichert …',
    en: 'Saving transcript …',
  },
  'viewer.search': {
    de: 'Suchen',
    en: 'Search',
  },
  'viewer.search_ignores_accents_replace_all_respects_them': {
    de: 'Die Suche ignoriert Akzente; „Alle ersetzen“ beachtet sie.',
    en: 'Search ignores accents; “Replace all” respects them.',
  },
  'viewer.search_match_value': {
    de: 'Suchtreffer: {term}',
    en: 'Search match: {term}',
  },
  'viewer.search_transcript': {
    de: 'Transkript durchsuchen',
    en: 'Search transcript',
  },
  'viewer.selection_required': {
    de: 'Bitte mindestens ein Dokument auswählen.',
    en: 'Select at least one document.',
  },
  'viewer.server_version_loaded': {
    de: 'Serverstand geladen.',
    en: 'Server version loaded.',
  },
  'viewer.synchronize_scrolling': {
    de: 'Synchron scrollen',
    en: 'Synchronize scrolling',
  },
  'viewer.synthetic_demo_page_not_a_pdf': {
    de: 'Synthetische Demoseite – kein PDF',
    en: 'Synthetic demo page – not a PDF',
  },
  'viewer.tag_assignment_updated': {
    de: 'Tagzuordnung aktualisiert.',
    en: 'Tag assignment updated.',
  },
  'viewer.tag_color_invalid': {
    de: 'Bitte eine gültige Farbe wählen.',
    en: 'Choose a valid color.',
  },
  'viewer.tag_created_and_assigned': {
    de: 'Tag angelegt und zugewiesen.',
    en: 'Tag created and assigned.',
  },
  'viewer.tag_created_assignment_could_not_be_confirmed': {
    de: 'Tag angelegt. Die Zuweisung konnte nicht bestätigt werden.',
    en: 'Tag created. Assignment could not be confirmed.',
  },
  'viewer.tag_deleted': {
    de: 'Tag gelöscht.',
    en: 'Tag deleted.',
  },
  'viewer.tag_name_duplicate': {
    de: 'Dieser Tagname ist bereits vergeben.',
    en: 'This tag name is already in use.',
  },
  'viewer.tag_name_required': {
    de: 'Bitte einen Namen eingeben.',
    en: 'Enter a name.',
  },
  'viewer.tag_saved': {
    de: 'Tag gespeichert.',
    en: 'Tag saved.',
  },
  'viewer.tags': {
    de: 'Tags',
    en: 'Tags',
  },
  'viewer.tags_appear_on_documents_changes_take_effect_immediately': {
    de: 'Tags erscheinen an Dokumenten. Änderungen gelten sofort.',
    en: 'Tags appear on documents. Changes take effect immediately.',
  },
  'viewer.tags_many': {
    de: 'Tags für {count} Dokumente',
    en: 'Tags for {count} documents',
  },
  'viewer.tags_one': {
    de: 'Tags für {count} Dokument',
    en: 'Tags for {count} document',
  },
  'viewer.the_action_could_not_be_confirmed': {
    de: 'Die Aktion konnte nicht bestätigt werden.',
    en: 'The action could not be confirmed.',
  },
  'viewer.the_document_could_not_be_retrieved_from_the_overview_tab_open_it_again_there_local_pdfs_are_lost_on_reload': {
    de: 'Das Dokument konnte nicht aus dem Hauptfenster übernommen werden. Öffnen Sie es dort erneut; nach Neuladen gehen lokale PDFs verloren.',
    en: 'The document could not be retrieved from the overview tab. Open it again there; local PDFs are lost on reload.',
  },
  'viewer.the_document_tab_could_not_be_opened': {
    de: 'Der Dokument-Tab konnte nicht geöffnet werden.',
    en: 'The document tab could not be opened.',
  },
  'viewer.the_document_version_changed_copy_or_discard_your_draft_and_reopen_the_editor': {
    de: 'Der Dokumentstand hat sich geändert. Entwurf kopieren oder verwerfen und Bearbeitung neu öffnen.',
    en: 'The document version changed. Copy or discard your draft and reopen the editor.',
  },
  'viewer.the_pdf_could_not_be_loaded': {
    de: 'PDF konnte nicht geladen werden.',
    en: 'The PDF could not be loaded.',
  },
  'viewer.the_pdf_page_could_not_be_displayed': {
    de: 'PDF-Seite konnte nicht dargestellt werden.',
    en: 'The PDF page could not be displayed.',
  },
  'viewer.the_requested_document_is_unavailable': {
    de: 'Das angeforderte Dokument ist nicht verfügbar.',
    en: 'The requested document is unavailable.',
  },
  'viewer.title_invalid': {
    de: 'Der Titel muss 1 bis 255 Zeichen enthalten.',
    en: 'The title must contain 1 to 255 characters.',
  },
  'viewer.transcript_card': {
    de: 'Transkriptkarte Seite {page}',
    en: 'Transcript card page {page}',
  },
  'viewer.transcript_page': {
    de: 'Transkript Seite {page}',
    en: 'Transcript page {page}',
  },
  'viewer.transcript_page_heading': {
    de: 'Transkript · Seite {page}',
    en: 'Transcript · page {page}',
  },
  'viewer.transcript_reload_confirm': {
    de: 'Nicht gespeicherte Transkriptänderungen verwerfen und Serverstand laden?',
    en: 'Discard unsaved transcript changes and load the server version?',
  },
  'viewer.transcript_replaced_saved': {
    de: '{count} Stelle(n) ersetzt und gespeichert.',
    en: '{count} match(es) replaced and saved.',
  },
  'viewer.transcript_saved': {
    de: 'Transkript gespeichert.',
    en: 'Transcript saved.',
  },
  'viewer.transcript_uncertain': {
    de: 'Nicht bestätigte Änderungen bleiben im Entwurf. Bitte vor einem erneuten Schreibversuch den Serverstand prüfen.',
    en: 'Unconfirmed changes remain in the draft. Check the server version before attempting another write.',
  },
  'viewer.transcript_version_invalid': {
    de: 'Das Transkript besitzt keine gültige Version. Bitte neu laden.',
    en: 'The transcript has no valid version. Please reload.',
  },
  'viewer.unsaved_changes_please_save_or_reload': {
    de: 'Nicht gespeicherte Änderungen – bitte speichern oder neu laden.',
    en: 'Unsaved changes – please save or reload.',
  },
  'viewer.unsaved_changes_save_discard_or_cancel_before_navigating': {
    de: 'Nicht gespeicherte Änderungen: vor dem Wechsel speichern, verwerfen oder abbrechen.',
    en: 'Unsaved changes: save, discard or cancel before navigating.',
  },
  'viewer.unsaved_draft_page': {
    de: 'Nicht gespeicherter Entwurf Seite {page}',
    en: 'Unsaved draft page {page}',
  },
  'viewer.viewer_zoom': {
    de: 'Viewer-Zoom',
    en: 'Viewer zoom',
  },
  'viewer.zoom_in': {
    de: 'Vergrößern',
    en: 'Zoom in',
  },
  'viewer.zoom_out': {
    de: 'Verkleinern',
    en: 'Zoom out',
  },
  'workspace.kind_meeting': { de: 'Besprechung', en: 'Meeting' },
  'workspace.kind_note': { de: 'Notiz', en: 'Note' },
  'imports.a_candidate_pdf_is_available_review_the_assignment': { de: "PDF-Kandidat vorhanden. Bitte Zuordnung prüfen.", en: "A candidate PDF is available. Review the assignment." },
  'imports.aborted': { de: "Abgebrochen", en: "Aborted" },
  'imports.additional_files_were_not_accepted_an_import_is_already_running': { de: "Weitere Dateien wurden nicht übernommen. Ein Import läuft bereits.", en: "Additional files were not accepted. An import is already running." },
  'imports.assign_safe_selection': { de: "Sichere Auswahl zuordnen", en: "Assign safe selection" },
  'imports.assigned_many': { de: "{count} Transkripte zugeordnet", en: "{count} transcripts assigned" },
  'imports.assigned_one': { de: "{count} Transkript zugeordnet", en: "{count} transcript assigned" },
  'imports.awaiting_assignment': { de: "Wartet auf Zuordnung", en: "Awaiting assignment" },
  'imports.back_to_documents': { de: "Zurück zu Dokumenten", en: "Back to documents" },
  'imports.check_deletion_status': { de: "Löschstatus prüfen", en: "Check deletion status" },
  'imports.check_the_affected_files_and_reimport_only_those_files': { de: "Prüfe die betroffenen Dateien und importiere nur diese erneut.", en: "Check the affected files and reimport only those files." },
  'imports.check_the_current_document_collection_before_restarting_the_import': { de: "Prüfe den aktuellen Bestand, bevor du den Import erneut startest.", en: "Check the current document collection before restarting the import." },
  'imports.check_the_file_formats_and_reimport_missing_content': { de: "Prüfe die Dateiformate und importiere fehlende Inhalte erneut.", en: "Check the file formats and reimport missing content." },
  'imports.check_which_files_still_need_to_be_processed': { de: "Prüfe, welche Dateien noch verarbeitet werden müssen.", en: "Check which files still need to be processed." },
  'imports.close_import_report': { de: "Importbericht schließen", en: "Close import report" },
  'imports.confirm_assignment': { de: "Zuordnung bestätigen", en: "Confirm assignment" },
  'imports.confirm_discard': { de: "Verwerfen bestätigen", en: "Confirm discard" },
  'imports.confirmed_content_is_available_in_the_document_collection': { de: "Die bestätigten Inhalte stehen im Dokumentbestand bereit.", en: "Confirmed content is available in the document collection." },
  'imports.confirmed_results_are_retained_check_which_files_are_still_missing': { de: "Bestätigte Ergebnisse bleiben erhalten. Prüfe, welche Dateien noch fehlen.", en: "Confirmed results are retained. Check which files are still missing." },
  'imports.confirmed_successful': { de: "Bestätigt erfolgreich", en: "Confirmed successful" },
  'imports.confirmed_with_warning': { de: "Bestätigt mit Warnung", en: "Confirmed with warning" },
  'imports.could_not_load_trash': { de: "Papierkorb konnte nicht geladen werden.", en: "Could not load trash." },
  'imports.delete_permanently_question': { de: "Endgültig löschen?", en: "Delete permanently?" },
  'imports.deletion_failed_check_status': { de: "Löschung fehlgeschlagen; Status prüfen", en: "Deletion failed; check status" },
  'imports.deletion_in_progress': { de: "Löschung läuft", en: "Deletion in progress" },
  'imports.deletion_unconfirmed': { de: "Löschung ungeklärt", en: "Deletion unconfirmed" },
  'imports.discard_import': { de: "Import verwerfen", en: "Discard import" },
  'imports.discard_import_ellipsis': { de: "Import verwerfen …", en: "Discard import …" },
  'imports.discard_selection': { de: "Auswahl verwerfen …", en: "Discard selection …" },
  'imports.documents_are_retained_until_explicitly_deleted_permanently': { de: "Dokumente bleiben bis zur ausdrücklichen endgültigen Löschung erhalten.", en: "Documents are retained until explicitly deleted permanently." },
  'imports.download_template': { de: "Vorlage herunterladen", en: "Download template" },
  'imports.drop_or_select_files_here_md_markdown_txt': { de: "Dateien hier ablegen oder auswählen (MD, MARKDOWN, TXT).", en: "Drop or select files here (MD, MARKDOWN, TXT)." },
  'imports.drop_or_select_files_here_pdf_zip_md_markdown_txt': { de: "Dateien hier ablegen oder auswählen (PDF, ZIP, MD, MARKDOWN, TXT).", en: "Drop or select files here (PDF, ZIP, MD, MARKDOWN, TXT)." },
  'imports.eligible_documents': { de: "{eligible} von {selected} ausgewählten Dokumenten können wiederhergestellt oder endgültig gelöscht werden.", en: "{eligible} of {selected} selected documents can be restored or permanently deleted." },
  'imports.error_many': { de: "{count} Fehler", en: "{count} errors" },
  'imports.error_one': { de: "{count} Fehler", en: "{count} error" },
  'imports.errors_occurred_during_import': { de: "Beim Import sind Fehler aufgetreten", en: "Errors occurred during import" },
  'imports.export_the_documents_as_pdfs_first': { de: "Bitte exportiere die Dokumente zunächst als PDF.", en: "Export the documents as PDFs first." },
  'imports.failed': { de: "Fehlgeschlagen", en: "Failed" },
  'imports.files_md_markdown_txt': { de: "Dateien (.md, .markdown, .txt)", en: "Files (.md, .markdown, .txt)" },
  'imports.files_were_skipped': { de: "Dateien wurden übersprungen", en: "Files were skipped" },
  'imports.first_complete_the_pending_assignments_or_close_the_dialog_and_drag_files_into_the_overview': { de: "Bitte zuerst die offenen Zuordnungen abschließen oder den Dialog schließen und Dateien in die Übersicht ziehen.", en: "First complete the pending assignments or close the dialog and drag files into the overview." },
  'imports.for_individual_assignment_or_reviewing_details': { de: "Für die Einzelzuordnung oder zum Prüfen der Details.", en: "For individual assignment or reviewing details." },
  'imports.format_help': { de: "Formathilfe anzeigen", en: "Show format help" },
  'imports.import': { de: "Importieren", en: "Import" },
  'imports.import_aborted': { de: "Import abgebrochen", en: "Import aborted" },
  'imports.import_complete': { de: "Import abgeschlossen", en: "Import complete" },
  'imports.import_failed': { de: "Import fehlgeschlagen.", en: "Import failed." },
  'imports.import_not_fully_completed': { de: "Import nicht vollständig ausgeführt", en: "Import not fully completed" },
  'imports.import_not_fully_confirmed': { de: "Import nicht vollständig bestätigt", en: "Import not fully confirmed" },
  'imports.import_report': { de: "Importbericht", en: "Import report" },
  'imports.import_results': { de: "Importergebnisse", en: "Import results" },
  'imports.import_with_notices': { de: "Import mit Hinweisen", en: "Import with notices" },
  'imports.ku_document': { de: "ein Dokument und", en: "starts a document and" },
  'imports.ku_intro': { de: "Im KU-Format beginnt", en: "In the KU format," },
  'imports.ku_page': { de: "eine Seite. Datum, Titel, Tags und Thema können vor der ersten Seite stehen. Eine Datei kann mehrere Dokumente enthalten. MiniDocs akzeptiert auch Page, Date, Title und Topic.", en: "starts a page. Date, Title, Tags and Topic may appear before the first page. A file can contain multiple documents. For compatibility with the original KU application, use the German keywords Seite, Datum, Titel and Thema." },
  'imports.loading_imports': { de: "Importe werden geladen …", en: "Loading imports …" },
  'imports.many_pending': { de: "{count} wartende Transkripte", en: "{count} pending transcripts" },
  'imports.match_number': { de: " · Treffer {number}", en: " · Match {number}" },
  'imports.matching_pdf': { de: "Passendes PDF", en: "Matching PDF" },
  'imports.more_imports': { de: "Weitere Importe", en: "More imports" },
  'imports.multiple_matching_pdfs_please_select_one': { de: "Mehrere passende PDFs. Bitte auswählen.", en: "Multiple matching PDFs. Please select one." },
  'imports.multiple_pdfs_have_the_same_name_choose_the_intended_document': { de: "Mehrere gleichnamige PDFs. Bitte entscheide, welches Dokument gemeint ist.", en: "Multiple PDFs have the same name. Choose the intended document." },
  'imports.multiple_pdfs_have_the_same_name_select_the_correct_document': { de: "Mehrere gleichnamige PDFs vorhanden. Bitte wähle das richtige Dokument.", en: "Multiple PDFs have the same name. Select the correct document." },
  'imports.new_import_files': { de: "Neue Importdateien", en: "New import files" },
  'imports.new_transcript_files': { de: "Neue Transkriptdateien", en: "New transcript files" },
  'imports.no_changes_to_the_document_collection': { de: " · Keine Änderungen am Dokumentbestand", en: " · No changes to the document collection" },
  'imports.no_matching_pdf_available_the_import_remains_pending': { de: "Kein passendes PDF vorhanden. Der Import bleibt vorgemerkt.", en: "No matching PDF available. The import remains pending." },
  'imports.no_matching_pdf_available_waiting_for_pdf_import': { de: "Kein passendes PDF verfügbar. Wartet auf PDF-Import.", en: "No matching PDF available. Waiting for PDF import." },
  'imports.no_matching_pdf_in_the_selection_the_imports_are_retained': { de: "Kein passendes PDF in der Auswahl. Die Importe bleiben erhalten.", en: "No matching PDF in the selection. The imports are retained." },
  'imports.no_matching_pdf_is_available_in_the_current_overview_the_import_is_retained': { de: "Kein passendes PDF in der aktuellen Übersicht verfügbar. Der Import bleibt erhalten.", en: "No matching PDF is available in the current overview. The import is retained." },
  'imports.no_pending_transcripts': { de: "Keine wartenden Transkripte.", en: "No pending transcripts." },
  'imports.not_started': { de: "Nicht gestartet", en: "Not started" },
  'imports.one_pending': { de: "1 wartendes Transkript", en: "1 pending transcript" },
  'imports.one_unconfirmed_delete': { de: "1 ungeklärter Löschvorgang", en: "1 unconfirmed deletion" },
  'imports.pages_short': { de: "S.", en: "pp." },
  'imports.pdf_import_in_progress': { de: "PDF-Import läuft …", en: "PDF import in progress …" },
  'imports.pdf_many': { de: "{count} PDFs importiert", en: "{count} PDFs imported" },
  'imports.pdf_one': { de: "{count} PDF importiert", en: "{count} PDF imported" },
  'imports.pdf_suggestion_prefix': { de: "PDF-Vorschlag: ", en: "Suggested PDF: " },
  'imports.pending_many': { de: "{count} offene Zuordnungen", en: "{count} pending assignments" },
  'imports.pending_one': { de: "{count} offene Zuordnung", en: "{count} pending assignment" },
  'imports.pending_transcript_assignments': { de: "Offene Transkriptzuordnungen", en: "Pending transcript assignments" },
  'imports.pending_transcripts': { de: "Wartende Transkripte", en: "Pending transcripts" },
  'imports.purge_many': { de: "{count} ausgewählte Dokumente werden einzeln dauerhaft gelöscht und können nicht wiederhergestellt werden.", en: "{count} selected documents will be individually permanently deleted and cannot be restored." },
  'imports.purged_many': { de: "{count} Dokumente endgültig gelöscht.", en: "{count} documents permanently deleted." },
  'imports.purged_one': { de: "{count} Dokument endgültig gelöscht.", en: "{count} document permanently deleted." },
  'imports.read_many': { de: "{count} Transkripte eingelesen.", en: "{count} transcripts read." },
  'imports.read_one': { de: "{count} Transkript eingelesen.", en: "{count} transcript read." },
  'imports.recovery_title': { de: "Löschvorgang {id}: Status ungeklärt", en: "Deletion request {id}: status unconfirmed" },
  'imports.recovery_without_document': { de: " · {label} ohne Dokument", en: " · {label} without document" },
  'imports.replace_confirmation_suffix': { de: " · Ersetzen bestätigen", en: " · Confirm replacement" },
  'imports.replace_existing_transcript': { de: "Vorhandenes Transkript ersetzen", en: "Replace existing transcript" },
  'imports.request_label': { de: "· Vorgang", en: "· Request" },
  'imports.requests_processed': { de: "{count} Anfragen bearbeitet. ", en: "{count} requests processed. " },
  'imports.requests_unconfirmed': { de: "{count} nicht bestätigt; bitte Status und aktuelle Daten prüfen.", en: "{count} unconfirmed; check status and current data." },
  'imports.restore': { de: "Wiederherstellen", en: "Restore" },
  'imports.restored_many': { de: "{count} Dokumente wiederhergestellt.", en: "{count} documents restored." },
  'imports.restored_one': { de: "{count} Dokument wiederhergestellt.", en: "{count} document restored." },
  'imports.review_assignment': { de: "Zuordnung prüfen", en: "Review assignment" },
  'imports.review_pending_assignments': { de: "Offene Zuordnungen prüfen", en: "Review pending assignments" },
  'imports.review_the_notices_for_the_affected_files': { de: "Prüfe die Hinweise zu den betroffenen Dateien.", en: "Review the notices for the affected files." },
  'imports.review_the_pending_assignments_if_a_pdf_is_missing_import_it_from_the_document_overview': { de: "Prüfe die offenen Zuordnungen. Fehlt ein PDF, importiere es über die Dokumentübersicht.", en: "Review the pending assignments. If a PDF is missing, import it from the document overview." },
  'imports.select_files': { de: "Dateien auswählen", en: "Select files" },
  'imports.select_import': { de: "Import auswählen", en: "Select import" },
  'imports.select_import_name': { de: "Auswählen: {name}", en: "Select: {name}" },
  'imports.selection_count': { de: "{count} ausgewählt", en: "{count} selected" },
  'imports.skipped': { de: "Übersprungen", en: "Skipped" },
  'imports.skipped_many': { de: " · {count} Dateien übersprungen", en: " · {count} files skipped" },
  'imports.skipped_one': { de: " · {count} Datei übersprungen", en: " · {count} file skipped" },
  'imports.suggestion_newly_imported_pdf_from_the_same_zip_the_assignment_must_be_confirmed': { de: "Vorschlag: neu importiertes PDF aus demselben ZIP. Die Zuordnung muss bestätigt werden.", en: "Suggestion: newly imported PDF from the same ZIP. The assignment must be confirmed." },
  'imports.technical_diagnostics': { de: "Technische Diagnose", en: "Technical diagnostics" },
  'imports.the_files_have_already_been_read_if_a_matching_pdf_is_missing_close_this_dialog_and_upload_it_in_the_document_overview_pending_transcripts_are_retained': { de: "Die Dateien wurden bereits eingelesen. Fehlt ein passendes PDF, schließe diesen Dialog und lade es in der Dokumentübersicht hoch. Wartende Transkripte bleiben vorgemerkt.", en: "The files have already been read. If a matching PDF is missing, close this dialog and upload it in the document overview. Pending transcripts are retained." },
  'imports.the_operation_could_not_be_completed_safely_check_its_status': { de: "Der Vorgang konnte nicht sicher abgeschlossen werden. Bitte den Status prüfen.", en: "The operation could not be completed safely. Check its status." },
  'imports.the_pdf_already_has_a_transcript_replacing_it_removes_its_existing_pages': { de: "Das PDF besitzt bereits ein Transkript. Beim Ersetzen gehen dessen bisherige Seiten verloren.", en: "The PDF already has a transcript. Replacing it removes its existing pages." },
  'imports.the_pdf_already_has_a_transcript_replacing_it_removes_the_existing_transcript_pages': { de: "Das PDF besitzt bereits ein Transkript. Beim Ersetzen gehen dessen bisherigen Transkriptseiten verloren.", en: "The PDF already has a transcript. Replacing it removes the existing transcript pages." },
  'imports.the_saved_imported_pages_will_be_permanently_discarded': { de: "Die gespeicherten Importseiten werden endgültig verworfen.", en: "The saved imported pages will be permanently discarded." },
  'imports.the_selected_document_will_be_permanently_deleted_and_cannot_be_restored': { de: "Das ausgewählte Dokument wird dauerhaft gelöscht und kann nicht wiederhergestellt werden.", en: "The selected document will be permanently deleted and cannot be restored." },
  'imports.the_selected_imported_pages_will_be_permanently_discarded': { de: "Die ausgewählten Importseiten werden endgültig verworfen.", en: "The selected imported pages will be permanently discarded." },
  'imports.the_transcript_contains_pages_outside_the_document': { de: "Das Transkript enthält Seiten außerhalb des Dokuments.", en: "The transcript contains pages outside the document." },
  'imports.the_transcript_will_be_assigned_to_the_selected_pdf': { de: "Das Transkript wird dem ausgewählten PDF zugeordnet.", en: "The transcript will be assigned to the selected PDF." },
  'imports.the_trash_is_empty': { de: "Der Papierkorb ist leer.", en: "The trash is empty." },
  'imports.this_action_cannot_be_undone': { de: "Diese Aktion ist unwiderruflich.", en: "This action cannot be undone." },
  'imports.transcript_formats': { de: "Transkriptformate", en: "Transcript formats" },
  'imports.transcripts_require_assignment': { de: "Transkripte brauchen eine Zuordnung", en: "Transcripts require assignment" },
  'imports.trash_document_count_many': { de: "{count} Dokumente im Papierkorb · {selected} ausgewählt", en: "{count} documents in trash · {selected} selected" },
  'imports.trash_document_count_one': { de: "{count} Dokument im Papierkorb · {selected} ausgewählt", en: "{count} document in trash · {selected} selected" },
  'imports.unconfirmed': { de: "Unbestätigt", en: "Unconfirmed" },
  'imports.unconfirmed_deletes': { de: "{count} ungeklärte Löschvorgänge", en: "{count} unconfirmed deletions" },
  'imports.update_failed_reload_the_data': { de: "Aktualisierung fehlgeschlagen. Bitte die Daten neu laden.", en: "Update failed. Reload the data." },
  'imports.updating_trash': { de: "Papierkorb wird aktualisiert …", en: "Updating trash …" },
  'imports.versioned_format': { de: "Das versionierte MiniDocs-Format beginnt mit einer Formatkennung und speichert Metadaten und Seitentexte als JSON. Verwende dafür den MiniDocs-Export, damit auch Leerzeilen und Markdown-Überschriften im Seitentext erhalten bleiben. Das KU-Original unterstützt diese Erweiterung möglicherweise nicht. Verwende für KU die Vorlage unten.", en: "The versioned MiniDocs format begins with a format identifier and stores metadata and page text as JSON. Use MiniDocs export to retain blank lines and Markdown headings in page text. The original KU application may not support this extension. Use the template below for KU." },
  'imports.word_file_was_not_imported': { de: "Word-Datei wurde nicht importiert", en: "Word file was not imported" },
  'imports.word_files_were_not_imported': { de: "Word-Dateien wurden nicht importiert", en: "Word files were not imported" },
  'imports.word_skip': { de: "Word-Dateien werden nicht importiert. Bitte als PDF exportieren.", en: "Word files are not imported. Export as PDF first." },
  'imports.unsupported_file': { de: "Dieser Dateityp wird nicht unterstützt.", en: "This file type is not supported." },
  'imports.source_topic_not_applied': { de: "Quellthema nicht übernommen.", en: "Source topic was not applied." },
  'imports.source_date_not_applied': { de: "Quelldatum nicht übernommen.", en: "Source date was not applied." },
  'imports.source_title_not_applied': { de: "Quelltitel nicht übernommen.", en: "Source title was not applied." },
  'imports.previous_import_unresolved': { de: "Der vorherige Import muss geklärt werden.", en: "The previous import must be resolved." },
  'imports.import_unconfirmed_stop': { de: "{name}: Import nicht bestätigt. Bitte prüfe den Importeingang vor einem erneuten Import. Weitere Blöcke wurden nicht gesendet.", en: "{name}: Import unconfirmed. Check pending imports before importing again. No further blocks were sent." },
  'imports.import_count_confirmed': { de: "{count} Transkriptimporte bestätigt.", en: "{count} transcript imports confirmed." },
  'imports.transcript_assigned': { de: "Transkript zugeordnet.", en: "Transcript assigned." },
  'imports.other_metadata_not_applied': { de: "Weitere Quellmetadaten wurden nicht übernommen.", en: "Other source metadata was not applied." },
  'imports.assignment_unconfirmed_pdf': { de: "Zuordnung nicht bestätigt. Bitte prüfe den aktualisierten Importeingang und das PDF.", en: "Assignment unconfirmed. Check the updated pending imports and the PDF." },
  'imports.assignment_unconfirmed': { de: "Zuordnung nicht bestätigt. Bitte prüfe den Importeingang.", en: "Assignment unconfirmed. Check pending imports." },
  'imports.transcripts_assigned_one': { de: "{count} Transkript zugeordnet.", en: "{count} transcript assigned." },
  'imports.transcripts_assigned_many': { de: "{count} Transkripte zugeordnet.", en: "{count} transcripts assigned." },
  'imports.part_requires_decision': { de: "Ein Teil der Auswahl benötigt noch eine Entscheidung.", en: "Part of the selection still requires a decision." },
  'imports.transcript_discarded': { de: "Transkript verworfen.", en: "Transcript discarded." },
  'imports.discard_unconfirmed': { de: "Verwerfen nicht bestätigt.", en: "Discard unconfirmed." },
  'imports.discard_unconfirmed_stop': { de: "Verwerfen nicht bestätigt. Weitere Importe wurden nicht verworfen. Bitte prüfe den aktualisierten Importeingang.", en: "Discard unconfirmed. No further imports were discarded. Check the updated pending imports." },
  'imports.discard_count': { de: "{count} Transkriptimporte verworfen.", en: "{count} transcript imports discarded." },
  'imports.transcript_import_discarded': { de: "Transkriptimport verworfen.", en: "Transcript import discarded." },
  'imports.discard_unconfirmed_review': { de: "Verwerfen nicht bestätigt. Bitte prüfe den aktualisierten Importeingang.", en: "Discard unconfirmed. Check the updated pending imports." },
  'operation.not_confirmed_count': { de: "{count} nicht bestätigt.", en: "{count} not confirmed." },
  'operation.document': { de: "Dokument", en: "Document" },
  'operation.no_further_files_were_accepted_close_the_import_dialog_first': { de: "Weitere Dateien wurden nicht übernommen. Schließe zuerst den Importdialog.", en: "No further files were accepted. Close the import dialog first." },
  'operation.close_the_open_dialog_or_wait_for_the_current_operation_to_finish': { de: "Schließe den offenen Dialog oder warte auf den laufenden Vorgang.", en: "Close the open dialog or wait for the current operation to finish." },
  'operation.import_cancelled': { de: "Import abgebrochen.", en: "Import cancelled." },
  'operation.the_previous_transcript_import_must_be_resolved': { de: "Der vorherige Transkriptimport muss geklärt werden.", en: "The previous transcript import must be resolved." },
  'operation.a_pdf_upload_is_unresolved_or_could_not_be_started': { de: "Ein PDF-Upload ist ungeklärt oder konnte nicht gestartet werden.", en: "A PDF upload is unresolved or could not be started." },
  'operation.the_accompanying_pdf_was_not_imported_successfully_check_the_file_and_import_it_again_with_the_transcript': { de: "Das mitgelieferte PDF wurde nicht erfolgreich importiert. Bitte prüfe die Datei und importiere sie mit dem Transkript erneut.", en: "The accompanying PDF was not imported successfully. Check the file and import it again with the transcript." },
  'operation.the_transcript_import_could_not_be_confirmed': { de: "Der Transkriptimport konnte nicht bestätigt werden.", en: "The transcript import could not be confirmed." },
  'operation.pending_transcripts': { de: "Vorgemerkte Transkripte", en: "Pending transcripts" },
  'operation.import_review': { de: "Importprüfung", en: "Import review" },
  'operation.the_review_could_not_be_confirmed_check_pending_imports': { de: "Die Prüfung konnte nicht bestätigt werden. Bitte prüfe den Importeingang.", en: "The review could not be confirmed. Check pending imports." },
  'operation.no_importable_content_found': { de: "Keine importierbaren Inhalte gefunden.", en: "No importable content found." },
  'operation.the_import_could_not_be_prepared': { de: "Import konnte nicht vorbereitet werden.", en: "The import could not be prepared." },
  'operation.the_dialog_was_closed_before_import': { de: "Dialog vor dem Import geschlossen.", en: "The dialog was closed before import." },
  'operation.an_import_or_download_is_already_being_processed': { de: "Ein Import oder Download wird bereits verarbeitet.", en: "An import or download is already being processed." },
  'operation.a_zip_export_may_contain_at_most_100_documents': { de: "Für einen ZIP-Export sind höchstens 100 Dokumente zulässig.", en: "A ZIP export may contain at most 100 documents." },
  'operation.this_topic_and_its_subtopics_contain_no_documents': { de: "Dieses Thema einschließlich seiner Unterthemen enthält keine Dokumente.", en: "This topic and its subtopics contain no documents." },
  'operation.the_selected_document_has_no_filename': { de: "Für das ausgewählte Dokument fehlt der Dateiname.", en: "The selected document has no filename." },
  'operation.pdf_download_prepared': { de: "PDF-Download vorbereitet.", en: "PDF download prepared." },
  'operation.zip_export_prepared': { de: "ZIP-Export vorbereitet.", en: "ZIP export prepared." },
  'operation.the_download_could_not_be_prepared': { de: "Der Download konnte nicht vorbereitet werden.", en: "The download could not be prepared." },
  'operation.count_documents_in_the_trash_suffix': { de: "{count} Dokumente im Papierkorb.{suffix}", en: "{count} documents in the trash.{suffix}" },
  'operation.reload_demo_data_local_changes_and_imports_will_be_lost': { de: "Demo-Daten neu laden? Lokale Änderungen und Importe gehen verloren.", en: "Reload demo data? Local changes and imports will be lost." },
  'operation.pdf_files_are_not_yet_available_in_this_version': { de: "PDF-Dateien sind in diesem Ausbaustand noch nicht verfügbar.", en: "PDF files are not yet available in this version." },
  'operation.a_topic_cannot_be_moved_there': { de: "Ein Thema kann nicht dorthin verschoben werden.", en: "A topic cannot be moved there." },
  'operation.topic_moved': { de: "Thema verschoben.", en: "Topic moved." },
  'operation.the_selected_destination_is_not_allowed': { de: "Das gewählte Ziel ist nicht zulässig.", en: "The selected destination is not allowed." },
  'operation.this_topic_no_longer_exists': { de: "Dieses Thema existiert nicht mehr.", en: "This topic no longer exists." },
  'operation.1_document_moved': { de: "1 Dokument verschoben", en: "1 document moved" },
  'operation.count_documents_moved': { de: "{count} Dokumente verschoben", en: "{count} documents moved" },
  'operation.wait_until_the_pdfs_have_been_processed': { de: "Bitte warte, bis die PDFs verarbeitet sind.", en: "Wait until the PDFs have been processed." },
  'operation.system_topics_cannot_be_deleted': { de: "Systemthemen können nicht gelöscht werden.", en: "System topics cannot be deleted." },
  'operation.this_topic_contains_documents_and_subtopics_move_the_documents_and_remove_the_subtopics_first': { de: "Dieses Thema enthält Dokumente und Unterthemen. Bitte zuerst Dokumente verschieben und Unterthemen entfernen.", en: "This topic contains documents and subtopics. Move the documents and remove the subtopics first." },
  'operation.this_topic_contains_documents_move_the_documents_first': { de: "Dieses Thema enthält Dokumente. Bitte zuerst die Dokumente verschieben.", en: "This topic contains documents. Move the documents first." },
  'operation.this_topic_contains_subtopics_remove_the_subtopics_first': { de: "Dieses Thema enthält Unterthemen. Bitte zuerst die Unterthemen entfernen.", en: "This topic contains subtopics. Remove the subtopics first." },
  'operation.this_topic_name_is_reserved_at_the_root_level': { de: "Dieser Themenname ist auf der Hauptebene reserviert.", en: "This topic name is reserved at the root level." },
  'operation.a_topic_with_this_name_already_exists_at_this_level': { de: "Ein Thema mit diesem Namen existiert bereits auf dieser Ebene.", en: "A topic with this name already exists at this level." },
  'operation.unambiguously_assigned': { de: "Eindeutig zugeordnet.", en: "Unambiguously assigned." },
  'operation.1_document_in_the_trash': { de: "1 Dokument im Papierkorb.", en: "1 document in the trash." },
  'operation.count_documents_in_the_trash': { de: "{count} Dokumente im Papierkorb.", en: "{count} documents in the trash." },
  'operation.pdf_and_transcript_from_the_same_zip_unambiguously_assigned': { de: "PDF und Transkript aus demselben ZIP eindeutig zugeordnet.", en: "PDF and transcript from the same ZIP unambiguously assigned." },
  'operation.the_archive_assignment_cannot_be_made_safely_check_the_pdf_and_transcript_pages': { de: "Archivzuordnung nicht sicher möglich. Bitte PDF und Transkriptseiten prüfen.", en: "The archive assignment cannot be made safely. Check the PDF and transcript pages." },
  'operation.import_discarded': { de: "Import verworfen.", en: "Import discarded." },
  'operation.the_import_is_no_longer_pending_check_pending_imports': { de: "Der Import ist nicht mehr vorgemerkt. Bitte prüfe den Importeingang.", en: "The import is no longer pending. Check pending imports." },
  'operation.the_document_has_changed_in_the_meantime_the_import_remains_pending': { de: "Das Dokument wurde inzwischen geändert. Der Import bleibt vorgemerkt.", en: "The document has changed in the meantime. The import remains pending." },
  'operation.a_transcript_already_exists_confirm_replacement_the_import_remains_pending': { de: "Es ist bereits ein Transkript vorhanden. Bestätige das Ersetzen; der Import bleibt vorgemerkt.", en: "A transcript already exists. Confirm replacement; the import remains pending." },
  'operation.the_transcript_contains_pages_outside_the_document_the_import_remains_pending': { de: "Das Transkript enthält Seiten außerhalb des Dokuments. Der Import bleibt vorgemerkt.", en: "The transcript contains pages outside the document. The import remains pending." },
  'operation.manually_assigned': { de: "Manuell zugeordnet.", en: "Manually assigned." },
  'operation.documents_cannot_be_moved_there': { de: "Dokumente können nicht dorthin verschoben werden.", en: "Documents cannot be moved there." },
  'operation.the_documents_are_already_assigned_to_this_topic': { de: "Dokumente sind bereits diesem Thema zugeordnet.", en: "The documents are already assigned to this topic." },
  'operation.move_undone': { de: "Verschiebung rückgängig gemacht.", en: "Move undone." },
  'operation.the_search_page_sequence_repeats': { de: "Die Seitenfolge der Suche wiederholt sich.", en: "The search page sequence repeats." },
  'operation.the_zip_filename_is_invalid_or_unsafe': { de: "Der ZIP-Dateiname ist ungültig oder unsicher.", en: "The ZIP filename is invalid or unsafe." },
  'operation.the_zip_filename_is_invalid': { de: "Der ZIP-Dateiname ist ungültig.", en: "The ZIP filename is invalid." },
  'operation.invalid_page_sequence_in_pending_imports': { de: "Ungültige Seitenfolge im Importeingang.", en: "Invalid page sequence in pending imports." },
  'operation.further_assignments_could_not_be_reviewed_detail': { de: "Weitere Zuordnungen konnten nicht geprüft werden: {detail}", en: "Further assignments could not be reviewed: {detail}" },
  'operation.several_possible_pdfs_review_the_assignment': { de: "Mehrere mögliche PDFs. Bitte prüfe die Zuordnung.", en: "Several possible PDFs. Review the assignment." },
  'operation.no_matching_pdf_available': { de: "Kein passendes PDF verfügbar.", en: "No matching PDF available." },
  'operation.the_import_version_is_not_confirmed': { de: "Die Version des Imports ist nicht bestätigt.", en: "The import version is not confirmed." },
  'operation.the_pdf_already_contains_a_transcript': { de: "Das PDF enthält bereits ein Transkript.", en: "The PDF already contains a transcript." },
  'operation.the_transcript_version_is_not_confirmed': { de: "Die Transkriptversion ist nicht bestätigt.", en: "The transcript version is not confirmed." },
  'operation.the_assignment_was_not_conclusively_confirmed': { de: "Die Zuordnung wurde nicht eindeutig bestätigt.", en: "The assignment was not conclusively confirmed." },
  'operation.assigned_some_source_metadata_was_not_applied': { de: "Zugeordnet. Einzelne Quellmetadaten wurden nicht übernommen.", en: "Assigned. Some source metadata was not applied." },
  'operation.automatically_assigned': { de: "Automatisch zugeordnet.", en: "Automatically assigned." },
  'operation.the_pdf_assignment_or_version_has_changed_check_pending_imports': { de: "PDF, Zuordnung oder Version hat sich geändert. Bitte prüfe den Importeingang.", en: "The PDF, assignment or version has changed. Check pending imports." },
  'operation.the_assignment_could_not_be_checked': { de: "Die Zuordnung konnte nicht geprüft werden.", en: "The assignment could not be checked." },
  'operation.assignment_unconfirmed_check_pending_imports': { de: "Zuordnung unbestätigt. Bitte prüfe den Importeingang.", en: "Assignment unconfirmed. Check pending imports." },
  'operation.the_demo_pdf_contains_unsupported_characters': { de: "Das Demo-PDF enthält nicht unterstützte Zeichen.", en: "The demo PDF contains unsupported characters." },
  'operation.the_document_has_no_valid_synthetic_demo_source': { de: "Das Dokument besitzt keine zulässige synthetische Demoquelle.", en: "The document has no valid synthetic demo source." },
  'operation.invalid_page_count_for_the_demo_pdf': { de: "Ungültige Seitenzahl für das Demo-PDF.", en: "Invalid page count for the demo PDF." },
  'operation.the_demo_source_contains_more_pages_than_the_document': { de: "Die Demoquelle enthält mehr Seiten als das Dokument.", en: "The demo source contains more pages than the document." },
  'operation.the_document_title_is_too_long_for_the_demo_pdf': { de: "Der Dokumenttitel ist für das Demo-PDF zu lang.", en: "The document title is too long for the demo PDF." },
  'operation.invalid_transcript_pages_for_the_demo_pdf': { de: "Ungültige Transkriptseiten für das Demo-PDF.", en: "Invalid transcript pages for the demo PDF." },
  'operation.the_demo_pdf_exceeds_the_file_size_limit': { de: "Das Demo-PDF überschreitet die Dateigröße.", en: "The demo PDF exceeds the file size limit." },
  'operation.page_page_contains_too_much_text_for_the_demo_pdf': { de: "Seite {page} enthält zu viel Text für das Demo-PDF.", en: "Page {page} contains too much text for the demo PDF." },
  'operation.an_archive_operation_is_already_running': { de: "Ein Archivvorgang läuft bereits.", en: "An archive operation is already running." },
  'operation.the_pdf_filename_cannot_be_safely_archived': { de: "Der PDF-Dateiname kann nicht sicher archiviert werden.", en: "The PDF filename cannot be safely archived." },
  'operation.the_selection_contains_too_many_pdf_files': { de: "Die Auswahl enthält zu viele PDF-Dateien.", en: "The selection contains too many PDF files." },
  'operation.name_invalid_pdf_size_or_larger_than_25_mib': { de: "{name}: Ungültige PDF-Größe oder mehr als 25 MiB.", en: "{name}: Invalid PDF size or larger than 25 MiB." },
  'operation.the_zip_archive_exceeds_100_mib': { de: "Das ZIP-Archiv überschreitet 100 MiB.", en: "The ZIP archive exceeds 100 MiB." },
  'operation.the_zip_archive_exceeds_the_total_size_limit': { de: "Das ZIP-Archiv überschreitet die Gesamtgrößengrenze.", en: "The ZIP archive exceeds the total size limit." },
  'operation.name_the_pdf_exceeds_the_remaining_limit': { de: "{name}: Die PDF-Datei überschreitet das verbleibende Limit.", en: "{name}: The PDF exceeds the remaining limit." },
  'operation.transcript_page_too_large': { de: "Transkriptseite zu groß.", en: "Transcript page too large." },
  'operation.the_transcript_export_exceeds_the_total_limit': { de: "Der Transkriptexport überschreitet die Gesamtgrenze.", en: "The transcript export exceeds the total limit." },
  'operation.the_transcript_export_exceeds_10_mib': { de: "Der Transkriptexport überschreitet 10 MiB.", en: "The transcript export exceeds 10 MiB." },
  'operation.the_zip_entry_cannot_be_safely_validated': { de: "ZIP-Eintrag kann nicht sicher geprüft werden.", en: "The ZIP entry cannot be safely validated." },
  'operation.encrypted_linked_or_multipart_zip_entries_are_not_allowed': { de: "Verschlüsselte, verknüpfte oder mehrteilige ZIP-Einträge sind nicht zulässig.", en: "Encrypted, linked or multipart ZIP entries are not allowed." },
  'operation.the_zip_file_uses_an_unsupported_compression_method': { de: "Die ZIP-Datei verwendet ein nicht unterstütztes Kompressionsverfahren.", en: "The ZIP file uses an unsupported compression method." },
  'operation.a_zip_entry_exceeds_a_safety_limit': { de: "Ein ZIP-Eintrag überschreitet ein Sicherheitslimit.", en: "A ZIP entry exceeds a safety limit." },
  'operation.a_zip_entry_exceeds_the_compression_ratio_limit': { de: "Ein ZIP-Eintrag überschreitet das Kompressionsverhältnis.", en: "A ZIP entry exceeds the compression ratio limit." },
  'operation.a_zip_directory_contains_unexpected_data': { de: "Ein ZIP-Verzeichnis enthält unerwartete Daten.", en: "A ZIP directory contains unexpected data." },
  'operation.a_zip_entry_has_an_inconsistent_local_header': { de: "Ein ZIP-Eintrag besitzt einen widersprüchlichen lokalen Header.", en: "A ZIP entry has an inconsistent local header." },
  'operation.a_zip_entry_exceeds_its_declared_size': { de: "Ein ZIP-Eintrag überschreitet seine deklarierte Größe.", en: "A ZIP entry exceeds its declared size." },
  'operation.the_zip_entry_is_incomplete_or_invalid': { de: "ZIP-Eintrag ist unvollständig oder fehlerhaft.", en: "The ZIP entry is incomplete or invalid." },
  'operation.the_import_exceeds_the_file_count_limit': { de: "Der Import überschreitet die Dateigrenze.", en: "The import exceeds the file count limit." },
  'operation.the_zip_archives_exceed_100_mib_in_total_or_are_empty': { de: "Die ZIP-Archive überschreiten zusammen 100 MiB oder sind leer.", en: "The ZIP archives exceed 100 MiB in total or are empty." },
  'operation.invalid_pdf_filename_in_the_transcript': { de: "Ungültiger PDF-Dateiname im Transkript.", en: "Invalid PDF filename in the transcript." },
  'operation.several_transcript_files_reference_the_same_pdf_filename': { de: "Mehrere Transkriptdateien verweisen auf denselben PDF-Dateinamen.", en: "Several transcript files reference the same PDF filename." },
  'operation.the_import_contains_duplicate_filenames': { de: "Der Import enthält doppelte Dateinamen.", en: "The import contains duplicate filenames." },
  'operation.the_import_exceeds_the_file_or_total_size_limit': { de: "Der Import überschreitet die Datei- oder Gesamtgrößengrenze.", en: "The import exceeds the file or total size limit." },
  'operation.the_import_exceeds_the_pdf_file_count_limit': { de: "Der Import überschreitet die PDF-Dateigrenze.", en: "The import exceeds the PDF file count limit." },
  'operation.the_transcripts_exceed_10_mib_in_total': { de: "Transkripte überschreiten zusammen 10 MiB.", en: "The transcripts exceed 10 MiB in total." },
  'operation.the_zip_archive_contains_duplicate_paths': { de: "Das ZIP-Archiv enthält doppelte Pfade.", en: "The ZIP archive contains duplicate paths." },
  'operation.the_compressed_zip_entries_exceed_100_mib': { de: "Die komprimierten ZIP-Einträge überschreiten 100 MiB.", en: "The compressed ZIP entries exceed 100 MiB." },
  'operation.the_import_exceeds_200_mib_of_uncompressed_data': { de: "Der Import überschreitet 200 MiB entpackte Daten.", en: "The import exceeds 200 MiB of uncompressed data." },
  'operation.a_zip_file_path_conflicts_with_a_directory': { de: "Ein ZIP-Dateipfad kollidiert mit einem Verzeichnis.", en: "A ZIP file path conflicts with a directory." },
  'operation.a_zip_path_is_used_as_both_a_file_and_a_directory': { de: "Ein ZIP-Pfad wird zugleich als Datei und Verzeichnis verwendet.", en: "A ZIP path is used as both a file and a directory." },
  'operation.a_zip_file_path_already_contains_a_subdirectory': { de: "Ein ZIP-Dateipfad enthält bereits ein Unterverzeichnis.", en: "A ZIP file path already contains a subdirectory." },
  'operation.nested_zip_archives_are_not_allowed': { de: "Verschachtelte ZIP-Archive sind nicht zulässig.", en: "Nested ZIP archives are not allowed." },
  'operation.the_zip_archive_contains_duplicate_filenames': { de: "Das ZIP-Archiv enthält doppelte Dateinamen.", en: "The ZIP archive contains duplicate filenames." },
  'operation.a_transcript_exceeds_10_mib': { de: "Ein Transkript überschreitet 10 MiB.", en: "A transcript exceeds 10 MiB." },
  'operation.unsupported_zip_entry_name': { de: "Nicht unterstützter ZIP-Eintrag: {name}", en: "Unsupported ZIP entry: {name}" },
  'operation.the_zip_archive_is_empty_or_structurally_ambiguous': { de: "Das ZIP-Archiv ist leer oder strukturell nicht eindeutig.", en: "The ZIP archive is empty or structurally ambiguous." },
  'operation.empty_companion_file': { de: "Leere Begleitdatei.", en: "Empty companion file." },
  'operation.zip_structure_checked_see_the_entries_for_file_results': { de: "ZIP-Struktur geprüft. Dateiergebnisse stehen bei den Einträgen.", en: "ZIP structure checked. See the entries for file results." },
  'operation.the_import_contains_more_than_10_000_transcript_pages': { de: "Der Import enthält mehr als 10.000 Transkriptseiten.", en: "The import contains more than 10,000 transcript pages." },
  'operation.the_transcript_archive_contains_no_readable_transcript_blocks': { de: "Das Transkriptarchiv enthält keine lesbaren Transkriptblöcke.", en: "The transcript archive contains no readable transcript blocks." },
  'operation.name_pdf_larger_than_25_mib': { de: "{name}: PDF größer als 25 MiB.", en: "{name}: PDF larger than 25 MiB." },
  'operation.name_transcript_larger_than_10_mib': { de: "{name}: Transkript größer als 10 MiB.", en: "{name}: Transcript larger than 10 MiB." },
  'operation.the_import_contains_too_many_transcript_pages': { de: "Der Import enthält zu viele Transkriptseiten.", en: "The import contains too many transcript pages." },
  'operation.name_only_pdf_text_and_zip_files_are_supported': { de: "{name}: Nur PDF-, Text- und ZIP-Dateien werden unterstützt.", en: "{name}: Only PDF, text and ZIP files are supported." },
  'operation.the_import_contains_no_supported_pdf_or_transcript_files': { de: "Der Import enthält keine unterstützten PDF- oder Transkriptdateien.", en: "The import contains no supported PDF or transcript files." },
  'operation.the_tags_cannot_be_exported_as_transcript_metadata_without_loss': { de: "Die Tags können nicht verlustfrei als Transkriptmetadaten exportiert werden.", en: "The tags cannot be exported as transcript metadata without loss." },
  'operation.the_remaining_pdf_size_limit_has_been_reached': { de: "Das verbleibende PDF-Größenlimit ist erschöpft.", en: "The remaining PDF size limit has been reached." },
  'operation.the_pdf_exceeds_the_allowed_size_limit_maximum_25_mib': { de: "PDF-Datei überschreitet das zulässige Größenlimit (maximal 25 MiB).", en: "The PDF exceeds the allowed size limit (maximum 25 MiB)." },
  'operation.the_pdf_source_is_not_a_local_minidocs_address': { de: "Die PDF-Quelle ist keine lokale MiniDocs-Adresse.", en: "The PDF source is not a local MiniDocs address." },
  'operation.name_pdf_download_failed': { de: "{name}: PDF-Download fehlgeschlagen.", en: "{name}: PDF download failed." },
  'operation.the_response_is_not_a_pdf_file': { de: "Die Antwort ist keine PDF-Datei.", en: "The response is not a PDF file." },
  'operation.invalid_declared_pdf_size': { de: "Ungültige deklarierte PDF-Größe.", en: "Invalid declared PDF size." },
  'operation.the_pdf_data_stream_is_missing': { de: "Der PDF-Datenstrom fehlt.", en: "The PDF data stream is missing." },
  'operation.the_actual_pdf_size_does_not_match_the_response': { de: "Die tatsächliche PDF-Größe stimmt nicht mit der Antwort überein.", en: "The actual PDF size does not match the response." },
  'operation.name_no_exportable_pdf_source_available': { de: "{name}: Keine exportierbare PDF-Quelle verfügbar.", en: "{name}: No exportable PDF source available." },
  'operation.a_document_has_no_filename': { de: "Für ein Dokument fehlt der Dateiname.", en: "A document has no filename." },
  'operation.name_the_transcript_version_is_not_confirmed': { de: "{name}: Die Transkriptversion ist nicht bestätigt.", en: "{name}: The transcript version is not confirmed." },
  'operation.name_the_transcript_is_incomplete': { de: "{name}: Das Transkript ist unvollständig.", en: "{name}: The transcript is incomplete." },
  'operation.name_transcript_status_and_pages_are_inconsistent': { de: "{name}: Transkriptstatus und Seiten widersprechen sich.", en: "{name}: Transcript status and pages are inconsistent." },
  'operation.the_archive_structure_is_invalid': { de: "Das Archiv ist strukturell ungültig.", en: "The archive structure is invalid." },
  'operation.file_type_is_not_pdf': { de: "Dateityp ist kein PDF", en: "File type is not PDF" },
  'operation.invalid_pdf_signature': { de: "Ungültige PDF-Signatur", en: "Invalid PDF signature" },
  'operation.pdf_end_marker_is_missing_or_unreadable': { de: "PDF-Dateiende fehlt oder ist nicht lesbar", en: "PDF end marker is missing or unreadable" },
  'operation.the_pdf_is_damaged_encrypted_or_unreadable': { de: "PDF ist beschädigt, verschlüsselt oder nicht lesbar", en: "The PDF is damaged, encrypted or unreadable" },
  'operation.the_file_could_not_be_read': { de: "Datei konnte nicht gelesen werden", en: "The file could not be read" },
  'operation.the_import_exceeds_the_total_limit_for_transcript_files_10_mib': { de: "Der Import überschreitet die Gesamtgrenze für Transkriptdateien (10 MiB).", en: "The import exceeds the total limit for transcript files (10 MiB)." },
  'operation.transcript_unreadable': { de: "Transkript nicht lesbar.", en: "Transcript unreadable." },
  'operation.several_transcript_blocks_reference_the_same_pdf_filename': { de: "Mehrere Transkriptblöcke verweisen auf denselben PDF-Dateinamen.", en: "Several transcript blocks reference the same PDF filename." },
  'operation.the_topic_is_no_longer_available': { de: "Das Thema ist nicht mehr verfügbar.", en: "The topic is no longer available." },
  'operation.invalid_document_page_sequence': { de: "Ungültige Dokumentseitenfolge.", en: "Invalid document page sequence." },
  'operation.the_topic_contents_have_changed_or_are_inconsistent_export_again': { de: "Der Themenbestand hat sich geändert oder ist widersprüchlich. Bitte erneut exportieren.", en: "The topic contents have changed or are inconsistent. Export again." },
  'operation.invalid_or_repeated_document_page_sequence': { de: "Ungültige oder wiederholte Dokumentseitenfolge.", en: "Invalid or repeated document page sequence." },
  'operation.invalid_pdf_filename_in_the_transcript_export': { de: "Ungültiger PDF-Dateiname im Transkriptexport.", en: "Invalid PDF filename in the transcript export." },
  'operation.invalid_transcript_metadata': { de: "Ungültige Transkriptmetadaten.", en: "Invalid transcript metadata." },
  'operation.transcript_has_no_pages': { de: "Transkript ohne Seiten.", en: "Transcript has no pages." },
  'operation.invalid_transcript_page': { de: "Ungültige Transkriptseite.", en: "Invalid transcript page." },
  'operation.the_transcript_export_is_too_large': { de: "Transkriptexport ist zu groß.", en: "The transcript export is too large." },
  'operation.invalid_unicode_characters_in_the_transcript': { de: "Ungültige Unicode-Zeichen im Transkript.", en: "Invalid Unicode characters in the transcript." },
  'operation.transcript_file_too_large': { de: "Transkriptdatei zu groß.", en: "Transcript file too large." },
  'operation.invalid_pdf_filename': { de: "Ungültiger PDF-Dateiname.", en: "Invalid PDF filename." },
  'operation.invalid_or_duplicate_page_number': { de: "Ungültige oder doppelte Seitennummer.", en: "Invalid or duplicate page number." },
  'operation.too_many_transcript_pages': { de: "Zu viele Transkriptseiten.", en: "Too many transcript pages." },
  'operation.invalid_line_break_in_the_transcript': { de: "Ungültiger Zeilenumbruch im Transkript.", en: "Invalid line break in the transcript." },
  'operation.unknown_transcript_format_version': { de: "Unbekannte Transkriptformatversion.", en: "Unknown transcript format version." },
  'operation.invalid_document_header_in_the_transcript': { de: "Ungültiger Dokumentkopf im Transkript.", en: "Invalid document header in the transcript." },
  'operation.invalid_transcript_page_text': { de: "Ungültiger Transkriptseitentext.", en: "Invalid transcript page text." },
  'operation.invalid_json_in_the_transcript': { de: "Ungültiges JSON im Transkript.", en: "Invalid JSON in the transcript." },
  'operation.invalid_text_in_the_transcript': { de: "Ungültiger Text im Transkript.", en: "Invalid text in the transcript." },
  'operation.unsupported_transcript_format': { de: "Nicht unterstütztes Transkriptformat.", en: "Unsupported transcript format." },
  'operation.the_transcript_file_is_not_readable_as_utf_8': { de: "Die Transkriptdatei ist nicht als UTF-8 lesbar.", en: "The transcript file is not readable as UTF-8." },
  'operation.no_transcript_blocks_found': { de: "Keine Transkriptblöcke gefunden.", en: "No transcript blocks found." },
  'operation.invalid_local_deletion_context': { de: "Ungültiger lokaler Löschkontext.", en: "Invalid local deletion context." },
  'operation.invalid_identifier': { de: "Ungültige Kennung.", en: "Invalid identifier." },
  'operation.a_deletion_must_be_resolved_first': { de: "Ein Löschvorgang muss zuerst geklärt werden.", en: "A deletion must be resolved first." },
  'operation.invalid_local_upload_context': { de: "Ungültiger lokaler Upload-Kontext.", en: "Invalid local upload context." },
  'operation.an_upload_must_be_resolved_first': { de: "Ein Upload muss zuerst geklärt werden.", en: "An upload must be resolved first." },
  'operation.invalid_upload_recovery_status': { de: "Ungültiger Upload-Recovery-Status.", en: "Invalid upload recovery status." },
  'operation.upload_status_does_not_match': { de: "Upload-Status stimmt nicht überein.", en: "Upload status does not match." },
  'operation.unknown_upload_status': { de: "Unbekannter Upload-Status.", en: "Unknown upload status." },
  'operation.the_workspace_session_is_no_longer_active': { de: "Die Workspace-Sitzung ist nicht mehr aktiv.", en: "The workspace session is no longer active." },
  'operation.an_upload_is_still_being_checked_refresh_its_status_before_importing_again': { de: "Ein Upload wird noch geprüft. Bitte vor einem neuen Import den Status neu laden.", en: "An upload is still being checked. Refresh its status before importing again." },
  'operation.the_upload_status_is_unresolved_resolve_the_operation_first': { de: "Der Upload-Status ist ungeklärt. Bitte zuerst den Vorgang klären.", en: "The upload status is unresolved. Resolve the operation first." },
  'operation.the_upload_was_not_sent_you_can_try_again': { de: "Der Upload wurde nicht versandt. Ein neuer Versuch ist möglich.", en: "The upload was not sent. You can try again." },
  'operation.the_previous_upload_request_id_can_no_longer_be_used': { de: "Die frühere Upload-Request-ID ist nicht mehr verwendbar.", en: "The previous upload request ID can no longer be used." },
  'operation.the_page_count_could_not_be_saved': { de: "Die Seitenzahl konnte nicht gespeichert werden.", en: "The page count could not be saved." },
  'operation.a_previous_upload_must_be_resolved': { de: "Ein vorheriger Upload muss geklärt werden.", en: "A previous upload must be resolved." },
  'operation.pdf_larger_than_25_mib': { de: "PDF größer als 25 MiB.", en: "PDF larger than 25 MiB." },
  'operation.name_the_pdf_exceeds_25_mib': { de: "{name}: Die PDF-Datei überschreitet 25 MiB.", en: "{name}: The PDF exceeds 25 MiB." },
  'operation.incomplete_upload_response': { de: "Unvollständige Upload-Antwort.", en: "Incomplete upload response." },
  'operation.the_page_count_was_not_sent_because_the_operation_was_cancelled': { de: "Die Seitenzahl wurde wegen des Abbruchs nicht übertragen.", en: "The page count was not sent because the operation was cancelled." },
  'operation.name_the_import_could_not_be_started_or_confirmed': { de: "{name}: Der Import konnte nicht gestartet oder bestätigt werden.", en: "{name}: The import could not be started or confirmed." },
  'operation.name_the_upload_could_not_be_started_try_again_later': { de: "{name}: Der Upload konnte nicht gestartet werden. Bitte versuche es später erneut.", en: "{name}: The upload could not be started. Try again later." },
  'operation.the_upload_was_not_sent': { de: "Der Upload wurde nicht versandt.", en: "The upload was not sent." },
  'operation.upload_confirmed_the_page_count_was_not_sent_because_the_operation_was_cancelled': { de: "Upload bestätigt. Die Seitenzahl wurde wegen des Abbruchs nicht übertragen.", en: "Upload confirmed. The page count was not sent because the operation was cancelled." },
  'operation.document_does_not_match': { de: "Dokument stimmt nicht überein.", en: "Document does not match." },
  'operation.count_more_pdf_files_were_not_started': { de: "{count} weitere PDF-Dateien wurden nicht gestartet.", en: "{count} more PDF files were not started." },
  'operation.the_item_has_changed_in_the_meantime_reopen_the_editor': { de: "Der Eintrag wurde zwischenzeitlich geändert. Bitte öffne die Bearbeitung erneut.", en: "The item has changed in the meantime. Reopen the editor." },
  'operation.the_item_is_no_longer_available_check_the_updated_list': { de: "Der Eintrag ist nicht mehr verfügbar. Bitte prüfe die aktualisierte Liste.", en: "The item is no longer available. Check the updated list." },
  'operation.the_data_is_not_up_to_date_reload_first': { de: "Die Daten sind nicht aktuell. Bitte zuerst neu laden.", en: "The data is not up to date. Reload first." },
  'operation.change_saved_reload_failed_reload_first': { de: "Änderung gespeichert. Neuladen fehlgeschlagen. Bitte zuerst neu laden.", en: "Change saved. Reload failed. Reload first." },
  'operation.cannot_move_a_change_is_already_in_progress': { de: "Verschieben nicht möglich: Eine Änderung läuft bereits.", en: "Cannot move: a change is already in progress." },
  'operation.a_pdf_upload_is_unresolved': { de: "Ein PDF-Upload ist ungeklärt.", en: "A PDF upload is unresolved." },
  'operation.the_pdf_contains_no_readable_pages': { de: "PDF enthält keine lesbaren Seiten", en: "The PDF contains no readable pages" },
  'operation.no_canvas_available': { de: "Keine Zeichenfläche verfügbar", en: "No canvas available" },
  'operation.pdf_download_failed': { de: "PDF-Download fehlgeschlagen.", en: "PDF download failed." },
  'operation.invalid_page_sequence': { de: "Ungültige Seitenfolge.", en: "Invalid page sequence." },
  'operation.auto_assign_one': { de: "{count} Transkript eindeutig zugeordnet.", en: "{count} transcript unambiguously assigned." },
  'operation.auto_assign_many': { de: "{count} Transkripte eindeutig zugeordnet.", en: "{count} transcripts unambiguously assigned." },
  'operation.zip_assign_one': { de: "{count} Transkript aus demselben ZIP zugeordnet.", en: "{count} transcript assigned from the same ZIP." },
  'operation.zip_assign_many': { de: "{count} Transkripte aus demselben ZIP zugeordnet.", en: "{count} transcripts assigned from the same ZIP." },
  'operation.move_one': { de: "{count} Dokument verschoben.", en: "{count} document moved." },
  'operation.move_many': { de: "{count} Dokumente verschoben.", en: "{count} documents moved." },
  'operation.page_count_unconfirmed': { de: "Seitenzahl nicht bestätigt: {detail}", en: "Page count unconfirmed: {detail}" },
  'operation.page_count_unsaved': { de: "Seitenzahl nicht gespeichert: {detail}", en: "Page count not saved: {detail}" },
  'operation.directory': { de: "Verzeichnis.", en: "Directory." },
  'operation.macos_metadata': { de: "macOS-Metadaten.", en: "macOS metadata." },
  'operation.stopped': { de: "Der Vorgang wurde angehalten.", en: "The operation was stopped." },
  'operation.page_sequence_repeated': { de: "Seitenfolge wiederholt.", en: "Page sequence repeated." },
  'operation.render_failed': { de: "Bei der Darstellung ist ein Fehler aufgetreten. Bitte lade die Anwendung neu.", en: "An unexpected display error occurred. Please reload the application." },
} as const satisfies Record<string, Record<Language, string>>;

export type MessageKey = keyof typeof messages;

export function translate(language: Language, key: MessageKey): string {
  return messages[key][language];
}

/** Substitute only explicit message placeholders; inserted user values are not interpreted. */
export function formatUi(message: string, values: Readonly<Record<string, string | number>>): string {
  return message.replace(/\{([a-zA-Z]+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}
