# 팔랑귀 테스트 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2026-12-25.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
유형 그림은 1024x512 그대로 webp(품질 82), 카드는 1024x640 webp(품질 82).
유리병, 병 속 물건 다섯 가지, 천, 숲 친구 다섯, 귀 달린 손잡이는 FLUX가 아니라 index.html의 인라인 SVG로 직접 그렸다(그린 물건 수가 곧 정답이어야 해서).

유형 주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, wide low still life, everything complete and small enough to fit fully inside the frame with empty margin on every side, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).

- types/t1.webp 돌부처 귀 (3번): a cairn of five smooth round grey and cream river stones stacked on a wide flat rock, standing perfectly still while strong curly wind lines and a few orange leaves blow past it, low grass bending in the wind.
  - 0번·2번은 잎이 줄에 묶인 것처럼 보이고, 1번은 잎 하나가 꼬여 뺐다.
- types/t2.webp 살랑 귀 (2번): an open wooden window seen from inside, one small round glass wind chime with a single paper strip hanging from the top of the window frame and tilting a little, a light cream curtain moving gently, a small potted plant on the windowsill.
  - 0번·3번은 풍경이 전구처럼 보이고, 1번은 풍경 안이 열쇠 구멍 같아 뺐다.
- types/t3.webp 반반 귀 (2번): one simple wooden playground seesaw standing perfectly level on a round log, one orange apple on the left end and one green apple on the right end, soft low hills behind.
  - 0번·1번·3번은 널빤지가 휘거나 꺾였다. 사과를 가리지 않게 % 표를 가운데 위에 둔다.
- types/t4.webp 팔랑귀 (1번): a clothesline between two wooden poles in a very strong wind, one orange blanket, one butter yellow towel and one sage green shirt all flapping wildly sideways to the right, curly wind lines, clothespins on the rope.
  - 세 빨래가 겹치지 않고 다 보이는 것은 1번뿐이다. 노란 수건의 왼쪽 집게가 하나 빠져 있다.
- types/t5.webp 청개구리 귀 (다시 뽑은 묶음의 0번): one open orange umbrella lying upside down on a low green grassy hill, its round canopy resting on the grass with the opening facing the sky, thin metal ribs visible inside the canopy, one straight wooden shaft standing up from the middle, one curved cane handle at the very top against the sky, a few green leaves blowing past, a lot of empty cream sky above.
  - 처음 묶음(강한 바람에 안팎이 뒤집힌 우산)은 토마토·그릇이 섞이거나 손잡이가 둘이거나 우산살이 엉켜 모두 버렸다. 주문문을 풀밭 언덕에 거꾸로 놓인 우산으로 바꿔 다시 뽑았다.
- types/t6.webp 골라 듣는 귀 (3번): one chunky vintage wooden radio with a big round tuning dial, one round speaker cloth and one small knob, a thin metal antenna, standing on a wooden table next to a steaming mug, no writing on the radio.
  - 2번은 동그라미 둘과 막대가 얼굴처럼 보이고, 0번은 안테나가 둘, 1번은 다이얼이 노란 판 밖으로 걸쳐 뺐다.
- thumb.webp (1024x640 중 3번, 앞머리는 "Flat cozy illustration, "까지만): a big round glass jar with a cork lid filled with colorful round buttons, standing on a wooden table, a small tomato orange flag on a thin stick beside it fluttering in the wind, a few loose buttons on the table, a snowy window behind.

고른 7장 모두 원본을 직접 열어 글자·사람·얼굴이 없는지 봤다.
