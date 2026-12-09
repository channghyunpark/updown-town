# -*- coding: utf-8 -*-
"""Create English v11-themed vector plans without changing source geometry."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

HERE=Path(__file__).resolve().parent
SOURCE=HERE.parent/'submission/assets'
OUT=HERE/'assets'
OUT.mkdir(parents=True,exist_ok=True)
NS='http://www.w3.org/2000/svg'
ET.register_namespace('',NS)
q=lambda tag:f'{{{NS}}}{tag}'

# The reference UI uses white/lavender cards over a sky-blue background.
COLORS={
 '#82788F':'#6E6790','#9A8CAD':'#8E83AF','#A296B5':'#8E83AF',
 '#A5C5B2':'#B4A9CE','#4F3E69':'#3B2F5C',
 '#FFFCF8':'#FFFFFF','#FFF8EC':'#F6F3FF','#F1EAF9':'#F1EEF9',
 '#EAF4EE':'#F4F0FF','#F8F4FE':'#FFFFFF','#D9C7F3':'#D5C8F0',
 '#E4D8EF':'#E7E1F5','#EEE6F7':'#F4F0FF',
 '#FF8FB1':'#FF8FB1','#BFE3CF':'#87D1AE','#C9E9F6':'#E6F1FF',
 '#766A8A':'#6E6790','#7A93A1':'#728FAE',
 '#A1BDAA':'#B4A9CE','#AAA0B8':'#A89FC0','#F4F8F4':'#F9F7FD',
 '#F3EDF9':'#F4F0FF','#E4DAF1':'#E7E1F5','#DCEDE2':'#DDF7E8',
 '#D2EBDD':'#DDF7E8','#D9F0F9':'#E6F1FF','#E4D8F7':'#E7E1F5',
 '#FFF1C9':'#FFF6DA','#FFE6B3':'#FFE494'
}
TRANSLATIONS={
 'Up-down Town 전시 입체 배치도':'Up-Down Town exhibition layout',
 '전체 1미터 정사각형에 iPad용 포디움과 일렬 네 개 투자 모듈용 포디움 두 개. 각 포디움은 폭 450 깊이 450 높이 850밀리미터 가안. 관람객용 키보드는 없음.':'A one-metre-square exhibition area with two podiums, an iPad, and four buildings in one row. Each proposed podium measures 450 by 450 by 850 millimetres. No visitor keyboard is required.',
 '1. iPad + 거치대':'1. iPad + stand',
 '시장 맵 · 뉴스 · 결과 / 터치 조작':'Market, news and results',
 '2. 일렬 4개 투자 모듈':'2. Four-building board',
 '380 × 120 mm 베이스 / 가안':'380 × 120 mm / proposed',
 '3. 여분 층 모듈':'3. Spare floor modules',
 '분리·쌓기용 보관 트레이':'Storage tray',
 '각 건물의 층 수 = 보유량':'Each floor = one share',
 '4. iPad용 포디움':'4. Display podium',
 'W × D × H / 가안':'W × D × H / proposed',
 '5. 보드용 포디움':'5. Hardware podium',
 '중계 호스트 · 전원 내부 수납':'Relay host and power inside',
 '정면 / 체험자 접근':'Front / visitor access',
 'iPad와 일렬 네 건물을 사용하는 1미터 정사각형 평면도':'Top view of a one-metre-square exhibition with an iPad and four buildings in one row',
 'B · 내 투자':'B · Holdings',
 '시장 맵 · 터치':'Market / touch',
 '키보드 없는 체험':'Touch input only',
 '여분 층 모듈':'Spare floors',
 '후면 전원 유입 가정':'Proposed rear power entry',
 '체험자 1명':'One participant',
 'iPad 관찰 ↔ 손으로 쌓기':'View market / stack floors',
 '여유 가안':'Proposed space',
 '정면 접근 및 퇴장':'Front access / exit',
}

def prepare(source,name):
 root=ET.parse(SOURCE/source).getroot()
 for element in root.iter():
  for attr in ('fill','stroke'):
   old=element.get(attr)
   if old in COLORS:element.set(attr,COLORS[old])
  for attr in ('aria-label','aria-labelledby'):
   old=element.get(attr)
   if old in TRANSLATIONS:element.set(attr,TRANSLATIONS[old])
  if element.text:
   element.text=TRANSLATIONS.get(element.text,element.text)
   if element.tag==q('style'):
    element.text=element.text.replace("'Apple SD Gothic Neo','Malgun Gothic',",'Nunito,Arial,')
    element.text=element.text.replace("'Apple SD Gothic Neo',",'Nunito,Arial,')
    for old,new in COLORS.items():element.text=element.text.replace(old,new)
  if element.tag==q('text'):
   if element.get('font-size')=='23':element.set('font-size','22')
   if element.get('font-size')=='21':element.set('font-size','20')
   # Long right-hand labels use the available 300px callout column.
   if element.text=='Relay host and power inside':element.set('font-size','18')
   if element.text=='Proposed rear power entry':
    element.set('x','554');element.set('font-size','14')
   if element.text=='Proposed space':
    element.text='Proposed';element.set('x','810');element.set('font-size','14')
   if element.text=='View market / stack floors':element.set('font-size','15')
   if element.text=='Spare floors':element.set('font-size','13')
   if element.text=='B · Holdings':element.set('x','550')
   if element.text=='1.0 M':element.text='1.0 m'
 if name=='top-view-v11.svg':
  # Restore the vertical overall dimension removed by the old title crop.
  vertical=ET.Element(q('text'),{'transform':'translate(94 430) rotate(-90)',
    'text-anchor':'middle','class':'label',
    'style':'paint-order:stroke;stroke:#FFFFFF;stroke-width:12'})
  vertical.text='1,000'
  root.append(vertical)
  for el in root.iter(q('text')):
   if el.text=='525':
    el.set('x','810')
  # Match the UI palette in the four bay fills.
  bays=[el for el in root.findall(q('rect')) if el.get('y')=='270']
  for bay,color in zip(bays,('#FFE8F0','#FFF6DA','#E6F1FF','#E7E1F5')):
   bay.set('fill',color)
 path=OUT/name
 ET.ElementTree(root).write(path,encoding='unicode',xml_declaration=False)
 value=path.read_text()
 assert not re.search('[\uac00-\ud7af]',value),f'Korean text remains in {name}'
 ET.parse(path)
 print('Created',path)

prepare('layout-themed.svg','layout-v11.svg')
prepare('top-view-themed.svg','top-view-v11.svg')
