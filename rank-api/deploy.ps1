# 랭킹 API 배포: 테스트 → 도커 빌드 → 서버 전송 → 컨테이너 교체 → 헬스체크. 렌이 하자고 할 때만 돌린다.
# 처음 한 번(서버에서): DNS rank.stackfreeks.com → 서버 IP, certbot --nginx -d rank.stackfreeks.com,
#   nginx-rank.conf를 /etc/nginx/sites-available/rank.stackfreeks.com에 두고 sites-enabled에 링크, nginx -t && systemctl reload nginx
$server = "tradingbot-server"
$tag = Get-Date -Format "yyyyMMdd-HHmm"
$tar = Join-Path $env:TEMP "sf-rank-$tag.tar"
Set-Location $PSScriptRoot

py -3.10 test_server.py
if ($LASTEXITCODE -ne 0) { Write-Host "테스트 실패 - 배포 중단" -ForegroundColor Red; exit 1 }

docker build --platform linux/amd64 -t "sf-rank:$tag" .
if ($LASTEXITCODE -ne 0) { exit 1 }
docker save -o $tar "sf-rank:$tag"
if ($LASTEXITCODE -ne 0) { exit 1 }
scp $tar "${server}:/tmp/"
if ($LASTEXITCODE -ne 0) { Remove-Item $tar; exit 1 }
Remove-Item $tar

$remote = @"
set -e
docker load -i /tmp/sf-rank-$tag.tar && rm /tmp/sf-rank-$tag.tar
docker volume create sf-rank-data >/dev/null
docker rm -f sf-rank 2>/dev/null || true
docker run -d --name sf-rank --restart unless-stopped -p 127.0.0.1:3010:8080 -v sf-rank-data:/data --memory=128m sf-rank:$tag
for i in 1 2 3 4 5 6 7 8 9 10; do curl -sf -o /dev/null http://127.0.0.1:3010/health && echo HEALTHY && exit 0; sleep 1; done
echo UNHEALTHY; docker logs --tail 30 sf-rank; exit 1
"@
ssh $server ($remote -replace "`r", "")
if ($LASTEXITCODE -ne 0) { Write-Host "헬스체크 실패" -ForegroundColor Red; exit 1 }
Write-Host "배포 완료: sf-rank:$tag" -ForegroundColor Green
