"""Build the Up-down Town installation brief as a printable HTML document."""
from pathlib import Path

OUT=Path(__file__).resolve().parent
iso=(OUT/'floor-plan-isometric.svg').read_text()

top='''<svg xmlns="http://www.w3.org/2000/svg" width="920" height="820" viewBox="0 0 920 820" role="img" aria-label="iPad와 일렬 네 건물을 사용하는 1미터 정사각형 평면도">
<style>text{font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;fill:#202020}.label{font-size:21px;font-weight:700}.small{font-size:17px;fill:#666}.dim{fill:none;stroke:#315bb5;stroke-width:2}</style><rect width="920" height="820" fill="white"/>
<text x="38" y="42" class="label">TOP VIEW · 1,000 × 1,000 mm</text><text x="38" y="72" class="small">전체 영역 안에 포디움 2개 · 정면 접근</text>
<path d="M150 118V88M750 118V88M150 100H750M138 130H92M138 730H92M106 130V730" class="dim"/>
<rect x="394" y="82" width="112" height="29" fill="white"/><text x="450" y="105" text-anchor="middle" class="label">1,000</text><text transform="translate(94 430) rotate(-90)" text-anchor="middle" class="label" style="paint-order:stroke;stroke:#fff;stroke-width:12">1,000</text>
<rect x="150" y="130" width="600" height="600" fill="#fff" stroke="#315bb5" stroke-width="3" stroke-dasharray="9 7"/>
<rect x="165" y="145" width="270" height="270" fill="#f6f8fc" stroke="#315bb5" stroke-width="2.5"/><rect x="465" y="145" width="270" height="270" fill="#f6f8fc" stroke="#315bb5" stroke-width="2.5"/>
<text x="300" y="178" text-anchor="middle" class="label">A · iPad</text><text x="600" y="178" text-anchor="middle" class="label">B · 내 투자</text>
<rect x="228" y="239" width="145" height="85" rx="7" fill="white" stroke="#315bb5" stroke-width="2"/><rect x="210" y="222" width="181" height="57" rx="8" fill="white" stroke="#315bb5" stroke-width="3"/>
<text x="300" y="257" text-anchor="middle" class="small">시장 맵 · 터치</text><text x="300" y="370" text-anchor="middle" class="small">키보드 없는 체험</text>
<rect x="626" y="170" width="87" height="60" fill="white" stroke="#315bb5" stroke-width="1.5"/><text x="669" y="209" text-anchor="middle" font-size="15">여분 층 모듈</text>
<rect x="486" y="268" width="228" height="72" rx="5" fill="white" stroke="#315bb5" stroke-width="3"/>
<path d="M543 268V340M600 268V340M657 268V340" class="dim"/>
<text x="514" y="312" text-anchor="middle" class="label">1</text><text x="571" y="312" text-anchor="middle" class="label">2</text><text x="628" y="312" text-anchor="middle" class="label">3</text><text x="685" y="312" text-anchor="middle" class="label">4</text>
<text x="600" y="370" text-anchor="middle" class="small">380 × 120 mm · 1 × 4</text>
<path d="M165 434H435M465 434H735" class="dim"/><text x="300" y="462" text-anchor="middle" class="small">450</text><text x="600" y="462" text-anchor="middle" class="small">450</text>
<path d="M450 131V113H552M450 145V204H415M450 204H723V258" fill="none" stroke="#9aa6bf" stroke-width="4" stroke-dasharray="7 5"/>
<text x="565" y="118" class="small">後면 전원 유입 가정</text>
<path d="M338 408C333 485 375 506 421 534M600 408C601 486 524 519 485 534" fill="none" stroke="#9aa6bf" stroke-width="2" stroke-dasharray="7 5"/>
<ellipse cx="450" cy="580" rx="85" ry="65" fill="#eef2fa"/><circle cx="450" cy="553" r="20" fill="#315bb5"/><path d="M415 609V599C415 571 485 571 485 599V609Z" fill="#315bb5"/>
<text x="450" y="667" text-anchor="middle" class="label">체험자 1명</text><text x="450" y="698" text-anchor="middle" class="small">iPad 관찰 ↔ 손으로 쌓기</text>
<path d="M764 415H806M764 730H806M792 415V730" class="dim"/><text x="814" y="559" font-size="20" font-weight="700">525</text><text x="814" y="587" class="small">여유 가안</text>
<path d="M450 785V726M438 741L450 726L462 741" class="dim"/><text x="478" y="773" class="small">정면 접근 및 퇴장</text><text x="38" y="808" class="small">단위 mm · 치수 우선 / 축척 미지정 · 대기·진행자 위치는 별도 협의</text></svg>'''
top=top.replace('後면','후면')
(OUT/'floor-plan.svg').write_text(top)

