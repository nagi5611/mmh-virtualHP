<?php
// public_html/dev-admin-unified/api/fugaku-downloads.php
require __DIR__ . '/../config.php';
require __DIR__ . '/../lib/fugaku_download_lib.php';

header('Content-Type: application/json; charset=utf-8');

$logFile = __DIR__ . '/../../data/fugaku-downloads.json';
$tokenFile = __DIR__ . '/../../data/fugaku-download-tokens.json';
$catalogFile = __DIR__ . '/../../data/fugaku.json';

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
    $recaptchaToken = trim((string) ($input['recaptchaToken'] ?? ''));

    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $itemId <= 0) {
        json_error('氏名、メールアドレス、成果物IDが必要です');
    }

    $secret = defined('RECAPTCHA_SECRET_KEY') ? RECAPTCHA_SECRET_KEY : '';
    $action = defined('RECAPTCHA_DOWNLOAD_ACTION') ? RECAPTCHA_DOWNLOAD_ACTION : 'fugaku_download';
    $minScore = defined('RECAPTCHA_MIN_SCORE') ? (float) RECAPTCHA_MIN_SCORE : 0.2;
    $remoteIp = (string) ($_SERVER['REMOTE_ADDR'] ?? '');

    $captcha = fugaku_verify_recaptcha_v3($secret, $recaptchaToken, $remoteIp, $action, $minScore);
    if (!$captcha['ok']) {
        json_error($captcha['error'] ?? 'reCAPTCHA の検証に失敗しました', 403);
    }

    $item = fugaku_find_item_by_id($catalogFile, $itemId);
    if ($item === null) {
        json_error('成果物が見つかりません', 404);
    }

    $filePath = trim((string) ($item['filePath'] ?? ''));
    if ($filePath === '' || !fugaku_allowed_relative_path($filePath)) {
        json_error('この成果物はファイル配信に対応していません', 400);
    }

    $ttl = defined('FUGAKU_DOWNLOAD_TOKEN_TTL') ? (int) FUGAKU_DOWNLOAD_TOKEN_TTL : 900;
    $issued = fugaku_issue_download_token($tokenFile, $itemId, $filePath, $ttl);
    if ($issued === null) {
        json_error('ダウンロードトークンを発行できませんでした', 500);
    }

    $rows = load_fugaku_downloads($logFile);
    $rows[] = [
        'name' => $name,
        'email' => $email,
        'itemId' => $itemId,
        'title' => $title !== '' ? $title : (string) ($item['title'] ?? ''),
        'filePath' => $filePath,
        'recaptchaScore' => $captcha['score'] ?? null,
        'downloadedAt' => date('c'),
    ];
    if (!save_fugaku_downloads($logFile, $rows)) {
        json_error('記録を保存できませんでした', 500);
    }

    $downloadUrl = '/dev-admin-unified/api/fugaku-download-file.php?token=' . urlencode($issued['token']);

    json_success([
        'recorded' => true,
        'downloadUrl' => $downloadUrl,
        'expiresAt' => $issued['exp'],
    ]);
}

json_error('無効なリクエストメソッドです', 405);