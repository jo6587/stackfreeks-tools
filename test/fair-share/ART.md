# 똑같이 나누기 테스트 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2026-12-23.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
유형 그림은 1024x512 그대로 webp(품질 82), 카드는 1024x640 webp(품질 82).
판에서 자르는 음식 다섯 가지는 FLUX가 아니라 index.html의 캔버스로 직접 그렸다(넓이를 재는 다각형과 그림이 같아야 해서). 색은 토큰을 섞어 만든다.

유형 주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, wide low still life, everything complete and small enough to fit fully inside the frame with empty margin on every side, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).
처음에는 768x768로 t1·t2를 뽑았는데, 결과 포스터의 가로로 긴 칸에서 위아래가 잘려 1024x512로 바꿔 모두 다시 뽑았다.

- types/t1.webp 저울 눈 (2번): a wide brass balance scale with a short stand, its beam perfectly level, two round pans at the same height, each pan holding the same identical triangular slice of strawberry cream cake.
  - 양쪽 조각이 똑같은 것은 2번뿐이다.
- types/t2.webp 슬쩍 큰 조각 (0번): two plates side by side in a row on a wooden table, the left plate holding one big slice of apple pie, the right plate holding one clearly smaller slice of the same apple pie, one fork lying between the plates.
- types/t3.webp 통 큰 내 몫 (3번): one enormous wide wedge of layered chocolate cake filling a big plate on the left, and far on the right a tiny saucer with one very thin little slice of the same cake.
- types/t4.webp 은근한 양보 (2번): on the left a big beautiful slice of cream cake on a pretty plate with a red ribbon bow tied around it like a gift, on the right a very small slice of the same cake on a tiny plain saucer.
- types/t5.webp 다 퍼 주는 손 (2번): on the left an empty white plate with only a few crumbs, on the right a wide wicker basket overflowing with bread loaves, cookies and cake slices tied with red ribbons as gifts.
  - 0번·3번은 빵 칼집이 얼굴처럼 보이고, 1번은 리본 모양이 깨져 뺐다.
- types/t6.webp 감으로 써는 칼 (2번): a long loaf of bread on a wide wooden cutting board, cut into very uneven slices, one very thick slice and several thin crooked slices leaning, a kitchen knife lying in front, crumbs scattered around.
  - 1번은 도마가 갈라졌고, 0번·3번은 잘린 조각이 어색해 뺐다.
- thumb.webp (1024x640 중 1번, 앞머리는 "Flat cozy illustration, "까지만): wide scene of a wooden cutting board with one big round golden brown pancake cut straight into two halves with a small gap between them, sweet syrup oozing from the cut, a kitchen knife lying beside, a steaming mug and small plates behind.
  - 0번은 자른 면이 파였고, 2번은 컵 손잡이가 둘, 3번은 도마 모서리가 깨져 뺐다. 1번은 도마 오른쪽의 흐려진 홈 하나를 지우고 도마 모서리 선을 이어 그렸다.

고른 7장 모두 원본을 직접 열어 글자·사람·깨진 물건이 없는지 봤다.
