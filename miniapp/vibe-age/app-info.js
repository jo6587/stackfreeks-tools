// 앱 정보는 여기 한 곳에서만 고친다. apps-in-toss.config.ts와 화면이 이 값을 읽는다.
export const APP = {
  // 콘솔에 등록한 appName과 똑같아야 업로드된다. 콘솔에서는 한 번 등록하면 못 바꾼다.
  appName: 'vibe-age',
  name: '마음 나이 테스트',
  nameEn: 'Vibe Age',
  subtitle: '12문항으로 알아보는 내 마음의 나이',
  // 공식 문서의 테스트용 배너 ID. 실제 출시 번들은 콘솔에서 발급받은 광고 그룹 ID로 바꾼다. 빈 값이면 광고를 부르지 않는다.
  adGroupId: 'ait-ad-test-banner-id',
};