def row(a,b):return f'<tr><td>{a}</td><td>{b}</td></tr>'
def block(n,title,body):return f'<div class="item"><span class="num">{n}</span><div><h3>{title}</h3><p>{body}</p></div></div>'
def sheet(number,title,sub,body,cls=''):
    return f'''<section class="sheet {cls}"><header><div><div class="kicker">UP-DOWN TOWN / TEAM 7</div><h1>{title}</h1><p>{sub}</p></div><div class="stamp">EXHIBITION LOGISTICS PLAN<br>iPad + 4 buildings in a row<br>2026.11.23 · REV 02</div></header><main>{body}</main><footer><span>11월 25일 튜토리얼 초안 · 확정: 전체 1m × 1m / iPad / 일렬 4개 · 그 외 치수·운영 조건은 가안</span><span>{number:02} / 05</span></footer></section>'''

front='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 340" role="img" aria-label="층 수가 다른 네 건물이 한 줄로 놓인 하드웨어 정면 개념도"><style>text{font-family:'Apple SD Gothic Neo',sans-serif;fill:#222}</style><rect x="26" y="261" width="1068" height="30" rx="10" fill="#f2f5fb" stroke="#315bb5" stroke-width="3"/>'''
for i,(name,count,icon) in enumerate((('아이스크림',3,'I'),('식당',2,'R'),('놀이공원',1,'T'),('자전거',3,'B'))):
    x=79+i*265;y=261-count*52
    for f in range(count):
        yy=261-(f+1)*52
        front+=f'<rect x="{x}" y="{yy}" width="170" height="49" rx="6" fill="white" stroke="#315bb5" stroke-width="2.5"/><path d="M{x+27} {yy+16}h22v22h-22ZM{x+72} {yy+16}h22v22h-22ZM{x+117} {yy+16}h22v22h-22Z" fill="none" stroke="#315bb5" stroke-width="1.5"/>'
    front+=f'<path d="M{x-9} {y}L{x+85} {y-28}L{x+179} {y}Z" fill="#f2f5fb" stroke="#315bb5" stroke-width="2.5"/><circle cx="{x+85}" cy="{y-46}" r="19" fill="white" stroke="#315bb5" stroke-width="2"/><text x="{x+85}" y="{y-39}" font-size="19" text-anchor="middle">{icon}</text><text x="{x+85}" y="322" font-size="22" text-anchor="middle">{i+1}. {name}</text>'
front+='</svg>'
(OUT/'linear-hardware.svg').write_text(front)

