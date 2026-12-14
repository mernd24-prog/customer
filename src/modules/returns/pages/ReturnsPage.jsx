import { formatReturnDuration } from "../../../utils/returnDuration";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import Seo from "../../../components/ui/Seo";
import CustomDropdown from "../../../components/ui/CustomDropdown";
import ShowMoreText from "../../../utils/showMore";
import useReturnRequest from "../controllers/useReturnRequest";
import ConfirmModal from "../../../components/ui/overlay/ConfirmModal";
import OrderRequestItemCard from "../../orders/components/OrderRequestItemCard";
import OrderRefundBreakdown from "../../orders/components/OrderRefundBreakdown";
import { formatMoney } from "../../../utils/ecommerce";
import {
  RETURN_REASONS,
  getItemProductId,
  getItemTitle,
  getItemImage,
  getDisplayItemPrice,
  getItemId,
  getItemVariantSku,
  getItemReturnPolicy,
  getReturnForItem,
  getReturnedQuantityForItem,
  getCancelledQuantityForItem,
  getReturnableQuantityForItem,
  isItemDelivered,
  getItemQuantity,
  getPaymentMethod,
  getItemDiscountAmount,
} from "../../../utils/pages/returnUtils";
import {
  decodeRouteToken,
  getOpaqueReturnRequestPath,
} from "../../../utils/routeTokens";


