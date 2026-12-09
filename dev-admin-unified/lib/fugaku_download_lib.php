<?php
// dev-admin-unified/lib/fugaku_download_lib.php — 富岳 DL: reCAPTCHA v3・ワンタイムトークン

/**
 * fugaku.json の掲載パスのみ許可する。
 */
function fugaku_allowed_relative_path(string $relative): bool {
    return (bool) preg_match(
        '#^development/simulation/data/[a-zA-Z0-9_.-]+\\.zip$#',
        $relative
    );
}

/**
 * @return array<int, array<string, mixed>>
 */
function fugaku_load_catalog(string $catalogFile): array {
    if (!is_file($catalogFile)) {
        return [];
    }
    $data = json_decode((string) file_get_contents($catalogFile), true);
    return is_array($data) ? $data : [];
}

/**
 * @return array<string, mixed>|null
 */
function fugaku_find_item_by_id(string $catalogFile, int $itemId): ?array {
    foreach (fugaku_load_catalog($catalogFile) as $row) {
        if (!is_array($row)) {
            continue;
        }
        if ((int) ($row['id'] ?? 0) === $itemId && !empty($row['published'])) {
            return $row;
        }
    }
    return null;
}

/**
 * reCAPTCHA v3 を Google siteverify で検証する。
 *
 * @return array{ok: bool, error?: string, score?: float}
 */
function fugaku_verify_recaptcha_v3(
    string $secret,
    string $token,
    string $remoteIp,
    string $expectedAction,
    float $minScore
): array {
    if ($secret === '') {
        return ['ok' => false, 'error' => 'reCAPTCHA が設定されていません'];
    }
    if ($token === '') {
        return [
            'ok' => false,
            'error' => 'reCAPTCHA トークンを取得できませんでした。ページを再読み込みしてからお試しください。',
        ];
    }

    if (
        defined('RECAPTCHA_E2E_BYPASS_TOKEN')
        && RECAPTCHA_E2E_BYPASS_TOKEN !== ''
        && hash_equals(RECAPTCHA_E2E_BYPASS_TOKEN, $token)
    ) {
        return ['ok' => true, 'score' => 1.0];
    }

    $post = http_build_query([
        'secret' => $secret,
        'response' => $token,
        'remoteip' => $remoteIp,
    ]);

    $ctx = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => $post,
            'timeout' => 12,
        ],
    ]);

    $raw = @file_get_contents('https://www.google.com/recaptcha/api/siteverify', false, $ctx);
    if ($raw === false) {
        return ['ok' => false, 'error' => 'reCAPTCHA の検証に接続できませんでした'];
    }

    $body = json_decode($raw, true);
    if (!is_array($body) || empty($body['success'])) {
        return ['ok' => false, 'error' => 'reCAPTCHA の検証に失敗しました'];
    }

    $action = (string) ($body['action'] ?? '');
    if ($expectedAction !== '' && $action !== '' && $action !== $expectedAction) {
        return ['ok' => false, 'error' => 'reCAPTCHA アクションが一致しません'];
    }

    $score = isset($body['score']) ? (float) $body['score'] : 0.0;
    error_log(sprintf('fugaku recaptcha verify ok score=%.2f min=%.2f', $score, $minScore));
    if ($minScore > 0 && $score < $minScore) {
        return ['ok' => false, 'error' => 'リスクが高いためダウンロードを開始できません'];
    }

    return ['ok' => true, 'score' => $score];
}

/**
 * @return array<int, array<string, mixed>>
 */
function fugaku_load_download_tokens(string $tokenFile): array {
    if (!is_file($tokenFile)) {
        return [];
    }
    $data = json_decode((string) file_get_contents($tokenFile), true);
    return is_array($data) ? $data : [];
}

/**
 * @param array<int, array<string, mixed>> $rows
 */
function fugaku_save_download_tokens(string $tokenFile, array $rows): bool {
    $dir = dirname($tokenFile);
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
        return false;
    }
    $now = time();
    $filtered = array_values(array_filter($rows, static function ($row) use ($now) {
        if (!is_array($row)) {
            return false;
        }
        $exp = (int) ($row['exp'] ?? 0);
        return $exp > $now || !empty($row['used']);
    }));
    return file_put_contents(
        $tokenFile,
        json_encode($filtered, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    ) !== false;
}

/**
 * @return array{token: string, exp: int}|null
 */
function fugaku_issue_download_token(
    string $tokenFile,
    int $itemId,
    string $filePath,
    int $ttlSeconds = 900
): ?array {
    $token = bin2hex(random_bytes(24));
    $exp = time() + $ttlSeconds;
    $fp = fopen($tokenFile, 'c+');
    if ($fp === false) {
        return null;
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return null;
    }
    $contents = stream_get_contents($fp);
    $rows = json_decode($contents !== false && $contents !== '' ? $contents : '[]', true);
    if (!is_array($rows)) {
        $rows = [];
    }
    $now = time();
    $rows = array_values(array_filter($rows, static function ($row) use ($now) {
        if (!is_array($row)) {
            return false;
        }
        if (!empty($row['used'])) {
            return false;
        }
        return (int) ($row['exp'] ?? 0) > $now;
    }));
    $rows[] = [
        'token' => $token,
        'itemId' => $itemId,
        'filePath' => $filePath,
        'exp' => $exp,
        'used' => false,
        'createdAt' => date('c'),
    ];
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return ['token' => $token, 'exp' => $exp];
}

/**
 * @return array<string, mixed>|null
 */
function fugaku_consume_download_token(string $tokenFile, string $token, bool $markUsed): ?array {
    $fp = fopen($tokenFile, 'c+');
    if ($fp === false) {
        return null;
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return null;
    }
    $contents = stream_get_contents($fp);
    $rows = json_decode($contents !== false && $contents !== '' ? $contents : '[]', true);
    if (!is_array($rows)) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return null;
    }
    $found = null;
    $now = time();
    foreach ($rows as &$row) {
        if (!is_array($row) || (string) ($row['token'] ?? '') !== $token) {
            continue;
        }
        if (!empty($row['used']) || (int) ($row['exp'] ?? 0) < $now) {
            $found = null;
            break;
        }
        $found = $row;
        if ($markUsed) {
            $row['used'] = true;
            $row['usedAt'] = date('c');
        }
        break;
    }
    unset($row);
    if ($found !== null && $markUsed) {
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        fflush($fp);
    }
    flock($fp, LOCK_UN);
    fclose($fp);
    return $found;
}