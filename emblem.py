"""Original vector interpretation of the metal sign above the garage door."""
from math import sin, cos, radians


def emblem():
    teeth = []
    for i in range(16):
        for offset, radius in [(-11.25,211),(-7.8,212),(-5.9,228),(5.9,228),(7.8,212)]:
            angle = radians(22.5*i + offset)
            teeth.append(f'{radius*cos(angle):.2f},{radius*sin(angle):.2f}')
    gear = ' '.join(teeth)
    rods = ''.join(f'<use xlink:href="#rod" transform="rotate({a})"/>' for a in range(45,360,90))
    studs = ''.join(f'<use xlink:href="#bolt" transform="rotate({a}) translate(0 -207)"/>' for a in range(0,360,45))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-320 -320 640 640" width="640" height="640">
<defs>
 <linearGradient id="steel" x2="95%" y2="65%">
 <stop stop-color="#343943"/><stop offset=".21" stop-color="#ecf3fa"/><stop offset=".34" stop-color="#858f9b"/><stop offset=".55" stop-color="#343840"/><stop offset=".8" stop-color="#becbda"/><stop offset="1" stop-color="#555f69"/></linearGradient>
 <linearGradient id="chrome"><stop stop-color="#333b48"/><stop offset=".12" stop-color="#fff"/><stop offset=".29" stop-color="#9aa6b1"/><stop offset=".61" stop-color="#38414d"/><stop offset=".82" stop-color="#dae4ee"/><stop offset="1" stop-color="#474d59"/></linearGradient>
 <linearGradient id="red" x2="20%" y2="100%"><stop stop-color="#ffa375"/><stop offset=".4" stop-color="#ff592c"/><stop offset="1" stop-color="#da2809"/></linearGradient>
 <linearGradient id="blue" x2="0" y2="100%"><stop stop-color="#83d0ff"/><stop offset=".45" stop-color="#318aff"/><stop offset="1" stop-color="#1247b2"/></linearGradient>
 <pattern id="mesh" width="10" height="10" patternUnits="userSpaceOnUse">
 <rect width="10" height="10" fill="#343943"/><path d="M0 1H10M0 6H10" stroke="#484f58"/><circle r="3.1" cx="3" cy="3" fill="#07090c"/><circle r="3.1" cx="8" cy="8" fill="#07090c"/></pattern>
 <g id="bolt"><circle r="7" fill="#090c12"/><path d="M-5 0L-3 -5H3L5 0L3 5H-3Z" fill="url(#steel)"/></g>
 <g id="rod" stroke="#0c0f16" stroke-width="3" fill="url(#chrome)">
 <path d="M-24 -210L-11 -247L-16 -295H16L11 -247L24 -210Z"/>
 <path d="M0 -223V-275" stroke-width="7"/>
 <rect x="-42" y="-313" width="84" height="52" rx="5"/>
 <path d="M-42 -305H42M-42 -298H42M-42 -290H42"/>
 <circle cy="-275" r="8" fill="#262932"/>
 <circle cy="-213" r="27"/><circle cy="-213" r="18" fill="#11151b" stroke="url(#steel)" stroke-width="5"/></g>
 <path id="m" d="M-81 123 Q-179 39 -114 -93 L-68 -12 L-21 -146 V151"/>
 <path id="c" d="M119 -66 Q87 -124 23 -141 V143 Q91 126 126 56"/>
</defs>
<polygon points="{gear}" fill="#090d13" transform="translate(0 8)"/>
<polygon points="{gear}" fill="url(#steel)" stroke="#0a0c10" stroke-width="3"/>
<polygon points="{gear}" transform="scale(.975)" fill="#222831" stroke="url(#steel)" stroke-width="2"/>
<circle r="192" fill="url(#mesh)" stroke="url(#steel)" stroke-width="8"/>
<circle r="182" fill="none" stroke="#07090c" stroke-width="10"/>
{studs}{rods}
<g transform="rotate(48)" fill="url(#chrome)" stroke="#06080a" stroke-width="4">
<path d="M-17 -119 Q-52 -146 -18 -177V-146L0 -135L18 -146V-177Q52 -146 17 -119L12 -108V124A30 30 0 1 1 -12 124V-108Z"/>
<circle cy="151" r="16" fill="#151a20"/></g>
<g fill="none" stroke-linejoin="bevel">
<g stroke="#090b0e" stroke-width="32" transform="translate(5 7)"><use xlink:href="#m"/><use xlink:href="#c"/></g>
<g stroke-width="25"><use xlink:href="#m" stroke="#71220f"/><use xlink:href="#c" stroke="#112959"/></g>
<g stroke-width="21" transform="translate(-2 -3)"><use xlink:href="#m" stroke="url(#red)"/><use xlink:href="#c" stroke="url(#blue)"/></g>
</g></svg>'''.encode()
