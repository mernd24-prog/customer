import DetailSectionCard from "../../../components/ui/layout/DetailSectionCard";

export default function DiscountsSection({
  couponCodeInput,
  couponError,
  appliedCouponCode,
  onCouponCodeChange,
  onApplyCoupon,
  isCouponApplying,
  quoteLoading,
}) {
  const couponRequestLoading =
    isCouponApplying || (Boolean(appliedCouponCode) && quoteLoading);

  return (
    <DetailSectionCard
      title="Discounts"
      headerClassName="!min-h-[36px] !px-3 !py-1.5 sm:!min-h-[50px] sm:!px-5 sm:!py-3"
    >
      <div className="p-4 sm:p-5">
        <div className="grid min-w-0 w-full gap-1.5 text-sm font-medium text-[var(--customer-ink)] md:w-1/2">
          <label htmlFor="couponCode">Coupon Code</label>
          <div className="flex min-w-0 w-full">
            <input
              id="couponCode"
              type="text"
              value={couponCodeInput}
              onChange={(event) => onCouponCodeChange(event.target.value)}
              placeholder="Enter your code"
              maxLength={30}
              autoComplete="off"
              aria-invalid={Boolean(couponError)}
              aria-describedby="checkout-coupon-hint checkout-coupon-error"
              className={`customer-input !min-h-[46px] !rounded-r-none !border-r-0 ${couponError ? "!border-red-500 focus:!border-red-500" : ""}`}
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              disabled={isCouponApplying || quoteLoading}
              className="min-h-[46px] shrink-0 rounded-r-md border border-[#CE9F2D] bg-[#CE9F2D] px-4 text-sm font-semibold text-[#171A3A] transition-colors hover:bg-[#B88D26] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1D60] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {couponRequestLoading
                ? "Applying…"
                : appliedCouponCode && !couponCodeInput.trim()
                  ? "Remove"
                  : "Apply"}
            </button>
          </div>
          {couponError ? (
            <p id="checkout-coupon-error" className="text-xs leading-4 font-normal text-red-600" role="alert">
              {couponError}
            </p>
          ) : null}
          <p id="checkout-coupon-hint" className="text-xs leading-5 font-normal text-[var(--customer-muted)]" role="status" aria-live="polite">
            {couponRequestLoading
              ? "Checking your code…"
              : couponError
                ? "Check the code and try again."
                : appliedCouponCode
                  ? `Coupon ${appliedCouponCode} applied to your order.`
                  : "Enter a code and select Apply to check it."}
          </p>
        </div>
      </div>
    </DetailSectionCard>
  );
}
