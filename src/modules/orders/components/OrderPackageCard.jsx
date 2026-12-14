import { isReplacementOrder } from "../utils/replacementPresentation";
import {
  canRetryOrderPayment,
} from "../utils/paymentRetry";
import { useMemo } from "react";
import OrderActions from "./OrderActions";
import OrderDocuments from "./OrderDocuments";
import { OrderTimeline } from "./OrderTimeline";
import { OrderItemCard } from "./OrderItemCard";
import { ExistingReviewCard } from "./OrderItemReview";
import {
  getReviewProductId,
  reviewKeyForItem,
  getItemId,
  resolveReturnForItem,
  getReturnedQuantityForItem,
  getReturnableQuantityForItem,
  getItemReturnPolicy,
} from "../utils/orderItems";
import { STATUS_RANK } from "../utils/orderTimelineUtils";

export function OrderPackageCard({
  group,
  groupIndex,
  totalGroups,
  totalOrderItems,
  itemFulfillment,
  isSingleItemView,
  reviewByItem,
  checkedReviewKeys,
  setReviewTarget,
  orderId,
  orderStatus,
  returns = [],
  cancellations = [],
  order,
  status,
  canCancelOrder,
  retrying,
  handleRetryPayment,
  openCancellation,
  hasCancellableQuantity,
  getCancellableQuantity,
  canRequestReturn,
  selectedItemCanReturn,
  returnEligibleUntil,
  selectedItemReturnDeadline,
  selectedOrderItem,
  getOrderItemId,
  ...itemProps
}) {
  const {
    shipment,
    expectedDelivery,
    events,
    currentRank,
    shipmentFailed,
    isDelivered,
    isCancelled,
    resolvedGroupReturn,
    groupCancellation,
    packageDocuments,
  } = useMemo(() => {
    const shipment = group?.shipments?.[0] || {};
    const expectedDelivery = group?.expectedDeliveryAt;
    const items = group?.items || [];

    const groupItemTimelineEvents = items.flatMap(
      (item) => item?.timeline || [],
    );
    const parentTimelineEvents =
      itemProps.orderTimeline || itemProps.timeline || [];
    const shipmentEvents = shipment.trackingEvents || [];

    const events = [
      ...shipmentEvents,
      ...groupItemTimelineEvents,
      ...parentTimelineEvents,
    ].sort(
      (left, right) =>
        new Date(right.event_time || right.created_at || 0) -
        new Date(left.event_time || left.created_at || 0),
    );

    const allStatuses = [
      group?.status,
      shipment.status,
      ...items.flatMap((item) => [
        item?.status,
        item?.effective_status,
        item?.delivery_status,
        item?.deliveryStatus,
        item?.cancellation_status,
      ]),
      ...events.flatMap((event) => [
        event?.status,
        event?.to_status,
        event?.toStatus,
        event?.reason,
      ]),
    ].filter(Boolean);

    const currentRank = Math.max(
      0,
      ...allStatuses.map((itemStatus) => STATUS_RANK[itemStatus] || 0),
    );
    const failedStatuses = new Set([
      "failed",
      "delivery_failed",
      "failed_delivery",
      "shipment_failed",
      "undeliverable",
    ]);
    const shipmentFailed = [
      shipment.status,
      shipment.shipmentStatus,
      shipment.deliveryStatus,
      ...items.flatMap((item) => [
        item?.delivery_status,
        item?.deliveryStatus,
        item?.effective_status,
      ]),
      ...events.map((event) => event?.status || event?.to_status || event?.toStatus),
    ].some((value) => failedStatuses.has(String(value || "").toLowerCase()));

    const isDelivered = currentRank >= 5;

    const groupCancellation = cancellations.find((cancellation) =>
      cancellation.items?.some((cancellationItem) =>
        items.some(
          (groupItem) =>
            String(groupItem.id || groupItem._id) ===
            String(
              cancellationItem.orderItemId || cancellationItem.order_item_id,
            ),
        ),
      ),
    );

    const groupReturn = returns.find((returnRequest) =>
      returnRequest.items?.some((returnRequestItem) =>
        items.some(
          (groupItem) =>
            String(groupItem.id || groupItem._id) ===
            String(
              returnRequestItem.orderItemId ||
                returnRequestItem.order_item_id ||
                returnRequestItem.itemId ||
                returnRequestItem.item_id,
            ),
        ),
      ),
    );

    const orderedGroupQuantity = items.reduce(
      (sum, item) => sum + Number(item?.quantity || 0),
      0,
    );

    const cancelledGroupQuantity = items.reduce(
      (sum, item) =>
        sum + Number(item?.cancelled_quantity || item?.cancelledQuantity || 0),
      0,
    );

    const isFullyCancelled =
      orderedGroupQuantity > 0 &&
      cancelledGroupQuantity >= orderedGroupQuantity;

    const hasCancellationEvent = items.some(
      (item) =>
        item?.cancellation_status ||
        item?.cancellationStatus ||
        item?.cancellation_lifecycle ||
        item?.timeline?.some(
          (event) =>
            event.source === "cancellation" ||
            event.status?.includes("cancellation") ||
            event.to_status?.includes("cancellation"),
        ),
    );

    const isCancelled =
      group?.status === "cancelled" ||
      group?.status === "cancellation_requested" ||
      group?.status === "cancellation_approved" ||
      Boolean(groupCancellation) ||
      hasCancellationEvent ||
      isFullyCancelled;

    const returnedGroupQuantity = items.reduce(
      (sum, item) => sum + getReturnedQuantityForItem(returns, item),
      0,
    );

    const nonCancelledGroupQuantity = Math.max(
      orderedGroupQuantity - cancelledGroupQuantity,
      0,
    );

    const isFullyReturned =
      nonCancelledGroupQuantity > 0 &&
      returnedGroupQuantity >= nonCancelledGroupQuantity;

    const resolvedGroupReturn =
      groupReturn ||
      items
        .map(
          (item) =>
            group?.returnByItem?.get(getItemId(item)) ||
            resolveReturnForItem(returns, item),
        )
        .find(Boolean);

    const hasReturnRequest =
      Boolean(resolvedGroupReturn) ||
      group?.status === "returned" ||
      Boolean(group?.status?.includes("return")) ||
      items.some((item) => {
        const returnRequest =
          group?.returnByItem?.get(getItemId(item)) ||
          resolveReturnForItem(returns, item);

        return (
          Boolean(returnRequest) ||
          Boolean(item?.return_lifecycle) ||
          Boolean(item?.return_status)
        );
      });

    const packageItemIds = items.map((item) => String(getItemId(item)));

    const packageDocuments = (itemProps.downloadableDocuments || []).filter(
      (document) => {
        const isTaxOrReceipt =
          document.type === "tax_invoice" || document.type === "order_receipt";

        if (isTaxOrReceipt && !isDelivered) {
          return false;
        }

        if (
          totalOrderItems > 1 &&
          (document.type === "platform_fee" ||
            document.type === "order_receipt")
        ) {
          return false;
        }

        if (totalGroups === 1) {
          return true;
        }

        if (
          document.type === "platform_fee" ||
          document.type === "order_receipt"
        ) {
          return false;
        }

        if (document.type === "tax_invoice") {
          if (!isDelivered) {
            return false;
          }

          const coveredItemIds = (
            document.invoice?.metadata?.items ||
            document.invoice?.metadata?.lineItems ||
            []
          ).map((invoiceItem) =>
            String(
              invoiceItem.orderItemId ||
                invoiceItem.order_item_id ||
                invoiceItem.id ||
                invoiceItem._id,
            ),
          );

          if (coveredItemIds.length > 0) {
            return packageItemIds.some((id) => coveredItemIds.includes(id));
          }

          const documentSellerName =
            document.invoice?.sellerName ||
            document.invoice?.metadata?.seller?.businessName ||
            document.invoice?.metadata?.seller?.displayName;

          return documentSellerName === group?.sellerName;
        }

        if (document.type === "return_reverse") {
          const returnItemIds = (document.returnRequest?.items || []).map(
            (item) =>
              String(
                item.orderItemId ||
                  item.order_item_id ||
                  item.itemId ||
                  item.item_id,
              ),
          );

          return packageItemIds.some((id) => returnItemIds.includes(id));
        }

        if (document.type === "cancellation_reverse") {
          const cancellationItemIds = (document.cancellation?.items || []).map(
            (item) => String(item.orderItemId || item.order_item_id),
          );

          return packageItemIds.some((id) => cancellationItemIds.includes(id));
        }

        return false;
      },
    );

    return {
      shipment,
      expectedDelivery,
      events,
      currentRank,
      shipmentFailed,
      isDelivered,
      isCancelled,
      resolvedGroupReturn,
      groupCancellation,
      packageDocuments,
      isFullyReturned,
      hasReturnRequest,
    };
  }, [
    group,
    itemProps.orderTimeline,
    itemProps.timeline,
    itemProps.downloadableDocuments,
    returns,
    cancellations,
    totalGroups,
    totalOrderItems,
    reviewByItem,
    orderId,
    isSingleItemView,
  ]);

  const hideEmptyTimeline = canRetryOrderPayment(order, status || orderStatus);
  const showRowItemActions = !selectedOrderItem && (group?.items || []).length > 1;
  const packageActionItem = selectedOrderItem ||
    ((group?.items || []).length === 1 ? group.items[0] : null);
  const packageHasCancellableQuantity = packageActionItem && getCancellableQuantity
    ? getCancellableQuantity(packageActionItem) > 0
    : hasCancellableQuantity;

  return (
    <div className="flex w-full min-w-0 flex-col overflow-hidden rounded-lg border border-[#E9DFC8] bg-[#FFFEFB] transition-colors hover:bg-[#FFFCF4]">
      <div className="flex w-full min-w-0 flex-col gap-3 p-2 sm:p-3 md:p-4 lg:p-5">
        <div className="grid gap-4">
          {(group.items || []).map((item, index) => {
            const itemId = getItemId(item);
            const fulfillment = itemFulfillment.get(itemId) || {};

            const returnRequest =
              group.returnByItem?.get(itemId) ||
              resolveReturnForItem(returns, item);

            const returnedQuantity = getReturnedQuantityForItem(returns, item);
            const itemReturnPolicy = getItemReturnPolicy(item);
            const returnDeadline = itemReturnPolicy.eligibleUntil || null;
            const returnWindowExpired = returnDeadline &&
              new Date(returnDeadline).getTime() < Date.now();
            const itemCanReturn = Boolean(
              !item.requestLock &&
              fulfillment.delivered &&
              itemReturnPolicy.returnable &&
              !returnWindowExpired &&
              getReturnableQuantityForItem(returns, item) > 0,
            );
            const reviewKey = reviewKeyForItem(orderId, item);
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

            const canShowExistingReview =
              Boolean(fulfillment.delivered) &&
              returnedQuantity === 0 &&
              Boolean(getReviewProductId(item)) &&
              hasExistingReview;

            return (
              <div
                key={item.id || item._id || index}
                className="grid min-w-0 gap-3"
              >
                <OrderItemCard
                  item={item}
                  {...itemProps}
                  order={order}
                  compact
                  shipment={shipment}
                  isCancelled={isCancelled}
                  isReturned={Boolean(returnRequest)}
                  cancellationDetails={groupCancellation}
                  returnDetails={returnRequest || resolvedGroupReturn}
                  expectedDeliveryAt={
                    group.expectedDeliveryAt ||
                    shipment.expected_delivery_at ||
                    shipment.expectedDeliveryAt
                  }
                  cancelledQuantity={Number(
                    item.cancelled_quantity || item.cancelledQuantity || 0,
                  )}
                  returnedQuantity={returnedQuantity}
                  delivered={Boolean(fulfillment.delivered)}
                  effectiveStatus={fulfillment.status}
                  orderId={orderId}
                  reviewByItem={reviewByItem}
                  checkedReviewKeys={checkedReviewKeys}
                  onReviewClick={setReviewTarget}
                />

                {!hideEmptyTimeline && (
                  <div className={`min-w-0 rounded-lg border p-3 sm:p-4 md:p-5 ${shipmentFailed ? "border-red-300 bg-red-50/40" : "border-[#E7D9B8] bg-[#FAF6EE]"}`}>
                    <OrderTimeline
                      isReplacement={isReplacementOrder(order)}
                      isCancelled={isCancelled}
                      isReturned={Boolean(resolvedGroupReturn)}
                      groupCancellation={groupCancellation}
                      resolvedGroupReturn={resolvedGroupReturn}
                      group={group}
                      events={events}
                      currentRank={currentRank}
                      shipment={shipment}
                      expectedDelivery={expectedDelivery}
                      {...itemProps}
                    />
                  </div>
                )}

                {canShowExistingReview && (
                  <div className="min-w-0">
                    <ExistingReviewCard review={existingReview} />
                  </div>
                )}

                {showRowItemActions && (
                  <OrderActions
                    order={order}
                    orderId={orderId}
                    status={status || orderStatus}
                    canCancelOrder={canCancelOrder}
                    retrying={retrying}
                    handleRetryPayment={handleRetryPayment}
                    openCancellation={() => openCancellation(item)}
                    selectedOrderItem={item}
                    hasCancellableQuantity={getCancellableQuantity?.(item) > 0}
                    selectedItemCanReturn={itemCanReturn}
                    selectedItemReturnDeadline={returnDeadline}
                    getOrderItemId={getOrderItemId}
                    showSupportActions={false}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Package footer */}
      <div className="flex min-w-0 flex-col">
        {(itemProps.invoicesLoading || packageDocuments.length > 0) && (
          <div className="p-3    sm:p-4 ">
            <OrderDocuments
              documents={packageDocuments}
              loading={itemProps.invoicesLoading}
              downloadingId={itemProps.downloadingId}
              handleDownload={itemProps.handleDownload}
            />
          </div>
        )}

        {canRetryOrderPayment(order, status || orderStatus) && (
          hideEmptyTimeline ? (
            <button
              type="button"
              role="status"
              onClick={handleRetryPayment}
              disabled={retrying}
              className="mx-3 mb-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-left text-sm text-red-800 transition-colors hover:bg-red-100 disabled:cursor-wait disabled:opacity-70 sm:mx-4"
            >
              Payment failed and this order is not confirmed. Click here to retry payment for this order. If money was deducted, check the payment status before trying again.
            </button>
          ) : (
            <div role="status" className="mx-3 mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:mx-4">
              Payment is not confirmed. Use Retry Payment below to pay for this existing order. If money was deducted, check the payment status before trying again.
            </div>
          )
        )}
        {/* Full-width bottom action bar */}
        <OrderActions
          order={order}
          orderId={orderId}
          status={status || orderStatus}
          canCancelOrder={canCancelOrder}
          retrying={retrying}
          handleRetryPayment={handleRetryPayment}
          openCancellation={() => openCancellation(packageActionItem || undefined)}
          selectedOrderItem={packageActionItem}
          hasCancellableQuantity={packageHasCancellableQuantity}
          canRequestReturn={canRequestReturn}
          selectedItemCanReturn={selectedItemCanReturn}
          returnEligibleUntil={returnEligibleUntil}
          selectedItemReturnDeadline={selectedItemReturnDeadline}
          getOrderItemId={getOrderItemId}
          showCancelAction={!showRowItemActions}
          showReturnAction={!showRowItemActions}
        />
      </div>
    </div>
  );
}
