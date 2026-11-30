// 맛줄 설정 파일
// 비워 두면 예시 데이터(성수동 가상 식당, 예시 사용자)로 동작합니다.
// 두 키 모두 브라우저에 노출되는 "공개용" 키라 커밋해도 됩니다.
//  - 카카오 JavaScript 키: 카카오 개발자 콘솔에서 사이트 도메인을 등록해야만 동작합니다.
//  - Supabase anon 키: 데이터 보호는 supabase/schema.sql 의 RLS 정책이 맡습니다.
//    (service_role 키는 절대 여기에 넣지 마세요)
window.MATJUL_CONFIG = {
  kakaoJsKey: "",
  supabaseUrl: "",      // 예: https://abcdefgh.supabase.co
  supabaseAnonKey: "",
};
