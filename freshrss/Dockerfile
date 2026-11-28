FROM ghcr.io/freshrss/freshrss:1.31.0

ENV CRON_MIN=7,37

COPY freshrss/theme/ p/themes/chadashot/
COPY public/favicon-32.png p/themes/chadashot/favicon.png
COPY public/apple-touch-icon.png p/themes/chadashot/apple-touch-icon.png
COPY public/icon-512.png p/themes/chadashot/icon.png
COPY public/icon-maskable-512.png p/themes/chadashot/icon-maskable.png
COPY public/favicon.ico p/favicon.ico
COPY freshrss/manifest.json p/themes/manifest.json
COPY freshrss/config.custom.php /usr/local/share/chadashot/config.custom.php
COPY --chmod=755 freshrss/start.sh /usr/local/bin/chadashot-start

# Use FreshRSS's own Origine styles for controls, mobile layout, and RTL.
RUN ln -s ../Origine/origine.css p/themes/chadashot/origine.css \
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
        -e '/\/themes\/icons\/favicon.svg/s|type="image/svg+xml"|type="image/png" sizes="32x32"|' \
        -e 's|/themes/icons/favicon.svg|/themes/chadashot/favicon.png|' \
        -e '/themes\/icons\/favicon-256.png/d' \
        -e 's|/themes/icons/apple-touch-icon.png|/themes/chadashot/apple-touch-icon.png|' app/layout/layout.phtml

ENTRYPOINT ["/usr/local/bin/chadashot-start"]
