<?php
// script/mailform/test/admin/config/password.php
// Login secrets stay on the server, not in this file.

$local = __DIR__ . '/password.local.php';
if (is_file($local)) {
    require $local;
    return;
}

define('ID', getenv('TEST_MAILFORM_ADMIN_ID') ?: '');
define('PASSWORD', getenv('TEST_MAILFORM_PASSWORD_MD5') ?: '');
define('PASSWORD2', getenv('TEST_MAILFORM_PASSWORD2_MD5') ?: '');
define('MAILADDRESS', getenv('TEST_MAILFORM_FROM') ?: '');
define('RECEIVE_MAILADDRESS', getenv('TEST_MAILFORM_TO') ?: '');
