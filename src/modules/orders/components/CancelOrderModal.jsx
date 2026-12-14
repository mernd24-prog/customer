import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import ConfirmModal from "../../../components/ui/overlay/ConfirmModal";
import CustomDropdown from "../../../components/ui/CustomDropdown";
import { DynamicInput } from "../../../components/ui/input";

import {
  getItemImage,
  getProductTitle,
  getOrderItemColor,
  getOrderItemId,
  getItemLineTotal,
  getPaymentMethod,
} from "../../../utils/pages/orderUtils";
import { Ban } from "lucide-react";
import { calculateEstimatedRefundBreakup } from "../../../utils/pages/returnUtils";
import OrderRequestItemCard from "./OrderRequestItemCard";
import OrderRefundBreakdown from "./OrderRefundBreakdown";

export default function CancelOrderModal({
  open,
  state,
  order,
  orderId,
  selectedOrderItem,
  items,
  cancellations,
  cancelItems,
  setCancelItems,
  cancelReason,
  setCancelReason,
  cancelReasonError,
  setCancelReasonError,
  cancelReasonCode,
  setCancelReasonCode,
  setCancelModalOpen,
  handleCancelOrder,
  currency,
}) {
  const visibleItems = selectedOrderItem ? [selectedOrderItem] : items;

  const hasSelectedQuantity = Object.values(cancelItems).some(
    (quantity) => Number(quantity) > 0,
  );
  const getPendingCancellationQuantity = (itemId) =>
    cancellations
      .filter((request) =>
        !["completed", "failed", "rejected"].includes(
          String(request.status || "").toLowerCase(),
        ),
      )
      .flatMap((request) => request.items || [])
      .filter((entry) =>
        String(entry.orderItemId || entry.order_item_id || "") === String(itemId),
      )
      .reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
  const fullCancellation =
    items.length > 0 &&
    items.every((item) => {
      const itemId = String(getOrderItemId(item));
      const selectedQuantity = Number(cancelItems[itemId] || 0);
      const cancelledQuantity = Number(
        item.cancelled_quantity || item.cancelledQuantity || 0,
      );
      const pendingQuantity = getPendingCancellationQuantity(itemId);
      return selectedQuantity >= Math.max(
        0,
        Number(item.quantity || 0) - cancelledQuantity - pendingQuantity,
      );
    });
  let estimatedRefund = 0;
  let estimatedPaid = 0;
  const estimateDetails = new Map();
  visibleItems.forEach((item) => {
    const itemId = String(getOrderItemId(item));
    const quantity = Number(cancelItems[itemId] || 0);
    if (quantity <= 0) return;
    const estimate = calculateEstimatedRefundBreakup(order, item, quantity, {
      action: "cancellation",
      fullCancellation,
    });
    estimatedRefund += estimate.total;
    estimatedPaid += estimate.paidTotal;
    estimate.rows.forEach((row) => {
      const key = row.label;
      const current = estimateDetails.get(key) || { ...row, value: 0 };
      current.value += Number(row.value || 0);
      estimateDetails.set(key, current);
    });
  });
  const paymentRecords =
    Array.isArray(order?.relations?.payments) && order.relations.payments.length
      ? order.relations.payments
      : order?.payments;
  const hasPaymentRecords = Array.isArray(paymentRecords) && paymentRecords.length > 0;
  const paymentWasCollected = hasPaymentRecords && paymentRecords.some((payment) =>
    ["captured", "paid", "succeeded", "completed", "settled"].includes(
      String(payment.status || "").toLowerCase(),
    ),
  );
  const paymentNotCollected =
    (getPaymentMethod(order) === "cod" && !paymentWasCollected) ||
    (hasPaymentRecords && !paymentWasCollected);
  const amountDueOnDelivery = estimatedPaid;
  if (paymentNotCollected) {
    estimatedRefund = 0;
    estimatedPaid = 0;
    estimateDetails.clear();
  }
  const isUnpaidCod = paymentNotCollected && getPaymentMethod(order) === "cod";
  const refundDetails = isUnpaidCod
    ? [
        { label: "Payment method", valueText: "Cash on Delivery", tone: "neutral" },
        { label: "Due on delivery", value: amountDueOnDelivery, status: "Cancelled", tone: "credit" },
      ]
    : [...estimateDetails.values()].map((row) => {
        const isItem = row.label === "Product amount paid by you";
        const refunded = row.tone === "credit";
        return {
          label: isItem
            ? "Item price"
            : row.label.startsWith("Shipping")
              ? "Shipping"
              : "Platform fee + GST",
          value: row.value,
          status: refunded ? "Refunded" : row.tone === "pending" ? "Pending review" : "Not refunded",
          tone: refunded ? "credit" : row.tone === "pending" ? "pending" : "danger",
        };
      });
  return (
    <ConfirmModal
      open={open}
      title={selectedOrderItem ? "Cancel item?" : "Cancel order?"}
      icon={Ban}
      iconBgClassName="bg-red-50"
      iconClassName="text-red-600"
      iconSize={22}
      description={
        <span>
          {selectedOrderItem
            ? "You can cancel this item before it is shipped."
            : "You can cancel items before they are shipped."}
            <span className="mt-1 block text-xs">
              Read our{" "}
            <Link
              to="/refund-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#CE9F2D] transition-colors hover:text-[#A96F14] hover:underline"
            >
              Cancellation Policy
            </Link>
            </span>
        </span>
      }
      confirmLabel={
        state.loading ? "Submitting..." : "Submit cancellation request"
      }
      confirmLoadingLabel="Submitting cancellation request…"
      loading={state.loading}
      confirmDisabled={state.loading || !hasSelectedQuantity}
      cancelLabel={selectedOrderItem ? "Keep item" : "Keep order"}
      onCancel={() => {
        if (!state.loading) setCancelModalOpen(false);
      }}
      onConfirm={handleCancelOrder}
      maxWidth="max-w-xl"
      dense
    >
      <div className="grid min-h-0 gap-3 sm:gap-4">
        {/* Scrollable content keeps the modal actions accessible. */}
        <div className="grid min-h-0 max-h-[28dvh] gap-2.5 overflow-y-auto overscroll-contain pr-1 sm:max-h-[34dvh] sm:gap-3">
          <div className="grid gap-1.5 rounded-lg border border-[#E7D9B8] bg-[#FFFDF9] p-2 sm:gap-2 sm:p-3">
            {visibleItems.map((item) => {
              const itemId = String(getOrderItemId(item));

              const pendingQuantity = getPendingCancellationQuantity(itemId);

              const remaining = item.requestLock ? 0 : Math.max(
                Number(item.quantity || 0) -
                  Number(
                    item.cancelled_quantity || item.cancelledQuantity || 0,
                  ) -
                  pendingQuantity,
                0,
              );

              const selected = Object.prototype.hasOwnProperty.call(
                cancelItems,
                itemId,
              );

              const imgSrc = getItemImage(item);
              const color = getOrderItemColor(item);
              const price = getItemLineTotal(item);
              const sellerName =
                item.sellerName ||
                item.seller_name ||
                item.seller?.businessName ||
                item.seller?.displayName ||
                "";

              const control = !selectedOrderItem ? (
                <DynamicInput
                  unwrapped
                  variant="uiCheckbox"
                  type="checkbox"
                  checked={selected}
                  disabled={remaining <= 0 || state.loading}
                  aria-label={`Select ${getProductTitle(item)} for cancellation`}
                  inputClassName="h-4 w-4 shrink-0 accent-[#CE9F2D]"
                  onChange={(event) =>
                    setCancelItems((current) => {
                      const next = { ...current };
                      if (event.target.checked) next[itemId] = remaining;
                      else delete next[itemId];
                      return next;
                    })
                  }
                />
              ) : null;
              return (
                <OrderRequestItemCard
                  key={itemId}
                  image={imgSrc}
                  title={getProductTitle(item)}
                  price={price}
                  currency={currency}
                  quantity={Number(cancelItems[itemId] || 0)}
                  control={control}
                  meta={(
                    <>
                      {item.requestLock?.message && <p className="text-[11px] text-amber-800">{item.requestLock.message}</p>}
                      {/* {color && color !== "N/A" && <p className="text-[11px] leading-4 text-[#5F6078]">Color: {color}</p>} */}
                      {sellerName && <p className="text-[11px] leading-4 text-[#5F6078]">Sold by {sellerName}</p>}
                      {remaining <= 0 && <p className="text-[11px] text-gray-500">No cancellable quantity remaining</p>}
                    </>
                  )}
                />
              );
            })}
          </div>

          {!selectedOrderItem && !hasSelectedQuantity && (
            <p className="text-xs font-semibold text-red-600">
              Select at least one product.
            </p>
          )}
        </div>

        <div className="grid min-w-0 gap-1.5">
          <label
            htmlFor="cancel-reason"
            className="text-sm font-bold text-[#1B1D60]"
          >
            Reason for cancellation <span className="text-red-500">*</span>
          </label>

          <CustomDropdown
            portal
            options={[
              { value: "changed_mind", label: "Changed my mind" },
              { value: "ordered_by_mistake", label: "Ordered by mistake" },
              { value: "address_issue", label: "Address issue" },
              { value: "payment_issue", label: "Payment issue" },
              { value: "delivery_delay", label: "Delivery delay" },
              { value: "other", label: "Other" },
            ]}
            value={cancelReasonCode}
            onChange={(value) => {
              setCancelReasonCode(value);
              if (cancelReasonError) setCancelReasonError(false);
            }}
            placeholder="Select reason"
            buttonClassName="h-10 rounded-lg border-[#e4ca8e] text-xs font-medium text-[#1B1D60] sm:h-11 sm:text-sm"
          />
        </div>
          <div className="grid min-w-0 gap-1.5">
          <label
            htmlFor="cancel-additional-details"
            className="text-sm font-bold text-[#1B1D60]"
          >
            Additional details <span className="font-medium text-[#6F7480]">(Optional)</span>
          </label>

          <DynamicInput
            as="textarea"
            unwrapped
            variant="uiCancelTextarea"
            id="cancel-additional-details"
            inputClassName={
              cancelReasonError ? "border-red-600" : "border-[#DCDDE5]"
            }
            value={cancelReason}
            onChange={(event) => {
              setCancelReason(event.target.value);
              if (cancelReasonError) setCancelReasonError(false);
            }}
            maxLength={500}
            rows={2}
            placeholder="Share any extra context for our team..."
          />

          {cancelReasonError && (
            <p className="text-xs font-semibold text-red-600">
              Please check your cancellation details.
            </p>
          )}
        </div>
        {hasSelectedQuantity && (
          <OrderRefundBreakdown
            title="You’ll get back"
            amount={estimatedRefund}
            currency={currency}
            amountClassName="text-[#16803C]"
            paidAmount={estimatedPaid}
            paidLabel={isUnpaidCod ? "Paid so far" : "Paid"}
            details={refundDetails}
            note={paymentNotCollected
              ? isUnpaidCod
                ? "You haven’t paid yet, so no refund is needed."
                : "No payment was collected, so no refund is due."
              : "Final refund amount is confirmed after review."}
          />
        )}
      </div>
    </ConfirmModal>
  );
}
