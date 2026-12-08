<?php
// public_html/dev-admin-unified/api/fugaku-downloads.php
require __DIR__ . '/../config.php';

header('Content-Type: application/json; charset=utf-8');

$logFile = __DIR__ . '/../../data/fugaku-downloads.json';

/**
 * ダウンロード記録を読む。
 */
function load_fugaku_downloads(string $logFile): array {
    if (!is_file($logFile)) {
        return [];
    }
    $data = json_decode((string) file_get_contents($logFile), true);
    return is_array($data) ? $data : [];
}

/**
 * ダウンロード記録を書く。
 */
function save_fugaku_downloads(string $logFile, array $rows): bool {
    $dir = dirname($logFile);
    if (!is_dir($dir)) {
        return false;
    }
    return file_put_contents(
        $logFile,
        json_encode(array_values($rows), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    ) !== false;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    admin_require_login();
    json_success(load_fugaku_downloads($logFile));
}

if ($method === 'POST') {
    $input = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($input)) {
        json_error('記録データを読み取れません');
    }
    $name = trim((string) ($input['name'] ?? ''));
    $email = trim((string) ($input['email'] ?? ''));
    $itemId = (int) ($input['itemId'] ?? 0);
    $title = trim((string) ($input['title'] ?? ''));
    $filePath = trim((string) ($input['filePath'] ?? ''));
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $itemId <= 0) {
        json_error('氏名、メールアドレス、成果物IDが必要です');
    }
    $rows = load_fugaku_downloads($logFile);
    $rows[] = [
        'name' => $name,
        'email' => $email,
        'itemId' => $itemId,
        'title' => $title,
        'filePath' => $filePath,
        'downloadedAt' => date('c'),
    ];
    if (!save_fugaku_downloads($logFile, $rows)) {
        json_error('記録を保存できませんでした', 500);
    }
    json_success(['recorded' => true]);
}

json_error('無効なリクエストメソッドです', 405);
