<?php
// public_html/dev-admin-unified/api/fugaku-download-file.php
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/fugaku_download_lib.php';

$token = trim((string) ($_GET['token'] ?? ''));
if ($token === '' || !preg_match('/^[a-f0-9]{48}$/', $token)) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Invalid token';
    exit;
}

$tokenFile = __DIR__ . '/../../data/fugaku-download-tokens.json';
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$markUsed = $method === 'GET';
$row = fugaku_consume_download_token($tokenFile, $token, $markUsed);
if ($row === null) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Download not authorized or expired';
    exit;
}

$relative = (string) ($row['filePath'] ?? '');
if (!fugaku_allowed_relative_path($relative)) {
    http_response_code(403);
    echo 'Forbidden path';
    exit;
}

$abs = realpath(__DIR__ . '/../../' . $relative);
$root = realpath(__DIR__ . '/../../');
if ($abs === false || $root === false || strpos($abs, $root) !== 0 || !is_file($abs)) {
    http_response_code(404);
    echo 'File not found';
    exit;
}

$size = filesize($abs);
$filename = basename($abs);

header('Content-Type: application/zip');
header('Content-Disposition: attachment; filename="' . rawurlencode($filename) . '"; filename*=UTF-8\'\'' . rawurlencode($filename));
header('Accept-Ranges: bytes');
if ($size !== false) {
    header('Content-Length: ' . (string) $size);
}
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');

if ($method === 'HEAD') {
    exit;
}

set_time_limit(0);
$fh = fopen($abs, 'rb');
if ($fh === false) {
    http_response_code(500);
    exit;
}
while (!feof($fh)) {
    $chunk = fread($fh, 1024 * 1024);
    if ($chunk === false) {
        break;
    }
    echo $chunk;
    if (function_exists('ob_flush')) {
        @ob_flush();
    }
    flush();
}
fclose($fh);