export const STORY_TITLE = '누군가 빌려 간 햇살';
export const STORY_VERSION = 'lost-season-v1';
export const STORY_COMPANIES = ['icecream', 'umbrella', 'toy', 'bakery', 'bicycle', 'solar'];
export const STORY_CHAPTERS = [
  { id: 'first-sign', title: '움직이지 않는 아침', subtitle: '해는 떴는데, 어제의 그림자가 그대로 남아 있었다.', image: '/art/story/01-lost-season.png',
    scenes: {
      icecream: { title: '녹지 않는 오후', line: '햇볕 아래 놓인 아이스크림이, 오늘은 한 방울도 녹지 않았다.', observation: '햇살은 따뜻한데 아이스크림 곁에만 차가운 바람이 머물러 있어.', clue: '아이스크림 옆에 봄꽃 한 송이가 놓여 있다.', connection: 'solar', connectionText: '햇살이 출발한 곳', prompts: ['햇볕이 있는데 왜 안 녹을까?', '봄꽃은 어디서 왔을까?'], thought: '같은 햇살 아래에서도 장소마다 다른 일이 생길 수 있어.' },
      umbrella: { title: '비 대신 도착한 꽃잎', line: '맑은 하늘 아래, 우산 안쪽에만 꽃잎이 모였다.', observation: '꽃잎이 우산 밖으로 나가지 않고 빙글빙글 돌고 있어.', clue: '꽃잎 사이로 가느다란 금빛 실이 보인다.', connection: 'toy', connectionText: '같은 실을 가진 곰', prompts: ['우산 안에서 봄이 시작된 걸까?', '금빛 실은 무엇일까?'], thought: '무언가를 모아 주는 곳이 있으면 다른 곳의 풍경도 달라질 수 있어.' },
      toy: { title: '곰이 쥐고 있던 실', line: '아무도 묶어 주지 않았는데, 곰의 리본에 금빛 실이 걸려 있었다.', observation: '실 끝은 바람이 부는 쪽과 반대로 흔들리고 있어.', clue: '실은 자전거 길 쪽으로 길게 이어진다.', connection: 'bicycle', connectionText: '실이 이어지는 길', prompts: ['누가 실을 놓고 갔을까?', '바람과 반대로 움직일 수 있을까?'], thought: '한 곳의 작은 흔적이 멀리 떨어진 곳과 이어져 있을 수도 있어.' },
      bakery: { title: '온기를 잃은 빵', line: '갓 구운 빵에서 오늘은 따뜻한 김이 올라오지 않았다.', observation: '해는 떴는데 빵 곁의 공기는 차가워. 온기는 어디로 갔을까?', clue: '재료 바구니에 아주 작은 금빛 가루가 묻어 있다.', connection: 'bicycle', connectionText: '같은 가루가 묻은 바구니', prompts: ['따뜻함은 어디로 갔을까?', '금빛 가루가 단서일까?'], thought: '완성된 물건을 이해하려면 그 재료가 온 곳도 살펴볼 수 있어.' },
      bicycle: { title: '아무도 지나가지 않은 길', line: '아무도 지나가지 않은 길에, 오늘 처음 꽃이 피었다.', observation: '바퀴 자국 사이에만 꽃이 피었어. 길 끝에는 아무도 없는데.', clue: '꽃길은 햇살이 머무는 언덕 쪽으로 이어진다.', connection: 'solar', connectionText: '꽃길 끝의 햇살', prompts: ['자전거가 봄을 데려온 걸까?', '왜 바퀴 자국에만 꽃이 필까?'], thought: '길은 물건뿐 아니라 새로운 변화도 다른 곳으로 이어 줄 수 있어.' },
      solar: { title: '조금 늦게 도착한 햇살', line: '해는 제시간에 떴지만, 언덕의 그림자는 어제 자리에 남아 있었다.', observation: '해와 그림자가 서로 다른 시간을 보고 있는 것 같아.', clue: '언덕에서 나온 금빛 바람이 아이스크림 쪽으로 흐른다.', connection: 'icecream', connectionText: '바람이 도착한 곳', prompts: ['그림자만 어제에 남을 수 있을까?', '햇살이 다른 길로 가는 걸까?'], thought: '여러 곳에서 당연하게 쓰던 것이 달라지면 어떤 일이 생길까?' },
    } },
  { id: 'borrowed-light', title: '사라진 빛의 행방', subtitle: '없어진 줄 알았던 햇살이, 낯선 곳에서 반짝였다.', image: '/art/story/02-borrowed-light.png',
    scenes: {
      icecream: { title: '차가움 속의 작은 빛', line: '아이스크림 안에 작은 빛 한 점이 갇혀 있었다.', observation: '녹지 않는 아이스크림 안쪽이 어제보다 환해졌어.', clue: '빛은 우산 아래의 구슬과 같은 색이다.', connection: 'umbrella', connectionText: '빛을 모으는 우산', prompts: ['차가운 곳에 빛이 머물 수 있을까?', '빛이 빠져나가면 어떻게 될까?'], thought: '지금 좋은 상태가 무엇 덕분인지 알아두면 변화도 이해하기 쉬워.' },
      umbrella: { title: '햇살을 모으는 그늘', line: '우산이 만든 그늘 속에 따뜻한 빛 구슬이 모였다.', observation: '그늘인데도 안쪽은 따뜻해. 빛이 사라진 게 아니었나 봐.', clue: '구슬 하나가 곰의 리본 쪽으로 떠간다.', connection: 'toy', connectionText: '빛 구슬이 간 곳', prompts: ['햇살을 나중에 쓸 수 있을까?', '한곳에 빛이 모이면 다른 곳은?'], thought: '무언가를 간직해 두는 일과 함께 나누는 일은 어떻게 다를까?' },
      toy: { title: '누군가에게 보내는 리본', line: '곰의 리본에 맺힌 빛이 작은 꾸러미처럼 반짝였다.', observation: '리본은 빛을 붙잡기보다 다른 곳으로 보내는 것 같아.', clue: '리본 끝이 빵집의 재료 바구니에 닿아 있다.', connection: 'bakery', connectionText: '리본 끝의 바구니', prompts: ['빛을 선물할 수 있을까?', '누가 이 빛을 필요로 할까?'], thought: '누군가에게 필요한 것을 알아보면 물건의 쓰임도 새롭게 보일 수 있어.' },
      bakery: { title: '따뜻해진 빈 바구니', line: '텅 빈 재료 바구니에서 갓 구운 빵 같은 온기가 났다.', observation: '재료는 아직 오지 않았는데, 빛 구슬이 먼저 도착했어.', clue: '바구니 옆에 꽃이 묻은 자전거 바퀴 자국이 있다.', connection: 'bicycle', connectionText: '온기가 지나온 길', prompts: ['빛만으로 빵을 만들 수 있을까?', '재료가 오지 않으면 무슨 일이 생길까?'], thought: '무언가를 만드는 데는 한 가지가 아니라 여러 조건이 함께 필요해.' },
      bicycle: { title: '빛을 실은 바구니', line: '비어 있던 자전거 바구니에서 따뜻한 빛 구슬이 떠올랐다.', observation: '바구니에 묻은 금빛 가루가 빵집에서 본 것과 닮았어.', clue: '자전거가 지난 길 위에 빛의 흔적이 남아 있다.', connection: 'solar', connectionText: '조용해진 언덕', prompts: ['빠른 길과 좋은 길은 같을까?', '꽃을 지키며 빛을 옮길 수 있을까?'], thought: '선택 하나에는 얻는 것과 함께 감수하는 것도 있을 수 있어.' },
      solar: { title: '해가 쉬어 가는 언덕', line: '다른 곳이 빛날수록, 해의 언덕은 조금씩 조용해졌다.', observation: '해가 준 빛이 마을 곳곳에 머물러 있는 걸까?', clue: '우산 아래에서 작은 빛 구슬들이 반짝인다.', connection: 'umbrella', connectionText: '언덕 밖의 빛 찾기', prompts: ['빛이 사라진 걸까, 옮겨 간 걸까?', '모두가 빛을 모으면 어떻게 될까?'], thought: '하나의 자원을 여러 곳이 함께 쓸 때 서로 영향을 주고받을 수 있어.' },
    } },
  { id: 'shared-spring', title: '빛이 돌아온 뒤', subtitle: '같은 빛이 돌아왔지만, 모든 곳이 같아지지는 않았다.', image: '/art/story/03-shared-spring.png',
    scenes: {
      icecream: { title: '처음 떨어진 한 방울', line: '아이스크림에서 떨어진 한 방울 자리에 작은 싹이 났다.', observation: '조금 녹았는데, 그 자리에 새로운 것이 생겼어.', clue: '싹의 잎은 빵 옆의 꽃가루와 같은 색이다.', connection: 'bakery', connectionText: '같은 색의 흔적', prompts: ['녹는 건 꼭 나쁜 일일까?', '이 싹은 무엇이 될까?'], thought: '하나의 변화가 어떤 곳에는 어려움이고 다른 곳에는 시작이 될 수도 있어.' },
      umbrella: { title: '그늘 밖으로 나간 빛', line: '우산이 조금 기울자 모아 두었던 빛이 길 위로 흘렀다.', observation: '빛은 줄었지만 우산 둘레에 꽃이 피기 시작했어.', clue: '빛이 지나간 길 끝에서 곰의 리본이 풀린다.', connection: 'toy', connectionText: '풀리는 리본', prompts: ['나누면 무엇이 남을까?', '빛을 조금만 내보내면 어떨까?'], thought: '지금 가진 양뿐 아니라 그것이 만든 변화도 살펴볼 수 있어.' },
      toy: { title: '풀린 리본이 만든 길', line: '곰의 리본이 풀려 마을을 잇는 가느다란 길이 되었다.', observation: '곰에게는 리본이 줄었지만 다른 곳으로 갈 길이 생겼네.', clue: '리본 길 위를 자전거가 지나간다.', connection: 'bicycle', connectionText: '새 길을 달리는 바퀴', prompts: ['리본을 잃은 걸까, 길을 얻은 걸까?', '누가 이 길을 쓰게 될까?'], thought: '같은 것을 보고도 무엇을 중요하게 여기는지에 따라 생각이 달라질 수 있어.' },
      bakery: { title: '다시 따뜻해진 빵', line: '길을 따라 빛이 도착하자, 빵에서 다시 따뜻한 김이 피어났다.', observation: '빵 곁에 온기가 돌아왔어. 아이스크림 쪽에서는 물방울이 떨어지네.', clue: '빵을 데운 빛의 길이 아이스크림 쪽으로도 이어진다.', connection: 'icecream', connectionText: '같은 빛을 받은 아이스크림', prompts: ['빛이 돌아와서 모두 좋아졌을까?', '같은 빛인데 왜 다르게 달라질까?'], thought: '서로 다른 역할을 함께 보면 한 곳만 볼 때 놓친 것을 발견할 수 있어.' },
      bicycle: { title: '다시 돌아온 바퀴', line: '마을을 한 바퀴 돈 자전거 바구니에 처음 보는 씨앗이 담겨 있었다.', observation: '출발할 때는 빛을 싣고 있었는데, 돌아올 때는 씨앗이 있네.', clue: '씨앗 하나가 아이스크림 옆의 싹과 닮았다.', connection: 'icecream', connectionText: '씨앗과 닮은 싹', prompts: ['같은 길도 다시 보면 다를까?', '다음에는 무엇을 싣게 될까?'], thought: '시간을 두고 다시 살펴보면 처음에는 보이지 않던 변화를 알 수 있어.' },
      solar: { title: '여러 곳으로 이어진 아침', line: '언덕에서 나온 빛이 여섯 곳의 길을 따라 천천히 흘렀다.', observation: '빛은 돌아왔지만 마을 곳곳의 변화는 서로 다르네.', clue: '여섯 곳의 금빛 길이 분수 옆에서 만난다.', connection: 'umbrella', connectionText: '다시 살펴볼 첫 단서', prompts: ['봄은 누가 데려온 걸까?', '이 마을의 다음 계절은 어떨까?'], thought: '마을의 변화는 여러 곳의 선택과 역할이 서로 이어져 만들어질 수 있어.' },
    } },
];
export function storyScene(chapter, companyId) { return STORY_CHAPTERS[chapter]?.scenes[companyId]; }
export function storyFallback({ chapter, companyId, answer }) {
  const scene = storyScene(chapter, companyId);
  if (!scene) return { message: '지도로 돌아가 다른 장면을 함께 살펴보자.' };
  if (/주식|매수|매도|투자|가격|코인|돈|수익/.test(answer)) return { message: `${scene.thought} 이 이야기는 상상 속 단서라서 주가가 오르거나 내릴지는 알려 주지 않아. 기업이 하는 일도 함께 살펴볼까?` };
  if (/다른|어디|연결|누가|씨앗|금빛|리본|실|꽃가루/.test(answer)) return { message: `${scene.clue} 아직 누가 만들었는지는 알 수 없어. ‘${scene.connectionText}’에서도 이어지는 흔적을 찾아볼 수 있어.` };
  if (/왜|어떻게|걸까|일까|무엇/.test(answer)) return { message: `${scene.observation} 아직 이유가 밝혀지지는 않았어. ${scene.clue} 두 흔적을 이어 보면 어떤 이야기가 떠올라?` };
  return { message: `그렇게 생각해 볼 수도 있겠네. 아직 정해진 답은 없어. ${scene.clue} 이 흔적은 네 생각과 어떻게 이어질까?` };
}
