<?php
declare(strict_types=1);

require __DIR__ . '/_cli.php';

$authType = $argv[1] ?? '';
if ($authType !== 'form' && $authType !== 'http_auth') {
    fail('Chadashot requires form or HTTP authentication.');
}

$config = FreshRSS_Context::systemConf();
if ($config->auth_type === $authType && ($authType === 'form' || !$config->http_auth_auto_register)) {
    exit(0);
}

$config->auth_type = $authType;
if ($authType === 'http_auth') {
    $config->_attribute('http_auth_auto_register', false);
}
if (!$config->save()) {
    fail('Could not save Chadashot authentication settings.');
}
