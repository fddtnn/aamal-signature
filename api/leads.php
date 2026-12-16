<?php
/* Arab Business — private list of booking requests. Password hash ('salt:sha256') lives in api/secret.php. */
declare(strict_types=1);
date_default_timezone_set('Asia/Riyadh');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'");
$cfg = require __DIR__ . '/config.php';
session_set_cookie_params(['httponly' => true, 'secure' => true, 'samesite' => 'Strict']);
session_start();

$hash = (string) ($cfg['admin_hash'] ?? '');
if ($hash === '') { http_response_code(503); exit('Not configured.'); }

if (isset($_POST['logout'])) { $_SESSION = []; session_destroy(); header('Location: leads.php'); exit; }
$error = '';
if (isset($_POST['password'])) {
  usleep(400000); // slows down guessing
  [$salt, $want] = array_pad(explode(':', $hash, 2), 2, '');
  if ($want !== '' && hash_equals($want, hash('sha256', $salt . (string) $_POST['password']))) { session_regenerate_id(true); $_SESSION['ab_admin'] = true; header('Location: leads.php'); exit; }
  $error = 'كلمة المرور غير صحيحة';
}
$h = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
$csv = $cfg['data_dir'] . '/leads.csv';

if (empty($_SESSION['ab_admin'])) { ?>
<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>طلبات الزيارة</title>
<body style="font-family:system-ui,sans-serif;background:#12302a;color:#efe9dc;display:grid;place-items:center;min-height:100vh;margin:0">
<form method="post" style="display:grid;gap:12px;width:min(320px,90vw)"><h1 style="font-size:20px;margin:0">طلبات الزيارة</h1>
<input type="password" name="password" placeholder="كلمة المرور" autofocus style="padding:12px;font-size:16px">
<button style="padding:12px;font-size:16px;background:#c4552f;color:#fff;border:0">دخول</button>
<?php if ($error) echo '<p style="color:#f0b9a5;margin:0">' . $h($error) . '</p>'; ?></form></body></html>
<?php exit; }

if (isset($_GET['download']) && is_file($csv)) {
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="arab-business-leads-' . date('Y-m-d') . '.csv"');
  readfile($csv); exit;
}

$rows = []; $head = [];
if (is_file($csv) && ($fh = fopen($csv, 'rb'))) {
  $head = fgetcsv($fh) ?: [];
  if ($head) $head[0] = preg_replace('/^\xEF\xBB\xBF/', '', $head[0]);
  while (($r = fgetcsv($fh)) !== false) { if (count($r) === count($head)) $rows[] = array_combine($head, $r); }
  fclose($fh);
}
$rows = array_reverse($rows);
$cols = ['id' => 'رقم الطلب', 'received' => 'الوقت', 'name' => 'الاسم', 'phone' => 'الجوال', 'service' => 'الخدمة', 'district' => 'الحي',
  'visit_date' => 'تاريخ الزيارة', 'visit_period' => 'الفترة', 'notes' => 'ملاحظات', 'source' => 'المصدر', 'campaign' => 'الحملة'];
?>
<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>طلبات الزيارة (<?= count($rows) ?>)</title>
<body style="font-family:system-ui,sans-serif;margin:0;background:#f4efe5;color:#1b1a17">
<header style="display:flex;gap:12px;align-items:center;justify-content:space-between;padding:16px 20px;background:#12302a;color:#efe9dc">
<b>طلبات الزيارة · <?= count($rows) ?></b>
<span style="display:flex;gap:10px"><a href="?download=1" style="color:#efe9dc">تحميل Excel (CSV)</a>
<form method="post" style="margin:0"><button name="logout" value="1" style="background:none;border:1px solid #efe9dc;color:#efe9dc;padding:4px 10px">خروج</button></form></span></header>
<div style="overflow-x:auto;padding:16px"><table style="border-collapse:collapse;width:100%;background:#fff;font-size:14px">
<tr><?php foreach ($cols as $l) echo '<th style="text-align:start;padding:8px;border-bottom:2px solid #12302a;white-space:nowrap">' . $h($l) . '</th>'; ?></tr>
<?php foreach ($rows as $r) { echo '<tr>'; foreach ($cols as $k => $l) {
  $v = ltrim((string) ($r[$k] ?? ''), "'");
  if ($k === 'phone') { $d = preg_replace('/\D/', '', $v); $wa = str_starts_with($d, '0') ? '966' . substr($d, 1) : $d; $v = '<a href="tel:' . $h($d) . '" dir="ltr">' . $h($v) . '</a> · <a href="https://wa.me/' . $h($wa) . '" target="_blank" rel="noopener">واتساب</a>'; }
  else $v = $h($v);
  echo '<td style="padding:8px;border-bottom:1px solid #e5ddcc;vertical-align:top">' . $v . '</td>'; } echo '</tr>'; }
if (!$rows) echo '<tr><td colspan="' . count($cols) . '" style="padding:20px">لا توجد طلبات بعد.</td></tr>'; ?>
</table></div></body></html>
