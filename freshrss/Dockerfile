ARG FRESHRSS_IMAGE=ghcr.io/freshrss/freshrss:1.31.0

FROM ${FRESHRSS_IMAGE} AS extension-bundle
WORKDIR /tmp/extension-sources

# Fetch the reviewed revisions and verify the archive checksums before unpacking.
ADD --checksum=sha256:5e30d1ad2c138abb73744c4b35e99a8787f530e4781edb4f84c962e514c24fb6 https://codeload.github.com/FreshRSS/Extensions/tar.gz/78ade738ffa83804bdf47ff2b4191490f3f096a0 official.tar.gz
ADD --checksum=sha256:99b86141b709e54f5d630e497c61c2ae397cae1953376c2494520eac4b0759b0 https://codeload.github.com/printfuck/xExtension-Readable/tar.gz/3d11762d0dfe94a9d736922f4c708897f1bbbd38 readable.tar.gz
ADD --checksum=sha256:252a492b7f0b44e62b624af510fb4c029dbce811a01595c53906730b6a278e62 https://codeload.github.com/Victrid/freshrss-image-cache-plugin/tar.gz/0407c9762142798c748aff38ce01fea69f10552c image-cache.tar.gz
ADD --checksum=sha256:42b6ad386f5a7a5c30aa2f14f61115a4863d4cb8dbdb95f15ad1128a5a747f4d https://codeload.github.com/kalvn/freshrss-mark-previous-as-read/tar.gz/b27c07476e5539717c86052d768f34978d45ec45 mark-previous.tar.gz
ADD --checksum=sha256:dc05022483e8d322fe4611070c2c27ca9f04f0ea16815c4e464ef7ff6b557a43 https://codeload.github.com/featurecreep-cron/freshrss-extensions/tar.gz/b890faf030f1866a4807317054f54ea74d7fce51 extension-manager.tar.gz
ADD --checksum=sha256:85d5a330d61e2a9fbe2db1eeb2ea4a4ac36ec6d1cc0b86e43beb11bdf4ca2a10 https://codeload.github.com/stdAri/xExtension-DailyDigest/tar.gz/5b6088a394add812f9c2fe05870ff69c8baab7f4 daily-digest.tar.gz

RUN set -eu; \
    for source in official readable image-cache mark-previous extension-manager daily-digest; do \
        mkdir "$source"; \
        tar -xzf "$source.tar.gz" -C "$source" --strip-components=1; \
    done; \
    mkdir /extension-bundle; \
    for extension in ColorfulList Captcha QuickCollapse ReadingTime TitleWrap YouTube; do \
        mv "official/xExtension-$extension" /extension-bundle/; \
    done; \
    mv readable /extension-bundle/xExtension-Readable; \
    mv image-cache /extension-bundle/xExtension-ImageCache; \
    mv mark-previous/xExtension-MarkPreviousAsRead /extension-bundle/; \
    mv extension-manager/xExtension-ExtensionManager /extension-bundle/; \
    mv daily-digest /extension-bundle/xExtension-DailyDigest; \
    cp mark-previous/LICENSE /extension-bundle/xExtension-MarkPreviousAsRead/; \
    cp extension-manager/LICENSE /extension-bundle/xExtension-ExtensionManager/; \
    find /extension-bundle -type f \( -name '*.php' -o -name '*.phtml' \) -exec php -l {} +

FROM ${FRESHRSS_IMAGE}

ENV CRON_MIN=7,37

COPY --from=extension-bundle --chown=root:www-data /extension-bundle/ extensions/
COPY freshrss/theme/ p/themes/chadashot/
COPY freshrss/layout/appearance.phtml app/layout/chadashot-appearance.phtml
COPY freshrss/layout/assets.phtml app/layout/chadashot-assets.phtml
COPY freshrss/layout/brand.phtml app/layout/chadashot-brand.phtml
COPY freshrss/appearance/ChadashotAppearance.php app/Models/ChadashotAppearance.php
COPY freshrss/appearance/chadashotAppearanceController.php app/Controllers/chadashotAppearanceController.php
COPY public/favicon-32.png p/themes/chadashot/favicon.png
COPY public/apple-touch-icon.png p/themes/chadashot/apple-touch-icon.png
COPY public/icon-512.png p/themes/chadashot/icon.png
COPY public/icon-maskable-512.png p/themes/chadashot/icon-maskable.png
COPY public/favicon.ico p/favicon.ico
COPY freshrss/manifest.json p/themes/manifest.json
COPY freshrss/config.custom.php /usr/local/share/chadashot/config.custom.php
COPY freshrss/configure-auth.php cli/chadashot-configure-auth.php
COPY freshrss/oidc.conf /etc/apache2/conf-available/chadashot-oidc.conf
COPY --chmod=755 freshrss/start.sh /usr/local/bin/chadashot-start

# Use FreshRSS's own Origine styles for controls, mobile layout, and RTL.
RUN a2enconf -q chadashot-oidc \
    && ln -s ../Origine/origine.css p/themes/chadashot/origine.css \
    && ln -s ../Origine/origine.rtl.css p/themes/chadashot/origine.rtl.css \
    && ln -s chadashot.css p/themes/chadashot/chadashot.rtl.css \
    && sed -i \
        -e "s/'theme' => 'Origine'/'theme' => 'chadashot'/" \
        -e "s/'default_state' => FreshRSS_Entry::STATE_NOT_READ/'default_state' => FreshRSS_Entry::STATE_ALL/" \
        -e "s/'sort' => 'id'/'sort' => 'date'/" \
        -e "s/'hide_read_feeds' => true/'hide_read_feeds' => false/" \
        -e "s/'show_feed_name' => 'a'/'show_feed_name' => 't'/" \
        -e "s/'topline_thumbnail' => 'none'/'topline_thumbnail' => 'landscape'/" \
        -e "s/'topline_summary' => false/'topline_summary' => true/" config-user.default.php \
    && sed -i \
        -e '/FreshRSS_View::headScript()/i\        <?php require __DIR__ . "/chadashot-assets.phtml"; ?>' \
        -e '/\/themes\/icons\/favicon.svg/s|type="image/svg+xml"|type="image/png" sizes="32x32"|' \
        -e 's|/themes/icons/favicon.svg|/themes/chadashot/favicon.png|' \
        -e '/themes\/icons\/favicon-256.png/d' \
        -e 's|/themes/icons/apple-touch-icon.png|/themes/chadashot/apple-touch-icon.png|' app/layout/layout.phtml \
    && sed -i \
        -e "s|if (FreshRSS_Context::systemConf()->logo_html == '') { ?>|if (FreshRSS_Context::userConf()->theme === 'chadashot') { require __DIR__ . '/chadashot-brand.phtml'; } elseif (FreshRSS_Context::systemConf()->logo_html === '') { ?>|" \
        -e '/<nav class="item configure">/a\        <?php if (FreshRSS_Context::userConf()->theme === "chadashot") { require __DIR__ . "/chadashot-appearance.phtml"; } ?>' app/layout/header.phtml \
    && sed -i '/<template id="dynamic_favicon_base">/,/<\/template>/d' app/layout/aside_feed.phtml

ENTRYPOINT ["/usr/local/bin/chadashot-start"]
