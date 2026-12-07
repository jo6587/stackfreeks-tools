# 랭킹 API 배포: 테스트 → 파일 전송 → 서버에서 도커 빌드 → 컨테이너 교체 → 헬스체크. 렌이 하자고 할 때만 돌린다.
# 이미지가 작아서(python:3.12-alpine + 파일 하나) 로컬 Docker 없이 서버에서 빌드한다.
# 처음 한 번(서버에서): DNS rank.stackfreeks.com → 서버 IP, certbot certonly --webroot -w /var/www/certbot-rank -d rank.stackfreeks.com (80번 임시 블록으로 먼저),
#   nginx-rank.conf를 /etc/nginx/sites-available/rank.stackfreeks.com에 두고 sites-enabled에 링크, nginx -t && systemctl reload nginx
# 되돌리기: ssh tradingbot-server "docker images sf-rank" 로 이전 태그를 보고 같은 docker run을 그 태그로.
$server = "tradingbot-server"
$tag = Get-Date -Format "yyyyMMdd-HHmm"
$dir = "/tmp/sf-rank-$tag"
Set-Location $PSScriptRoot

py -3.10 test_server.py
if ($LASTEXITCODE -ne 0) { Write-Host "테스트 실패 - 배포 중단" -ForegroundColor Red; exit 1 }

ssh $server "mkdir -p $dir"
scp Dockerfile server.py "${server}:$dir/"
if ($LASTEXITCODE -ne 0) { exit 1 }

$remote = @"
set -e
docker build -q -t sf-rank:$tag $dir && rm -rf $dir
docker volume create sf-rank-data >/dev/null
docker rm -f sf-rank 2>/dev/null || true
docker run -d --name sf-rank --restart unless-stopped -p 127.0.0.1:3010:8080 -v sf-rank-data:/data --memory=128m sf-rank:$tag
for i in 1 2 3 4 5 6 7 8 9 10; do curl -sf -o /dev/null http://127.0.0.1:3010/health && echo HEALTHY && exit 0; sleep 1; done
echo UNHEALTHY; docker logs --tail 30 sf-rank; exit 1
"@
ssh $server ($remote -replace "`r", "")
if ($LASTEXITCODE -ne 0) { Write-Host "헬스체크 실패" -ForegroundColor Red; exit 1 }
Write-Host "배포 완료: sf-rank:$tag" -ForegroundColor Green
