# 착시 맞히기 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2026-12-18.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
등급 그림은 768x768 그대로 webp(품질 82), 카드는 1024x640 그대로 webp(품질 82).
문항 그림 10장(착시 그림)은 FLUX가 아니라 index.html 안의 SVG로 직접 그렸다(포스터 잉크 토큰 색, 회색 하나만 content-color).

주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).

- types/t0.webp 속기 쉬운 눈 (768x768 중 1번): centered still life of a pair of wooden binoculars lying on a soft knitted red scarf in fresh snow, a mug of hot cocoa with marshmallows beside it.
  - 0번은 목도리 밑에 물웅덩이 같은 흰 얼룩이 있어 뺐다.
- types/t1.webp 반쯤 속는 눈 (768x768 중 1번): centered still life of a round brass compass on a snowy tree stump with two pinecones of exactly the same size beside it.
  - 0번·3번은 나침반 판에 글자 같은 표시가 있어 뺐다.
- types/t2.webp 의심 많은 눈 (768x768 중 3번): centered still life of a big brass magnifying glass leaning on two identical round snowballs on a small wooden sled.
- types/t3.webp 눈금자 눈 (768x768 중 1번): centered still life of a wooden carpenter's square and a spirit level with a green bubble lying on a snowy log beside a small glowing lantern.
  - 0번·2번·3번은 자에 눈금·숫자 같은 표시가 있어 뺐다.
- thumb.webp (1024x640 중 1번): wide scene of a snowy winter campsite at dusk with two identical small campfires side by side, one ringed by big round stones and the other by tiny pebbles, a canvas tent and pine trees behind.

고른 5장 모두 원본을 직접 열어 글자·사람·깨진 물건이 없는지 봤다.
