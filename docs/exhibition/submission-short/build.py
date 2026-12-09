# -*- coding: utf-8 -*-
"""Concise, three-page English exhibition floor plan."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

HERE=Path(__file__).resolve().parent

# Remove a repeated semantic note from the drawing, preserving all dimensions.
diagram=HERE/'assets/layout.svg'
root=ET.parse(diagram).getroot()
for e in list(root):
    if e.tag.endswith('text') and e.text=='Each floor = one share': root.remove(e)
ET.register_namespace('','http://www.w3.org/2000/svg')
ET.ElementTree(root).write(diagram,encoding='unicode')

def logo():
    return '<div class="logo"><span>Up</span>-<span>Down</span> Town</div>'

def page(n,section,title,description,body):
    return f'''<section class="page" data-page="{n}"><header><div><div class="eyebrow">TEAM 7 / {section}</div><h1>{title}</h1><p class="subtitle">{description}</p></div><div class="identity">{logo()}<small>ID403 · 25 NOVEMBER 2026</small></div></header><main>{body}</main><footer><span>UP-DOWN TOWN · EXHIBITION PLAN</span><span>Proposed dimensions; final equipment fit to be confirmed.</span><b>{n:02} / 03</b></footer></section>'''

pages=[]
pages.append(page(1,'SPATIAL LAYOUT','Exhibition Floor Plan','iPad market interface and four stackable investment buildings.', '''
<div class="facts"><span><b>1.0 × 1.0 m</b> overall footprint</span><span><b>2</b> podiums</span><span><b>1</b> participant</span><span class="units">DIMENSIONS: W × D × H / mm</span></div>
<figure class="isometric" data-fit><img src="assets/layout.svg" alt="Two podiums with an iPad and a four-building board"></figure>
<p class="plan-note">Participant access is from the front. Relay host and power supplies are stored inside the podium.</p>
'''))

pages.append(page(2,'INSTALLATION','Space and Equipment','Front access, standard indoor lighting and local network connectivity.', '''
<div class="installation" data-fit><figure class="plan"><img src="assets/top-view.svg" alt="Top view of podiums, equipment and participant position"><figcaption>Units: mm · Not to scale<br>525 mm indicates the proposed participant position, not a public aisle.</figcaption></figure><div class="requirements"><h2>Venue requirements</h2><table><tbody>
<tr><th>Space</th><td>1.0 × 1.0 m; front access.<br>Queue and facilitator positions allocated separately.</td></tr>
<tr><th>Furniture</th><td>Two podiums, 450 × 450 × 850 mm each (proposed).</td></tr>
<tr><th>Power</th><td>One outlet and power strip; iPad charger and rated LED supply.</td></tr>
<tr><th>Network</th><td>iPad and relay host on the same local network.</td></tr>
<tr><th>Environment</th><td>Indoor lighting; avoid screen glare. No amplified audio.</td></tr>
</tbody></table><h2 class="equipment-title">Team-provided equipment</h2><div class="equipment"><div>iPad + stand</div><div>Four-building board</div><div>Floor modules + tray</div><div>Relay host + controllers</div><div>USB cables + power supplies</div></div><p class="fit-note">Check reach, stand stability and podium ventilation during setup.</p></div></div>
<div class="connection"><b>iPad</b><span>Wi-Fi ⇄</span><b>Concealed relay host</b><span>USB ⇄</span><b>Controllers</b><span>→</span><b>Physical display</b></div>
'''))

steps=[
('01','00:00–00:35','Read news','Review a market event and inspect two companies.'),
('02','00:35–01:35','Select holdings','Adjust floor modules. Confirm quantity and cost on the iPad.'),
('03','01:35–02:10','Review results','Compare price changes on screen and through building lights.'),
('04','02:10–02:50','Reflect','Explain the decision using a relevant clue.'),
]
rows=''.join(f'<div class="step"><span class="number">{n}</span><div><small>{time}</small><h2>{title}</h2><p>{text}</p></div></div>' for n,time,title,text in steps)
pages.append(page(3,'DEMONSTRATION','Demonstration and Operation','Approximately three minutes per participant. Prices and currency are simulated.', f'''
<div class="demo" data-fit><div class="sequence">{rows}<div class="reset"><b>02:50–03:00 / Reset</b><p>Reset the interface and restore the starting floor arrangement.</p></div></div><div class="visuals"><div class="tablet"><img src="assets/ui-market.png" alt="Market interface prototype"></div><figure class="buildings"><img src="assets/holdings.svg" alt="Four buildings in one row"><figcaption>Floors = shares held · Roof = company · Light = price movement</figcaption></figure><div class="price-key"><span><i class="up"></i>Up</span><span><i class="down"></i>Down</span><span><i class="flat"></i>Unchanged</span></div></div></div>
<div class="operation"><div><h3>Setup</h3><p>45 min setup + 15 min rehearsal (estimated).<br>Two setup staff; one facilitator during use.</p></div><div><h3>Fallback</h3><p>Use iPad quantity controls if sensing is unavailable.<br>Identify manual or simulated operation clearly.</p></div></div><p class="status">Interface prototype shown. Physical sensing, lighting and reset require integration testing.</p>
'''))

font_css=''
for family,weights in [('Fredoka',[600,700]),('Nunito',[400,600,700,800])]:
    for w in weights:
        font_css+=f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{w};font-display:block;src:url('assets/fonts/{family.lower()}-{w}.ttf') format('truetype')}}\n"

css='''
@page{size:A3 landscape;margin:0}
:root{--ink:#3B2F5C;--sub:#6E6790;--line:#E7E1F5;--sky:#E6F1FF;--lav:#F4F0FF;--up:#E5383B;--down:#2F6FE0}
*{box-sizing:border-box}html,body{margin:0;background:#e5e1eb;color:var(--ink);font-family:Nunito,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1,h2,h3,p,figure{margin:0}.page{width:420mm;height:297mm;background:linear-gradient(180deg,#F5FAFF 0%,#FFFFFF 21%,#FFFFFF 88%,#F4F0FF 100%);padding:13mm 15mm 10mm;display:flex;flex-direction:column;overflow:hidden;margin:20px auto;break-after:page;page-break-after:always}.page:last-child{break-after:auto;page-break-after:auto}header{display:flex;align-items:flex-start;justify-content:space-between;gap:26px;flex-shrink:0;padding-bottom:22px}.eyebrow{font-size:11px;font-weight:800;letter-spacing:2.2px;color:var(--sub)}h1{font-family:Fredoka,sans-serif;font-size:39px;font-weight:600;line-height:1.2;margin:12px 0 11px;letter-spacing:-.4px}.subtitle{font-size:17px;line-height:1.6;color:var(--sub);font-weight:600}.identity{display:flex;flex-direction:column;align-items:flex-end;gap:10px}.logo{font-family:Fredoka,sans-serif;font-size:27px;font-weight:600;color:#5A3B8C;white-space:nowrap;line-height:1.1}.logo span:first-child{color:var(--up)}.logo span:nth-child(2){color:var(--down)}.identity small{font-size:9px;letter-spacing:1.3px;color:#9186A1;font-weight:800}main{flex:1;min-height:0}footer{display:flex;justify-content:space-between;gap:18px;align-items:center;border-top:1px solid var(--line);padding-top:13px;margin-top:19px;font-size:10px;letter-spacing:.7px;color:#8C84A2;flex-shrink:0}footer b{font-size:12px;color:var(--sub)}.facts{display:flex;align-items:center;gap:13px;margin-bottom:5px}.facts>span:not(.units){padding:9px 14px;background:var(--sky);border-radius:18px;font-size:13px}.facts>span:nth-child(2){background:#F1EEF9}.facts>span:nth-child(3){background:#FFE8F0}.facts b{font-weight:800;margin-right:5px}.units{margin-left:auto;font-size:10px;letter-spacing:1.3px;color:var(--sub);font-weight:800}.isometric{height:746px;display:flex;align-items:center;justify-content:center}.isometric img{width:100%;height:100%;object-fit:contain}.plan-note{font-size:14px;line-height:1.7;color:var(--sub);border-top:1px solid var(--line);padding-top:15px;text-align:center}.installation{display:grid;grid-template-columns:650px 1fr;gap:38px}.plan{padding:14px 20px 18px;border:1px solid var(--line);background:white;border-radius:24px}.plan img{width:100%;height:605px;object-fit:contain}.plan figcaption{font-size:12px;line-height:1.65;color:var(--sub);padding:12px 12px 0}.requirements{padding:9px 0}h2{font-family:Nunito,sans-serif;font-size:23px;font-weight:800;line-height:1.3;margin-bottom:12px}table{border-collapse:collapse;width:100%;font-size:16px;line-height:1.7}td,th{padding:16px 0;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}th{width:120px;padding-right:15px;font-size:15px;font-weight:800}td{color:var(--sub)}.equipment-title{margin-top:24px}.equipment{display:grid;grid-template-columns:1fr 1fr;gap:9px 22px;padding:7px 0 12px;font-size:15px;font-weight:600;color:var(--sub)}.equipment>div{padding-left:14px;position:relative}.equipment>div:before{content:'';position:absolute;left:0;top:8px;width:5px;height:5px;border-radius:50%;background:#B4A5D0}.fit-note{margin-top:12px;padding:15px 17px;background:#F1EEF9;border-radius:13px;color:var(--sub);font-size:14px;line-height:1.6}.connection{display:flex;align-items:center;justify-content:center;gap:22px;padding:20px;border-radius:18px;background:#F1EEF9;margin-top:22px;font-size:16px}.connection span{color:#8C7C9F;font-size:13px}.demo{display:grid;grid-template-columns:1fr 650px;gap:45px}.sequence{padding-top:3px}.step{display:flex;gap:18px;padding:0 0 24px;margin-bottom:21px;border-bottom:1px solid var(--line)}.number{width:38px;height:38px;display:flex;align-items:center;justify-content:center;background:var(--sky);border-radius:12px;font-family:Fredoka,sans-serif;font-size:19px;font-weight:600;flex-shrink:0}.step:nth-child(2) .number{background:#FFE8F0}.step:nth-child(3) .number{background:#DDF7E8}.step:nth-child(4) .number{background:#F1EEF9}.step small{font-size:11px;color:var(--sub);font-weight:800;letter-spacing:.4px;display:block;margin-bottom:6px}.step h2{font-size:23px;margin-bottom:8px}.step p{font-size:17px;line-height:1.65;color:var(--sub)}.reset{background:#FFF6DA;border-radius:15px;padding:17px 20px;font-size:15px;line-height:1.6}.reset p{font-size:15px;color:var(--sub);margin-top:6px}.visuals{background:linear-gradient(#F1F8FF,#F4F0FF);border:1px solid var(--line);border-radius:24px;padding:25px 24px 18px;display:flex;flex-direction:column;align-items:center}.tablet{background:#3B354A;border-radius:23px;padding:9px;width:100%;max-width:520px;margin-bottom:10px;box-shadow:0 5px 0 #D9D2EE}.tablet img{display:block;width:100%;border-radius:14px;aspect-ratio:4/3;object-fit:contain}.buildings{width:100%}.buildings img{width:100%;height:180px;object-fit:contain}.buildings figcaption{font-size:12px;line-height:1.6;text-align:center;color:var(--sub);margin-top:7px}.price-key{display:flex;gap:19px;font-size:12px;color:var(--sub);margin-top:14px}.price-key i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}.up{background:var(--up)}.down{background:var(--down)}.flat{background:#FFC93C}.operation{display:grid;grid-template-columns:1fr 1fr;gap:35px;margin-top:23px;border-top:1px solid var(--line);padding-top:19px}.operation h3{font-size:17px;font-weight:800;margin-bottom:9px}.operation p{font-size:15px;line-height:1.65;color:var(--sub)}.status{font-size:11px;line-height:1.6;color:#8B819C;margin-top:17px}
@media print{html,body{background:white}.page{margin:0}}@media screen{.page{box-shadow:0 8px 28px #38274A12}}
'''
html='<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Up-Down Town — Exhibition Floor Plan</title><style>'+font_css+css+'</style></head><body>'+''.join(pages)+'</body></html>'
assert not re.search('[\uac00-\ud7a3\u1100-\u11ff]',html)
(HERE/'submission.html').write_text(html)
print('Built concise English exhibition plan: 3 pages')
