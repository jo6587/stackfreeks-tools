# 홈 모닥불 그림 출처

모두 Google Flow(Nano Banana 2.1)로 만들었다. 2026-12-07. 1K로 내려받고, 흰 바탕을 지운 뒤 webp로 저장했다. 오른쪽 아래 "AI" 표시도 지웠다.

- ren.webp: 4장 중 1장. 투명 바탕, 436x604.
  주문문: A cute flame mascot character named Ren, isolated in the center on a plain flat pure white background, front view, nothing else in the image. Ren is a single teardrop-shaped flame: a tall pointed tip curling slightly to one side with one small side flick, a round plump bottom, tomato-orange outer flame with a butter-yellow inner core flame. Face only: two small round dark brown dot eyes placed low on the yellow core, no mouth, no nose. No arms, no legs, no hands, no feet, no accessories. Flat cozy picture-book illustration: thick clean dark chocolate-brown outline of even weight, flat colors with one soft highlight, simple rounded chunky shape. No text, no letters, no fire around it, no smoke.
  - 눈 중심은 (154,444)와 (282,444), 반지름은 17이다. 홈 페이지는 이 자리에 `--ren-img-core` 색의 눈꺼풀과 웃는 눈을 SVG로 얹어서 깜빡이게 하고 웃게 한다.
- logs.webp: 4장 중 1장, 880x610.
  주문문: Only firewood, isolated in the center on a plain flat pure white background, nothing else in the image. Two thick firewood logs crossed in a low X, seen from a low three-quarter front view, with pale butter-yellow round cut ends showing growth rings facing the viewer, plus three small sticks leaning on them. No stones, no rocks, no ground, no fire, no flame, no smoke, no ash, no cast shadow. Flat cozy picture-book illustration: thick clean dark chocolate-brown outlines of even weight, flat chocolate brown bark with simple wood grain lines and one soft highlight, simple rounded chunky shapes. No text, no letters.
- ring-back.webp, ring-front.webp: 돌 고리 그림 1장(3장 중 1장, 1149x621)을 가운데 구멍 높이에서 잘라 만든 두 겹이다.
  - ring-back: 구멍 중심(y=318)보다 위
  - ring-front: y=314부터 아래. 4px를 겹쳐서 이음 선이 보이지 않게 했다.
  - 쌓는 순서는 뒤 돌 → 장작 → 렌 → 앞 돌이다.
  주문문: Only a ring of stones, isolated in the center on a plain flat pure white background, nothing else in the image. A neat oval ring of nine smooth rounded grey river stones lying on the ground, seen from a low three-quarter front view, with a completely EMPTY center: no wood, no logs, no sticks, no ash, no fire inside the ring, just bare empty white space in the middle. The stones in the back row sit higher in the image, the stones in the front row are lower and slightly bigger. No cast shadow, no ground texture. Flat cozy picture-book illustration: thick clean dark chocolate-brown outlines of even weight, flat warm grey colors with one soft white highlight per stone, simple rounded chunky shapes. No text, no letters.

## 홈 첫 화면·만든 것 그림 (2026-12-23)
- `play-camp-cat.webp`: 캠프 고양이 쓰다듬기를 실제로 하는 화면(390×844, 무대만 잘라 520×613). 그린 그림이 아니라 화면 찍은 것이라, 게임 화면이 바뀌면 다시 찍는다.
- `work-shrew.webp`: 땃쥐의 일생 실제 화면(StackFreeks 홈의 `shrew-play.webp`에서 자름). `work-stackfreeks.webp`: StackFreeks 홈 v1.18.0 화면.
- `logs`·`ring-back`·`ring-front`는 화면에 쓰는 크기의 두 배쯤(440·800px)으로 줄였다.
