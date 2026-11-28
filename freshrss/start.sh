#!/bin/sh
set -eu

cd /var/www/FreshRSS
export DATA_PATH=/var/www/FreshRSS/data
export LISTEN=80

fail() {
    printf '%s\n' "$1" >&2
    exit 1
}

if [ -n "${RAILWAY_ENVIRONMENT_ID:-}" ] && [ "${RAILWAY_VOLUME_MOUNT_PATH:-}" != "$DATA_PATH" ]; then
    fail "Attach a Railway volume at $DATA_PATH before starting Chadashot."
fi

admin_config="$DATA_PATH/users/admin/config.php"
if [ ! -f "$DATA_PATH/applied_migrations.txt" ]; then
    [ ! -f "$admin_config" ] || fail 'FreshRSS installation metadata is missing from an existing volume.'
    : "${CHADASHOT_BASE_URL:?Set the public staging URL before the first start.}"
    : "${CHADASHOT_ADMIN_PASSWORD:?Set the initial admin password before the first start.}"

    php -f cli/prepare.php >/dev/null
    cp -n /usr/local/share/chadashot/config.custom.php "$DATA_PATH/config.custom.php"
    php -f cli/do-install.php -- --db-type=sqlite --auth-type=form --default-user=admin \
        --base-url="$CHADASHOT_BASE_URL" --title=Chadashot
fi

if [ ! -f "$admin_config" ]; then
    : "${CHADASHOT_ADMIN_PASSWORD:?Set the initial admin password to finish setup.}"
    php -f cli/create-user.php -- --user=admin --password="$CHADASHOT_ADMIN_PASSWORD" --no-default-feeds
fi

[ -f "$DATA_PATH/config.php" ] && [ -s "$DATA_PATH/users/admin/db.sqlite" ] \
    && php -r '$config = require $argv[1]; exit(empty($config["passwordHash"]) ? 1 : 0);' "$admin_config" \
    || fail 'The FreshRSS database or admin setup is incomplete.'

# Keep bootstrap credentials out of the Apache and feed refresh environments.
unset CHADASHOT_ADMIN_PASSWORD FRESHRSS_INSTALL FRESHRSS_USER

# Keep Debian's default site from taking precedence over FreshRSS on Railway.
a2dissite -q 000-default

case "${OIDC_ENABLED:-}" in
    1)
        : "${OIDC_PROVIDER_METADATA_URL:?Set the OIDC provider discovery URL.}"
        : "${OIDC_CLIENT_ID:?Set the OIDC client ID.}"
        : "${OIDC_CLIENT_SECRET:?Set the OIDC client secret.}"
        : "${OIDC_CLIENT_CRYPTO_KEY:?Set the OIDC session encryption key.}"
        export OIDC_SCOPES="${OIDC_SCOPES:-openid profile email}"
        export OIDC_X_FORWARDED_HEADERS="${OIDC_X_FORWARDED_HEADERS:-X-Forwarded-Proto X-Forwarded-Host X-Forwarded-Port}"
        ;;
    0|'') ;;
    *) fail 'OIDC_ENABLED must be 0 or 1.' ;;
esac

exec ./Docker/entrypoint.sh sh -c '
    set -e
    . /etc/apache2/envvars
    auth_mode=""
    case "${OIDC_ENABLED:-}" in
        1) set -- -D OIDC_ENABLED; auth_mode=http_auth ;;
        0) auth_mode=form ;;
    esac
    apache2 -t "$@"
    if [ -n "$auth_mode" ]; then
        runuser -u www-data -- php cli/chadashot-configure-auth.php "$auth_mode"
    fi
    [ -z "$CRON_MIN" ] || cron
    exec apache2 -D FOREGROUND "$@"
'
