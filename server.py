#!/usr/bin/env python3
"""Shatter Cast controller and transparent OBS overlay. Standard library only."""
import hashlib
import hmac
import json
import os
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT=Path(__file__).resolve().parent
PORT=int(os.environ.get("PORT","8765"))
HOST="0.0.0.0" if os.environ.get("RENDER") or os.environ.get("PORT") else "127.0.0.1"
LOCK=threading.RLock()
LAYERS=("topBar","bottomBar","brand","clock","topAlert","popups","counts","risk","aware","wis")
ID_PATTERN=re.compile(r"^[0-9a-f]{64}$")
TOKEN_PATTERN=re.compile(r"^[0-9a-f]{64}$")
MAX_ROOMS=256
ROOMS={}
ASSETS={
    "/":("controller.html","text/html; charset=utf-8"),
    "/control":("controller.html","text/html; charset=utf-8"),
    "/overlay":("overlay.html","text/html; charset=utf-8"),
    "/layout.js":("layout.js","application/javascript; charset=utf-8"),
}
def validate(data):
    if not isinstance(data,dict): raise ValueError("Expected object")
    count=data.get("cameraCount"); width=data.get("cameraWidth")
    if type(count) is not int or not 0<=count<=6: raise ValueError("Invalid camera count")
    if type(width) is not int or not 160<=width<=640: raise ValueError("Invalid camera width")
    if data.get("cameraLayout") not in ("right","left","bottom"): raise ValueError("Invalid layout")
    if type(data.get("cameraLabels")) is not bool: raise ValueError("Invalid labels toggle")
    labels=data.get("labels")
    if not isinstance(labels,list) or len(labels)!=6 or any(not isinstance(v,str) for v in labels):
        raise ValueError("Invalid labels")
    layers=data.get("layers")
    if not isinstance(layers,dict) or any(type(layers.get(k)) is not bool for k in LAYERS): raise ValueError("Invalid layers")
    sources=data.get("sources",[{"provider":"obs","mode":"manual","url":""} for _ in range(6)])
    if not isinstance(sources,list) or len(sources)!=6: raise ValueError("Invalid camera sources")
    clean=[]
    for source in sources:
        if not isinstance(source,dict): raise ValueError("Invalid camera source")
        provider=source.get("provider"); mode=source.get("mode"); url=source.get("url","")
        if provider not in ("obs","weatherwise","weatherfront","youtube","roadze") or mode not in ("manual","youtube","image","video"):
            raise ValueError("Invalid camera source type")
        if not isinstance(url,str) or len(url)>2048 or any(ch.isspace() or ord(ch)<32 or ch=="\\" for ch in url): raise ValueError("Invalid source URL")
        if url:
            u=urlsplit(url)
            if u.scheme!="https" or not u.hostname or u.username is not None or u.password is not None: raise ValueError("Use a public HTTPS URL")
            if mode=="youtube" and not re.fullmatch(r"https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}",url): raise ValueError("Invalid YouTube video URL")
        clean.append({"provider":provider,"mode":mode,"url":url})
    return {"cameraCount":count,"cameraWidth":width,"cameraLayout":data["cameraLayout"],"cameraLabels":data["cameraLabels"],
            "sources":clean,"labels":[v[:70] for v in labels],"layers":{k:layers[k] for k in LAYERS}}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,code,body,typ):
        self.send_response(code)
        self.send_header("Content-Type",typ)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store")
        self.send_header("Referrer-Policy","strict-origin")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(body)
    def json_reply(self,code,data): self.reply(code,json.dumps(data).encode(),"application/json; charset=utf-8")
    def do_GET(self):
        url=urlsplit(self.path); route=url.path
        if route=="/healthz": return self.json_reply(200,{"ok": True})
        if route=="/api/settings":
            room=parse_qs(url.query).get("room",[""])[0]
            if not ID_PATTERN.fullmatch(room): return self.json_reply(400,{"error":"Invalid room"})
            with LOCK:
                item=ROOMS.get(room)
                if item is not None:
                    item["touched"]=time.monotonic()
                    value=item["settings"]
                else: value=None
            return self.json_reply(200,value) if value is not None else self.json_reply(404,{"error":"Room not connected"})
        if route in ASSETS:
            name,typ=ASSETS[route]
            return self.reply(200,(ROOT/name).read_bytes(),typ)
        return self.json_reply(404,{"error":"Not found"})
    def do_POST(self):
        origin=urlsplit(self.headers.get("Origin",""))
        if origin.scheme not in ("http","https") or origin.netloc.lower()!=self.headers.get("Host","").lower():
            return self.json_reply(403,{"error":"Same-origin control panel required"})
        if self.path!="/api/settings": return self.json_reply(404,{"error":"Not found"})
        if self.headers.get("Content-Type","").split(";")[0]!="application/json":
            return self.json_reply(415,{"error":"Expected JSON"})
        try:
            length=int(self.headers.get("Content-Length","0"))
            if not 0<length<=16000: raise ValueError("Invalid body size")
            payload=json.loads(self.rfile.read(length))
            if not isinstance(payload,dict): raise ValueError("Expected object")
            token=payload.get("token",""); room=payload.get("room","")
            if not isinstance(token,str) or not isinstance(room,str) or not TOKEN_PATTERN.fullmatch(token) or not ID_PATTERN.fullmatch(room):
                return self.json_reply(403,{"error":"Invalid access key"})
            if not hmac.compare_digest(hashlib.sha256(token.encode()).hexdigest(),room):
                return self.json_reply(403,{"error":"Read-only link cannot change settings"})
            new=validate(payload.get("settings"))
            with LOCK:
                if room not in ROOMS and len(ROOMS)>=MAX_ROOMS:
                    return self.json_reply(503,{"error":"Too many active sessions; try later"})
                ROOMS[room]={"settings":new,"touched":time.monotonic()}
            return self.json_reply(200,new)
        except (ValueError,TypeError,UnicodeError) as e:
            return self.json_reply(400,{"error":str(e)})

if __name__=="__main__":
    server=ThreadingHTTPServer((HOST,PORT),Handler)
    print(f"Shatter Cast listening on port {PORT}",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
