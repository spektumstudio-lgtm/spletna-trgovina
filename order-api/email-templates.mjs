import customerSl from '../emails/order-confirmation.sl.html';
import customerEn from '../emails/order-confirmation.en.html';
import ownerSl from '../emails/new-order.sl.html';
import ownerEn from '../emails/new-order.en.html';
import dispatchSl from '../emails/dispatch.sl.html';
import dispatchEn from '../emails/dispatch.en.html';
export const templates = {
  customer:{sl:customerSl,en:customerEn},
  owner:{sl:ownerSl,en:ownerEn},
  dispatch:{sl:dispatchSl,en:dispatchEn}
};