pages=[]
pages.append(sheet(1,'Installation / 전시 구성','Your investments grow into a town · 내 선택이 건물로 쌓이는 어린이 금융 학습 경험',f'''
<div class="cols"><div class="column" data-fit><h2>Two Towns, Two Roles</h2>
{block('A','iPad = 전체 시장','소식·가게의 단서·가격 변화를 지도에서 탐색한다. 관람객은 터치로 진행하며 별도 키보드·마우스를 사용하지 않는다.')}
{block('B','일렬 4개 건물 = 나의 투자','네 건물의 층 수로 보유량을, 지붕으로 기업을, 조명으로 가격의 움직임을 표현한다. 화면에서 살핀 시장과 내 보유 건물을 비교한다.')}
<div class="note"><b>이번 구성의 기준</b><br>4 × 4 바닥 격자를 1 × 4 건물 베이스로 변경. v11의 네 기업을 좌→우 ① 아이스크림 ② 식당 ③ 놀이공원 ④ 자전거에 대응시키는 안. 지붕 장식과 기업명은 교체 가능.</div>
<h2>직접 준비할 장비 / Team-provided</h2><table><tr><th>품목</th><th>수량 / 용도</th></tr>
{row('iPad · 거치대','각 1개 / 가로 방향 터치 UI · 모델과 실제 치수 확인')}
{row('1 × 4 보드','1개 / 건물 자리 4개 · 베이스 380 × 120mm 가안')}
{row('건물 모듈','지붕 4개 + 교체 가능한 층 모듈 / 보유량을 쌓기로 표현')}
{row('중계 호스트 · MCU','각 1대 / 포디움 내부 수납 · USB로 하드웨어 연결')}
{row('전원 · 로컬 네트워크','iPad 충전기 · LED 정격 전원 · 멀티탭 · 검증된 공유기 또는 LAN')}
</table></div>
<div class="column" data-fit><div class="drawing">{front}</div><h2>The Design Language of a Building</h2>
<div class="semantics"><div><h3>Floors = Shares</h3><p>한 층은 한 주의 보유량을 뜻한다. <b>가격 등락은 건물 높이를 자동으로 바꾸지 않는다.</b></p></div><div><h3>Roof = Company</h3><p>지붕·이름·번호가 기업을 식별한다. 네 건물의 좌우 순서를 iPad와 일치시킨다.</p></div><div><h3>Light = Price movement</h3><p>Team7 발표 기준: 상승은 녹색, 하락은 붉은색, 변화 없음은 노란색. iPad의 ↑↓·숫자를 함께 제시한다.</p></div></div>
<div class="note">그림은 모듈의 의미와 배열을 설명하는 제작 가안이다. 실제 지붕 장식·층수 인식 방식·LED 결과 연동은 통합 개발과 검증이 필요하다.</div>
<div class="source">반영 근거: Team7_presentation.pdf p.3–6의 시장/보유 분리, 층·지붕·조명 의미 및 한 라운드 구성.</div></div></div>'''))

pages.append(sheet(2,'Space Layout / 입체 배치도','전체 1m × 1m · 포디움 2개 · 관람객용 화면은 iPad 1대',f'<div class="full-drawing" data-fit>{iso}</div>','layout'))

pages.append(sheet(3,'Setup & Environment / 설치 조건','배선과 중계 장비는 포디움 안쪽에 정리하고, 체험자는 정면에서 두 장치를 함께 사용',f'''
<div class="cols"><div class="column" data-fit><div class="top-drawing">{top}</div><div class="small-note">상판 450 × 450mm, 높이 850mm는 가안. 앞쪽 약 525mm는 체험 위치 여유이며 공용 통행 폭을 뜻하지 않는다. 아이의 손 닿는 범위·iPad 각도·고정 상태는 실물로 확인.</div></div>
<div class="column" data-fit><h2>학교에 요청할 항목 / Venue requests</h2><table>
{row('공간','전체 1 × 1m 영역 / 포디움 2개를 포함. 정면 접근이 가능한 위치 요청')}
{row('포디움 2개','각 45 × 45cm 가정 / 실제 규격·높이·내부 수납·환기 가능 여부 확인')}
{row('전원','콘센트 1구 + 멀티탭 / LED는 정격에 맞는 별도 전원 사용')}
{row('대기 및 진행자','보호자·진행자·대기자 자리는 1m² 외부의 지정 위치로 별도 협의')}
{row('조명','일반 실내 밝기에서 시연 목표. 창문 직사광·강한 반사·조명 색 간섭을 피함. 암실은 요청하지 않음')}
{row('음향','기본 무음. 설명은 진행자의 육성·화면 문구로 제공. 스피커는 필수 장비 아님')}
{row('네트워크','iPad와 중계 호스트가 서로 접속 가능한 동일 LAN 필요. 게스트망 기기 간 차단 여부 확인')}
</table><h2>표시 장치와 통신 경로</h2><div class="connection">iPad <span>⇄ 로컬 Wi-Fi ⇄</span> 숨긴 중계 호스트<br><span>USB ⇄</span> MCU <span>→</span> 일렬 4개 건물 조명</div>
<p class="small-note">현재 v11의 직접 Web Serial 경로를 그대로 iPad에 연결하는 구성은 사용하지 않는다. 프로젝트의 기존 Socket.IO 중계 구조에 v11 입력·보유·결과 이벤트를 연결할 계획. 실기기 통합 검증은 남아 있다.</p>
<div class="note"><b>외부 인터넷 없이 진행하는 경로를 우선 준비</b><br>기본 시연은 로컬 자산·준비된 시장 사건을 사용하도록 구성한다. AI 이야기와 회고가 연결되지 않아도 시연을 이어가도록 대체 문구를 준비한다.</div></div></div>'''))

