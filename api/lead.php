<?php
/* Arab Business — save a booking request, then email it. Returns {"ok":true,"id":"AB-..."} */
declare(strict_types=1);
date_default_timezone_set('Asia/Riyadh');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

function out(int $code, array $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['ok' => false, 'error' => 'method']);

$cfg = require __DIR__ . '/config.php';
$raw = (string) file_get_contents('php://input', false, null, 0, 20000);
$in = json_decode($raw, true);
if (!is_array($in)) $in = $_POST;

function field(array $a, string $k, int $max = 120): string {
  $v = isset($a[$k]) && is_scalar($a[$k]) ? trim((string) $a[$k]) : '';
  $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
  return mb_substr($v, 0, $max);
}

// bots fill the hidden "website" field; pretend success and store nothing
if (field($in, 'website') !== '') out(200, ['ok' => true, 'id' => 'AB-0']);

$services = ['design' => 'تصميم داخلي', 'curtains' => 'ستائر', 'furniture' => 'أثاث', 'maintenance' => 'صيانة'];
$periods = ['morning' => 'صباحاً', 'afternoon' => 'عصراً', 'evening' => 'مساءً', '' => ''];

$name = field($in, 'name', 80);
$phone = preg_replace('/[^\d+]/', '', field($in, 'phone', 25)) ?? '';
$service = field($in, 'service', 20);
$district = field($in, 'district', 80);
$date = field($in, 'date', 10);
$period = field($in, 'period', 12);
$notes = field($in, 'notes', 1000);
$lang = field($in, 'lang', 2) === 'en' ? 'en' : 'ar';
$page = field($in, 'page', 80);
$src = isset($in['src']) && is_array($in['src']) ? $in['src'] : [];
$srcOut = [];
foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid', 'ttclid', 'ScCid', 'landing', 'referrer'] as $k) {
  $v = field($src, $k, 200); if ($v !== '') $srcOut[$k] = $v;
}

$digits = preg_replace('/\D/', '', $phone) ?? '';
$err = [];
if ($name === '') $err[] = 'name';
if (strlen($digits) < 9 || strlen($digits) > 15) $err[] = 'phone';
if (!isset($services[$service])) $err[] = 'service';
if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) $err[] = 'date';
if (!isset($periods[$period])) $period = '';
if ($err) out(422, ['ok' => false, 'error' => $err]);

$dir = $cfg['data_dir'];
if (!is_dir($dir) && !@mkdir($dir, 0700, true)) out(500, ['ok' => false, 'error' => 'storage']);
if (!is_file($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");

// simple per-IP rate limit
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$rlFile = $dir . '/rate.json';
$now = time();
$rl = is_file($rlFile) ? (json_decode((string) file_get_contents($rlFile), true) ?: []) : [];
foreach ($rl as $k => $ts) { $rl[$k] = array_values(array_filter((array) $ts, fn($t) => $t > $now - 600)); if (!$rl[$k]) unset($rl[$k]); }
$key = hash('sha256', $ip);
if (count($rl[$key] ?? []) >= (int) $cfg['rate_limit']) out(429, ['ok' => false, 'error' => 'rate']);
$rl[$key][] = $now;
@file_put_contents($rlFile, json_encode($rl), LOCK_EX);

$id = 'AB-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
$row = [
  'id' => $id, 'received' => date('Y-m-d H:i'), 'name' => $name, 'phone' => $phone,
  'service' => $services[$service], 'district' => $district, 'visit_date' => $date, 'visit_period' => $periods[$period],
  'notes' => $notes, 'lang' => $lang, 'page' => $page,
  'source' => $srcOut['utm_source'] ?? '', 'campaign' => $srcOut['utm_campaign'] ?? '',
  'click_id' => $srcOut['gclid'] ?? ($srcOut['fbclid'] ?? ($srcOut['ttclid'] ?? ($srcOut['ScCid'] ?? ''))),
  'referrer' => $srcOut['referrer'] ?? '', 'status' => 'new',
];

// spreadsheet-safe CSV (Excel opens it in Arabic thanks to the BOM)
$csv = $dir . '/leads.csv';
$new = !is_file($csv);
$fh = @fopen($csv, 'ab');
if (!$fh) out(500, ['ok' => false, 'error' => 'storage']);
flock($fh, LOCK_EX);
if ($new) { fwrite($fh, "\xEF\xBB\xBF"); fputcsv($fh, array_keys($row)); }
fputcsv($fh, array_map(fn($v) => preg_match('/^[=+\-@]/', (string) $v) ? "'" . $v : $v, array_values($row)));
fflush($fh); flock($fh, LOCK_UN); fclose($fh);

// email (best effort: the request is already saved)
$labels = ['id' => 'رقم الطلب', 'received' => 'وقت الطلب', 'name' => 'الاسم', 'phone' => 'الجوال', 'service' => 'الخدمة',
  'district' => 'الحي', 'visit_date' => 'تاريخ الزيارة', 'visit_period' => 'الفترة', 'notes' => 'ملاحظات',
  'source' => 'المصدر', 'campaign' => 'الحملة', 'page' => 'الصفحة'];
$body = "طلب زيارة تصميم مجانية جديد من موقع أعمال العرب\n\n";
foreach ($labels as $k => $l) { if (($row[$k] ?? '') !== '') $body .= $l . ': ' . $row[$k] . "\n"; }
$body .= "\nواتساب العميل: https://wa.me/" . (str_starts_with($digits, '0') ? '966' . substr($digits, 1) : $digits) . "\n";
$subject = '=?UTF-8?B?' . base64_encode('طلب زيارة جديد ' . $id . ' — ' . $services[$service]) . '?=';
$headers = "From: Arab Business <{$cfg['from']}>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
$mailed = false;
if (function_exists('mail') && $cfg['notify']) { $mailed = @mail(implode(',', $cfg['notify']), $subject, $body, $headers); }

out(200, ['ok' => true, 'id' => $id, 'mailed' => (bool) $mailed]);
