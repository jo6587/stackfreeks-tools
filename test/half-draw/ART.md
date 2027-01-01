# 반쪽 그림 테스트 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2027-01-01.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
유형 그림은 768x768 그대로 webp(품질 82), 카드는 1024x640 webp(품질 84).
친구 아홉(고양이·주전자·고래·거북이·오리·캠핑카·침낭 곰·달팽이·핫도그 강아지), 접힌 종이, 캠핑 탁자, 크레용은 FLUX가 아니라 index.html의 인라인 SVG로 직접 그렸다.

유형 주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).

- types/t1.webp 이음새 장인 (2번): centered still life of two square quilt patches, one tomato orange and one sage green, sewn neatly together side by side with big even butter yellow stitches, one large silver sewing needle with yellow thread resting on top, a wooden thread spool beside it.
  - 3번은 바늘이 둘로 갈라졌고 실패가 나무토막이다. 1번은 실패가 천을 많이 가린다.
- types/t2.webp 한 줄 마감 (세 번째 묶음의 2번): centered still life of one simple folded cream paper airplane with tomato orange edge gliding in the air, one single long thin smooth curved tomato orange trail line with one loop behind it, lots of empty space.
  - 첫 묶음(크레용과 선)은 크레용 양 끝이 다 뾰족하거나 뭉툭했고, 둘째 묶음(선 끝에 크레용)은 크레용이 덩어리로 나와 모두 버렸다.
  - 3번은 꼬리가 두 줄로 끊겼다. 2번은 고리가 없지만 굵은 한 줄이 끝까지 이어진다.
- types/t3.webp 빈칸 없애기파 (3번): centered still life of one open wooden picnic basket packed completely full and overflowing with oranges, green leaves, bread rolls and a folded blanket, everything squeezed tightly together, lid pushed open.
  - 0번도 멀쩡하지만 담요가 빵을 말고 있다. 바구니라기보다 나무 상자로 나왔다.
- types/t4.webp 선 끝 모른 척파 (3번): centered still life of one round ball of sage green yarn on a wooden table with two long loose yarn ends trailing away in different directions, a pair of scissors lying beside it, nothing connected.
  - 1번은 탁자 다리가 두 개만 보이고, 0번은 가위가 실을 물고 있다. 2번은 잘린 실이 고리로 남았다.
- types/t5.webp 뾰족파 (0번): centered still life of three small round green cactus plants with big pointed yellow spikes in tomato orange clay pots standing in a row on a wooden shelf.
- types/t6.webp 꼬불파 (세 번째 묶음의 0번): centered still life of one big round spiral swirl lollipop in tomato orange and butter yellow on a stick, standing beside one sage green metal coil spring, on a small wooden board.
  - 첫 묶음(용수철과 프레첼)은 쇠막대가 덧붙거나 프레첼이 풀렸고, 둘째 묶음(리본과 용수철)은 리본이 도넛 더미처럼 보여 모두 버렸다.
- thumb.webp: 바탕은 FLUX(1024x640 둘째 묶음의 2번)이고, 종이 안의 고양이는 실제 게임 화면 그림이다. seed 1에서 꼬불꼬불하게 그려 펼친 결과 SVG를 종이 위에 얹었다.
  - 바탕 주문문(앞머리는 "Adult audience illustration with no people. Flat cozy illustration, ", 꼬리말의 "plain warm cream background"는 "warm wooden background", "no characters, no faces, no hands"는 "no hands"): wide scene of a wooden camping table seen from above: one large plain cream paper sheet with a fold crease down the middle, on the left half a neat drawing of the front half of an orange striped cat with head and two front legs, on the right half only messy squiggly brown crayon loops continue the cat body, one thick tomato orange crayon lies beside the paper, a red enamel camping mug at the edge.
  - FLUX는 반쪽이 아니라 온전한 고양이 옆에 낙서를 따로 그려, 놀이와 다르게 보였다. 그래서 종이 안은 종이색으로 덮고 게임 그림으로 바꿨다. 첫 묶음(빈 종이와 크레용)은 컵이 둘이거나 종이가 봉투처럼 보여 버렸다.

고른 그림은 크게 띄워 글자·숫자·사람이 없는지, 물건이 깨지지 않았는지 봤다. 친구 아홉도 480px로 그려 다리 수와 모양을 봤다.
