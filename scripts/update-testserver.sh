#!/usr/bin/env bash
# Existing MiniDocs test server only. No configuration edits, migrations or software installation.
set -euo pipefail
umask 077
stage=privileges
trap 'rc=$?; if (( rc != 0 )); then printf "STOP: stage=%s; exit=%s. Keep traffic paused if deployment has begun. Inspect local output.\n" "$stage" "$rc" >&2; fi' EXIT
fail() { printf 'FAIL [%s]: %s\n' "$stage" "$1" >&2; exit 1; }
step() { stage=$1; printf '\n>>> %s\n' "$stage"; }
[[ $(id -u) == 0 ]] || fail 'Run the verified package installer with root privileges (sudo bash).'
step package-integrity
WORK=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
(cd "$WORK" && sha256sum --strict -c SHA256SUMS) || fail 'Package manifest verification failed.'
[[ -s "$WORK/release/VIA.MiniDocs.Api.dll" && -s "$WORK/release/wwwroot/index.html" && -s "$WORK/release/wwwroot/build-info.json" ]] || fail 'Required release files missing.'
# Verify installed release bytes, excluding the existing configuration and data preserved below.
verify_release() {
  (cd "$1" && awk '$2 ~ /^release\// { sub(/  release\//, "  "); print }' "$WORK/SHA256SUMS" | sha256sum --strict -c -)
}
UNIT=viaminidocs.service
LIVE=/var/www/viaminidocs
PG=/usr/lib/postgresql/18/bin
PGSOCKET=/var/run/postgresql
DB=via_minidocs_test
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
PREVIOUS="/var/www/.viaminidocs-before-$STAMP"
BACKUP="/var/backups/viaminidocs-$STAMP"
step host-layout
[[ $(uname -m) == x86_64 ]] || fail 'Expected Linux x86_64.'
[[ -d "$LIVE" && ! -L "$LIVE" && $(readlink -f "$LIVE") == "$LIVE" ]] || fail 'Expected existing non-symlink application directory /var/www/viaminidocs.'
[[ -s "$LIVE/appsettings.json" && -r /etc/viaminidocs.env ]] || fail 'Existing appsettings.json or environment file missing/unreadable.'
[[ -d /var/lib/viaminidocs/keys && -r /var/lib/viaminidocs/cert/keyring.pfx ]] || fail 'Existing key ring directory or certificate missing/unreadable.'
step service-configuration
[[ $(systemctl show "$UNIT" -p User --value) == viaminidocs ]] || fail 'Service User differs from expected viaminidocs.'
[[ $(systemctl show "$UNIT" -p Group --value) == viaminidocs ]] || fail 'Service Group differs from expected viaminidocs.'
[[ $(systemctl show "$UNIT" -p WorkingDirectory --value) == "$LIVE" ]] || fail 'Service WorkingDirectory differs from the expected live path.'
[[ $(systemctl show "$UNIT" -p FragmentPath --value) == "/etc/systemd/system/$UNIT" ]] || fail 'Service unit path differs from the expected path.'
[[ -z $(systemctl show "$UNIT" -p DropInPaths --value) ]] || fail 'Service has drop-in configuration; review it before deployment.'
systemctl is-active --quiet "$UNIT" || fail 'Existing service is not active.'
step runtime
RUNTIMES=$(/usr/bin/dotnet --list-runtimes)
grep -E '^Microsoft\.NETCore\.App 10\.0\.' <<< "$RUNTIMES" || fail '.NET 10 runtime unavailable.'
grep -E '^Microsoft\.AspNetCore\.App 10\.0\.' <<< "$RUNTIMES" || fail 'ASP.NET Core 10 runtime unavailable.'
step database-migrations
DB_MAJOR=$(runuser -u postgres -- "$PG/psql" -XAt -v ON_ERROR_STOP=1 \
  -h "$PGSOCKET" -p 5433 -d "$DB" \
  -c "SELECT current_setting('server_version_num')::integer / 10000;")
[[ "$DB_MAJOR" == 18 ]] || fail 'Expected PostgreSQL 18.'
runuser -u postgres -- "$PG/psql" -XAt -v ON_ERROR_STOP=1 \
  -h "$PGSOCKET" -p 5433 -d "$DB" \
  -c 'SELECT "MigrationId" FROM public."__EFMigrationsHistory" ORDER BY 1;' |
  diff -u "$WORK/EXPECTED-MIGRATIONS.txt" - || fail 'Installed migration history differs; do not migrate automatically.'
