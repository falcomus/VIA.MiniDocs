# MiniDocs test server update (existing installation)

This is a test release for the known Linux x86_64 server: .NET/ASP.NET Core 10, `viaminidocs.service`, `/var/www/viaminidocs`, PostgreSQL 18 local socket port 5433, database `via_minidocs_test`, existing Apache HTTPS origin (port 13054). Not a first-installation guide. No server software installation, user provisioning, configuration edits or schema migrations.

## 1. Prepare and verify

Coordinate maintenance, pause traffic and other writers, and coordinate a consistent VIA.Docs backup with its owner. The MiniDocs PostgreSQL backup does not cover original PDFs in external storage. Use a private extraction directory. Verify the archive hash against the SHA-256 sent separately, irrespective of the ZIP filename.

```bash
umask 077
read -r -p 'Path of the verified ZIP: ' ZIP
sha256sum -- "$ZIP"
# Compare with the separately supplied SHA-256 before proceeding.
```

After confirming the ZIP hash:

```bash
WORK=$(mktemp -d)
unzip -q "$ZIP" -d "$WORK" && (cd "$WORK" && sha256sum --strict -c SHA256SUMS) && printf 'Verified package: %s\n' "$WORK"
```

## 2. Run the update

```bash
sudo bash "$WORK/update.sh"
```

The installer checks package integrity, service configuration, runtime, exact migration history and existing directory inventory. It prompts for `DEPLOY` before preparing the replacement and private backups. It preserves configuration, certificate, key ring and database. It verifies both the prepared and installed release against the manifest. On an installation hash mismatch or service startup failure it attempts to restore the previous application. It never automatically restores data or reruns a failed write.

On any `STOP` or `FAIL`, keep the output private, record the stage and exit code, and review the specific discrepancy. Do not copy files manually or bypass the safety checks. If an unknown file or service configuration is found, agree on the correct scope before proceeding. The script prints rollback and backup locations. Preserve them. `UPDATE FILES PASS` only proves the files and active service, not the functional smoke test.

## 3. Smoke test and version verification

Use the existing approved HTTPS origin, with certificate validation enabled. Verify `/health/live` (200, `alive`) and `/health/ready` (200, `ready`). Readiness excludes external VIA.Docs storage. Verify `/build-info.json` (200, JSON, `Cache-Control: no-store`) matches the packaged `release/wwwroot/build-info.json` and the HTML meta `minidocs-build-id`. Confirm the actual running service/working directory and effective webroot/proxy. In a fresh private browser session confirm the HTML and all loaded JavaScript/CSS assets belong to this release; hashed assets may be cached, HTML and build metadata must not be stale. Review private service logs without sharing credentials or raw sensitive diagnostics.

Sign in using an existing account. Open an existing PDF and verify viewer, original download, metadata and transcript. In a dedicated test workspace use disposable documents for the following checks, confirming actual persisted state and Undo:

- Topic, search and filter changes, including repeated transitions and list/grid views. Compare without browser translation and with the browser's English translation. No blank screen, stale text or unexpected JavaScript errors. Browser translation is not globally disabled; this build has no complete native English UI.
- Drag from PDF thumbnail and document list to a topic and subtopic, both single and multi-selection. Confirm successful assignment after reload. Check rejected operations do not appear successful. If an issue remains, capture the specific triggering action and safe browser/network diagnostics.

Keep traffic paused if any required smoke test fails; coordinate rollback. Successful health checks and file hashes are not product acceptance. Keep the previous directory and private backup until acceptance. Do not share server environment contents, private keys or credentials.

## 4. Roll back if startup or smoke testing fails

Keep MiniDocs traffic paused. Use a fresh privileged Bash session and paste the exact rollback directory printed during deployment. This restores the previous binaries, frontend and release-local files. The update has no schema changes. Keep the current database, PDF storage, environment file, certificate and key ring in place. Use the private backups only with the DBA and VIA.Docs owner if separately verified data recovery is required.

```bash
set -euo pipefail
[[ $(id -u) == 0 ]]
UNIT=viaminidocs.service
LIVE=/var/www/viaminidocs
read -r -p 'Rollback directory printed by the update: ' PREVIOUS
[[ "$PREVIOUS" =~ ^/var/www/\.viaminidocs-before-[0-9]{8}T[0-9]{6}Z$ ]]
[[ -d "$PREVIOUS" && ! -L "$PREVIOUS" && -s "$PREVIOUS/VIA.MiniDocs.Api.dll" ]]
[[ -d "$LIVE" && ! -L "$LIVE" ]]
FAILED="/var/www/.viaminidocs-failed-$(date -u +%Y%m%dT%H%M%SZ)"
[[ ! -e "$FAILED" && ! -L "$FAILED" ]]

systemctl stop "$UNIT"
mv -T -- "$LIVE" "$FAILED"
if ! mv -T -- "$PREVIOUS" "$LIVE"; then
  mv -T -- "$FAILED" "$LIVE"
  printf 'Previous release could not be restored. Keep traffic paused.\n' >&2
  exit 1
fi
systemctl start "$UNIT"
systemctl is-active "$UNIT"
```

Repeat the smoke test before reopening access. Keep the failed release and the backup for inspection.
