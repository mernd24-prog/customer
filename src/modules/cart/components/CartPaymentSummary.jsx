import CartItemCharges from "./CartItemCharges";
import { getCartItemIssue } from "../utils/cartValidation";
import OrderPaymentSummary from '../../orders/components/OrderPaymentSummary';
import { MapPin, CircleAlert, ArrowRight } from 'lucide-react';
import { formatMoney } from '../../../utils/ecommerce/money';

export default function CartPaymentSummary({ pricing, presentation, selectedItems, mrpSubtotal, sellingSubtotal, productSavings, totalSavings, checkoutButtonText, onCheckout, disabled }) {
  const { quote, amounts, loading, error, deliveryError, hasAddress, destination } = pricing;
  const quoteReady = Boolean(quote);
  const subtotal = quoteReady ? amounts.quoteSubtotal : sellingSubtotal;
  const { shares, unallocatedShipping } = presentation;
  const pricingMessage = !selectedItems.length ? 'Select products to calculate charges'
    : !hasAddress ? 'Calculated at checkout after adding a delivery address'
    : error || deliveryError ? 'Unavailable — review the message below'
    : loading ? 'Calculating…' : !quoteReady ? 'Review unavailable items' : '';
  return <div className="grid gap-3">
    <OrderPaymentSummary
      title="Order Summary" variant="cart"
      mrpSubtotal={mrpSubtotal} subtotal={subtotal}
      cartItemsContent={selectedItems.length > 0 ? <div className="pb-3">
        <div className="divide-y divide-[#E7D9B8]">
          {selectedItems.map(item => <CartItemCharges key={item.id} item={item}
            share={shares.get(String(item.id))} loading={loading} hasAddress={hasAddress}
            issue={getCartItemIssue(item) || (pricing.deliveryIssues || []).find(issue => String(issue.productId) === String(item.productId))?.reason}
          />)}
        </div>
        {mrpSubtotal > subtotal && <p className="mt-3 border-t border-[#E7D9B8] pt-2 text-xs leading-5 text-[#65718b]">MRP <span className="line-through">{formatMoney(mrpSubtotal, 'INR')}</span><span className="ml-2 font-medium text-[#008425]">Product savings {formatMoney(mrpSubtotal - subtotal, 'INR')}</span></p>}
      </div> : null}
      productDiscount={quoteReady ? Math.max(0, mrpSubtotal - subtotal) : productSavings}
      discount={quoteReady ? amounts.quoteDiscount : 0}
      shipping={quoteReady ? amounts.quoteShipping : 0}
      shippingMessage={pricingMessage}
      platformFeeMessage={!quoteReady ? pricingMessage : ''}
      showPlatformFee={quoteReady}
      customerPlatformFee={quoteReady ? amounts.customerPlatformFee : 0}
      customerPlatformFeeTax={quoteReady ? amounts.customerPlatformFeeTax : 0}
      taxPayable={quoteReady ? Number(quote.summary?.taxPayableAmount ?? quote.quote?.taxPayableAmount ?? 0) : 0}
      customerAmount={quoteReady ? amounts.quotedPayable : sellingSubtotal}
      totalSavings={totalSavings + (quoteReady ? amounts.quoteDiscount : 0)}
      itemCount={selectedItems.length} currency="INR" asNumber={Number}
      amountLabel={quoteReady ? 'Estimated total' : 'Items total'}
      buttonText={loading ? 'Checking delivery and charges…' : checkoutButtonText}
      disabled={disabled || loading || Boolean(error || deliveryError)} onCheckout={onCheckout}
    />
    <div className="rounded-lg border border-[#E7D9B8] bg-[#FAF7F0] p-3 sm:p-4">
      <div className="flex items-start gap-2.5">
        <MapPin size={17} className="mt-0.5 shrink-0 text-[#B58B29]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1B1D60]">{destination ? `Delivery estimate · ${destination}` : 'Delivery estimate'}</p>
          <p className="mt-1 text-xs leading-5 text-[#65718b]">Final charges and payment options are confirmed at checkout.</p>
        </div>
      </div>
      {unallocatedShipping > 0 && <p className="mt-2 border-t border-[#E7D9B8] pt-2 text-xs text-[#65718b]">Shared delivery charge: <span className="font-semibold text-[#1B1D60]">{formatMoney(unallocatedShipping, 'INR')}</span></p>}
    </div>
    {(error || deliveryError) && <div role="alert" className="rounded-lg border border-[#E4CA8E] bg-[#FFF9EB] p-3 sm:p-4">
      <div className="flex items-start gap-2.5">
        <CircleAlert size={17} className="mt-0.5 shrink-0 text-[#A7781D]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1B1D60]">{deliveryError ? 'Delivery needs your attention' : 'Unable to confirm charges'}</p>
          <p className="mt-1 break-words text-xs leading-5 text-[#65718b]">{error || deliveryError}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E7D9B8] pt-3">
        {hasAddress && <button type="button" onClick={() => onCheckout(true)} className="inline-flex items-center gap-1.5 rounded-md border border-[#CE9F2D] bg-white px-3 py-2 text-xs font-semibold text-[#1B1D60] hover:bg-[#FAF6ED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#CE9F2D]">Review delivery address<ArrowRight size={13} aria-hidden="true" /></button>}
        {error && <button type="button" onClick={pricing.retry} className="rounded-md px-3 py-2 text-xs font-semibold text-[#1B1D60] underline underline-offset-4">Retry price check</button>}
      </div>
    </div>}
  </div>;
}
