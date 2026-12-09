"""Editable vector exhibition drawing. Coordinates use millimetres."""
from pathlib import Path
import math

OUT = Path(__file__).resolve().parent
BLUE = '#315bb5'
parts = []

def p(x, y, z=0):
    return (650 + .52*x - .50*y, 620 + .19*x + .21*y - .48*z)

def pt(t):
    return f'{t[0]:.2f},{t[1]:.2f}'

def polygon(points, fill='white', stroke=BLUE, width=2.6):
    parts.append(f'<polygon points="{" ".join(pt(t) for t in points)}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round"/>')

def line(points, stroke=BLUE, width=2.5, extra=''):
    parts.append(f'<polyline points="{" ".join(pt(t) for t in points)}" fill="none" stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="round" {extra}/>')

def text(x, y, value, size=23, weight=600, anchor='start', fill='#151515', extra=''):
    parts.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{fill}" {extra}>{value}</text>')

def box(x, y, z, w, d, h, width=2.8):
    polygon([p(x,y+d,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x,y+d,z+h)], '#fff', width=width)
    polygon([p(x+w,y,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x+w,y,z+h)], '#fafbff', width=width)
    polygon([p(x,y,z+h),p(x+w,y,z+h),p(x+w,y+d,z+h),p(x,y+d,z+h)], '#fff', width=width)

def flatcircle(x,y,z,r,fill='white'):
    polygon([p(x+r*math.cos(a*math.pi/24),y+r*math.sin(a*math.pi/24),z) for a in range(49)],fill,width=2)

def house(x,y,z,w=44,d=42,h=47):
    box(x,y,z,w,d,h,2)
    polygon([p(x,y,z+h),p(x+w/2,y,z+h+20),p(x+w/2,y+d,z+h+20),p(x,y+d,z+h)],width=2)
    polygon([p(x+w/2,y,z+h+20),p(x+w,y,z+h),p(x+w,y+d,z+h),p(x+w/2,y+d,z+h+20)],width=2)
    polygon([p(x,y+d,z+h),p(x+w/2,y+d,z+h+20),p(x+w,y+d,z+h)],width=2)
    polygon([p(x+w*.38,y+d,z),p(x+w*.63,y+d,z),p(x+w*.63,y+d,z+25),p(x+w*.38,y+d,z+25)],width=1.5)
    polygon([p(x+w,y+d*.25,z+20),p(x+w,y+d*.6,z+20),p(x+w,y+d*.6,z+35),p(x+w,y+d*.25,z+35)],width=1.4)

def callout(point, bends, x, y, rows, anchor='start'):
    line([point]+bends,'#171717',2)
    parts.append(f'<circle cx="{point[0]}" cy="{point[1]}" r="5" fill="#111"/>')
    for i,row in enumerate(rows):
        text(x,y+i*31,row,23 if i==0 else 21,700 if i==0 else 500,anchor)

parts.append('''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200" role="img" aria-labelledby="title desc">
<title id="title">Up-down Town 전시 입체 배치도</title><desc id="desc">전체 1미터 정사각형에 iPad용 포디움과 일렬 네 개 투자 모듈용 포디움 두 개. 각 포디움은 폭 450 깊이 450 높이 850밀리미터 가안. 관람객용 키보드는 없음.</desc>
<defs><marker id="dim" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M2 1L10 6L2 11" fill="none" stroke="#315bb5" stroke-width="1.6"/></marker></defs>
<style>text{font-family:'Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif}</style>
<rect width="1600" height="1200" fill="#fff"/>
''')
text(72,66,'UP-DOWN TOWN',34,750)
text(72,98,'EXHIBITION FLOOR PLAN',17,500,fill='#6f6f6f',extra='letter-spacing="2"')
text(1518,69,'1.0 × 1.0 M',21,700,'end')
text(1518,98,'입체 배치도 · 가안',17,500,'end',fill='#6f6f6f')

# Device footprint. This is a floor boundary, not an elevated platform.
polygon([p(0,0),p(1000,0),p(1000,1000),p(0,1000)], '#fff', width=2.8)