step live-file-inventory
shopt -s nullglob dotglob
for item in "$LIVE"/*; do
  case "$(basename "$item")" in
    *.dll|VIA.MiniDocs.*.pdb|VIA.MiniDocs.Api.deps.json|VIA.MiniDocs.Api.runtimeconfig.json|VIA.MiniDocs.Api.staticwebassets.endpoints.json|wwwroot|appsettings*.json|web.config|build.zip|db.zip|db) ;;
    *) printf 'Unexpected item in live release: %s\n' "$item" >&2; fail 'Unknown live file or directory; nothing has been replaced. Review its purpose.' ;;
  esac
done
[[ ! -e "$PREVIOUS" && ! -L "$PREVIOUS" && ! -e "$BACKUP" && ! -L "$BACKUP" ]] || fail 'Backup or rollback path already exists.'
step maintenance-confirmation
read -r -p 'Maintenance active and VIA.Docs backup coordinated? Type DEPLOY: ' CONFIRM || fail 'Interactive confirmation required.'
[[ "$CONFIRM" == DEPLOY ]] || fail 'Deployment not confirmed.'
step prepare-replacement
NEXT=$(mktemp -d /var/www/.viaminidocs-next.XXXXXXXX)
printf 'Prepared directory: %s\n' "$NEXT"
cp -a -- "$WORK/release/." "$NEXT/"
chown -R root:viaminidocs "$NEXT"
chmod -R u=rwX,g=rX,o= "$NEXT"
for item in "$LIVE"/appsettings*.json "$LIVE"/web.config "$LIVE"/build.zip "$LIVE"/db.zip "$LIVE"/db; do
  if [[ -e "$item" || -L "$item" ]]; then
    cp -a -- "$item" "$NEXT/"
  fi
done
for relative in VIA.MiniDocs.Api.dll wwwroot/index.html wwwroot/build-info.json appsettings.json; do
  runuser -u viaminidocs -- test -r "$NEXT/$relative" || fail "Service user cannot read $relative."
done
step verify-prepared-release
verify_release "$NEXT" || fail 'Prepared release file verification failed.'
step backup
# Private backup includes configuration and user data. Coordinate external PDF backup separately.
mkdir -m 0700 -- "$BACKUP"
runuser -u postgres -- "$PG/pg_dump" -h "$PGSOCKET" -p 5433 -Fc "$DB" \
  > "$BACKUP/viaminidocs.pgcustom"
"$PG/pg_restore" -l "$BACKUP/viaminidocs.pgcustom" > "$BACKUP/database-toc.txt"
tar --acls --xattrs -czpf "$BACKUP/server-files.tar.gz" -C / \
  etc/viaminidocs.env "etc/systemd/system/$UNIT" var/lib/viaminidocs var/www/viaminidocs
tar -tzf "$BACKUP/server-files.tar.gz" > /dev/null
(cd "$BACKUP" && sha256sum viaminidocs.pgcustom server-files.tar.gz > SHA256SUMS && sha256sum --strict -c SHA256SUMS)
printf 'Private backup: %s\nRollback directory: %s\n' "$BACKUP" "$PREVIOUS"
# Roll back only application files. Never automatically restore the database or PDF storage.
rollback() {
  step rollback
  systemctl stop "$UNIT" || fail 'Could not stop service for rollback. Manual recovery required.'
  FAILED="/var/www/.viaminidocs-failed-$STAMP"
  [[ ! -e "$FAILED" && ! -L "$FAILED" ]] || fail 'Failed release path exists. Manual recovery required.'
  mv -T -- "$LIVE" "$FAILED" || fail 'Could not preserve failed release. Manual recovery required.'
  if ! mv -T -- "$PREVIOUS" "$LIVE"; then
    mv -T -- "$FAILED" "$LIVE" || true
    fail 'Could not restore previous release. Manual recovery required.'
  fi
  systemctl start "$UNIT" || fail 'Previous files restored, but service start failed. Manual recovery required.'
  systemctl is-active --quiet "$UNIT" || fail 'Previous service is not active. Manual recovery required.'
  fail 'Previous application restored after failed update. Keep traffic paused until smoke tests pass.'
}
step replace-release
systemctl stop "$UNIT" || fail 'Service stop failed; no release files replaced.'
if ! mv -T -- "$LIVE" "$PREVIOUS"; then
  systemctl start "$UNIT" || fail 'Original directory unchanged but service restart failed.'
  fail 'Could not move live directory to rollback path.'
fi
if ! mv -T -- "$NEXT" "$LIVE"; then
  mv -T -- "$PREVIOUS" "$LIVE" || fail 'Could not restore original directory. Manual recovery required.'
  systemctl start "$UNIT" || fail 'Original directory restored but service restart failed.'
  fail 'Could not install prepared directory; previous application restored.'
fi
step verify-installed-release
if ! verify_release "$LIVE"; then
  printf 'Installed release hash mismatch. Restoring previous application.\n' >&2
  rollback
fi
step start-service
if ! systemctl start "$UNIT" || ! systemctl is-active --quiet "$UNIT"; then
  printf 'Service startup failed. Restoring previous application.\n' >&2
  rollback
fi
step smoke-test-required
printf 'UPDATE FILES PASS: release hashes match and service is active.\n'
printf 'Installed build metadata:\n'
cat "$LIVE/wwwroot/build-info.json"
printf '\nKeep traffic paused until HTTPS health, build identity and application smoke tests pass.\n'
printf 'Rollback directory: %s\nPrivate backup: %s\n' "$PREVIOUS" "$BACKUP"
