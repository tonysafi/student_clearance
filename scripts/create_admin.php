<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/bootstrap.php';
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
$name=trim(readline('Administrator name: '));$email=strtolower(trim(readline('Administrator email: ')));$password=trim(readline('Password (minimum 12 characters): '));
if($name===''||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($password)<12){fwrite(STDERR,"Invalid input. Name/email are required and password must be at least 12 characters.\n");exit(1);}
db()->prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,'admin')")->execute([$name,$email,password_hash($password,PASSWORD_DEFAULT)]);
fwrite(STDOUT,"Administrator created.\n");