# A: touch-only iPad on a stand; tablet dimensions are schematic assumptions.
box(25,25,0,450,450,850)
box(135,155,850,220,120,9,2.1)
box(233,165,859,24,26,72,2)
sx,sy=p(120,140,1085)
parts.append(f'<g transform="matrix(.52 .19 0 .48 {sx} {sy})" fill="none" stroke="{BLUE}" stroke-width="2.8">')
parts.append('<rect width="260" height="190" rx="15" fill="white"/><rect x="12" y="12" width="236" height="166" rx="8" stroke-width="1.6"/><circle cx="6" cy="95" r="2" fill="#315bb5"/><rect x="23" y="24" width="214" height="23" rx="5"/><path d="M25 132L70 106L134 139L203 98L235 117M36 160L115 115L196 160M47 99L73 78L100 99V124H47ZM44 99L73 74L103 99M161 94L183 76L206 94V116H161Z"/><circle cx="126" cy="89" r="13"/><path d="M126 76V102M113 89H139"/></g>')

# B: physical town pedestal, same top plane and height.
box(525,25,0,450,450,850)
# Exactly four bays in ONE row. No 4 × 4 lattice.
box(560,230,850,380,120,30,2.5)
for i,floors in enumerate((3,2,1,3)):
    xx=570+90*i
    polygon([p(xx,245,881),p(xx+80,245,881),p(xx+80,325,881),p(xx,325,881)],width=1.3)
    house(xx+9,253,882,62,62,24*floors)
    for floor in range(1,floors):
        zz=882+24*floor
        line([p(xx+9,315,zz),p(xx+71,315,zz),p(xx+71,253,zz)],width=1.3)
    # Neutral bay identifiers keep physical order visible without locking roof identity.
    tx,ty=p(xx+40,351,861)
    text(tx,ty,str(i+1),12,600,'middle',BLUE)
# Spare floor modules are stored behind the active row.
box(794,65,850,145,100,10,1.8)
for xx in (802,869):
    box(xx,76,860,60,64,23,1.6)
    polygon([p(xx+6,82,884),p(xx+54,82,884),p(xx+54,134,884),p(xx+6,134,884)],width=1.1)

# Numbered labels use black leaders, matching the supplied reference.
callout(p(135,140,1060),[(453,140),(392,140)],117,145,
        ['1. iPad + 거치대','시장 맵 · 뉴스 · 결과 / 터치 조작'])
callout(p(800,307,925),[(1102,245),(1198,245)],1217,251,
        ['2. 일렬 4개 투자 모듈','380 × 120 mm 베이스 / 가안'])
callout(p(925,110,884),[(1157,433),(1235,433)],1251,439,
        ['3. 여분 층 모듈','분리·쌓기용 보관 트레이','각 건물의 층 수 = 보유량'])
callout(p(155,475,540),[(373,480),(345,480)],100,480,
        ['4. iPad용 포디움','450 × 450 × 850 mm','W × D × H / 가안'])
callout(p(975,260,410),[(1124,702),(1234,702)],1251,709,
        ['5. 보드용 포디움','450 × 450 × 850 mm','중계 호스트 · 전원 내부 수납'])

# Two perpendicular footprint dimensions, both exactly 1,000 mm.
line([p(0,1000),(122,885)],width=1.5)
line([p(1000,1000),(642,1075)],width=1.5)
line([(122,885),(642,1075)],width=2.6,extra='marker-start="url(#dim)" marker-end="url(#dim)"')
text(337,1020,'1.0 M',31,750)
line([p(1000,1000),(705,1085)],width=1.5)
line([p(1000,0),(1205,875)],width=1.5)
line([(705,1085),(1205,875)],width=2.6,extra='marker-start="url(#dim)" marker-end="url(#dim)"')
text(1004,1030,'1.0 M',31,750)
text(790,916,'정면 / 체험자 접근',18,500,fill='#747474',extra='transform="rotate(-23 790 916)"')

line([(72,1124),(1518,1124)],'#d8d8d8',1)
text(72,1156,'전체 영역 1m × 1m · 포디움 사이 50mm · 각 포디움 W450 × D450 × H850mm는 가안',18,500,fill='#656565')
text(72,1184,'iPad와 일렬 4개 건물은 최신 구성 / 장치 치수·높이는 제작 가안, 관람객·대기 공간은 별도 협의',16,400,fill='#777')
text(1518,1156,'2026.11.23',17,500,'end',fill='#777')
parts.append('</svg>')
svg='\n'.join(parts)
(OUT/'floor-plan-isometric.svg').write_text(svg)
html='''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>Up-down Town · Floor Plan</title><style>
@page{size:A3 landscape;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#fff}main{width:420mm;height:297mm;display:flex;align-items:center;justify-content:center}svg{width:100%;height:100%;object-fit:contain} @media screen{main{width:1600px;height:1200px}}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style></head><body><main>'''+svg+'''</main></body></html>'''
(OUT/'floor-plan-isometric.html').write_text(html)
print('Wrote isometric SVG and print HTML')
