<?php
// public_html/data/news.php — トップ「お知らせ」専用（キャッシュなしで news.json を返す）
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');

$path = __DIR__ . '/news.json';
if (!is_readable($path)) {
    http_response_code(404);
    echo '[]';
    exit;
}

readfile($path);