pages.append(sheet(4,'Demo Plan / 한 라운드 시연','약 3분 · 관찰 → 선택과 쌓기 → 결과 → 돌아보기 · 아래 흐름은 전시용 개발 목표',f'''
<div class="demo-grid" data-fit>
<article><div class="time">00:00–00:35</div><h2>1. News / 오늘의 시장</h2><p>중앙 시작 버튼 → 맵으로 디졸브하며 진입. “오늘은 아주 더운 날이래. 어떤 가게가 바빠질까?” 소식과 두 가게의 장면을 살핀다.</p><div class="action"><b>iPad</b> 시장 관찰 · 두 가게 터치<br><b>건물</b> 시작 보유 상태 표시</div></article>
<article><div class="time">00:35–01:35</div><h2>2. Invest / 선택을 쌓기</h2><p>가게를 선택하고 해당 건물에 층 모듈을 쌓거나 뺀다. 수량·사용 코인·남은 코인을 iPad에서 확인한 뒤 터치로 확정한다. 예상은 선택 사항.</p><div class="action"><b>iPad</b> 보유 수량 · 비용 · 최종 확인<br><b>건물</b> 층 수로 선택 표현</div></article>
<article><div class="time">01:35–02:10</div><h2>3. Result / 변화 보기</h2><p>같은 지도에서 시장 결과가 나타난다. 네 건물의 조명과 iPad의 ↑↓·가격·보유 가치를 함께 비교한다. 결과만으로 층 수를 늘리거나 줄이지 않는다.</p><div class="action"><b>iPad</b> 시장 전체와 내 보유 결과 비교<br><b>건물</b> 조명으로 각 기업의 변화 표시</div></article>
<article><div class="time">02:10–02:50</div><h2>4. Reflect / 왜 그랬을까?</h2><p>모모가 “네 생각에 도움이 된 장면은 뭐였어?”라고 묻는다. 단서와 선택·결과를 연결해 말하거나 아이콘으로 답한다. 수익이나 예측 정답만으로 평가하지 않는다.</p><div class="action"><b>iPad</b> 같은 생각 / 달라진 생각 / 아직 모르겠어<br><b>건물</b> 내 선택을 손으로 다시 가리키기</div></article>
</div><div class="bottom-grid"><div class="note"><b>입력 부담을 줄인 전시 모드</b><br>닉네임은 기본값·아바타 선택으로 대체하고 긴 퀴즈와 자유 입력을 생략. 키보드를 호출하지 않고 터치·실물 조작·짧은 말로 마무리하도록 개발.</div><div class="note"><b>02:50–03:00 · 초기화</b><br>상시 “처음으로” 버튼으로 계좌·회고·선택 복귀. 진행자는 층 모듈도 시작 상태로 되돌린다. 장비 연결 설정은 유지하는 방향으로 구현·검증.</div></div>'''))

