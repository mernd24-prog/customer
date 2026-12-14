import {
  getImageUrlFromValue,
  getProductPublicPath,
} from "../../utils/ecommerce";
import {
  getOrderId,
  getOrderNumber,
  getOrderItems,
  getItemProduct,
  getItemImage,
  getOrderCurrency,
  getAddressValue,
  getItemUnitPrice,
  getItemLineTotal,
  getCustomerItemLineTotal,
  idsMatch,
  unwrapOrder,
  getCustomerOrderAmount,
  asNumber,
  formatOrderDate,
  formatOrderId,
  getOrderProductTitle as getProductTitle,
  getItemReturnPolicy,
  getReturnForItem,
  getReturnItemQuantity,
  isReturnQuantityBlocking,
  getReturnedQuantityForItem,
  getReturnableQuantityForItem,
  getCancelledQuantityForItem,
} from "../../utils/orderHelpers";
import { humanize } from "../../utils/stringUtils";
export {
  getOrderId,
  getOrderNumber,
  getOrderItems,
  getItemProduct,
  getItemImage,
  getOrderCurrency,
  getAddressValue,
  getItemUnitPrice,
  getItemLineTotal,
  getCustomerItemLineTotal,
  idsMatch,
  unwrapOrder,
  getCustomerOrderAmount,
  asNumber,
  formatOrderDate,
  formatOrderId,
  getProductTitle,
  getItemReturnPolicy,
  getReturnForItem,
  getReturnItemQuantity,
  isReturnQuantityBlocking,
  getReturnedQuantityForItem,
  getReturnableQuantityForItem,
  getCancelledQuantityForItem,
};
export const getOrderStatus = (order) =>
  order?.status || order?.orderStatus || "unknown";
export const getDeliveryStatus = (order) =>
  order?.delivery_status || order?.deliveryStatus || null;
export const getProgressStatus = (order) => {
  const status = order?.display_status || order?.displayStatus || getOrderStatus(order);
  const deliveryStatus = getDeliveryStatus(order);
  if (/^(return_|refund_|replacement_)/.test(status)) return status;
  if (["fulfilled", "cancelled", "pending_payment", "payment_failed", "on_hold", "return_requested", "return_approved", "partially_returned", "returned", "refunded"].includes(status)) return status;
  if (
    deliveryStatus === "delivered" &&
    !["fulfilled", "cancelled"].includes(status)
  ) {
    return "delivered";
  }
  if (deliveryStatus === "partially_delivered") return "partially_delivered";
  if (
    deliveryStatus === "out_for_delivery" &&
    ["confirmed", "packed", "shipped", "in_transit"].includes(status)
  ) {
    return "out_for_delivery";
  }
  if (
    deliveryStatus === "in_transit" &&
    ["confirmed", "packed", "shipped"].includes(status)
  ) {
    return "in_transit";
  }
  return status;
};
export const hasKnownStatus = (order) => getOrderStatus(order) !== "unknown";
export const canCancelOrder = (order) => {
  const status = getOrderStatus(order);
  const deliveryStatus = order?.delivery_status || order?.deliveryStatus;
  const cancellableStatuses = [
    "pending_payment",
    "payment_failed",
    "confirmed",
    "processing",
    "packed",
    "ready_to_ship",
    "on_hold",
  ];
  const preHandoverDeliveryStatuses = [
    undefined,
    null,
    "",
    "initiated",
    "manifested",
    "cancelled",
    "failed",
  ];
  return (
    cancellableStatuses.includes(status) &&
    preHandoverDeliveryStatuses.includes(deliveryStatus)
  );
};

export const isDeliveredOrderItem = (item = {}) =>
  Boolean(item.delivered_at || item.deliveredAt) ||
  ["delivered", "fulfilled", "completed"].includes(
    String(
      item.delivery_status || item.deliveryStatus || item.status || "",
    ).toLowerCase(),
  );
