"""Create themed vector variants without touching source drawings."""
from pathlib import Path
import xml.etree.ElementTree as ET

BASE = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / 'assets'
OUT.mkdir(parents=True, exist_ok=True)
NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
q = lambda name: f'{{{NS}}}{name}'
INK = '#3B2F5C'
SKY = '#C9E9F6'
PINK = '#FF8FB1'
LAV = '#D9C7F3'
MINT = '#BFE3CF'
CREAM = '#FFF8EC'
LINE = '#9A8CAD'
BODY = '#FFFCF8'
SIDE = '#F1EAF9'

def mix(a,b,t):
    aa=[int(a[i:i+2],16) for i in (1,3,5)]
    bb=[int(b[i:i+2],16) for i in (1,3,5)]
    return '#'+''.join(f'{round(x*(1-t)+y*t):02X}' for x,y in zip(aa,bb))

def common(root, cls):
    root.set('class', cls)
    for el in root.iter():
        for attr in ('fill','stroke'):
            v=el.get(attr,'')
            if v in ('#315bb5','#315BB5'):
                el.set(attr,LINE if attr=='stroke' else INK)
            elif v in ('#111','#151515','#171717','#202020'):
                el.set(attr,INK)
            elif v in ('#666','#656565','#747474','#777','#6f6f6f'):
                el.set(attr,'#82788F')
    for el in list(root):
        if el.tag==q('style'):
            el.text=(el.text or '').replace('text{',f'.{cls} text{{').replace('#202020',INK).replace('#666','#82788F').replace('#315bb5',LINE)
            for c in ('.label','.small','.dim'):
                el.text=el.text.replace(c+'{',f'.{cls} {c}{{')

def write(root,name):
    ET.ElementTree(root).write(OUT/name,encoding='unicode',xml_declaration=False)
    ET.parse(OUT/name)

layout=ET.parse(BASE/'floor-plan-isometric.svg').getroot()
common(layout,'themed-layout')
layout.set('viewBox','70 115 1480 990')
layout.set('width','1480');layout.set('height','990')
for el in list(layout):
    if el.tag==q('text') and (float(el.get('y','0'))<115 or float(el.get('y','0'))>1100):
        layout.remove(el)
    elif el.tag==q('rect') and el.get('width')=='1600':
        layout.remove(el)
    elif el.tag==q('polyline') and el.get('points','').startswith('72.00,1124.00'):
        layout.remove(el)
for el in layout.iter():
    if el.get('id') in ('dim','title','desc'):
        el.set('id','themed-layout-'+el.get('id'))
    for attr in ('marker-start','marker-end'):
        if el.get(attr)=='url(#dim)':el.set(attr,'url(#themed-layout-dim)')
layout.set('aria-labelledby','themed-layout-title themed-layout-desc')

polys=layout.findall(q('polygon'))
assert len(polys)==63, 'Source geometry changed: revise semantic polygon mapping.'
polys[0].set('fill','#EAF4EE');polys[0].set('stroke','#A5C5B2')
for first in (1,10):
    for index,fill in zip(range(first,first+3),(BODY,SIDE,CREAM)):
        polys[index].set('fill',fill)
        polys[index].set('stroke','#A296B5')
for first in (4,7):
    for index,fill in zip(range(first,first+3),('#F8F4FE','#D9C7F3','#F1EAF9')):
        polys[index].set('fill',fill)
for first in (13,52,55,59):
    for index,fill in zip(range(first,first+3),(BODY,'#E4D8EF',CREAM)):
        polys[index].set('fill',fill)
for index in (58,62):polys[index].set('fill','#EEE6F7')
for start,color in zip((16,25,34,43),(PINK,MINT,SKY,LAV)):
    polys[start].set('fill',mix(color,'#FFFFFF',.65))
    for index,fill in zip(range(start+1,start+9),(BODY,SIDE,CREAM,mix(color,'#FFFFFF',.28),color,mix(color,'#FFFFFF',.14),'#FFE6B3','#FFF1C9')):
        polys[index].set('fill',fill)
for g in layout.findall(q('g')):
    g.set('stroke',INK)
    rects=g.findall(q('rect'))
    rects[0].set('fill',INK);rects[0].set('stroke',INK)
    rects[1].set('fill',SKY);rects[1].set('stroke','#766A8A')
    rects[2].set('fill',BODY);rects[2].set('stroke','none')
    for path in g.findall(q('path')):path.set('stroke','#7A93A1')
    circles=g.findall(q('circle'))
    if circles:
        circles[0].set('fill',LAV)
        if len(circles)>1:circles[1].set('fill',CREAM)
floor_index=list(layout).index(polys[0])
for j,(cx,cy,rx,ry) in enumerate(((630,790,200,54),(910,885,190,52))):
    ellipse=ET.Element(q('ellipse'),{'cx':str(cx),'cy':str(cy),'rx':str(rx),'ry':str(ry),'fill':'#4F3E69','opacity':'.055'})
    layout.insert(floor_index+1+j,ellipse)
write(layout,'layout-themed.svg')

top=ET.parse(BASE/'floor-plan.svg').getroot()
common(top,'themed-top')
top.set('viewBox','60 80 840 720');top.set('width','840');top.set('height','720')
for el in list(top):
    if el.tag==q('text') and (float(el.get('y','0'))<80 or float(el.get('y','0'))>800):
        top.remove(el)
    elif el.tag==q('rect') and el.get('width')=='920':top.remove(el)
for el in top.iter():
    if el.tag==q('rect'):
        xy=(el.get('x'),el.get('y'))
        if xy==('150','130'):
            el.set('fill','#F4F8F4');el.set('stroke','#A1BDAA')
        elif xy in (('165','145'),('465','145')):
            el.set('fill',CREAM if xy[0]=='165' else '#F3EDF9')
        elif xy==('228','239'):el.set('fill',LAV)
        elif xy==('210','222'):
            el.set('fill',SKY);el.set('stroke',INK)
        elif xy==('626','170'):el.set('fill','#E4DAF1')
        elif xy==('486','268'):el.set('fill',BODY)
    if el.get('stroke')=='#9aa6bf':el.set('stroke','#AAA0B8')
    if el.get('fill')=='#eef2fa':el.set('fill','#DCEDE2')
    if el.tag==q('ellipse'):el.set('fill','#DCEDE2')
board=next(el for el in top.findall(q('rect')) if el.get('x')=='486')
board_index=list(top).index(board)
for i,color in enumerate((PINK,MINT,SKY,LAV)):
    el=ET.Element(q('rect'),{'x':str(488+57*i),'y':'270','width':'54','height':'68','fill':mix(color,'#FFFFFF',.30)})
    top.insert(board_index+1+i,el)
write(top,'top-view-themed.svg')
print('Created layout-themed.svg and top-view-themed.svg; source drawings preserved.')
