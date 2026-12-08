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
} from "../../../utils/pages/orderUtils";
import { Ban } from "lucide-react";
import { formatMoney } from "../../../utils/ecommerce";

export default function CancelOrderModal({
  open,
  state,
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
  const selectedItems = selectedOrderItem ? [selectedOrderItem] : items;

  const hasSelectedQuantity = Object.values(cancelItems).some(
    (quantity) => Number(quantity) > 0,
  );

  return (
    <ConfirmModal
      open={open}
      title="Cancel order?"
      icon={Ban}
      iconBgClassName="bg-red-50"
      iconClassName="text-red-600"
      iconSize={22}
      description={
        <span>
          {selectedOrderItem
            ? "You can cancel this item before it is shipped. No cancellation is processed before approval."
            : "You can cancel items before they are shipped. No cancellation is processed before approval."}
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
    >
      <div className="grid min-h-0 gap-4">
        {/* Scrollable content keeps the modal actions accessible. */}
        <div className="grid min-h-0 max-h-[45dvh] gap-3 overflow-y-auto overscroll-contain pr-1 sm:max-h-[34dvh]">
          <div className="grid gap-2 rounded-lg border border-[#E7D9B8] bg-[#FFFDF9] p-2.5 sm:p-3">
            {selectedItems.map((item) => {
              const itemId = String(getOrderItemId(item));

              const pendingQuantity = cancellations
                .filter(
                  (request) =>
                    !["completed", "failed", "rejected"].includes(
                      String(request.status || "").toLowerCase(),
                    ),
                )
                .flatMap((request) => request.items || [])
                .filter(
                  (entry) =>
                    String(entry.orderItemId || entry.order_item_id || "") ===
                    itemId,
                )
                .reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);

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

              return (
                <div
                  key={itemId}
                  className="  flex min-w-0 items-center gap-2 rounded-lg bg-white p-1 sm:gap-2.5"
                >
                  {item.requestLock && <p className="text-xs text-amber-800">{item.requestLock.message}</p>}
                  {!selectedOrderItem && (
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

                          if (event.target.checked) {
                            next[itemId] = remaining;
                          } else {
                            delete next[itemId];
                          }

                          return next;
                        })
                      }
                    />
                  )}

                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={getProductTitle(item)}
                      className="h-10 w-10 shrink-0 rounded-lg object-cover sm:h-12 sm:w-12"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 break-words text-xs font-bold leading-4 text-[#1B1D60] sm:text-sm sm:leading-5">
                      {getProductTitle(item)}
                    </p>

                    {color && color !== "N/A" && (
                      <p className="truncate text-[11px] leading-4 text-[#5F6078] sm:text-xs">
                        Color: {color}
                      </p>
                    )}

                    {price > 0 && (
                      <p className="mt-0.5 text-xs font-bold leading-4 text-[#1B1D60] sm:text-sm">
                        {formatMoney(price, currency)}
                      </p>
                    )}

                    {remaining <= 0 && (
                      <p className="mt-0.5 text-xs text-gray-500">
                        No cancellable quantity remaining
                      </p>
                    )}
                  </div>
                </div>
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
            Reason for cancellation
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
            buttonClassName="h-11 rounded-lg border-[#e4ca8e] text-sm font-medium text-[#1B1D60]"
          />
        </div>

        <div className="grid min-w-0 gap-1.5">
          <label
            htmlFor="cancel-additional-details"
            className="text-sm font-bold text-[#1B1D60]"
          >
            Additional details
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
            rows={3}
            placeholder="Tell us why you are cancelling *"
          />

          {(cancelReasonError ||
            (cancelReason.trim().length > 0 &&
              cancelReason.trim().length < 10)) && (
            <p className="text-xs font-semibold text-red-600">
              Please enter at least 10 characters.
            </p>
          )}
        </div>
      </div>
    </ConfirmModal>
  );
}
