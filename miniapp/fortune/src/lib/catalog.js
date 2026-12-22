// 띠·일간·월지·간지의 이름표.

export const DDI_LIST = [
  { ji: "子", slug: "rat", name: "쥐" },
  { ji: "丑", slug: "ox", name: "소" },
  { ji: "寅", slug: "tiger", name: "호랑이" },
  { ji: "卯", slug: "rabbit", name: "토끼" },
  { ji: "辰", slug: "dragon", name: "용" },
  { ji: "巳", slug: "snake", name: "뱀" },
  { ji: "午", slug: "horse", name: "말" },
  { ji: "未", slug: "sheep", name: "양" },
  { ji: "申", slug: "monkey", name: "원숭이" },
  { ji: "酉", slug: "rooster", name: "닭" },
  { ji: "戌", slug: "dog", name: "개" },
  { ji: "亥", slug: "pig", name: "돼지" },
];

export const ILGAN_LIST = [
  { gan: "甲", slug: "gap", name: "갑목" },
  { gan: "乙", slug: "eul", name: "을목" },
  { gan: "丙", slug: "byeong", name: "병화" },
  { gan: "丁", slug: "jeong", name: "정화" },
  { gan: "戊", slug: "mu", name: "무토" },
  { gan: "己", slug: "gi", name: "기토" },
  { gan: "庚", slug: "gyeong", name: "경금" },
  { gan: "辛", slug: "sin", name: "신금" },
  { gan: "壬", slug: "im", name: "임수" },
  { gan: "癸", slug: "gye", name: "계수" },
];

// 월지 = 절기로 나눈 달. 날짜는 해마다 하루 정도 달라져 '무렵'
export const WOLJI = [
  { ji: "寅", slug: "in", label: "인월", range: "2월 4일 ~ 3월 5일 무렵" },
  { ji: "卯", slug: "myo", label: "묘월", range: "3월 6일 ~ 4월 4일 무렵" },
  { ji: "辰", slug: "jin", label: "진월", range: "4월 5일 ~ 5월 5일 무렵" },
  { ji: "巳", slug: "sa", label: "사월", range: "5월 6일 ~ 6월 5일 무렵" },
  { ji: "午", slug: "o", label: "오월", range: "6월 6일 ~ 7월 6일 무렵" },
  { ji: "未", slug: "mi", label: "미월", range: "7월 7일 ~ 8월 7일 무렵" },
  { ji: "申", slug: "sin", label: "신월", range: "8월 8일 ~ 9월 7일 무렵" },
  { ji: "酉", slug: "yu", label: "유월", range: "9월 8일 ~ 10월 7일 무렵" },
  { ji: "戌", slug: "sul", label: "술월", range: "10월 8일 ~ 11월 6일 무렵" },
  { ji: "亥", slug: "hae", label: "해월", range: "11월 7일 ~ 12월 6일 무렵" },
  { ji: "子", slug: "ja", label: "자월", range: "12월 7일 ~ 1월 5일 무렵" },
  { ji: "丑", slug: "chuk", label: "축월", range: "1월 6일 ~ 2월 3일 무렵" },
];

/** 공유 카드 주소: /card/<일간>-<월지>, 예: gap-in */
export const cardSlug = (gan, ji) => `${ILGAN_LIST.find((i) => i.gan === gan).slug}-${WOLJI.find((w) => w.ji === ji).slug}`;

export function parseCard(slug) {
  const [g, j] = String(slug).split("-");
  const ilgan = ILGAN_LIST.find((i) => i.slug === g);
  const wolji = WOLJI.find((w) => w.slug === j);
  return ilgan && wolji ? { ilgan, wolji } : null;
}

/** 그 띠에 해당하는 출생 연도 (입춘 기준) */
export function ddiYears(ji, from = 1936, to = 2032) {
  const idx = DDI_LIST.findIndex((d) => d.ji === ji);
  const years = [];
  for (let y = from; y <= to; y++) if ((((y - 4) % 12) + 12) % 12 === idx) years.push(y);
  return years;
}

// 2027년 월별 명부: 양력 달 기준, 월주는 절입(한국 시간)으로 바뀜. 1월은 아직 병오년 축월
export const MONTHS_2027 = [
  { no: 1, ganji: "辛丑", ko: "신축", range: "1월 5일 ~ 2월 3일" },
  { no: 2, ganji: "壬寅", ko: "임인", range: "2월 4일 ~ 3월 5일" },
  { no: 3, ganji: "癸卯", ko: "계묘", range: "3월 6일 ~ 4월 4일" },
  { no: 4, ganji: "甲辰", ko: "갑진", range: "4월 5일 ~ 5월 5일" },
  { no: 5, ganji: "乙巳", ko: "을사", range: "5월 6일 ~ 6월 5일" },
  { no: 6, ganji: "丙午", ko: "병오", range: "6월 6일 ~ 7월 6일" },
  { no: 7, ganji: "丁未", ko: "정미", range: "7월 7일 ~ 8월 7일" },
  { no: 8, ganji: "戊申", ko: "무신", range: "8월 8일 ~ 9월 7일" },
  { no: 9, ganji: "己酉", ko: "기유", range: "9월 8일 ~ 10월 7일" },
  { no: 10, ganji: "庚戌", ko: "경술", range: "10월 8일 ~ 11월 7일" },
  { no: 11, ganji: "辛亥", ko: "신해", range: "11월 8일 ~ 12월 6일" },
  { no: 12, ganji: "壬子", ko: "임자", range: "12월 7일 ~ 2028년 1월 5일" },
];

// 60갑자 순서 (납음·12운성 사전이 쓴다)
export const GANJI60 = Array.from({ length: 60 }, (_, i) => "甲乙丙丁戊己庚辛壬癸"[i % 10] + "子丑寅卯辰巳午未申酉戌亥"[i % 12]);

/** 일주 사전 주소: /ilju/<일간><일지>, 예: 甲子 → gapja */
export const iljuSlug = (ganji) => ILGAN_LIST.find((i) => i.gan === ganji[0]).slug + WOLJI.find((w) => w.ji === ganji[1]).slug;
export const parseIlju = (slug) => GANJI60.find((g) => iljuSlug(g) === slug) ?? null;

/** 받침 따라 조사: josa("장생", "이", "가") → 장생이, josa("관대", "이", "가") → 관대가 */
export const josa = (w, withFinal, without) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? withFinal : without); };
