import { SHOPS, ShopId, Holdings } from '../townGame';

function Tree({ x, y, gold = false }: { x: number; y: number; gold?: boolean }) {
  return <g transform={`translate(${x} ${y})`}><ellipse cy="20" rx="19" ry="7" fill="#456845" opacity=".12" /><path d="M0 17V-12" stroke="#a28259" strokeWidth="7" /><path d="M0 0L-10-10M0-5L10-18" stroke="#a28259" strokeWidth="3" /><path d="M-20-15Q-30-34-13-37Q-11-57 6-48Q24-48 24-28Q34-12 17-6Q4 3-10-5Q-28-1-20-15" fill={gold ? '#e8bb6d' : '#91b68c'} stroke={gold ? '#c9a264' : '#759d75'} strokeWidth="2" /><path d="M-15-29Q-19-38-10-40M0-45Q11-47 15-36" fill="none" stroke="#fff" opacity=".22" strokeWidth="5" strokeLinecap="round" /></g>;
}

export default function TownMap({ selected, onSelect, holdings }: { selected: ShopId; onSelect: (id: ShopId) => void; holdings: Holdings }) {
  const positions = [{ x: 210, y: 220, color: '#d88c77' }, { x: 574, y: 215, color: '#799d96' }, { x: 428, y: 442, color: '#c6a062' }];
  return <div className="town-map">
    <div className="map-caption"><span className="live-dot" /> MY LITTLE TOWN <span>가게를 눌러 탐색해 보세요</span></div>
    <svg viewBox="0 0 820 570" role="group" aria-label="아이스크림, 우산, 장난감 가게가 있는 투자 마을">
      <defs><pattern id="grass" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M12 20l2-4 2 4M45 46l2-4 2 4" stroke="#a7c29c" strokeWidth="1.5" fill="none" opacity=".5" /></pattern><pattern id="paving" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M35 0H0V35" fill="none" stroke="#d9cbb2" strokeWidth="1" /></pattern></defs>
      <rect width="820" height="570" fill="#c8daba" /><rect width="820" height="570" fill="url(#grass)" />
      <path d="M740-20C650 90 800 140 738 250S756 460 855 495" fill="none" stroke="#aec7a4" strokeWidth="102" /><path d="M740-20C650 90 800 140 738 250S756 460 855 495" fill="none" stroke="#9bcbd0" strokeWidth="77" /><path d="M720 50l20-3M737 120l24-3M728 299l18-2M778 445l23-2" stroke="#d2e7dd" strokeWidth="3" strokeLinecap="round" />
      <path d="M-30 338H750M350-20V600" stroke="#b9c6a8" strokeWidth="100" fill="none" /><path d="M-30 338H750M350-20V600" stroke="#eddfc6" strokeWidth="85" fill="none" /><path d="M-30 338H750M350-20V600" stroke="url(#paving)" strokeWidth="85" fill="none" />
      <path d="M-30 338H750M350-20V600" stroke="#d3bea1" strokeWidth="51" fill="none" /><path d="M-30 338H750M350-20V600" stroke="#f0dfbf" strokeDasharray="10 15" strokeWidth="2" fill="none" />
      <g stroke="#fbf3e0" strokeWidth="6">{[0, 1, 2, 3].map(n => <path key={n} d={`M${307 + n * 12} 273v18M${307 + n * 12} 385v18`} />)}</g>
      <path d="M685 299l89 0 8 77-95 0Z" fill="#bda17a" stroke="#9f8767" strokeWidth="3" /><path d="M686 310h89M686 365h94" stroke="#e1cba7" strokeWidth="5" />
      <ellipse cx="150" cy="460" rx="97" ry="54" fill="#b8cea7" /><ellipse cx="150" cy="460" rx="61" ry="31" fill="#dfd4b5" /><ellipse cx="150" cy="456" rx="45" ry="23" fill="#9ec5c3" /><ellipse cx="150" cy="452" rx="26" ry="12" fill="#bcded3" /><path d="M150 449v-27" stroke="#eee9d5" strokeWidth="10" /><ellipse cx="150" cy="422" rx="18" ry="7" fill="#f6eed9" />
      {[[72, 145], [112, 92], [441, 125], [665, 107], [635, 458], [697, 498], [65, 532], [237, 518], [488, 537], [50, 239]].map(([x, y], i) => <Tree key={i} x={x} y={y} gold={i % 3 === 0} />)}
      <g fill="#e8b37e">{[[99, 370], [595, 294], [547, 483], [257, 90]].map(([x, y], i) => <g key={i}><rect x={x} y={y} width="26" height="10" rx="3" /><path d={`M${x + 4} ${y + 10}v6m18-6v6`} stroke="#987f5b" strokeWidth="3" /></g>)}</g>
      {SHOPS.map((shop, i) => { const { x, y, color } = positions[i]; return <g key={shop.id} className={`map-shop ${selected === shop.id ? 'is-selected' : ''}`} role="button" tabIndex={0} aria-label={`${shop.name} 둘러보기, 보유 ${holdings[shop.id]}주`} aria-pressed={selected === shop.id} onClick={() => onSelect(shop.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(shop.id); } }} transform={`translate(${x} ${y})`}>
        <ellipse className="shop-selection" cy="15" rx="106" ry="40" fill="#f7edbe" stroke="#fdf7df" strokeWidth="3" />
        <path d="M-79 1L49 32 100 1-31-27Z" fill="#94a384" opacity=".25" />
        <path d="M-70-94H39V10H-70Z" fill="#fae9ca" stroke="#ac9474" strokeWidth="2" /><path d="M39-94L77-116V-14L39 10Z" fill="#d7c5a3" stroke="#ac9474" strokeWidth="2" />
        <path d="M-86-96L-35-153 77-126 40-73Z" fill={color} stroke="#997e64" strokeWidth="2" /><path d="M40-73L77-126 88-111 50-58Z" fill={color} stroke="#997e64" strokeWidth="2" /><path d="M-68-101L-29-142M-42-95L-4-136M-15-89L24-130M13-83L51-123" stroke="#fff0cc" strokeWidth="2" opacity=".3" />
        <rect x="-57" y="-78" width="83" height="23" rx="4" fill="#fff7df" stroke="#c4a780" /><text x="-15" y="-62" textAnchor="middle" fontSize="11" fontWeight="800" fill="#78654f">{['SCOOP & JOY', 'RAINY DAY', 'PLAY HOUSE'][i]}</text>
        <rect x="-57" y="-42" width="46" height="39" rx="3" fill="#b4d1c8" stroke="#b89b75" strokeWidth="4" /><path d="M-34-40v35" stroke="#eed9b7" strokeWidth="3" /><rect x="3" y="-43" width="25" height="53" rx="3" fill="#a6bbb0" stroke="#b89b75" strokeWidth="4" /><circle cx="21" cy="-13" r="2" fill="#826f55" />
        <path d="M-66-51H37L30-35H-72Z" fill={color} stroke="#af8f6a" />{[0, 1, 2, 3].map(n => <path key={n} d={`M${-58 + n * 24}-50h12l-5 15h-12Z`} fill="#fff0d8" />)}
        <text x="-35" y="-9" textAnchor="middle" fontSize="25">{shop.emoji}</text>
        <rect x="-79" y="29" width="132" height="32" rx="16" fill="#fffcf1" stroke={selected === shop.id ? '#68866a' : '#d4c8ad'} strokeWidth="2" /><text x="-13" y="49" textAnchor="middle" fontSize="13" fontWeight="750" fill="#526348">{shop.name} <tspan fill="#a58c50">↗</tspan></text>
        {holdings[shop.id] > 0 && <g transform="translate(40 -133)"><circle r="17" fill="#52765b" stroke="#fff8de" strokeWidth="3" /><text textAnchor="middle" y="5" fill="white" fontSize="12" fontWeight="800">{holdings[shop.id]}주</text></g>}
      </g>; })}
      <g transform="translate(275 367)"><ellipse cy="8" rx="9" ry="4" fill="#8e9b80" opacity=".3" /><path d="M-5 4v-12h10V4" fill="#dcad78" /><circle cy="-17" r="7" fill="#f6d4a3" /><path d="M-9-18q0-12 16-6l2 6Z" fill="#ad8364" /></g>
      <g fill="#f8edce" fontSize="10" fontWeight="800"><text x="108" y="560" fill="#7c9872" letterSpacing="4">A LITTLE TOWN, BIG POSSIBILITIES</text></g>
    </svg>
    <div className="map-weather">🏘️ <span>새 하루 · 마을 산책</span></div><div className="map-legend"><span /> 탐색할 수 있는 가게 3곳</div>
  </div>;
}
