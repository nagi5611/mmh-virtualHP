<?php
// public_html/dev-admin-unified/api/fugaku.php
require __DIR__ . '/../config.php';
admin_require_login();

header('Content-Type: application/json; charset=utf-8');

if (fugaku_post_exceeds_limit()) {
    json_error('ファイルサイズは10GB以下にしてください');
}

$method = $_SERVER['REQUEST_METHOD'];
$jsonPath = realpath(__DIR__ . '/../../data/fugaku.json');
$filesDir = realpath(__DIR__ . '/../../development/fugaku/files');

const FUGAKU_TYPES = ['解析データ', '論文', '可視化', 'コード', 'simulation', 'paper'];

const FUGAKU_FILE_EXTENSIONS = [
    'pdf', 'png', 'jpg', 'jpeg', 'webp', 'mp4', 'zip',
];

const FUGAKU_THUMB_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'];

/** 10GB。この値ちょうどは許可し、超えたサイズだけ拒否する。 */
const FUGAKU_MAX_UPLOAD_BYTES = 10 * 1024 * 1024 * 1024;

/**
 * 富岳成果物 JSON を読み込む。
 */
function load_fugaku(): array {
    global $jsonPath;
    if (!$jsonPath || !file_exists($jsonPath)) {
        return [];
    }
    $raw = file_get_contents($jsonPath);
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * 富岳成果物 JSON を保存する。
 */
function save_fugaku(array $data): bool {
    global $jsonPath;
    if (!$jsonPath) {
        return false;
    }
    return file_put_contents(
        $jsonPath,
        json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    ) !== false;
}

/**
 * order 昇順で並べ替える。
 */
function sort_fugaku(array $items): array {
    usort($items, function ($a, $b) {
        $orderA = $a['order'] ?? 999999;
        $orderB = $b['order'] ?? 999999;
        return $orderA <=> $orderB;
    });
    return $items;
}

/**
 * タグ文字列を配列に正規化する。
 *
 * @param mixed $tags
 * @return string[]
 */
function normalize_tags($tags): array {
    if (is_array($tags)) {
        return array_values(array_filter(array_map('trim', $tags), fn($t) => $t !== ''));
    }
    if (is_string($tags) && $tags !== '') {
        return array_values(array_filter(array_map('trim', explode(',', $tags)), fn($t) => $t !== ''));
    }
    return [];
}

/**
 * アップロードファイルを保存し、サイト相対パスを返す。
 */
function store_fugaku_upload(array $file, string $prefix, array $allowedExtensions): string {
    global $filesDir;

    if ($file['error'] !== UPLOAD_ERR_OK) {
        json_error('ファイルアップロードエラー');
    }

    if (!$filesDir || !is_dir($filesDir)) {
        json_error('保存先ディレクトリがありません', 500);
    }

    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExtensions, true)) {
        json_error('許可されていないファイル形式です');
    }

    $filename = $prefix . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $fullPath = $filesDir . DIRECTORY_SEPARATOR . $filename;

    if (!move_uploaded_file($file['tmp_name'], $fullPath)) {
        json_error('ファイル保存に失敗しました', 500);
    }

    return 'development/fugaku/files/' . $filename;
}

/**
 * サイト内ファイルを削除する。
 */
function delete_fugaku_file(?string $path): void {
    if (empty($path)) {
        return;
    }
    $fullPath = realpath(__DIR__ . '/../../' . $path);
    $base = realpath(__DIR__ . '/../../development/fugaku/files');
    if ($fullPath && $base && str_starts_with($fullPath, $base . DIRECTORY_SEPARATOR)) {
        @unlink($fullPath);
    }
}

/**
 * レコードの入力を検証して正規化する。
 *
 * @param array<string, mixed> $input
 * @return array<string, mixed>
 */
