<?php
/* Arab Business — booking settings (Hostinger only; GitHub Pages cannot run PHP). */
$cfg = [
  // who gets an email for every new booking request
  'notify' => ['customerservice@arabbuisness.com', 'support@arab-business.com'],
  // sender shown on those emails (must be on the hosted domain or mail is often dropped)
  'from' => 'no-reply@arab-business.com',
  // requests are saved here, OUTSIDE public_html, so they can never be downloaded from the web
  'data_dir' => dirname(__DIR__, 2) . '/ab-leads',
  // at most this many requests per visitor (IP) every 10 minutes
  'rate_limit' => 5,
  // password hash for api/leads.php — set in secret.php, which is never committed to git
  'admin_hash' => '',
];
if (is_file(__DIR__ . '/secret.php')) { $cfg = array_merge($cfg, require __DIR__ . '/secret.php'); }
return $cfg;
