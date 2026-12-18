<?php
declare(strict_types=1);
namespace NeonCollision;

// Run with PHP CLI and pdo_sqlite. No network, hosting config or account data.
use PDO, RuntimeException;

if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/../../collision.php';

// Freeze the namespaced clock for reproducible expiry, cooldown and UTC rollover.
function time(): int {
    global $now;
    return $now;
}
$now = gmmktime(23, 45, 0, 12, 18, 2026);

function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}

foreach (['credit_balance_exhausted','insufficient_quota'] as $cause) {
    expect(providerError(429,json_encode(['error'=>['code'=>$cause]]))==='credits','Billing notice');
}
expect(providerError(429,'{"error":{"code":"rate_limit_exceeded"}}')==='busy','Temporary capacity');
expect(providerError(500,'private diagnostics')==='provider','No raw provider error');
$db = new PDO('sqlite::memory:', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
]);
$db->exec('PRAGMA foreign_keys = ON;
    CREATE TABLE nr_users(id INTEGER PRIMARY KEY, address_hash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL);
    CREATE TABLE nr_sessions(digest TEXT PRIMARY KEY, owner_id INTEGER REFERENCES nr_users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE nr_limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);');
$master = bin2hex(random_bytes(32));
$digest = fn(string $type, string $value) => hash_hmac('sha256', $type."\0".$value, $master);
$created = time()-1000;
$paidBucket = fn(int $id) => $digest('paid-collision83', $id.'|'.$created.'|'.$digest('address', "reader$id@example.test"));
$sessions = [];
for ($id = 1; $id <= 12; $id++) {
    $db->prepare('INSERT INTO nr_users VALUES(?,?,?)')->execute([
        $id, $digest('address', "reader$id@example.test"), $created
    ]);
    $cookie = bin2hex(random_bytes(32));
    $tab = bin2hex(random_bytes(32));
    $sessions[$id] = [$cookie, $tab];
    $db->prepare('INSERT INTO nr_sessions VALUES(?,?,?)')->execute([
        $digest('session', $cookie.$tab), $id, time()+3600
    ]);
}
$settings = [
    'owner_id' => 1, 'address_hash' => $digest('address', 'reader1@example.test'),
    'api_key' => str_repeat('fixture-', 8), 'enabled' => true,
];
$generate = ['action'=>'generate', 'left'=>'Carbon in a forest', 'right'=>'Compound interest', 'language'=>'en'];
$sample = ['question'=>'When can growth slow down?', 'bridge'=>'Both depend on what accumulates.', 'follow'=>'Which constraint comes first?'];
$review = array_replace($generate, [
    'action'=>'review', 'language'=>'tr', 'question'=>'Orman ve faiz nasıl benziyor?',
    'answer'=>'İkisinde de birikim gelecekteki büyümeyi etkiler.'
]);
$coaching = ['feedback'=>'Birikimin etkisini iyi açıkladın.', 'follow'=>'Büyümeyi ne sınırlayabilir?'];
$calls = [];
$reply = $sample;
$provider = function(string $key, array $body) use (&$calls, &$reply, $settings, $db): array {
    expect($key === $settings['api_key'], 'Provider credential must come from private settings');
    expect(!$db->inTransaction(), 'Network wait must not hold account locks');
    $calls[] = $body;
    return ['status'=>'completed', 'output'=>[['type'=>'message', 'content'=>[[
        'type'=>'output_text', 'text'=>is_string($reply) ? $reply : json_encode($reply, JSON_THROW_ON_ERROR),
    ]]]]];
};
$gate = new Gate($db, $master, $settings, $provider);
$send = fn(int $id, array $request) => $gate->handle((object)$request, ...$sessions[$id]);
$denied = function(array $request, array $session, int $status, string $case) use ($gate, &$calls, $db): void {
    $count = count($calls);
    try {
        $gate->handle((object)$request, ...$session);
    } catch (Failure $e) {
        expect($e->status === $status, "$case returned HTTP {$e->status}");
        expect(count($calls) === $count, "$case reached the provider");
        expect(!$db->inTransaction(), "$case left a transaction open");
        return;
    }
    throw new RuntimeException("$case should have failed");
};
$status = ['action'=>'status'];
$denied($status, ['', ''], 401, 'Anonymous status');
$denied($generate, [$sessions[1][0], ''], 401, 'Missing tab proof');
$denied($generate, [$sessions[1][0], $sessions[2][1]], 401, 'Mixed identity');
$db->exec('UPDATE nr_sessions SET expires=0 WHERE owner_id=12');
$denied($generate, $sessions[12], 401, 'Expired session');
expect($send(1, $status)['role'] === 'owner', 'Owner must not need a paid grant');
expect($send(2, $status)['role'] === 'free', 'Ordinary sign-in grants no paid access');
$denied($generate, $sessions[2], 403, 'Free generation');
$denied($review, $sessions[2], 403, 'Free coaching');
$denied($generate + ['owner_id'=>1, 'role'=>'owner', 'email'=>'reader1@example.test'], $sessions[2], 403, 'Forged owner');
$grant = ['action'=>'grant', 'email'=>'reader2@example.test', 'days'=>30];
$denied($grant, $sessions[2], 403, 'Self-upgrade');
$denied(array_replace($grant, ['email'=>'reader1@example.test']), $sessions[1], 400, 'Owner cannot be a grant target');
$denied(array_replace($grant, ['days'=>99999]), $sessions[1], 400, 'Unbounded grant');
$denied(array_replace($grant, ['email'=>'missing@example.test']), $sessions[1], 404, 'Nonexistent account');
foreach ([['address_hash'=>$digest('address', 'other@example.test')], ['owner_id'=>11]] as $mismatch) {
    $changed = new Gate($db, $master, array_replace($settings, $mismatch), $provider);
    expect($changed->handle((object)$status, ...$sessions[1])['role'] === 'free', 'Owner requires both matching ID and address');
}
foreach ([['api_key'=>''], ['enabled'=>false]] as $off) {
    $inactive = new Gate($db, $master, array_replace($settings, $off), $provider);
    expect(!$inactive->handle((object)$status, ...$sessions[1])['ready'], 'Unavailable key or kill switch');
    try {
        $inactive->handle((object)$generate, ...$sessions[1]);
        throw new RuntimeException('Disabled provider accepted a request');
    } catch (Failure $e) {
        expect($e->status === 503, 'Disabled provider must fail safely');
    }
}
$start = time();
$until = $send(1, $grant)['expires'];
expect($until >= $start+30*86400 && $until <= time()+30*86400, 'Wrong paid period');
$access = $send(2, $status);
expect($access['role'] === 'paid' && $access['expires'] === $until, 'Active paid grant');
$grantRow = $db->prepare('SELECT hits,expires FROM nr_limits WHERE bucket=?');
$grantRow->execute([$paidBucket(2)]);
expect($grantRow->fetch() === ['hits'=>1,'expires'=>$until], 'Paid access needs a separate, expiring account bucket');
$grantRow->closeCursor();
$denied($grant, $sessions[2], 403, 'Paid user granting access');
expect(!$calls, 'Status and owner controls must be local to the server');

foreach ([
    ['language'=>'de'], ['left'=>'   '], ['right'=>[]], ['right'=>str_repeat('x',801)],
    ['action'=>'unknown'], ['model'=>'override'], ['url'=>'https://example.test/private'],
] as $change) {
    $denied(array_replace($generate, $change), $sessions[1], 400, 'Invalid generation fields');
}
foreach ([['answer'=>''], ['question'=>str_repeat('x',181)], ['answer'=>str_repeat('x',1001)]] as $change) {
    $denied(array_replace($review, $change), $sessions[1], 400, 'Invalid coaching fields');
}
$result = $send(1, $generate);
expect($result['question'] === $sample['question'] && $result['remaining'] === 9, 'Owner generation');
$denied($review, $sessions[1], 429, 'Shared generation and coaching cooldown');
$reply = $coaching;
$feedback = $send(2, $review);
expect($feedback['feedback'] === $coaching['feedback'] && $feedback['remaining'] === 9, 'Turkish coaching');
expect(count($calls) === 2, 'Each accepted action must call the provider once');
foreach ($calls as $i=>$call) {
    expect($call['store'] === false && $call['max_output_tokens'] > 0 && $call['max_output_tokens'] <= 1000, 'Storage or output bound');
    expect($call['text']['format']['type'] === 'json_schema' && $call['text']['format']['strict'] === true, 'Constrained output');
    $wire = json_encode($call, JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
    foreach (['@example.test', $master, $settings['api_key'], $settings['address_hash'], ...$sessions[1], ...$sessions[2]] as $private) {
        expect(!str_contains($wire, $private), 'Private account field sent to provider');
    }
    expect(str_contains($wire, $generate['left']) && str_contains($wire, $generate['right']), 'Missing chosen excerpts');
    expect(str_contains($wire, $review['answer']) === ($i === 1), 'Unexpected answer sharing');
}
$send(1, array_replace($grant, ['days'=>0]));
$denied($generate, $sessions[2], 403, 'Revocation during active session');
$send(1, array_replace($grant, ['days'=>90]));
expect($send(2, $status)['remaining'] === 9, 'Regranting access must not reset usage');
$db->prepare('UPDATE nr_limits SET expires=? WHERE bucket=?')->execute([time(), $paidBucket(2)]);
$denied($review, $sessions[2], 403, 'Expired grant');
expect($send(2, $status)['role'] === 'free', 'Expired grant must not appear paid');

// A deleted account's unexpired bucket can outlive the account. A new
// registration with the same address must not be able to use that bucket.
$address = $digest('address', 'reader13@example.test');
$db->prepare('INSERT INTO nr_users VALUES(13,?,?)')->execute([$address, $created]);
$send(1, array_replace($grant, ['email'=>'reader13@example.test']));
foreach ([[13,$created+1], [14,$created]] as [$newId,$newCreated]) {
    $db->exec('DELETE FROM nr_users WHERE id=13');
    $db->prepare('INSERT INTO nr_users VALUES(?,?,?)')->execute([$newId,$address,$newCreated]);
    $newSession = [bin2hex(random_bytes(32)), bin2hex(random_bytes(32))];
    $db->prepare('INSERT INTO nr_sessions VALUES(?,?,?)')->execute([
        $digest('session', implode('', $newSession)), $newId, time()+3600
    ]);
    $denied($generate, $newSession, 403, 'Re-registration with changed creation time or ID');
}
$db->exec('DELETE FROM nr_sessions WHERE owner_id=1');
$denied($generate, $sessions[1], 401, 'Owner logout');
echo "PASS Collision session, access, privacy, generation and coaching checks\n";

// Charge even failed provider calls to the daily budget.
$db->exec('DELETE FROM nr_limits');
for ($id = 2; $id <= 12; $id++) {
    $db->prepare('INSERT INTO nr_limits VALUES(?,1,?)')->execute([$paidBucket($id), time()+86400]);
}
$calls = [];
foreach (['not JSON', ['question'=>'Missing fields'], array_replace($sample, ['question'=>str_repeat('z',161)])] as $bad) {
    $reply = $bad;
    try {
        $send(2, $generate);
        throw new RuntimeException('Malformed provider payload accepted');
    } catch (Failure $error) {
        expect($error->status >= 500 && !str_contains($error->getMessage(), 'Missing fields'), 'Unsafe provider failure');
    }
    $now += 5;
}
expect(count($calls) === 3 && $send(2, $status)['remaining'] === 7, 'Provider failures bypassed budget');
$reply = $sample;
for ($id = 2; $id <= 11; $id++) {
    for ($n = $id === 2 ? 3 : 0; $n < 10; $n++) {
        $send($id, $generate);
        $now += 5;
    }
    $denied($generate, $sessions[$id], 429, 'Per-account daily limit');
}
expect(count($calls) === 100, 'Unexpected daily site budget');
$db->exec('UPDATE nr_sessions SET expires=2147483647 WHERE owner_id=12');
$denied($generate, $sessions[12], 429, 'Global daily limit');
$now = gmmktime(0, 0, 0, 12, 19, 2026);
expect($send(2, $generate)['remaining'] === 9, 'Per-account and site limits must reset at midnight UTC');
echo "PASS Collision provider failure, cooldown, account and global budgets\n";