function build_fugaku_item_from_input(array $input, ?array $existing = null): array {
  $type = $input['type'] ?? ($existing['type'] ?? '');
  if (!in_array($type, FUGAKU_TYPES, true)) {
      json_error('区分は解析データ、論文、可視化、コードのいずれかです');
  }

  $title = trim((string) ($input['title'] ?? ($existing['title'] ?? '')));
  if ($title === '') {
      json_error('タイトルは必須です');
  }

  $filePath = trim((string) ($input['filePath'] ?? ($existing['filePath'] ?? '')));
  $externalUrl = trim((string) ($input['externalUrl'] ?? ($existing['externalUrl'] ?? '')));
  $thumbnailPath = trim((string) ($input['thumbnailPath'] ?? ($existing['thumbnailPath'] ?? '')));

  if ($filePath === '' && $externalUrl === '' && $existing === null) {
      json_error('ファイルまたは外部URLのいずれかが必要です');
  }

  $publishedRaw = $input['published'] ?? ($existing['published'] ?? true);
  $published = filter_var($publishedRaw, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
  if ($published === null) {
      $published = !empty($publishedRaw);
  }

  return [
      'type' => $type,
      'title' => $title,
      'summary' => trim((string) ($input['summary'] ?? ($existing['summary'] ?? ''))),
      'runDate' => trim((string) ($input['runDate'] ?? ($existing['runDate'] ?? ''))),
      'scenario' => trim((string) ($input['scenario'] ?? ($existing['scenario'] ?? ''))),
      'tags' => array_key_exists('tags', $input) ? normalize_tags($input['tags']) : ($existing['tags'] ?? []),
      'filePath' => $filePath,
      'externalUrl' => $externalUrl,
      'thumbnailPath' => $thumbnailPath,
      'published' => (bool) $published,
  ];
}

if ($method === 'GET') {
    $items = load_fugaku();

    if (!empty($_GET['search'])) {
        $search = mb_strtolower($_GET['search']);
        $items = array_filter($items, function ($item) use ($search) {
            $hay = mb_strtolower(implode(' ', [
                $item['title'] ?? '',
                $item['summary'] ?? '',
                $item['scenario'] ?? '',
                implode(' ', $item['tags'] ?? []),
            ]));
            return str_contains($hay, $search);
        });
    }

    if (!empty($_GET['type']) && in_array($_GET['type'], FUGAKU_TYPES, true)) {
        $filterType = $_GET['type'];
        $items = array_filter($items, function ($item) use ($filterType) {
            return ($item['type'] ?? '') === $filterType;
        });
    }

    if (isset($_GET['published']) && $_GET['published'] !== '') {
        $wantPublished = filter_var($_GET['published'], FILTER_VALIDATE_BOOLEAN);
        $items = array_filter($items, function ($item) use ($wantPublished) {
            return !empty($item['published']) === $wantPublished;
        });
    }

    $sort = $_GET['sort'] ?? 'order';
    $items = array_values($items);
    usort($items, function ($a, $b) use ($sort) {
        switch ($sort) {
            case 'date-desc':
                return strcmp($b['runDate'] ?? '', $a['runDate'] ?? '');
            case 'date-asc':
                return strcmp($a['runDate'] ?? '', $b['runDate'] ?? '');
            case 'title-asc':
                return strcmp($a['title'] ?? '', $b['title'] ?? '');
            case 'title-desc':
                return strcmp($b['title'] ?? '', $a['title'] ?? '');
            case 'order':
            default:
                return ($a['order'] ?? 999999) <=> ($b['order'] ?? 999999);
        }
    });

    json_success($items);
}

/**
 * php.ini の短縮表記をバイト数にする。
 */
function fugaku_ini_bytes(string $value): int {
    $value = trim($value);
    if ($value === '' || $value === '-1') {
        return -1;
    }
    $unit = strtolower(substr($value, -1));
    $number = (int) $value;
    return match ($unit) {
        'g' => $number * 1024 * 1024 * 1024,
        'm' => $number * 1024 * 1024,
        'k' => $number * 1024,
        default => (int) $value,
    };
}

/**
 * post_max_size を超えると PHP は $_POST と $_FILES を空にする。
 */
function fugaku_post_exceeds_limit(): bool {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        return false;
    }
    $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($length <= 0 || !empty($_POST) || !empty($_FILES)) {
        return false;
    }
    $max = fugaku_ini_bytes((string) ini_get('post_max_size'));
    return $max > 0 && $length > $max;
}

function fugaku_reject_oversize_upload(): void {
    json_error('ファイルサイズは10GB以下にしてください');
}

/**
 * 選択されたアップロードだけ返す。未選択は null。
 */