pages.append(sheet(5,'Operation & Development / 준비와 개발 범위','기존 구현을 바탕으로 통합하되, 작동 확인 항목과 제작 목표를 구분',f'''
<div class="cols"><div class="column" data-fit><h2>Installation / 설치 및 운영 가안</h2>
{block('1','설치 45분 + 리허설 15분','포디움 배치 10분 → 고정·배선 15분 → 네트워크·입출력 확인 10분 → 초기화·층 모듈 정렬 10분. 이후 실제 iPad로 한 라운드 반복. 소요 시간은 현장 확인 후 조정.')}
{block('2','설치 2명 / 시연 진행 1명 제안','한 명이 전원·통신을 확인하고 다른 한 명이 모듈·화면을 준비. 시연 중에는 한 아이가 두 장치를 쓰도록 안내하며 보호자는 지정 위치에서 관찰.')}
{block('3','모듈과 기기를 안정적으로 고정','iPad 거치대와 보드 미끄럼 방지, 층 모듈 탈락·기울어짐 확인. 여분 부품은 트레이 수납. 내부 중계 호스트는 환기를 확보하고 케이블을 발밑으로 넘기지 않음.')}
<h2>Development priorities / 우선 개발</h2><table class="compact">
{row('P0 · iPad 입력','v11의 마우스·키보드 의존을 터치로 전환. 중앙 시작 UI와 맵 진입 효과, 전시용 짧은 경로 적용')}
{row('P0 · 상태 대응','화면 기업 ①–④와 일렬 건물 ①–④를 고정 대응. 모듈 수량 → 비용 확인 → 확정 순서로 연결')}
{row('P0 · 통신 연결','기존 서버 중계에 v11 이벤트 연결. 텍스트 명령과 현 LED 프레임 규격의 변환 필요')}
{row('P0 · 색의 의미','결과 색은 상승 녹색·하락 적색·중립 황색으로 통일. 현재 TOF 거리 색 테스트와 별도 모드로 구분')}
{row('P0 · 반복 시연','고정 사건·재현 가능한 결과·연결 끊김 안내·상시 초기화·로컬 자산 준비')}
</table></div>
<div class="column" data-fit><h2>현재 확인한 것 / 남은 것</h2><div class="status"><h3>기존 자료·코드에서 확인</h3><p>v11의 가게 탐색·수량 선택·결과 한 라운드. 기존 프로젝트의 iPad용 서버 중계 구조. UNO·RGB 패널 코드와 TOF 거리 수신 기록.</p><h3>이번에 바뀐 제작·통합 목표</h3><p>iPad 실제 기기 터치 동작, 1 × 4 완성 보드, 모듈 층수 인식, 네 기업별 조명, v11과의 양방향 상태 동기화. 센서 방식과 완성품 치수는 아직 확정하지 않음.</p></div>
<h2>Fallback / 대체 시연 경로</h2>
{block('A','층 수 자동 인식이 미완성일 때','관람객이 쌓은 실제 층 수를 iPad의 ± 버튼으로 맞추고 “수동 동기화 시연”으로 표시한다. 실물 건물과 선택의 대응은 유지.')}
{block('B','조명 또는 통신이 끊겼을 때','iPad 결과와 건물 조명 미리보기로 이어가고 “조명 연동 시뮬레이션”으로 명시. 인식·점등이 된 것처럼 설명하지 않음.')}
<h2>수업에서 확정할 항목</h2><p class="checklist">□ 실제 포디움 규격·높이 및 내부 수납<br>□ 전원 위치·배선 경로·일반 실내 조명<br>□ 진행자·대기자·보호자 위치<br>□ iPad 모델·충전 방식·로컬 네트워크<br>□ 모듈 치수·최대 층 수·층수 인식 방식</p>
<div class="source"><b>참고 자료</b><br>예시floorplan.pdf: p.2–3 Installation, p.4 Space Layout, p.5 Environmental Requirements, p.6 Demo Plan의 정보 구조.<br>Team7_presentation.pdf: p.3–6 디자인 개념·물리 표현·한 라운드, p.7 모듈 구조, p.14 맵 기반 UI.<br>사용자 최신 지시: iPad 전시, 일렬 4개 모듈, 전체 1m × 1m. 최신 지시가 기존 격자·노트북·카드/조절기 구상보다 우선.</div></div></div>'''))