export const hasDeliveredSellerPackage = (order = {}) => {
  if (getOrderStatus(order) === "fulfilled") return true;
  const fulfillmentGroups = order?.relations?.sellerFulfillmentGroups || [];
  if (
    fulfillmentGroups.some((group) =>
      ["delivered", "fulfilled", "completed"].includes(
        String(
          group.deliveryStatus ||
          group.delivery_status ||
          group.shipmentStatus ||
          "",
        ).toLowerCase(),
      ),
    )
  )
    return true;

  const grouped = new Map();
  getOrderItems(order).forEach((item) => {
    const key = `${item.seller_id || item.sellerId || "platform"}:${item.organization_id || item.organizationId || "default"}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  });
  return [...grouped.values()].some(
    (sellerItems) =>
      sellerItems.length > 0 && sellerItems.every(isDeliveredOrderItem),
  );
};

export const getItemProductId = (item) => {
  const product = getItemProduct(item);
  return (
    product?._id ||
    product?.id ||
    (typeof product?.productId === "string" ? product.productId : "") ||
    (typeof item?.productId === "string" ? item.productId : "") ||
    item?.product_id ||
    item?.productId?._id ||
    item?.productId?.id ||
    ""
  );
};

export const getItemProductPath = (item) => {
  const productId = getItemProductId(item);
  return productId
    ? getProductPublicPath(getItemProduct(item) || { id: productId })
    : "";
};

export const getItemAttributes = (item) => {
  const attributes =
    item?.attributes && typeof item.attributes === "object"
      ? item.attributes
      : {};
  return Object.entries(attributes).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
};

export const getOrderCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.orders)) return value.orders;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

export const getMatchingOrder = ({ current, entities, orders, orderId }) => {
  const currentOrder = unwrapOrder(current);
  if (idsMatch(getOrderId(currentOrder), orderId)) return currentOrder;

  const entityOrder = unwrapOrder(entities?.[orderId]);
  if (idsMatch(getOrderId(entityOrder), orderId)) return entityOrder;

  return orders.find((item) => idsMatch(getOrderId(item), orderId)) || null;
};
export const getItemsTotal = (order) =>
  getOrderItems(order).reduce(
    (total, item) => total + asNumber(getItemLineTotal(item)),
    0,
  );
export const getAmount = (order, key) => {
  const snakeKey = {
    subtotal: "subtotal_amount",
    discount: "discount_amount",
    tax: "tax_amount",
    total: "total_amount",
    walletDiscount: "wallet_discount_amount",
    payable: "payable_amount",
    platformFee: "platform_fee_amount",
    shipping: "shipping_fee_amount",
  }[key];

  const aliases =
    {
      subtotal: ["subtotalAmount", "subTotal", "subtotal"],
      discount: ["discountAmount", "discount"],
      tax: ["taxAmount", "totalTaxAmount", "tax"],
      total: ["totalAmount", "orderTotal", "grandTotal", "total"],
      walletDiscount: ["walletDiscountAmount", "walletDiscount"],
      payable: ["payableAmount", "payable", "amountPayable", "totalAmount"],
      platformFee: ["platformFeeAmount", "platformFee"],
      shipping: [
        "shippingFeeAmount",
        "deliveryChargeAmount",
        "delivery_charge_amount",
        "shippingFee",
        "deliveryCharge",
        "delivery_charge",
        "shippingAmount",
        "shipping",
      ],
    }[key] || [];

  for (const field of [key, snakeKey, ...aliases]) {
    if (field && order?.summary?.[field] !== undefined)
      return order.summary[field];
    if (field && order?.amounts?.[field] !== undefined)
      return order.amounts[field];
    if (field && order?.[field] !== undefined) return order[field];
  }

  if (
    ["subtotal", "total", "payable"].includes(key) &&
    getOrderItems(order).length
  ) {
    return getItemsTotal(order);
  }

  return undefined;
};

export const getTaxIncludedAmount = (order, taxBreakup = {}) =>
  asNumber(
    order?.summary?.taxIncludedAmount ??
    taxBreakup?.taxIncludedAmount ??
    taxBreakup?.tax_included_amount ??
    0,
  );
export const getTaxPayableAmount = (order, taxBreakup = {}) =>
  asNumber(
    order?.summary?.taxPayableAmount ??
    taxBreakup?.taxPayableAmount ??
    taxBreakup?.tax_payable_amount ??
    0,
  );
export const getCustomerPlatformFeeAmount = (order) => {
  const customerSpecificFee = (
    order?.summary?.customerPlatformFeeAmount ??
    order?.summary?.customer_platform_fee_amount ??
    order?.amounts?.customerPlatformFeeAmount ??
    order?.amounts?.customer_platform_fee_amount ??
    order?.customerPlatformFeeAmount ??
    order?.customer_platform_fee_amount ??
    order?.metadata?.pricingSummary?.customerPlatformFeeAmount ??
    order?.metadata?.pricing_summary?.customer_platform_fee_amount
  );
  const platformFee = asNumber(getAmount(order, "platformFee"));
  return customerSpecificFee !== undefined && customerSpecificFee !== null
    ? asNumber(customerSpecificFee)
    : platformFee;
};
export const getCustomerPlatformFeeTaxAmount = (order) =>
  asNumber(
    order?.summary?.customerPlatformFeeTaxAmount ??
    order?.summary?.customer_platform_fee_tax_amount ??
    order?.amounts?.customerPlatformFeeTaxAmount ??
    order?.amounts?.customer_platform_fee_tax_amount ??
    order?.customerPlatformFeeTaxAmount ??
    order?.customer_platform_fee_tax_amount ??
    order?.metadata?.pricingSummary?.customerPlatformFeeTaxAmount ??
    order?.metadata?.pricingSummary?.customerPlatformFeeGST ??
    order?.metadata?.pricing_summary?.customer_platform_fee_tax_amount,
  );
export const getCustomerPlatformFeeTaxRate = (order) =>
  asNumber(
    order?.summary?.platformFeeTaxRate ??
    order?.summary?.platform_fee_tax_rate ??
    order?.amounts?.platformFeeTaxRate ??
    order?.amounts?.platform_fee_tax_rate ??
    order?.metadata?.pricingSummary?.platformFeeTaxRate ??
    order?.metadata?.pricingSummary?.customerPlatformFeeTaxRate ??
    order?.metadata?.pricing_summary?.platform_fee_tax_rate ??
    18,
  );
export const splitInclusivePlatformFee = (fee, taxAmount, taxRate = 18) => {
  const gross = asNumber(fee);
  const configuredTax = asNumber(taxAmount);
  const rate = asNumber(taxRate);
  if (gross <= 0) return { platformFeeBase: 0, platformFeeTax: 0 };
  if (configuredTax > 0)
    return { platformFeeBase: gross, platformFeeTax: configuredTax };
  if (rate <= 0) return { platformFeeBase: gross, platformFeeTax: 0 };
  const platformFeeBase = Number((gross / (1 + rate / 100)).toFixed(2));
  return {
    platformFeeBase,
    platformFeeTax: Number((gross - platformFeeBase).toFixed(2)),
  };
};

export const getApiOrderId = (order) =>
  String(getOrderNumber(order) || "").trim();
export const normalizeOrderSearchText = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/order\s*id/g, "")
    .replace(/[^a-z0-9]+/g, "");
export const getOrderRelations = (order) => order?.relations || {};
export const getPaymentMethod = (order) => {
  const relatedPayments = getOrderRelations(order).payments;
  const orderPayments = order?.payments;
  const payments = Array.isArray(relatedPayments) && relatedPayments.length > 0
    ? relatedPayments
    : Array.isArray(orderPayments) && orderPayments.length > 0
      ? orderPayments
      : [];
  const payment = payments.find((record) =>
    record?.provider || record?.method || record?.payment_method || record?.paymentMethod,
  );
  return (
    payment?.provider ||
    payment?.method ||
    payment?.payment_method ||
    payment?.paymentMethod ||
    order?.payment_provider ||
    order?.paymentProvider ||
    order?.payment_method ||
    order?.paymentMethod ||
    "N/A"
  );
};
export const STATUS_LABELS = {
  initiated: "Order Confirmed",
  pending_payment: "Pending Payment",
  payment_failed: "Payment Failed",
  confirmed: "Confirmed",
  in_transit: "In Transit",
  shipped: "Shipped",
  delivered: "Delivered",
  qc_passed: "Return QC Passed",
  return_qc_passed: "Return QC Passed",
  return_requested: "Return Requested",
  return_approved: "Return Approved",
  return_received: "Returned to Seller",
  return_in_progress: "Return In Progress",
  return_pickup_scheduled: "Return Pickup Scheduled",
  return_pickup_failed: "Return Pickup Failed",
  return_in_transit: "Return In Transit",
  return_ship_back_required: "Return Ship-back Required",
  return_shipped_back: "Return Shipped Back",
  return_qc_failed: "Return QC Failed",
  return_rejected: "Return Rejected",
  partially_returned: "Partially Returned",
  returned: "Returned",
  replaced: "Replaced",
  replacement_created: "Replacement Being Prepared",
  replacement_shipped: "Replacement in Transit",
  replacement_delivered: "Replacement Delivered",
  refunded: "Refunded",
  refund_pending: "Refund Pending",
  refund_failed: "Refund Failed",
  partially_refunded: "Partially Refunded",
  cancelled: "Cancelled",
  return_completed: "Return Completed",
  cancellation_requested: "Cancellation Requested",
  cancellation_approved: "Cancellation Approved",
  cancellation_processing: "Cancellation Processing",
  cancellation_rejected: "Cancellation Rejected",
};
export const humanizeOrderStatus = (value, fallback = "N/A") => {
  if (value == null || value === "") return fallback;
  const normalized = String(value).toLowerCase();
  return STATUS_LABELS[normalized] || humanize(value, fallback);
};


export const getCancellationDisplayStatus = (cancellation = {}, item = {}) => {
  const status = String(cancellation?.status || "").toLowerCase();
  const refundStatus = String(
    cancellation?.refund_status || cancellation?.refundStatus || "",
  ).toLowerCase();
  if (status === "requested") return "cancellation_requested";
  if (status === "approved") return "cancellation_approved";
  if (status === "processing") return "cancellation_processing";
  if (status === "rejected") return "cancellation_rejected";
  if (status === "failed" || refundStatus === "failed") return "cancellation_failed";
  if (status === "completed") {
    return item?.cancellation_status || item?.cancellationStatus || "cancelled";
  }
  if (
    ["refund_pending", "manual_review"].includes(status) ||
    ["pending", "provider_pending", "manual_review"].includes(refundStatus)
  ) return "refund_pending";
  return status ? `cancellation_${status}` : "";
};
export function getOrderItemColor(item) {
  const found = getItemAttributes(item).find(([key]) =>
    String(key).toLowerCase().includes("color"),
  );
  return found?.[1] || item?.color || item?.selectedColor || "N/A";
}

export const getOrderItemId = (item = {}) =>
  String(item.id || item._id || item.orderItemId || item.order_item_id || "");

export const getOrderItemVariantId = (item = {}) =>
  item.variant_id ||
  item.variantId ||
  item.variant?._id ||
  item.variant?.id ||
  "";

export const getOrderItemVariantSku = (item = {}) =>
  item.variant_sku ||
  item.variantSku ||
  item.sku ||
  item.productSku ||
  item.product_sku ||
  "";

export const getReturnItemProductId = (returnItem = {}) =>
  returnItem.productId ||
  returnItem.product_id ||
  returnItem.product?._id ||
  returnItem.product?.id ||
  "";

export const getReturnItemVariantId = (returnItem = {}) =>
  returnItem.variantId ||
  returnItem.variant_id ||
  returnItem.variant?._id ||
  returnItem.variant?.id ||
  "";

export const getReturnItemVariantSku = (returnItem = {}) =>
  returnItem.variantSku ||
  returnItem.variant_sku ||
  returnItem.sku ||
  returnItem.productSku ||
  returnItem.product_sku ||
  "";

export const returnItemMatchesOrderItem = (returnItem = {}, item = {}) => {
  const itemId = String(getOrderItemId(item) || "");
  const returnOrderItemId = String(
    returnItem.orderItemId ||
    returnItem.order_item_id ||
    returnItem.itemId ||
    returnItem.item_id ||
    returnItem.orderLineItemId ||
    returnItem.order_line_item_id ||
    "",
  );
  if (itemId && returnOrderItemId) return returnOrderItemId === itemId;

  const productId = String(getItemProductId(item) || "");
  const returnProductId = String(getReturnItemProductId(returnItem) || "");
  if (!productId || !returnProductId || productId !== returnProductId)
    return false;

  const variantId = String(getOrderItemVariantId(item) || "");
  const returnVariantId = String(getReturnItemVariantId(returnItem) || "");
  if (variantId || returnVariantId) return variantId === returnVariantId;

  const variantSku = String(getOrderItemVariantSku(item) || "");
  const returnVariantSku = String(getReturnItemVariantSku(returnItem) || "");
  if (variantSku || returnVariantSku) return variantSku === returnVariantSku;

  return true;
};

export const getSellerGroupKey = (sellerId, organizationId = null) =>
  `${String(sellerId || "platform")}:${organizationId || "default"}`;

export const getOrderItemSellerGroupKey = (item = {}) =>
  getSellerGroupKey(
    item.seller_id ||
    item.sellerId ||
    item.seller?.id ||
    item.seller?._id ||
    "platform",
    item.organization_id ||
    item.organizationId ||
    item.organization?.id ||
    item.organization?._id ||
    null,
  );

const shipmentJson = (value) => {
  if (value && typeof value === "object") return value;
  try { return JSON.parse(value || "{}"); } catch { return {}; }
};
export const findShipmentForOrderItem = (shipments = [], item = {}) => {
  const itemId = String(getOrderItemId(item));
  const groupKey = getOrderItemSellerGroupKey(item);
  const matching = shipments.filter((shipment) => {
    if (String(shipment.direction || "forward").toLowerCase() === "reverse" ||
      ["return", "reverse", "rto"].includes(String(shipment.shipment_type || shipment.shipmentType || "").toLowerCase())) return false;
    const metadata = shipmentJson(shipment.metadata);
    if (getSellerGroupKey(shipment.seller_id || shipment.sellerId,
      shipment.organization_id || shipment.organizationId || metadata.organizationId) !== groupKey) return false;
    const lines = metadata.fulfillmentItems?.length ? metadata.fulfillmentItems : shipmentJson(shipment.package_snapshot || shipment.packageSnapshot).items || [];
    if (lines.length) return lines.some(line => String(line.orderItemId || line.order_item_id || "") === itemId && Number(line.quantity || 0) > 0);
    const ids = [shipment.orderItemIds, shipment.order_item_ids, metadata.orderItemIds].find(value => Array.isArray(value) && value.length) || [];
    return !ids.length || ids.map(String).includes(itemId);
  });
  const active = matching.filter(shipment => shipment.status !== "cancelled");
  // Prefer an outstanding package over an older delivered/cancelled package.
  return active.find(shipment => shipment.status !== "delivered") || active[0] || matching[0];
};

export const getCancellationForItem = (cancellations = [], item = {}) => {
  if (!Array.isArray(cancellations) || !item) return null;
  return cancellations.find((req) =>
    (req.items || []).some((cancelItem) =>
      returnItemMatchesOrderItem(cancelItem, item),
    ),
  );
};

const FORWARD_ITEM_STATUS_RANK = {
  initiated: 0,
  pending_payment: 1,
  paid: 2,
  confirmed: 3,
  processing: 4,
  packed: 5,
  ready_to_ship: 6,
  manifested: 6,
  shipped: 7,
  in_transit: 8,
  out_for_delivery: 9,
  delivered: 10,
  fulfilled: 11,
};

const mostAdvancedForwardItemStatus = (item = {}, shipment = null) => {
  const effective = item.effective_status || item.effectiveStatus;
  if (effective) return String(effective).toLowerCase();
  if (["failed", "rto", "lost", "damaged", "cancelled"].includes(shipment?.status)) return shipment.status === "cancelled" ? "shipment_cancelled" : shipment.status;
  const timelineStatuses = (Array.isArray(item.timeline) ? item.timeline : [])
    .map((entry) => entry?.to_status || entry?.status)
    .filter(Boolean);
  const candidates = [
    item.delivery_status,
    item.deliveryStatus,
    item.effective_status,
    item.effectiveStatus,
    item.status,
    item.item_status,
    item.itemStatus,
    shipment?.status,
    ...timelineStatuses,
  ]
    .map((status) => String(status || "").toLowerCase())
    .filter((status) =>
      Object.prototype.hasOwnProperty.call(FORWARD_ITEM_STATUS_RANK, status),
    );
  return candidates.reduce(
    (latest, status) =>
      FORWARD_ITEM_STATUS_RANK[status] > FORWARD_ITEM_STATUS_RANK[latest]
        ? status
        : latest,
    candidates[0] || "",
  );
};

export const resolveOrderItemDisplayStatus = (
  item = {},
  fallbackStatus = "",
  shipments = [],
  fulfillmentGroups = [],
  cancellations = [],
  returns = [],
) => {
  const cancellation = getCancellationForItem(cancellations, item);
  const shipment = findShipmentForOrderItem(shipments, item);
  const payoutStatus = String(
    item.payout_status || item.payoutStatus || "",
  ).toLowerCase();
  const fallback = String(fallbackStatus || "").toLowerCase();

  if (["pending_payment", "payment_failed"].includes(fallback)) {
    return fallback;
  }
  const effective = item.effective_status || item.effectiveStatus;

  let actualFulfillmentGroups = Array.isArray(fulfillmentGroups) ? fulfillmentGroups : [];
  let actualReturns = Array.isArray(returns) ? returns : [];

  if (actualFulfillmentGroups.length > 0) {
    const isReturnsArray = actualFulfillmentGroups.some(
      (entry) =>
        entry?.returnId ||
        entry?.returnNumber ||
        entry?.return_number ||
        entry?.returnStatus ||
        entry?.return_status ||
        entry?.reason ||
        Array.isArray(entry?.returnItems),
    );

    if (isReturnsArray && !actualReturns.length) {
      actualReturns = actualFulfillmentGroups;
      actualFulfillmentGroups = [];
    }
  }

  if (!actualReturns.length) {
    if (Array.isArray(item?.returns)) actualReturns = item.returns;
    else if (Array.isArray(item?.returnRequests)) actualReturns = item.returnRequests;
  }

  const matchingReturn = actualReturns.find((returnReq) => {
    const returnItems = Array.isArray(returnReq?.items)
      ? returnReq.items
      : Array.isArray(returnReq?.returnItems)
        ? returnReq.returnItems
        : [];
    if (returnItems.length > 0) {
      return returnItems.some((retItem) =>
        returnItemMatchesOrderItem(retItem, item),
      );
    }
    if (
      returnReq?.orderItemId ||
      returnReq?.order_item_id ||
      returnReq?.itemId ||
      returnReq?.item_id ||
      returnReq?.productId ||
      returnReq?.product_id ||
      returnReq?.item ||
      returnReq?.orderItem
    ) {
      return (
        returnItemMatchesOrderItem(returnReq, item) ||
        (returnReq?.item && returnItemMatchesOrderItem(returnReq.item, item)) ||
        (returnReq?.orderItem && returnItemMatchesOrderItem(returnReq.orderItem, item))
      );
    }
    return true;
  });

  let resolvedReturnStatus = "";
  if (matchingReturn) {
    const retStatus = String(
      matchingReturn.status ||
      matchingReturn.returnStatus ||
      matchingReturn.return_status ||
      "",
    ).toLowerCase();

    const refundStatus = String(
      matchingReturn.refund?.status ||
      matchingReturn.refundStatus ||
      matchingReturn.refund_status ||
      "",
    ).toLowerCase();

    const exchange = ['replacement', 'exchange'].includes(matchingReturn.resolution);
    const exchangeCompleted = exchange && (['replaced', 'replacement_delivered'].includes(retStatus) ||
      matchingReturn.collectionQc?.exchangeCompletedAt || ['delivered', 'completed'].includes(matchingReturn.replacement?.status));
    if (exchangeCompleted) {
      resolvedReturnStatus = 'replaced';
    } else if (["rejected", "qc_failure_upheld"].includes(retStatus) || (retStatus === "closed" && refundStatus !== "completed")) {
      resolvedReturnStatus = "";
    } else if (refundStatus === "completed" || retStatus === "refunded") {
      resolvedReturnStatus = "refunded";
    } else if (retStatus === "partially_refunded") {
      resolvedReturnStatus = "partially_refunded";
    } else if (["pending", "provider_pending", "manual_review"].includes(refundStatus)) {
      resolvedReturnStatus = "refund_pending";
    } else if (refundStatus === "failed") {
      resolvedReturnStatus = "refund_failed";
    } else if (retStatus) {
      if (["requested", "approved", "rejected", "completed", "qc_passed"].includes(retStatus)) {
        resolvedReturnStatus = `return_${retStatus}`;
      } else {
        resolvedReturnStatus = retStatus;
      }
    }
  }

  const forwardItemStatus = mostAdvancedForwardItemStatus(item, shipment);

  let fulfillmentReturnStatus = "";
  if (actualFulfillmentGroups && actualFulfillmentGroups.length > 0) {
    const itemSellerKey = getSellerGroupKey(
      item.seller_id || item.sellerId || "platform",
      item.organization_id || item.organizationId || "default",
    );
    const fulfillment = actualFulfillmentGroups.find(
      (group) =>
        getSellerGroupKey(
          group.sellerId || group.seller_id || "platform",
          group.organizationId || group.organization_id || "default",
        ) === itemSellerKey,
    );
    if (
      fulfillment?.returnLifecycle?.status &&
      (item.return_status || item.returnStatus || payoutStatus === "held")
    ) {
      fulfillmentReturnStatus = fulfillment.returnLifecycle.status;
    }
  }

  let timelineCancellationStatus = "";
  if (Array.isArray(item.timeline)) {
    const timelineEvent = item.timeline.find(
      (t) =>
        t.source === "cancellation" ||
        String(t.status || "").includes("cancellation"),
    );
    if (timelineEvent && timelineEvent.status) {
      timelineCancellationStatus = timelineEvent.status;
    }
  }

  const isFullyCancelled =
    Number(item.quantity || 0) > 0 &&
    Number(item.quantity || 0) <=
    Number(item.cancelled_quantity || item.cancelledQuantity || 0);

  return cancellation?.status
    ? getCancellationDisplayStatus(cancellation, item)
    : item.cancellation_status ||
    item.cancellationStatus ||
    timelineCancellationStatus ||
    (isFullyCancelled ? "cancelled" : "") ||
    resolvedReturnStatus ||
    (effective && effective !== 'initiated' ? String(effective).toLowerCase() : '') ||
    item.return_status ||
    item.returnStatus ||
    fulfillmentReturnStatus ||
    (payoutStatus === "refunded" ? "refunded" : "") ||
    (payoutStatus === "held" && fallback.includes("return")
      ? fallback
      : "") ||
    forwardItemStatus ||
    fallbackStatus ||
    "processing";
};

export const getOrderCardImage = (item) => {
  let img =
    getImageUrlFromValue(getItemImage(item)) ||
    getImageUrlFromValue(getItemProduct(item)?.image) ||
    getImageUrlFromValue(getItemProduct(item)?.imageUrl) ||
    getImageUrlFromValue(getItemProduct(item)?.thumbnail);
  if (img && img.includes("res.cloudinary.com") && img.includes("/upload/")) {
    // Add f_auto, q_auto and resize to 200x200 max to fix Lighthouse image delivery issue
    img = img.replace(
      /\/upload\/(v\d+\/)/,
      "/upload/w_200,h_200,c_fit,f_auto,q_auto/$1",
    );
  }
  return img;
};
