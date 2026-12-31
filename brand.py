from io import BytesIO
import zipfile
from functools import lru_cache
import subprocess
from threading import Lock
import tempfile
from pathlib import Path

import cairosvg
import qrcode
from PIL import Image
from flask import abort, send_file
from emblem import emblem


@lru_cache(maxsize=1)
def png():
    return cairosvg.svg2png(bytestring=emblem(),output_width=1400,output_height=1400)


def qr(url):
    out=BytesIO()
    qrcode.make(url).save(out,format='PNG')
    return out.getvalue()


def card(s):
    def escape(v):
        return v.replace('\\','\\\\').replace(';','\\;').replace(',','\\,').replace('\n','\\n')
    c,h=s['contacts'],s['home']
    lines=['BEGIN:VCARD','VERSION:3.0','FN:'+escape(h['name']),'N:'+escape(h['name'])+';;;;']
    for field,tag in [('phone','TEL'),('email','EMAIL')]:
        lines.extend(tag+':'+escape(v) for v in c.get(field,'').splitlines() if v.strip())
    if c.get('address'):
        lines.append('ADR;TYPE=WORK:;;'+escape(c['address'])+';;;;')
    if h.get('url'):
        lines.append('URL:'+escape(h['url']))
    return ('\r\n'.join(lines+['END:VCARD',''])).encode()


lock=Lock()


def clip(root,ext):
    target=root/('intro-v1.'+ext)
    with lock:
        if target.is_file():
            return target.read_bytes()
        with tempfile.TemporaryDirectory(dir=root) as tmp:
            path=Path(tmp)/target.name
            codec=['-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart'] if ext=='mp4' else [
                '-c:v','libvpx-vp9','-pix_fmt','yuva420p','-auto-alt-ref','0','-deadline','realtime','-cpu-used','5']
            im=Image.open(BytesIO(png())).convert('RGBA')
            frames=[]
            for i in range(60):
                p=min(i/23,1)
                side=round(440+200*(1-(1-p)**3)+i*.55)
                layer=im.resize((side,side),Image.Resampling.BILINEAR)
                layer.putalpha(layer.getchannel('A').point(lambda a:round(a*min(i/9,1))))
                frame=Image.new('RGBA',(720,720),(12,15,19,255 if ext=='mp4' else 0))
                frame.alpha_composite(layer,((720-side)//2,)*2)
                frames.append(frame.tobytes())
            subprocess.run(['ffmpeg','-loglevel','error','-f','rawvideo','-pix_fmt','rgba',
                            '-s','720x720','-r','24','-i','-',*codec,'-threads','2',str(path)],
                           input=b''.join(frames),check=True,timeout=80)
            path.replace(target)
    return target.read_bytes()


def download(name,s,root):
    assets={'emblem.glb':(Path(__file__).parent/'static/emblem.glb').read_bytes,
            'logo.svg':emblem,'logo.png':png,'contact.vcf':lambda:card(s),
            'intro.mp4':lambda:clip(root,'mp4'),'intro.webm':lambda:clip(root,'webm')}
    if s['home'].get('url'):
        assets['qr.png']=lambda:qr(s['home']['url'])
    if name=='brand.zip':
        out=BytesIO()
        with zipfile.ZipFile(out,'w') as z:
            for key,fn in assets.items():
                z.writestr(key,fn())
        out.seek(0)
    elif name in assets:
        out=BytesIO(assets[name]())
    else:
        abort(404)
    return send_file(out,as_attachment=True,download_name='mc-auto-'+name)
