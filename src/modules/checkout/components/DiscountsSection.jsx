import FormField from "../../../components/ui/FormField";
import { formatMoney } from "../../../utils/ecommerce";
import DetailSectionCard from "../../../components/ui/layout/DetailSectionCard";
import { Wallet } from "lucide-react";
import { DynamicInput } from "../../../components/ui/input";

export default function DiscountsSection({
  register,
  errors,
  walletBalance,
  setValue,
  watchedWalletAmount,
  watchedCouponCode,
  quoteLoading,
  isCouponDebouncing,
}) {
  const isWalletApplied = Number(watchedWalletAmount) > 0;
  const isCouponLoading =
    isCouponDebouncing ||
    (Boolean(watchedCouponCode?.trim()) && quoteLoading);

  const handleWalletToggle = (e) => {
    if (e.target.checked) {
      setValue("walletAmount", walletBalance || 0, { shouldValidate: true });
    } else {
      setValue("walletAmount", 0, { shouldValidate: true });
    }
  };

  return (
    <DetailSectionCard
      title="Discounts"
      headerClassName="!min-h-[36px] !px-3 !py-1.5 sm:!min-h-[50px] sm:!px-5 sm:!py-3"
    >
      <div className="p-4 sm:p-5">
        <div className="min-w-0 w-full md:w-1/2">
          <FormField
            id="couponCode"
            label="Coupon Code"
            placeholder="Enter your code"
            fieldClassName="block min-w-0 w-full"
            className="w-full"
            registration={register("couponCode")}
            error={errors.couponCode}
            maxLength={30}
            loading={isCouponLoading}
            reserveErrorSpace={false}
            aria-describedby="checkout-coupon-hint"
          />
          <p id="checkout-coupon-hint" className="mt-2 text-xs leading-5 text-[var(--customer-muted)]" role="status" aria-live="polite">
            {isCouponLoading ? "Checking your code…" : "Valid codes are applied automatically to your order."}
          </p>
        </div>

        {/* <div className="flex-1">
          <div className="grid gap-1 text-sm lg:gap-1.5 lg:text-base font-medium text-[var(--customer-ink)]">
            <span>Pay from Wallet</span>
            <label
              className={`min-h-[38px] w-full rounded-md border border-[var(--customer-border-strong)] bg-white relative flex items-center justify-between transition-all cursor-pointer px-2.5 sm:min-h-[42px] sm:px-3 ${
                isWalletApplied
                  ? "!border-[#CE9F2D] !bg-[#CE9F2D]/5"
                  : "hover:border-[#CE9F2D]/50 hover:bg-gray-50"
              } ${!walletBalance ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <div className="flex items-center gap-2.5">
                <Wallet
                  className={`h-[18px] w-[18px] ${isWalletApplied ? "text-[#CE9F2D]" : "text-gray-500"}`}
                />
                <span
                  className={`text-[15px] font-normal ${isWalletApplied ? "text-[#CE9F2D]" : "text-gray-900"}`}
                >
                  Available: {formatMoney(walletBalance, "INR")}
                </span>
              </div>
              <DynamicInput
                unwrapped
                variant="uiCheckbox"
                type="checkbox"
                inputClassName="h-[18px] w-[18px] rounded border-gray-300 text-[#CE9F2D] focus:ring-[#CE9F2D] cursor-pointer"
                checked={isWalletApplied}
                onChange={handleWalletToggle}
                disabled={!walletBalance}
              />
            </label>
            <span className="min-h-3 text-xs font-normal text-red-600 sm:min-h-4">
              {errors.walletAmount?.message}
            </span>
          </div>
          <DynamicInput
            unwrapped
            variant="uiHidden"
            type="hidden"
            registration={register("walletAmount")}
          />
        </div> */}
      </div>
    </DetailSectionCard>
  );
}
