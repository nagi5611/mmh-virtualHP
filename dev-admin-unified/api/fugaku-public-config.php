<?php
// public_html/dev-admin-unified/api/fugaku-public-config.php
require __DIR__ . '/../config.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');

json_success([
    'recaptchaSiteKey' => defined('RECAPTCHA_SITE_KEY') ? RECAPTCHA_SITE_KEY : '',
    'recaptchaAction' => defined('RECAPTCHA_DOWNLOAD_ACTION') ? RECAPTCHA_DOWNLOAD_ACTION : 'download',
    'recaptchaIntegration' => 'v3_execute',
]);