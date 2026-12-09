# 상징물 중심 시장 지도

- 생성 방식: 내장 image_gen 도구
- 적용 자산: `public/art/momo-object-world.png`
- 기존 지도 원본은 보존합니다.
- 기업 연결: 아이스크림 → 아이스크림 가게, 우산 → 우산 가게, 곰 인형 → 장난감 가게, 크루아상 → 빵집, 자전거 → 자전거 가게, 해 → 태양광 회사.
- 클릭 영역과 카메라 확대 중심은 `MarketWalk.tsx`의 위치 값을 사용합니다.

## 생성 프롬프트

Use case: stylized-concept. Create a polished landscape 3:2 illustrated interactive world map background for a Korean children's investment learning app Momo Town. Orthographic slightly elevated view, charming premium pastel clay miniature / soft 3D toy illustration, rounded sculptural forms, warm cream and sage meadow, lilac and pink accents, soft ambient occlusion, daylight. CRITICAL: NO HOUSES, NO BUILDINGS, NO SHOP FRONTS, NO ROOFS, NO TEXT, NO LABELS OR UI, no people. Six enormous freestanding objects are the heroes, each on a subtle grassy round island and linked by winding cream walking paths. EXACT layout in percentages of the entire image: a large pink mint ice cream cone centered x22% y34%; a large open mint green umbrella with curved handle x50% y27%; a large lavender friendly teddy bear x78% y34%; a giant golden croissant x20% y67%; a large powder blue bicycle x50% y76%; a big friendly golden sun with round rays x80% y67%. Each object occupies about 19% of total image width and 23% of height. Keep each object isolated and very recognizable, elevated physically present in the foreground, not flat icons and not inside structures. Their bottoms approximately at y45%,38%,45%,78%,87%,78% respectively, leaving space immediately below for separately coded labels. Open calm plaza at x50 y50, small round fountain, subtle tiny flowers and tufts of grass, a few distant soft clouds along top edge. Bottom 10% calm meadow. Top 15% calm pale blue cream sky and distant green hills with plenty of negative space for app navigation overlays. Cohesive storybook landscape, delightful tactile objects, sophisticated restrained composition, sharp clean render. This is a finished app background asset, not a mockup or screenshot. Save generated asset and return its local file path.
