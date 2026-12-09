/*
 * nblocks 판매 설정
 * - PAYMENT_URL : 결제 페이지 링크(예: 토스페이먼츠 링크페이, Stripe Payment Link, 스마트스토어 상품 링크).
 *                 비워 두면 "판매 준비 중"으로 표시됩니다.
 * - CODE_HASHES : tools/make_codes.py 로 만든 구매 코드 해시 목록. 코드 원문은 저장소에 올리지 마세요.
 * - CODE_SALT   : make_codes.py 가 이 값을 읽어 씁니다. 바꾸면 기존 코드는 모두 무효가 됩니다.
 * - OPEN_ALL    : true 이면 결제·코드 없이 모든 프리미엄 기능을 엽니다(무료 공개 기간). 판매를 시작할 때 false로 바꾸세요.
 * - BUSINESS    : 사업자 정보. 판매를 시작하려면 모두 채워야 합니다(전자상거래법상 표시 의무, 결제사 심사 항목).
 *                 비어 있는 항목은 사이트 아래쪽과 policy.html 에 '등록 전'으로 표시됩니다.
 */
window.NB_CONFIG = {
  OPEN_ALL: true,
  PRICE_TEXT: '9,900원 · 한 번 결제로 계속 이용',
  PAYMENT_URL: '',
  CONTACT_URL: '',
  CODE_SALT: 'nblocks-2026',
  CODE_HASHES: [],
  BUSINESS: {
    name: '',         // 상호
    owner: '',        // 대표자
    regNo: '',        // 사업자등록번호
    mailOrderNo: '',  // 통신판매업 신고번호
    address: '',      // 사업장 주소
    email: '',        // 문의 이메일
    phone: '',        // 문의 전화
  },
};
