<?php
declare(strict_types=1);
foreach ([dirname(__DIR__) . '/.env', dirname(__DIR__) . '/.env.example'] as $envFile) {
    if (!is_file($envFile)) continue;
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line=trim($line); if ($line==='' || str_starts_with($line,'#') || !str_contains($line,'=')) continue;
        [$key,$value]=explode('=',$line,2); if(!isset($_ENV[trim($key)])) $_ENV[trim($key)]=trim($value," \t\n\r\0\x0B\"'");
    }
}
function envv(string $key,string $default=''):string{return (string)($_ENV[$key]??$default);}
function db():PDO{static $pdo;if($pdo instanceof PDO)return $pdo;$dsn='mysql:host='.envv('DB_HOST','127.0.0.1').';port='.envv('DB_PORT','3306').';dbname='.envv('DB_NAME','student_clearance_db').';charset=utf8mb4';return $pdo=new PDO($dsn,envv('DB_USER','root'),envv('DB_PASSWORD'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);}
function respond(mixed $data,int $status=200):never{http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo json_encode($data,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);exit;}
function ok(mixed $data,int $status=200,string $message='OK'):never{respond(['success'=>true,'message'=>$message,'data'=>$data],$status);}
function fail(string $message,int $status=400,array $errors=[]):never{respond(['success'=>false,'message'=>$message]+($errors?['errors'=>$errors]:[]),$status);}
function body():array{$v=json_decode(file_get_contents('php://input')?:'{}',true);if(!is_array($v))fail('Request body must be a JSON object.',400);return $v;}
function required(array $d,array $fields):array{$e=[];foreach($fields as $f)if(!isset($d[$f])||trim((string)$d[$f])==='')$e[$f]="$f is required.";return $e;}
function one(string $sql,array $p=[]):?array{$q=db()->prepare($sql);$q->execute($p);return $q->fetch()?:null;}
function all(string $sql,array $p=[]):array{$q=db()->prepare($sql);$q->execute($p);return $q->fetchAll();}
function token(array $u):string{$k=envv('APP_KEY');if(strlen($k)<32||str_contains($k,'replace-with'))fail('Configure a strong APP_KEY in .env.',500);$v=rtrim(strtr(base64_encode(json_encode(['sub'=>(int)$u['id'],'role'=>$u['role'],'exp'=>time()+(int)envv('TOKEN_TTL','3600')])), '+/','-_'),'=');$s=rtrim(strtr(base64_encode(hash_hmac('sha256',$v,$k,true)),'+/','-_'),'=');return "$v.$s";}
function user():array{$h=$_SERVER['HTTP_AUTHORIZATION']??'';if(!preg_match('/^Bearer\s+(.+)$/i',$h,$m))fail('Bearer token required.',401);$p=explode('.',$m[1]);$k=envv('APP_KEY');if(count($p)!==2||!$k)fail('Invalid or expired token.',401);$sig=rtrim(strtr(base64_encode(hash_hmac('sha256',$p[0],$k,true)),'+/','-_'),'=');if(!hash_equals($sig,$p[1]))fail('Invalid or expired token.',401);$v=json_decode(base64_decode(strtr($p[0],'-_','+/')),true);if(!is_array($v)||($v['exp']??0)<time())fail('Invalid or expired token.',401);$u=one('SELECT id,name,email,role,department_id FROM users WHERE id=?',[(int)$v['sub']]);if(!$u)fail('Account no longer exists.',401);return $u;}
function auth(array $roles=[]):array{$u=user();if($roles&&!in_array($u['role'],$roles,true))fail('You do not have permission to perform this action.',403);return $u;}
set_exception_handler(function(Throwable $e):void{$dup=$e instanceof PDOException&&$e->getCode()==='23000';if(envv('APP_DEBUG')==='true')error_log((string)$e);fail($dup?'A record with a duplicate unique value already exists.':'Unexpected server error.',$dup?409:500);});