import DynamicButton from "../../../components/ui/button/button.jsx";
import DynamicInput from "../../../components/ui/input/input";
function ReturnRequestPage({ orderId, navigate }) {
  const {
    loading,
    order,
    orderLoading,
    searchParams,
    selectedOrderItemId,
    returnsChecked,
    orderItems,
    existingReturns,
    selectedItem,
    resolutionOptions,
    register,
    handleSubmit,
    watch,
    errors,
    estimatedRefund,
    selectedReturnableQuantity,
    selectedReturnedQuantity,
    selectedOrderedQuantity,
    quantityExceedsRemaining,
    handleItemSelect,
    submit,
    setValue,
  } = useReturnRequest(orderId);
  const requestedOrderItemId = searchParams.get("orderItemId");
  const returnItems = requestedOrderItemId
    ? orderItems.filter(
        (item) => String(getItemId(item)) === String(requestedOrderItemId),
      )
    : [];
  const selectedResolution = watch("resolution");
  const selectedReturnPolicy = selectedItem
    ? getItemReturnPolicy(selectedItem)
    : null;
  const returnEligibilitySubtitle = selectedItem
    ? `${selectedReturnPolicy?.days ? `Eligible within ${formatReturnDuration(selectedReturnPolicy.days)}` : "Eligible within the return window"}${selectedReturnPolicy?.inspectionRequired ? " · Quality inspection required at pickup." : "."}`
    : "Select an eligible item to start a return.";
  const paymentMethodLabel = estimatedRefund.cod
    ? "COD refund process"
    : getPaymentMethod(order) === "razorpay"
      ? "Razorpay"
      : "original payment method";
  const returningQuantity = Math.max(1, Number(watch("quantity") || 1));
  const maxReturnQuantity = selectedReturnableQuantity || selectedItem?.quantity || 99;
  const orderedItemValue = Math.max(
    0,
    getDisplayItemPrice(selectedItem || {}) - getItemDiscountAmount(selectedItem || {}),
  );
  const unitPaid = selectedOrderedQuantity > 0
    ? orderedItemValue / selectedOrderedQuantity
    : 0;
  const remainingQuantity = Math.max(
    0,
    selectedOrderedQuantity - returningQuantity - selectedReturnedQuantity -
      getCancelledQuantityForItem(selectedItem || {}),
  );
  const returnBreakdownRows = [
    ...estimatedRefund.rows.map((row) => {
      const isItem = row.label === "Product amount paid by you";
      const isDeduction = row.tone === "deduction";
      const refunded = row.tone === "credit";
      return {
        label: isItem
          ? `${returningQuantity} × Item price`
          : isDeduction
            ? row.label
          : row.label.startsWith("Shipping")
            ? "Shipping"
            : `Platform fee (${returningQuantity} units)`,
        value: row.value,
        status: isDeduction ? "Deducted" : refunded ? "Refunded" : row.tone === "pending" ? "Pending review" : "Not refunded",
        tone: refunded ? "credit" : row.tone === "pending" ? "pending" : "danger",
        sign: isDeduction ? "− " : "",
      };
    }),
    ...(remainingQuantity > 0
      ? [{
          label: `Remaining ${remainingQuantity} units`,
          value: unitPaid * remainingQuantity,
          status: "Kept",
          tone: "neutral",
        }]
      : []),
  ];

  return (
    <>
      <Seo title="Request Return | Sam Global" />
      <ConfirmModal
        open
        title="Request a return"
        icon={RotateCcw}
        iconBgClassName="bg-[#FFF8E7]"
        iconClassName="text-[#CE9F2D]"
        description={(
          <>
            <p>{returnEligibilitySubtitle}</p>
            <p className="mt-1 text-[11px] sm:text-xs">
              Please review our{" "}
              <Link to="/refund-policy" className="font-bold text-[#CE9F2D] hover:underline">
                Return & Refund Policy
              </Link>{" "}before submitting.
            </p>
          </>
        )}
        confirmLabel="Submit return request"
        confirmLoadingLabel="Submitting return request…"
        confirmDisabled={!selectedItem || !returnsChecked || quantityExceedsRemaining || selectedReturnableQuantity <= 0}
        loading={loading}
        cancelLabel="Keep item"
        onCancel={() => navigate("/orders")}
        onConfirm={() => handleSubmit(submit)()}
        maxWidth="max-w-2xl"
        dense
      >

          {orderLoading && !order ? (
            <div className="flex flex-col items-center justify-center py-12 text-sm font-semibold text-[#5E6472]">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#CE9F2D] border-t-transparent mb-3" />
              Loading Order Details…
            </div>
          ) : !requestedOrderItemId ? (
            <div className="rounded-lg border border-dashed border-[#E7D9B8] bg-[#FFFCF6] p-8 text-center text-sm font-semibold text-[#5E6472]">
              Open a specific item from My Orders to request its return.
            </div>
          ) : !returnItems.length ? (
            <div className="rounded-lg border border-dashed border-[#E7D9B8] bg-[#FFFCF6] p-8 text-center text-sm font-semibold text-[#5E6472]">
              This item could not be found in the order.
            </div>
          ) : (
            <form
              className="grid min-w-0 gap-4 sm:gap-5"
              onSubmit={(event) => {
                event.preventDefault();
                handleSubmit(submit)();
              }}
              noValidate
            >
              {/* Hidden productId & orderItemId fields */}
              <DynamicInput unwrapped variant="uiHidden" type="hidden" registration={register("productId")} />
              <DynamicInput unwrapped variant="uiHidden" type="hidden" registration={register("orderItemId")} />

              {/* Item selector */}
              <div className="grid min-w-0 gap-2">
                <span className="text-sm font-bold text-[#1B1D60]">
                  Item to Return
                </span>
                <div className="grid min-w-0 gap-2.5 sm:gap-3">
                  {returnItems.map((item) => {
                    const pid = getItemProductId(item);
                    const title = getItemTitle(item);
                    const img = getItemImage(item);
                    const price = getDisplayItemPrice(item);
                    const lineKey =
                      getItemId(item) || `${pid}:${getItemVariantSku(item)}`;
                    const isSelected =
                      String(selectedOrderItemId) === String(lineKey);
                    const policy = getItemReturnPolicy(item);
                    const existingReturn = getReturnForItem(
                      existingReturns,
                      item,
                    );
                    const returnedQuantity = getReturnedQuantityForItem(
                      existingReturns,
                      item,
                    );
                    const cancelledQuantity = getCancelledQuantityForItem(item);
                    const returnableQuantity = getReturnableQuantityForItem(
                      existingReturns,
                      item,
                    );
                    const delivered = isItemDelivered(order, item);
                    const expired =
                      policy.eligibleUntil &&
                      new Date(policy.eligibleUntil).getTime() < Date.now();
                    const disabled =
                      !returnsChecked ||
                      !delivered ||
                      !policy.returnable ||
                      Boolean(expired) ||
                      returnableQuantity <= 0;
                    const availabilityMessage = !returnsChecked
                      ? "Checking existing return requests…"
                      : cancelledQuantity >= getItemQuantity(item)
                        ? "Cancelled items cannot be returned"
                        : returnableQuantity <= 0 && existingReturn
                          ? `All units already ${String(existingReturn.status || "requested").replace(/_/g, " ")}`
                          : !delivered
                            ? "Return available after this item is delivered"
                            : expired
                              ? "Return window has closed"
                              : policy.returnable
                                ? `Returnable${policy.days ? ` for ${formatReturnDuration(policy.days)}` : ""}${policy.inspectionRequired ? " · QC required" : ""}`
                                : "This item is not returnable";
                    return (
                      <DynamicButton
                        key={lineKey || title}
                        as={requestedOrderItemId ? "div" : "button"}
                        onClick={requestedOrderItemId ? undefined : () => handleItemSelect(item)}
                        disabled={requestedOrderItemId ? undefined : disabled}
                        className={`w-full min-w-0 rounded-lg border p-0 text-left transition-all duration-200 ${
                          requestedOrderItemId
                            ? "border-transparent bg-transparent"
                            : isSelected
                              ? "border-1 border-[#CE9F2D] "
                              : disabled
                                ? "cursor-not-allowed border-[#E5E5E5] bg-gray-50 opacity-60"
                                : "border-[#E7D9B8] hover:border-[#CE9F2D]/60"
                        }`}
                      >
                        <OrderRequestItemCard
                          image={img}
                          title={(
                            <ShowMoreText
                              text={title}
                              mode="lines"
                              limit={1}
                              moreLabel="more"
                              lessLabel="less"
                              textClassName="inline"
                              buttonClassName="ml-1 text-xs font-semibold text-[#CE9F2D]"
                            />
                          )}
                          price={price}
                          quantity={getItemQuantity(item)}
                          className="min-h-[76px] sm:min-h-[88px]"
                          control={requestedOrderItemId ? null : (
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${isSelected ? "border-[#CE9F2D] bg-[#CE9F2D]" : "border-[#D6B45B] bg-white"}`}>
                              {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                            </span>
                          )}
                          meta={(
                            <>
                              <p className="mt-1 break-words text-[10px] leading-relaxed text-[#5E6472] sm:text-xs">
                                Ordered: {getItemQuantity(item)}
                                {cancelledQuantity > 0 ? ` · Cancelled: ${cancelledQuantity}` : ""}
                                {returnedQuantity > 0 ? ` · Already in return/refund queue: ${returnedQuantity}` : ""}
                                {returnsChecked ? ` · Returnable now: ${returnableQuantity}` : " · Checking return history…"}
                              </p>
                              <p className={`mt-1 break-words text-[10px] leading-snug font-semibold sm:text-xs ${!disabled ? "text-[#10B981]" : "text-rose-600"}`}>
                                {availabilityMessage}
                              </p>
                            </>
                          )}
                        />
                      </DynamicButton>
                    );
                  })}
                </div>
                {errors.productId && (
                  <span className="text-xs font-medium text-rose-600">
                    {errors.productId.message}
                  </span>
                )}
              </div>

              {selectedItem && (
                <>
                  <div className="order-2 grid gap-1.5">
                    <span className="text-xs font-bold text-[#1B1D60]">
                      Preferred resolution <span className="text-red-500">*</span>
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Preferred resolution">
                      {resolutionOptions.map((option) => {
                        const isRefund = option.value === "refund";
                        const isSelected = selectedResolution === option.value;
                        const resolutionDescription = isRefund
                          ? `${formatMoney(estimatedRefund.total, order?.currency || "INR")} to ${paymentMethodLabel}`
                          : "Same item replacement";
                        return (
                          <DynamicButton
                            key={option.value}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setValue("resolution", option.value, { shouldValidate: true })}
                            className={`flex min-w-0 items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${isSelected ? "border-[#CE9F2D] bg-[#FFF9EC]" : "border-[#E7D9B8] bg-white hover:border-[#CE9F2D]"}`}
                          >
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-[#1B1D60]">
                                {isRefund ? "Refund" : "Replacement"}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-snug text-[#5E6472] sm:text-[11px]">
                                {resolutionDescription}
                              </span>
                            </span>
                            <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${isSelected ? "border-[#CE9F2D]" : "border-[#9A9BAB]"}`}>
                              {isSelected && <span className="h-2 w-2 rounded-full bg-[#CE9F2D]" />}
                            </span>
                          </DynamicButton>
                        );
                      })}
                    </div>
                    {errors.resolution && <span className="text-xs font-medium text-rose-600">{errors.resolution.message}</span>}
                  </div>

                  {/* Quantity Input */}
                  <div className="order-1 grid min-w-0 gap-1.5">
                    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-[#E7D9B8] bg-[#FFFBF3] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <label className="block text-xs font-bold text-[#1B1D60]">
                        Quantity to return <span className="text-red-500">*</span>
                      </label>
                      <p className="text-[11px] text-[#5E6472]">
                        Returning {returningQuantity} of {selectedOrderedQuantity} units
                        {remainingQuantity > 0 ? ` (${remainingQuantity} kept)` : ""}
                      </p>
                    </div>
                    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 sm:w-auto sm:flex-nowrap sm:justify-start">
                      <div className="flex h-10 w-24 shrink-0 items-center justify-between rounded-lg border border-[#E7D9B8] bg-white px-1.5">
                        <DynamicButton
                          type="button"
                          aria-label="Decrease return quantity"
                          disabled={returningQuantity <= 1}
                          onClick={() => setValue("quantity", Math.max(1, returningQuantity - 1), { shouldValidate: true })}
                          className="flex size-7 items-center justify-center rounded text-[#1B1D60] disabled:opacity-40"
                        >
                          <Minus size={16} />
                        </DynamicButton>
                        <span className="min-w-5 text-center text-sm font-bold text-[#1B1D60]">
                          {returningQuantity}
                        </span>
                        <DynamicButton
                          type="button"
                          aria-label="Increase return quantity"
                          disabled={returningQuantity >= maxReturnQuantity}
                          onClick={() => setValue("quantity", Math.min(maxReturnQuantity, returningQuantity + 1), { shouldValidate: true })}
                          className="flex size-7 items-center justify-center rounded text-[#1B1D60] disabled:opacity-40"
                        >
                          <Plus size={16} />
                        </DynamicButton>
                      </div>
                      <DynamicButton
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!selectedReturnableQuantity}
                        onClick={() => setValue("quantity", selectedReturnableQuantity, { shouldValidate: true })}
                        className="h-10 max-w-full shrink rounded-lg border border-[#CE9F2D] px-2 text-[10px] font-semibold text-[#1B1D60] sm:shrink-0"
                      >
                        Return all ({selectedReturnableQuantity})
                      </DynamicButton>
                    </div>
                    </div>
                    <DynamicInput
                      unwrapped
                      variant="uiHidden"
                      id="quantity"
                      type="hidden"
                      registration={register("quantity", { valueAsNumber: true })}
                    />
                    {selectedReturnedQuantity > 0 && (
                      <div className="rounded-lg border border-[#E7D9B8] bg-[#FFF8E7] px-3.5 py-2.5 text-xs font-semibold text-[#855B14]">
                        {selectedReturnedQuantity} of {selectedOrderedQuantity}{" "}
                        unit{selectedOrderedQuantity === 1 ? "" : "s"} already
                        in return/refund queue. You can return only{" "}
                        {selectedReturnableQuantity} more unit
                        {selectedReturnableQuantity === 1 ? "" : "s"} now.
                      </div>
                    )}
                    {quantityExceedsRemaining && (
                      <span className="text-xs font-bold text-rose-600">
                        Quantity cannot be more than the remaining returnable
                        quantity: {selectedReturnableQuantity}.
                      </span>
                    )}
                    {errors.quantity && (
                      <span className="text-xs font-medium text-rose-600">
                        {errors.quantity.message}
                      </span>
                    )}
                  </div>

                  {/* Reason for Return CustomDropdown */}
                  <CustomDropdown
                    className="order-3"
                    label="Reason for Return"
                    required
                    options={RETURN_REASONS}
                    value={watch("reason")}
                    onChange={(val) =>
                      setValue("reason", val, { shouldValidate: true })
                    }
                    placeholder="Select Reason for Return"
                    error={errors.reason}
                  />

                  {/* Re-themed Estimated Refund Card */}
                  {watch("resolution") === "refund" && (estimatedRefund.total > 0 || estimatedRefund.paidTotal > 0) && (
                    <OrderRefundBreakdown
                      className="order-4"
                      title="You’ll get back"
                      amount={estimatedRefund.total}
                      currency={order?.currency || "INR"}
                      paidAmount={estimatedRefund.paidTotal}
                      paidLabel="Paid"
                      paidSuffix={` for ${returningQuantity} ${returningQuantity === 1 ? "unit" : "units"}`}
                      details={returnBreakdownRows}
                    />
                  )}
                </>
              )}
            </form>
          )}
      </ConfirmModal>
    </>
  );
}

export default function ReturnsPage({ request = false }) {
  const { orderId, orderToken } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const tokenPayload = decodeRouteToken(orderToken, "order");
  const resolvedOrderId = tokenPayload?.id || orderId;

  useEffect(() => {
    if (!request || !orderId || !resolvedOrderId) return;
    navigate(getOpaqueReturnRequestPath(resolvedOrderId, location.search), {
      replace: true,
    });
  }, [location.search, navigate, orderId, request, resolvedOrderId]);

  if (request) return <ReturnRequestPage orderId={resolvedOrderId} navigate={navigate} />;
}
