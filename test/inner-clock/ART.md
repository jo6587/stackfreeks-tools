# 내 속시계 테스트 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2026-12-28.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
유형 그림은 1024x512 그대로 webp(품질 82), 카드는 1024x640 webp(품질 82).
밤하늘, 텐트, 종, 등불, 두더지, 폭죽, 불꽃 다섯 가지, 발사 단추는 FLUX가 아니라 index.html의 인라인 SVG로 직접 그렸다.

유형 주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, wide low still life, everything complete and small enough to fit fully inside the frame with empty margin on every side, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).

- types/t1.webp 시계탑 심장 (2번): one sturdy little stone clock tower with an orange pointed roof standing on a green hill, one big round cream clock dial that is completely plain with only two simple brown hands pointing straight up, small pine trees on both sides.
  - 0번·3번은 바늘이 하나뿐이다. 1번도 멀쩡하지만 2번은 바늘이 열 시 자리라 "10부터 세기"와 맞는다.
- types/t2.webp 성급한 폭죽 (세 번째 묶음의 2번): one tomato orange toy rocket with two small fins flying diagonally up to the right, one long bright butter yellow flame trail streaming out of the bottom of the rocket back down to the open mouth of one empty green glass bottle, the bottle stands on a short wooden plank, a few small yellow sparks along the trail, nothing else.
  - 첫 묶음은 병이 기울거나 불꽃이 로켓과 떨어져 있었고, 둘째 묶음(연기 나는 빈 병)은 불꽃이 로켓 앞쪽에 붙어 모두 버렸다. 불꽃이 로켓 꼬리에서 병까지 이어지게 주문문을 바꿨다.
  - 0번도 멀쩡하고, 1번은 불꽃이 병 밖으로 흘러내린다. 2번이 병 입구까지 가장 또렷하게 이어진다.
- types/t3.webp 느긋한 모닥불 (3번): one small calm campfire of three crossed logs with a low round orange flame, a dark kettle hanging over it from a simple wooden tripod, a folded sage green blanket on a log seat beside it.
  - 1번은 버팀대가 공중에 떠 있고, 2번은 불이 주전자 안에 있는 것처럼 보인다. 0번은 주전자가 담요 위에 놓였다.
- types/t4.webp 종소리 따라쟁이 (1번): one big golden brass bell hanging from a wooden beam and tilting to the right as it rings, and four small brass bells hanging in a row next to it all tilting to the right in exactly the same way, curved motion lines.
  - 0번은 종 하나가 허공에 떠 있고, 2번은 종 셋이 겹치고 줄 하나가 끊겨 보인다. 작은 종은 주문한 넷이 아니라 둘이다.
- types/t5.webp 거꾸로 가는 괘종 (다시 뽑은 묶음의 1번): one tall wooden grandfather clock with a small pointed roof standing on a round sage green rug and leaning playfully to the left, a completely plain cream round dial with only two simple brown hands, below the dial a long glass window with one golden pendulum hanging straight down inside it, three loose orange leaves floating in the air on the right side.
  - 처음 묶음(벽시계의 추가 왼쪽으로 크게 흔들림)은 추가 시계 옆구리에 막대로 붙어 모두 버렸다. 몸을 반대로 기울인 괘종시계로 바꿨다.
  - 0번·2번은 글자판에 점이나 눈금이 있고, 3번은 지붕 꼭대기에 잘린 조각이 있다.
- types/t6.webp 제멋대로 불꽃 (다시 뽑은 묶음의 0번): five firework bursts made of loose separate dashes and dots, floating free high in the open sky at different heights, very different in size: one huge tomato orange burst, one medium sage green burst, one butter yellow burst, two tiny orange bursts, wide empty sky below them, one small orange tent on a low green hill at the bottom.
  - 처음 묶음은 불꽃마다 줄기가 달려 나무처럼 보여 모두 버렸다.
  - 1번·3번은 불꽃에 갈색 줄이 많아 탁하고, 2번은 가운데가 비어 있다.
- thumb.webp (1024x640 중 2번, 앞머리는 "Adult audience illustration with no people and no characters. Flat cozy illustration, "까지만, 꼬리말의 "plain warm cream background"는 "deep brown night background"로 바꿈): a night camping scene: one big orange and butter yellow firework burst in a dark brown night sky above a small orange tent on a sage green hill, a golden brass bell hanging from a wooden post on the right, a glowing lantern on the grass, pine trees behind.
  - 1번은 풀밭에 글자처럼 보이는 낙서가 있고, 0번은 나무 위에 점 하나가 있다. 종이 울리듯 기운 것은 2번뿐이다.

고른 7장 모두 원본을 직접 열어 글자·숫자·사람·얼굴이 없는지 봤다.
