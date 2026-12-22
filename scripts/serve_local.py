"""로컬 확인용: 정적 서버(동시 접속 넉넉히) + 임시 DB 랭킹 서버. 운영 판 수와 랭킹을 건드리지 않는다.

  py -3.10 scripts/serve_local.py [정적포트] [api포트]   -> 페이지는 http://127.0.0.1:정적포트/.../?api=http://127.0.0.1:api포트
"""
import os,sys,subprocess,tempfile
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
P,Q=(sys.argv[1:]+['8791','8792'][len(sys.argv)-1:])[:2]
class S(ThreadingHTTPServer): request_queue_size=128; daemon_threads=True
class H(SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
subprocess.Popen([sys.executable,'-B','rank-api/server.py'],stdout=-3,stderr=-3,env={**os.environ,'RANK_DB':os.path.join(tempfile.mkdtemp(),'r.db'),'RANK_ORIGINS':f'http://127.0.0.1:{P}','PORT':Q})
S(('127.0.0.1',int(P)),H).serve_forever()
