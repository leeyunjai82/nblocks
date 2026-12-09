/*
 * nblocks 판매 설정
 * - PAYMENT_URL : 결제 페이지 링크(예: 토스페이먼츠 링크페이, Stripe Payment Link, 스마트스토어 상품 링크).
 *                 비워 두면 "판매 준비 중"으로 표시됩니다.
 * - CODE_HASHES : tools/make_codes.py 로 만든 구매 코드 해시 목록. 코드 원문은 저장소에 올리지 마세요.
 * - CODE_SALT   : make_codes.py 가 이 값을 읽어 씁니다. 바꾸면 기존 코드는 모두 무효가 됩니다.
 */
window.NB_CONFIG = {
  PRICE_TEXT: '9,900원 · 한 번 결제로 계속 이용',
  PAYMENT_URL: '',
  CONTACT_URL: '',
  CODE_SALT: 'nblocks-2026',
  CODE_HASHES: [],
};