css='''
@page{size:A3 landscape;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#e7e9ee;color:#202020;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:420mm;height:297mm;padding:12mm;display:flex;flex-direction:column;overflow:hidden;margin:20px auto;background:white;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #315bb5;padding-bottom:15px;margin-bottom:18px}.kicker{font-size:13px;letter-spacing:2px;color:#315bb5;font-weight:800;margin-bottom:8px}h1{font-size:36px;margin:0 0 8px;line-height:1.15;letter-spacing:-.8px}header p{font-size:16px;line-height:1.5;margin:0;color:#666}.stamp{font-size:13px;line-height:1.8;text-align:right;color:#666;white-space:nowrap}main{flex:1;min-height:0}footer{display:flex;justify-content:space-between;font-size:12px;color:#858585;border-top:1px solid #ddd;padding-top:10px;margin-top:16px;flex-shrink:0}.cols{display:grid;grid-template-columns:1fr 1fr;gap:40px;height:100%}.column{min-height:0}h2{font-size:23px;line-height:1.25;margin:0 0 16px}h2:not(:first-child){margin-top:24px}h3{font-size:18px;line-height:1.35;margin:0 0 7px}p{font-size:16px;line-height:1.65;margin:0}.item{display:flex;gap:13px;margin-bottom:19px}.num{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:28px;height:28px;border-radius:50%;background:#315bb5;color:white;font-size:16px;font-weight:700}.note{padding:16px 18px;background:#f4f6fb;border-left:3px solid #315bb5;font-size:15px;line-height:1.6;margin:16px 0}.small-note{font-size:14px;line-height:1.6;color:#666}table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.55}td,th{border-bottom:1px solid #ddd;vertical-align:top;padding:10px 4px;text-align:left}th{color:#315bb5;font-size:13px;font-weight:700}td:first-child{width:28%;padding-right:14px;font-weight:700}.compact td{font-size:14px;padding:8px 4px}.drawing{padding:20px 0;margin-bottom:24px;border-bottom:1px solid #ddd}.drawing svg{display:block;width:100%;height:auto}.semantics>div{padding:0 0 20px}.source{font-size:13px;line-height:1.6;color:#777;border-top:1px solid #ddd;padding-top:13px;margin-top:17px}.full-drawing{height:100%;display:flex;align-items:center;justify-content:center}.full-drawing svg{height:100%;width:100%;min-height:0}.layout header{margin-bottom:4px}.top-drawing{height:740px;display:flex;align-items:center;justify-content:center}.top-drawing svg{height:100%;width:100%}.connection{border:1px solid #aab9d8;border-radius:10px;padding:17px;text-align:center;font-size:18px;line-height:2;font-weight:700;margin:0 0 12px}.connection span{font-weight:400;font-size:15px;color:#657897}.demo-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}.demo-grid article{border:1px solid #ccd5e6;padding:26px;border-radius:12px;min-height:270px}.time{color:#315bb5;font-size:15px;font-weight:700;margin-bottom:10px}.demo-grid h2{margin-top:0}.action{border-top:1px solid #e1e6ef;padding-top:14px;margin-top:18px;color:#5c6679;font-size:15px;line-height:1.7}.bottom-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:14px}.status{padding:18px;border:1px solid #ccd5e6;border-radius:10px}.status h3:not(:first-child){margin-top:18px}.checklist{font-size:16px;line-height:1.9}
.sheet:last-child .source{font-size:12px;margin-top:14px;padding-top:10px}
@media print{html,body{background:white}.sheet{margin:0}}@media screen{.sheet{box-shadow:0 5px 25px #16284216}}
'''
html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>Up-down Town · Exhibition Logistics Plan</title><style>'+css+'</style></head><body>'+''.join(pages)+'</body></html>'
(OUT/'exhibition-plan.html').write_text(html)
print('Built 5-page brief and revised top-view SVG')
