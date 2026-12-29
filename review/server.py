"""Loopback-only review service. Only fixed media and named editor operations are exposed."""
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from match import *
import threading,time,secrets,webbrowser,re,traceback
from export import export
token=secrets.token_urlsafe()
host='127.0.0.1:8764'
lock=threading.Lock()
assets={'/':here/'index.html','/app.js':here/'app.js','/style.css':here/'style.css','/phone':out/'reference.mp4','/render':base,'/matched':out/'Culpeper-Matched.mp4','/side':out/'Culpeper-Reference-Check.mp4'}
def get(name,default):
    try:return json.loads((out/name).read_text())
    except (FileNotFoundError,json.JSONDecodeError):return default
def audit():
    probes=get('probes.json',[])
    report=get('report.json',{})
    events=[]
    last=None
    for r in probes:
        i=r['frame']
        if r['groups']<rules['minimumGroups']:events.append([i,'Missing crowd group'])
        if abs(r['time']-i)>1:events.append([i,'Animation time drift'])
        if r.get('nearHit'):events.append([i,'Possible obstruction within 35 cm'])
        if last:
            if math.dist(r['camera'],last['camera'])>rules['maxCameraStepCm']*(i-last['frame']):events.append([i,'Camera speed'])
            if last['bones']==r['bones']:events.append([i,'Pose unchanged'])
        last=r
    still=0
    for i,s in enumerate(report.get('samples',[])):
        still=still+1 if s[4]<.0005 else 0
        if still==rules['freezeFrames']:events.append([i,'Possible freeze'])
        if s[4]>rules['maxFrameDelta']:events.append([i,'Abrupt image change'])
    return dict(events=events,probes=len(probes),traces=sum('nearHit' in p for p in probes),last=probes[-1]['frame'] if probes else None)
def run():
    try:analyze();export()
    except Exception as e:traceback.print_exc();status(str(e))
    finally:lock.release()
import math
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,obj,code=200):
        raw=json.dumps(obj).encode()
        self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        if self.headers.get('Host')!=host:return self.send_error(403)
        route=self.path.split('?')[0]
        if route=='/state':
            ed=get('editor.json',{})
            return self.reply(dict(token=token,online=time.time()-ed.get('at',0)<4,editor=ed,busy=lock.locked(),status=get('status.json',{}),ready=(out/'report.json').exists()))
        if route=='/report':return self.reply(dict(report=get('report.json',{}),audit=audit(),rules=rules))
        p=assets.get(route)
        if not p or not p.is_file():return self.send_error(404)
        with p.open('rb') as f:
            size=os.fstat(f.fileno()).st_size
            m=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
            a,b=(int(m[1]),min(size-1,int(m[2] or size-1))) if m else (0,size-1)
            if b<a:return self.send_error(416)
            self.send_response(206 if m else 200)
            if m:self.send_header('Content-Range',f'bytes {a}-{b}/{size}')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Content-Type',{'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css'}.get(p.suffix,'video/mp4'))
            self.send_header('Content-Length',str(b-a+1));self.send_header('Cache-Control','no-store')
            self.send_header('X-Frame-Options','DENY');self.end_headers();f.seek(a)
            try:
                left=b-a+1
                while left:
                    buf=f.read(min(left,262144))
                    if not buf:break
                    self.wfile.write(buf);left-=len(buf)
            except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    def do_POST(self):
        if self.path!='/action' or self.headers.get('Host')!=host or self.headers.get('X-Review')!=token or self.headers.get('Origin')!='http://'+host:return self.send_error(403)
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<1024:raise ValueError
            req=json.loads(self.rfile.read(n))
            op=req['op']
            if op=='match':
                if not lock.acquire(False):return self.reply({'error':'Already running'},409)
                threading.Thread(target=run,daemon=True).start()
            elif op in ('seek','play','pause','lens'):
                if time.time()-get('editor.json',{}).get('at',0)>4:return self.reply({'error':'Start the Unreal link first'},409)
                write('request.json',dict(op=op,frame=max(0,min(N-1,int(req.get('frame',0)))),mm=max(9,min(65,float(req.get('mm',18))))))
            else:raise ValueError
            self.reply({'ok':True})
        except (ValueError,KeyError,TypeError):self.send_error(400)
if __name__=='__main__':
    http=ThreadingHTTPServer(('127.0.0.1',8764),Handler)
    if '--open' in sys.argv:webbrowser.open('http://'+host+'/')
    http.serve_forever()
