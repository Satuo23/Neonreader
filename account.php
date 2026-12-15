<?php
declare(strict_types=1);

use Neon\Problem;
use Neon\Reader;
use function Neon\check;

ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function failRequest(int $status,string $reason): never {
    http_response_code($status);
    echo json_encode(['error'=>$reason]);
    exit;
}
if ($_SERVER['REQUEST_METHOD']!=='POST') failRequest(405,'method');
if (strtolower($_SERVER['HTTPS']??'')!=='on' || ($_SERVER['HTTP_HOST']??'')!=='neon.23transfer.com' ||
    ($_SERVER['HTTP_ORIGIN']??'')!=='https://neon.23transfer.com' ||
    ($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin' ||
    ($_SERVER['HTTP_X_NEON_REQUEST']??'')!=='1') failRequest(403,'origin');
if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') failRequest(415,'type');
if ((int)($_SERVER['CONTENT_LENGTH']??0)>9*1024*1024) failRequest(413,'large');

try {
    // Support an isolated subdomain folder directly in the account home or one
    // level under public_html. Never search public folders for secrets.
    $home=dirname(__DIR__);
    if (basename($home)==='public_html') $home=dirname($home);
    $private=$home.'/neon-reader-private';
    if (!is_file($private.'/config.php') || !extension_loaded('sodium') ||
        !extension_loaded('pdo_mysql')) failRequest(503,'setup');
    require $private.'/service.php';
    require $private.'/mail.php';
    $config=require $private.'/config.php';
    foreach (['database','user','password','master_key','mail_certificate_name','mailbox','mail_password'] as $item) {
        check(is_string($config[$item]??null) && trim($config[$item])!=='',503,'setup');
    }
    check(strlen($config['master_key'])>=48 && preg_match('/^[a-zA-Z0-9_]+$/D',$config['database'])===1 &&
        filter_var($config['mailbox'],FILTER_VALIDATE_EMAIL)!==false &&
        filter_var($config['mail_certificate_name'],FILTER_VALIDATE_DOMAIN,FILTER_FLAG_HOSTNAME)!==false,503,'setup');
    $body=file_get_contents('php://input',false,null,0,9*1024*1024+1);
    check(strlen($body)<=9*1024*1024,413,'large');
    try { $request=json_decode($body,false,32,JSON_THROW_ON_ERROR); }
    catch (JsonException $e) { failRequest(400,'invalid'); }
    unset($body);
    check(is_object($request));
    $db=new PDO('mysql:host=localhost;charset=utf8mb4;dbname='.$config['database'],$config['user'],$config['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,
        PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_TIMEOUT=>5,
    ]);
    $reader=new Reader($db,$config,Neon\sendCode(...));
    $result=$reader->handle($request,$_SERVER['REMOTE_ADDR']??'',$_COOKIE[Neon\SESSION_COOKIE]??'',$_SERVER['HTTP_X_NEON_TAB']??'');
    echo Neon\json($result);
} catch (Problem $error) {
    failRequest($error->status,$error->getMessage());
} catch (Throwable $error) {
    // Never expose database, mailbox, request data, paths or stack traces.
    failRequest(503,'setup');
}
