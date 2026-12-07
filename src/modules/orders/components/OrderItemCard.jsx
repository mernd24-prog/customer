import { isReplacementOrder } from "../utils/replacementPresentation";
import { returnVisitSchedule, returnedItemRefundAmount } from "../utils/orderRequestDetails";
import { cancellationRequesterLabel } from "../../../utils/cancellationRequester";
import { Link } from "react-router-dom";
import { Package, ExternalLink } from "lucide-react";
import {
  getOrderItemProductPath,
  formatDate,
  getReviewProductId,
  reviewKeyForItem,
} from "../utils/orderItems";
import { DynamicButton } from "../../../components/ui/button";
import { OrderItemReviewAction } from "./OrderItemReview";
import { getCustomerItemLineTotal } from "../../../utils/orderHelpers";

const formatDeliveryDateTime = (value) => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};

export function OrderItemCard({
  item,
  order,
  currency,
  getItemImage,
  getProductTitle,
  getItemProductPath,
  getOrderItemColor,
  formatMoney,
  cancelledQuantity: cancelledQuantityProp,
  returnedQuantity: returnedQuantityProp = 0,
  delivered = false,
  effectiveStatus = "",
  compact = false,
  expectedDeliveryAt,
  orderId,
  reviewByItem = {},
  checkedReviewKeys = {},
  onReviewClick,
  shipment = {},
  isCancelled = false,
  isReturned = false,
  cancellationDetails,
  returnDetails,
}) {
  const replacementOrder = isReplacementOrder(order);
  const productPath =
    getItemProductPath?.(item) || getOrderItemProductPath(item);

  const eta = item?.product_snapshot?.shipping?.processingDays;
  const itemColor = getOrderItemColor(item);

  const rawVariantAttributes =
    item?.attributes && typeof item.attributes === "object"
      ? item.attributes
      : item?.product_snapshot?.variant?.attributes ||
        item?.productSnapshot?.variant?.attributes ||
        item?.product_snapshot?.attributes ||
        item?.productSnapshot?.attributes ||
        {};

  const variantAttributes = Object.entries(rawVariantAttributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );

  if (
    !variantAttributes.some(([key]) => /^(color|colour)$/i.test(key)) &&
    itemColor != null &&
    String(itemColor).trim().toLowerCase() !== "n/a"
  ) {
    variantAttributes.unshift(["color", itemColor]);
  }

  const formatAttributeLabel = (key) =>
    String(key || "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const orderedQuantity = Math.max(Number(item?.quantity || 1), 0);

  const cancelledQuantity = Math.min(
    orderedQuantity,
    Math.max(
      Number(
        cancelledQuantityProp ??
          item?.cancelled_quantity ??
          item?.cancelledQuantity ??
          0,
      ),
      0,
    ),
  );

  const nonCancelledQuantity = Math.max(orderedQuantity - cancelledQuantity, 0);

  const returnedQuantity = Math.min(
    nonCancelledQuantity,
    Math.max(Number(returnedQuantityProp || 0), 0),
  );

  const deliveredQuantity = delivered
    ? Math.max(nonCancelledQuantity - returnedQuantity, 0)
    : 0;

  const showQuantityBreakdown = cancelledQuantity > 0 || returnedQuantity > 0;

  const reviewKey = reviewKeyForItem(orderId, item);
  const reviewChecked = Boolean(checkedReviewKeys[reviewKey]);
  const reviewEntry = reviewByItem?.[reviewKey];

  const existingReview =
    reviewEntry?.review ||
    reviewEntry?.data?.review ||
    reviewEntry?.data ||
    reviewEntry;

  const hasExistingReview = Boolean(
    existingReview &&
    typeof existingReview === "object" &&
    !existingReview.alreadyReviewed,
  );

  const reviewCancellationStatus = String(
    item?.cancellation_status || item?.cancellationStatus || effectiveStatus,
  ).toLowerCase();
  const isCancelledForReview = [
    "cancelled",
    "partially_cancelled",
    "cancellation_approved",
    "cancellation_processing",
  ].includes(reviewCancellationStatus);

  const canReview =
    Boolean(delivered) &&
    !isCancelledForReview &&
    Boolean(getReviewProductId(item));

  const renderReviewAction = () =>
    canReview && !hasExistingReview ? (
      <OrderItemReviewAction
        item={item}
        orderId={orderId}
        canReview={canReview}
        reviewChecked={reviewChecked}
        onReviewClick={onReviewClick}
      />
    ) : null;

  const quantityBreakdown = showQuantityBreakdown ? (
    <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
      {deliveredQuantity > 0 && (
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
          Delivered {deliveredQuantity}
        </span>
      )}

      {cancelledQuantity > 0 && (
        <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700">
          Cancelled {cancelledQuantity}
        </span>
      )}

      {returnedQuantity > 0 && (
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
          Returned {returnedQuantity}
        </span>
      )}
    </div>
  ) : null;

  const getEstimatedDeliveryDateStr = () => {
    const explicit =
      expectedDeliveryAt ||
      item?.expected_delivery_at ||
      item?.expectedDeliveryAt ||
      item?.delivery_date ||
      item?.deliveryDate ||
      order?.expected_delivery ||
      order?.expectedDelivery ||
      order?.relations?.shipments?.[0]?.expected_delivery_at ||
      order?.relations?.shipments?.[0]?.expectedDeliveryAt;

    if (explicit) {
      const formatted = formatDeliveryDateTime(explicit);
      if (formatted) return formatted;
    }

    const shipping =
      item?.product_snapshot?.shipping ||
      item?.productSnapshot?.shipping ||
      item?.shipping ||
      {};

    const days = Number(
      shipping.estimatedDaysMax ??
        shipping.processingDays ??
        shipping.estimatedDaysMin ??
        item?.eta ??
        0,
    );

    const baseDateVal =
      item?.created_at ||
      item?.createdAt ||
      order?.created_at ||
      order?.createdAt;

    const baseDate = baseDateVal ? new Date(baseDateVal) : new Date();

    if (!Number.isNaN(baseDate.getTime()) && days > 0) {
      const target = new Date(baseDate);
      target.setDate(target.getDate() + days);
      return formatDate(target);
    }

    if (!Number.isNaN(baseDate.getTime()) && baseDateVal) {
      const target = new Date(baseDate);
      target.setDate(target.getDate() + 3);
      return formatDate(target);
    }

    return null;
  };

  const returnVisit = returnDetails ? returnVisitSchedule(returnDetails) : null;
  const hasReturnRequest = isReturned || Boolean(returnDetails);
  const deliveryDateStr = isCancelled ? null : hasReturnRequest
    ? (returnVisit ? formatDeliveryDateTime(returnVisit.value) : null)
    : delivered ? null : getEstimatedDeliveryDateStr();
  const deliveryDateLabel = returnVisit?.label || "Expected by";

  const cancellationId =
    cancellationDetails?.requestNumber ||
    cancellationDetails?.request_number ||
    cancellationDetails?.cancellationNumber ||
    cancellationDetails?.cancellation_number ||
    cancellationDetails?.id ||
    cancellationDetails?._id;

  const cancellationStatus =
    cancellationDetails?.status ||
    item?.cancellation_status ||
    item?.cancellationStatus;

  const cancellationReason =
    cancellationDetails?.reason ||
    cancellationDetails?.metadata?.reason ||
    item?.cancellation_reason ||
    item?.cancellationReason;

  const returnId =
    returnDetails?.returnId ||
    returnDetails?.return_id ||
    returnDetails?.requestNumber ||
    returnDetails?.request_number ||
    returnDetails?.returnNumber ||
    returnDetails?.return_number ||
    returnDetails?.id ||
    returnDetails?._id ||
    item?.return_lifecycle?.returnId ||
    item?.return_lifecycle?.return_id ||
    item?.returnLifecycle?.returnId ||
    null;

  const refundAmount = returnedItemRefundAmount(item, returnDetails ? [returnDetails] : []);

  const returnReason =
    returnDetails?.reason ||
    returnDetails?.metadata?.reason ||
    item?.return_reason ||
    item?.returnReason;

  const renderShipmentAndRequestDetails = () => (
    <div className="mt-2 min-w-0 space-y-1.5 text-xs leading-relaxed text-[#6F7480] sm:mt-2 sm:space-y-1.5">
      {" "}
      {!isCancelled && !isReturned && (
        <>
          
          <p className="flex min-w-0 flex-wrap items-center gap-x-1">
            <span>Tracking ID:</span>
            <span
              className="break-all font-semibold text-[#1B1D60]"
              title={shipment?.tracking_number || shipment?.awb_number || ""}
            >
              {shipment?.tracking_number ||
                shipment?.awb_number ||
                "Not available yet"}
            </span>
          </p>
        </>
      )}
      {isCancelled && (
        <>
          {cancellationId && (
            <p className="break-words">
              <span>Cancellation ID:</span>{" "}
              <span className="font-semibold text-[#1B1D60]">
                {cancellationId}
              </span>
            </p>
          )}

          {/* <p className="break-words">
            <span>Cancellation requested by:</span>{" "}
            <span className="font-semibold text-[#1B1D60]">
              {cancellationRequesterLabel(cancellationDetails || {})}
            </span>
          </p> */}

          {/* {cancellationStatus && (
            <p className="break-words">
              <span>Cancellation Status:</span>{" "}
              <span className="font-semibold text-[#1B1D60]">
                {String(cancellationStatus)
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (letter) => letter.toUpperCase())}
              </span>
            </p>
          )} */}

          {/* {cancellationReason && (
            <p className="break-words">
              <span>Reason:</span>{" "}
              <span className="font-medium text-[#1F2430]">
                {cancellationReason}
              </span>
            </p>
          )} */}
        </>
      )}
      {isReturned && (
        <>
          {(returnId || refundAmount != null) && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
              {returnId && (
                <p className="break-words">
                  <span>Return ID:</span>{" "}
                  <span className="font-semibold text-[#1B1D60]">
                    {returnId}
                  </span>
                </p>
              )}

              {refundAmount != null && (
                <p className="break-words">
                  <span>{["replacement", "exchange"].includes(returnDetails?.resolution) ? "Resolution:" : "Refund Amount:"}</span>{" "}
                  <span className="font-semibold text-[#1B1D60]">
                    {["replacement", "exchange"].includes(returnDetails?.resolution) ? "Replacement" : formatMoney
                      ? formatMoney(refundAmount, currency)
                      : `₹${Number(refundAmount).toLocaleString("en-IN")}`}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* {returnReason && (
            <p className="break-words">
              <span>Reason:</span>{" "}
              <span className="font-medium text-[#1F2430]">{returnReason}</span>
            </p>
          )} */}
        </>
      )}
    </div>
  );

  const renderProductActions = () => {
    return (
      <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-2 lg:w-auto lg:justify-end">
        {!isCancelled && !isReturned && shipment?.tracking_url && (
          <DynamicButton
           variant="outlineSecondary"
            size="sm"
            as="a"
            href={shipment.tracking_url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Track order on courier website"
            leftIcon={<ExternalLink size={14} className="shrink-0" />}
          >
            Track Order
          </DynamicButton>
        )}

        {canReview && !hasExistingReview && (
          <div className="flex min-w-0 max-w-full items-center">
            {renderReviewAction()}
          </div>
        )}
      </div>
    );
  };
  const renderProductImage = () => (
    <div className="hidden sm:block h-[140px] w-[115px] shrink-0 overflow-hidden rounded-lg bg-white">
      {productPath ? (
        <Link
          to={productPath}
          aria-label={`View ${getProductTitle(item) || "product"}`}
          className="block h-full w-full"
        >
          {getItemImage(item) ? (
            <img
              loading="lazy"
              width="400"
              height="400"
              src={getItemImage(item)}
              alt={getProductTitle(item)}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Package size={28} className="text-[#9E886A]/50" />
            </div>
          )}
        </Link>
      ) : getItemImage(item) ? (
        <img
          loading="lazy"
          width="400"
          height="400"
          src={getItemImage(item)}
          alt={getProductTitle(item)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Package size={28} className="text-[#9E886A]/50" />
        </div>
      )}
    </div>
  );
  const renderProductTitle = (titleClassName = "") => {
    const productTitle = getProductTitle(item) || "";

    return (
      <h3
        className={`w-full min-w-0 basis-full flex-1 truncate whitespace-nowrap text-sm font-bold leading-snug text-[#1F2430] sm:basis-[180px] sm:whitespace-normal sm:break-words sm:text-base sm:leading-6 sm:line-clamp-2 ${titleClassName}`}
        title={productTitle}
      >
        {productPath ? (
          <Link
            to={productPath}
            className="rounded-sm transition-colors hover:text-[#CE9F2D]  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CE9F2D]"
          >
            {productTitle}
          </Link>
        ) : (
          productTitle
        )}
      </h3>
    );
  };

  if (compact) {
    return (
      <div className="w-full min-w-0 px-2 py-2 sm:px-0 sm:py-0">
        <div className="flex w-full min-w-0 items-start gap-3 sm:gap-4">
          {renderProductImage()}

          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-0">
            <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-0 sm:gap-y-2">
              {renderProductTitle()}

              {((!isCancelled && !isReturned && shipment?.tracking_url) ||
                (canReview && !hasExistingReview)) && (
                <div className="hidden w-full min-w-0 lg:ml-auto lg:block lg:w-auto">
                  {renderProductActions()}
                </div>
              )}
            </div>
            {renderShipmentAndRequestDetails()}

            {quantityBreakdown && (
              <div className="mt-2">{quantityBreakdown}</div>
            )}

            {deliveryDateStr ? (
              <p className="mt-2.5 break-words text-xs leading-5 font-medium text-[#6F7480] sm:mt-2">
                {" "}
                {deliveryDateLabel}{" "}
                <span className="font-semibold text-[#1F2430]">
                  {deliveryDateStr}
                </span>
              </p>
            ) : !isCancelled && !hasReturnRequest && !delivered && eta !== undefined && eta !== null && eta !== "" ? (
              <p className="mt-2 text-xs font-medium text-[#6F7480]">
                {deliveryDateLabel}{" "}
                <span className="font-semibold text-[#1F2430]">
                  {eta} {Number(eta) === 1 ? "day" : "days"}
                </span>
              </p>
            ) : null}

            <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2 text-xs font-semibold text-[#1F2430] sm:mt-2">
              {" "}
              <p className="text-lg font-bold text-[#1F2430]">
                {replacementOrder ? "Replacement · No additional charge" : formatMoney(getCustomerItemLineTotal(item), currency)}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E4DDCF]/80 bg-[#FAF6EE] px-2.5 py-0.5">
                <span className="font-normal text-[#6F7480]">Qty:</span>{" "}
                {String(item?.quantity || 1).padStart(2, "0")}
              </span>
            </div>

            {((!isCancelled && !isReturned && shipment?.tracking_url) ||
              (canReview && !hasExistingReview)) && (
              <div className="mt-3 w-full min-w-0 lg:hidden">
                {renderProductActions()}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="flex w-full min-w-0 items-start gap-3 sm:gap-4 lg:gap-6">
        {renderProductImage()}

        <div className="flex min-w-0 flex-1 flex-col pt-1 sm:pt-2">
          <div className="flex w-full min-w-0 flex-wrap items-start gap-x-3 gap-y-0 sm:gap-y-2">
            {renderProductTitle("md:text-lg")}

            {((!isCancelled && !isReturned && shipment?.tracking_url) ||
              (canReview && !hasExistingReview)) && (
              <div className="hidden w-full min-w-0 lg:ml-auto lg:block lg:w-auto">
                {renderProductActions()}
              </div>
            )}
          </div>

          <div className="my-2 flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold text-[#1F2430]">
            {variantAttributes.map(([key, value]) => (
              <span
                key={key}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#E4DDCF]/80 bg-[#FAF6EE] px-3 py-1"
              >
                <span className="font-normal text-[#6F7480]">
                  {formatAttributeLabel(key)}:
                </span>{" "}
                <span className="break-words">{String(value)}</span>
              </span>
            ))}

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DDCF]/80 bg-[#FAF6EE] px-3 py-1">
              <span className="font-normal text-[#6F7480]">Qty:</span>{" "}
              {String(item?.quantity || 1).padStart(2, "0")}
            </span>
          </div>

          {renderShipmentAndRequestDetails()}

          {quantityBreakdown && <div className="mt-2">{quantityBreakdown}</div>}

          {deliveryDateStr && (
            <p className="mt-2.5 break-words text-xs leading-5 font-medium text-[#6F7480] sm:mt-2">
              {" "}
              {deliveryDateLabel}{" "}
              <span className="font-semibold text-[#1F2430]">
                {deliveryDateStr}
              </span>
            </p>
          )}

          <div className="mt-2">
            <p className="text-lg font-extrabold text-[#1F2430] sm:text-xl">
              {replacementOrder ? "Replacement · No additional charge" : formatMoney(getCustomerItemLineTotal(item), currency)}
            </p>
            <p className="mt-0.5 text-xs font-base text-[#6F7480]">
              {replacementOrder ? "Replacement for your original purchase" : "Inclusive of all taxes"}
            </p>
          </div>

          {((!isCancelled && !isReturned && shipment?.tracking_url) ||
            (canReview && !hasExistingReview)) && (
            <div className="mt-3 w-full min-w-0 lg:hidden">
              {renderProductActions()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