function uploaded_file(string $key): ?array {
    if (!isset($_FILES[$key]) || !is_array($_FILES[$key])) {
        return null;
    }
    $error = (int) ($_FILES[$key]['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
        fugaku_reject_oversize_upload();
    }
    if ($error !== UPLOAD_ERR_OK) {
        json_error('ファイルアップロードエラー');
    }
    if ((int) ($_FILES[$key]['size'] ?? 0) > FUGAKU_MAX_UPLOAD_BYTES) {
        fugaku_reject_oversize_upload();
    }
    return $_FILES[$key];
}

if ($method === 'POST' && empty($_POST['_method'])) {
    $uploaded = uploaded_file('file');
    $thumb = uploaded_file('thumbnail');
    $fields = build_fugaku_item_from_input($_POST, $uploaded ? ['filePath' => 'pending'] : null);

    if ($uploaded) {
        $fields['filePath'] = store_fugaku_upload($uploaded, 'fugaku', FUGAKU_FILE_EXTENSIONS);
    }
    if ($thumb) {
        $fields['thumbnailPath'] = store_fugaku_upload($thumb, 'thumb', FUGAKU_THUMB_EXTENSIONS);
    }

    if ($fields['filePath'] === '' && $fields['externalUrl'] === '') {
        json_error('ファイルまたは外部URLのいずれかが必要です');
    }

    $items = load_fugaku();
    $maxId = empty($items) ? 0 : max(array_column($items, 'id'));

    foreach ($items as &$item) {
        $item['order'] = ($item['order'] ?? 0) + 1;
    }
    unset($item);

    $newItem = array_merge($fields, [
        'id' => $maxId + 1,
        'order' => 0,
        'createdAt' => date('c'),
        'updatedAt' => date('c'),
    ]);

    $items[] = $newItem;
    $items = sort_fugaku($items);

    if (!save_fugaku($items)) {
        json_error('保存に失敗しました', 500);
    }

    json_success($newItem, '作成しました');
}

if ($method === 'PUT' || ($method === 'POST' && !empty($_POST['_method']) && $_POST['_method'] === 'PUT')) {
    if ($method === 'POST') {
        $id = (int) ($_POST['id'] ?? 0);
        $input = $_POST;
    } else {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = (int) ($input['id'] ?? 0);
    }

    if ($id === 0) {
        json_error('IDが必要です');
    }

    $items = load_fugaku();
    $index = array_search($id, array_column($items, 'id'), true);

    if ($index === false) {
        json_error('成果物が見つかりません', 404);
    }

    $uploaded = uploaded_file('file');
    $thumb = uploaded_file('thumbnail');
    $fields = build_fugaku_item_from_input($input, $items[$index]);

    if ($uploaded) {
        delete_fugaku_file($items[$index]['filePath'] ?? null);
        $fields['filePath'] = store_fugaku_upload($uploaded, 'fugaku', FUGAKU_FILE_EXTENSIONS);
    }
    if ($thumb) {
        delete_fugaku_file($items[$index]['thumbnailPath'] ?? null);
        $fields['thumbnailPath'] = store_fugaku_upload($thumb, 'thumb', FUGAKU_THUMB_EXTENSIONS);
    }

    $items[$index] = array_merge($items[$index], $fields, [
        'updatedAt' => date('c'),
    ]);

    if (!save_fugaku($items)) {
        json_error('保存に失敗しました', 500);
    }

    json_success($items[$index], '更新しました');
}

if ($method === 'DELETE') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];

    if (empty($input['ids']) || !is_array($input['ids'])) {
        json_error('削除するIDを指定してください');
    }

    $items = load_fugaku();

    foreach ($items as $item) {
        if (in_array($item['id'], $input['ids'], true)) {
            delete_fugaku_file($item['filePath'] ?? null);
            delete_fugaku_file($item['thumbnailPath'] ?? null);
        }
    }

    $items = array_values(array_filter($items, function ($item) use ($input) {
        return !in_array($item['id'], $input['ids'], true);
    }));

    $items = sort_fugaku($items);

    if (!save_fugaku($items)) {
        json_error('保存に失敗しました', 500);
    }

    json_success([
        'deleted' => count($input['ids']),
    ], '削除しました');
}

if ($method === 'PATCH') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];

    if (empty($input['orders']) || !is_array($input['orders'])) {
        json_error('並び順データが必要です');
    }

    $items = load_fugaku();
    $byId = [];
    foreach ($items as $item) {
        $byId[$item['id']] = $item;
    }

    $newItems = [];
    foreach ($input['orders'] as $order => $id) {
        if (isset($byId[$id])) {
            $byId[$id]['order'] = $order;
            $newItems[] = $byId[$id];
        }
    }

    foreach ($items as $item) {
        if (!in_array($item['id'], $input['orders'], true)) {
            $newItems[] = $item;
        }
    }

    $newItems = sort_fugaku($newItems);

    if (!save_fugaku($newItems)) {
        json_error('保存に失敗しました', 500);
    }

    json_success($newItems, '並び順を更新しました');
}

json_error('無効なリクエストメソッドです', 405);