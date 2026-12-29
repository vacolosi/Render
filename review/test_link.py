"""Exercise the loopback link during the short transport window after -Audit."""
import urllib.request,json,time
url='http://127.0.0.1:8764'
def state():
    with urllib.request.urlopen(url+'/state',timeout=3) as response:return json.load(response)
def wait(until,seconds):
    end=time.time()+seconds
    while time.time()<end:
        s=state()
        if until(s):return s
        time.sleep(.45)
    raise TimeoutError(s)
s=wait(lambda s:s['online'],450)
def send(op,frame=0):
    req=urllib.request.Request(url+'/action',data=json.dumps(dict(op=op,frame=frame)).encode(),
        headers={'Content-Type':'application/json','Origin':url,'X-Review':s['token']})
    with urllib.request.urlopen(req) as response:assert json.load(response)['ok']
send('seek',150)
s=wait(lambda s:abs(s['editor']['frame']-165)<2,8)
print('Seek',s['editor'],flush=True)
send('play')
s=wait(lambda s:s['editor']['frame']>165,8)
print('Play',s['editor'],flush=True)
send('pause')
s=wait(lambda s:not s['editor']['playing'],8)
print('Pause',s['editor'],flush=True)
