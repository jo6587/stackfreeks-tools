# 첫눈에 보인 것 테스트 그림 출처

모두 로컬 FLUX.2 klein 4B(Q8, sd-cli), steps 4, SEED=7, 한 주문에 4장. 2026-12-16.
돌린 스크립트: 07_Game/02_Mementia/art-test/gen-flux-klein.sh (고치지 않고 실행만, 기준 그림 없음). 고른 번호는 0부터 센다.
유형 그림은 768x768 그대로 webp(품질 82), 카드는 1024x640을 800x500으로 줄였다.
문항 그림 6장(밤 캠프장·해 질 녘 오두막·텐트 안·얼어붙은 호수·숲속 갈림길·밤의 개울가)은 FLUX가 아니라 index.html 안의 SVG로 직접 그렸다(포스터 잉크 토큰 색, 소나무·오로라 초록 두 줄만 content-color).

주문문 = "Adult audience illustration with no people and no characters. Flat cozy illustration, " + 본문 + test/year-end/ART.md 공통 꼬리말(그대로).

- types/t0.webp 모닥불 지기 (768x768 중 0번): centered still life of a small crackling campfire of stacked logs in fresh snow, a dented enamel kettle on a flat stone beside it, warm orange glow around the fire.
- types/t1.webp 발자국 탐험가 (768x768 중 2번): centered still life of a winding trail of round footprints in fresh snow leading between two small pine trees toward a wooden signpost with blank arrow boards.
- types/t2.webp 눈송이 관찰자 (768x768 중 3번): centered still life of one big six-pointed snowflake crystal resting on a red knitted mitten lying on a wooden log, a small pinecone and two red berries beside it.
- types/t3.webp 별자리 몽상가 (768x768 중 2번): centered still life of a small canvas tent on a snowy hill under a wide night sky full of stars and a crescent moon, a brass telescope on a tripod beside the tent.
  - t3 0번은 텐트 옆에 따로 선 막대가 있어 뺐다.
- thumb.webp (1024x640 중 2번, 800x500으로 줄임): wide scene of a snowy winter campsite at dusk: a small campfire, a canvas tent with a glowing window, a trail of footprints in the snow, pine trees and a few stars in the sky.

4장 모두 원본을 직접 열어 글자·사람·깨진 물건이 없는지 봤다(표지판 판은 빈 칸, 발자국은 사람 없이 자국만).
