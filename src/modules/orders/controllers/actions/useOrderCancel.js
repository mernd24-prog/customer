import { useState, useRef, useMemo } from "react";
import { useDispatch } from "react-redux";
import { useToastThunk } from "../../../../hooks/useToastThunk";
import { fetchOrderById, cancelOrder } from "../../slices/orderSlice";
import { getOrderItemId } from "../../../../utils/pages/orderUtils";

export function useOrderCancel({
  orderId,
  items,
  selectedOrderItem,
  cancellations,
  loading,
}) {
  const dispatch = useDispatch();
  const run = useToastThunk();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelReasonCode, setCancelReasonCode] = useState("changed_mind");
  const [cancelReasonError, setCancelReasonError] = useState(false);
  const [cancelItems, setCancelItems] = useState({});
  const [cancelTargetItem, setCancelTargetItem] = useState(null);
  const cancelRequestKey = useRef(null);

  const pendingCancellationQuantity = (itemId) =>
    cancellations
      .filter(
        (request) =>
          !["completed", "failed", "rejected"].includes(
            String(request.status || "").toLowerCase(),
          ),
      )
      .flatMap((request) => request.items || [])
      .filter(
        (item) =>
          String(item.orderItemId || item.order_item_id || "") ===
          String(itemId),
      )
      .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  const getCancellableQuantity = (item) => {
    if (!item || item.requestLock) return 0;
    const itemId = String(getOrderItemId(item));
    return Math.max(
      0,
      Number(item.quantity || 0) -
        Number(item.cancelled_quantity || item.cancelledQuantity || 0) -
        pendingCancellationQuantity(itemId),
    );
  };

  const hasCancellableQuantity = useMemo(
    () => selectedOrderItem
      ? getCancellableQuantity(selectedOrderItem) > 0
      : items.some((item) => getCancellableQuantity(item) > 0),
    [selectedOrderItem, items, cancellations],
  );

  const handleCancelOrder = async () => {
    if (loading) return;
    const selectedItems = Object.entries(cancelItems)
      .filter(([itemId, quantity]) => Number(quantity) > 0 && !items.find((item) => String(getOrderItemId(item)) === itemId)?.requestLock)
      .map(([orderItemId]) => ({ orderItemId }));
    setCancelReasonError(false);
    if (!selectedItems.length) return;
    const result = await run(
      dispatch,
      cancelOrder({
        orderId,
        reason: cancelReason.trim(),
        reasonCode: cancelReasonCode,
        refundMethod: "auto",
        items: selectedItems,
        idempotencyKey: cancelRequestKey.current,
      }),
      "Product cancellation request submitted for seller/admin approval",
    ).catch(() => null); // Keep the form open after the existing error toast.
    if (!result) { dispatch(fetchOrderById({ orderId })); return; }
    setCancelModalOpen(false);
    setCancelReason("");
    setCancelReasonError(false);
    setCancelItems({});
    setCancelTargetItem(null);
    cancelRequestKey.current = null;
    dispatch(fetchOrderById({ orderId }));
  };

  const openCancellation = (itemOverride) => {
    const targetItem = itemOverride || selectedOrderItem || null;
    setCancelReasonError(false);
    cancelRequestKey.current = `customer:${orderId}:${
      globalThis.crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2)}`
    }`;
    setCancelTargetItem(targetItem);
    if (!targetItem) {
      setCancelItems({});
      setCancelModalOpen(true);
      return;
    }
    if (targetItem.requestLock) return;
    const itemId = String(getOrderItemId(targetItem));
    const quantity = getCancellableQuantity(targetItem);
    setCancelItems(quantity > 0 ? { [itemId]: quantity } : {});
    setCancelModalOpen(true);
  };

  return {
    cancelModalOpen,
    setCancelModalOpen,
    cancelReason,
    setCancelReason,
    cancelReasonError,
    setCancelReasonError,
    cancelReasonCode,
    setCancelReasonCode,
    cancelItems,
    setCancelItems,
    cancelTargetItem,
    handleCancelOrder,
    openCancellation,
    hasCancellableQuantity,
    getCancellableQuantity,
  };
}
