import { formatMoney } from "../../../utils/ecommerce";
import { label } from "../utils/orderItems";
import {
  requestItemDetails,
  requestItemId,
  requestRefundDetails,
} from "../utils/orderRequestDetails";

const date = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? null
    : parsed.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
};
function Detail({ title, children }) {
  if (children === undefined || children === null || children === "")
    return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#707070]">{title}</dt>
      <dd className="mt-1 break-words text-sm text-[#1F2430] whitespace-pre-wrap">
        {children}
      </dd>
    </div>
  );
}
export default function OrderRequestDetails({
  returns = [],
  cancellations = [],
  items = [],
  visibleItems = [],
  currency = "INR",
}) {
  const records = [
    ...returns.map((record) => ({ record, type: "return" })),
    ...cancellations.map((record) => ({ record, type: "cancellation" })),
  ];
  if (!records.length) return null;
  const money = (value) =>
    value === null ? null : formatMoney(value, currency);
  const visibleIds = new Set(visibleItems.map(requestItemId));
  return (
    <section
      className="mt-4 space-y-4"
      aria-label="Return, cancellation and refund details"
    >
      {records.map(({ record, type }, index) => {
        const refund = requestRefundDetails(record, type);
        const replacement = ["replacement", "exchange"].includes(
          record.resolution,
        );
        const entries = Array.isArray(record.items) ? record.items : [];
        const affected = entries.filter(
          (entry) => !visibleIds.size || visibleIds.has(requestItemId(entry)),
        );
        const requestId =
          record.returnNumber ||
          record.return_number ||
          record.cancellationNumber ||
          record.cancellation_number ||
          record.id ||
          record._id;
        return (
          <article
            key={`${type}-${requestId || index}`}
            className="rounded-lg border border-[#E7D9B8] bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold text-[#1F2430]">
                {type === "return" ? "Return" : "Cancellation"} details
              </h3>
              <span className="text-sm text-[#201B78]">
                {record.status ? label(record.status) : "Status unavailable"}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Detail title="Request ID">{requestId}</Detail>
              <Detail title="Requested on">
                {date(
                  record.requestedAt ||
                    record.requested_at ||
                    record.created_at ||
                    record.createdAt,
                )}
              </Detail>
              <Detail title="Reason">
                {record.reason ? label(record.reason) : "Reason not available"}
              </Detail>
              <Detail title="Additional details">{record.description}</Detail>
              <Detail title="Resolution">
                {record.resolution ? label(record.resolution) : null}
              </Detail>
              <Detail title="Approved on">
                {date(
                  record.approvedAt ||
                    record.approved_at ||
                    record.metadata?.approvedAt,
                )}
              </Detail>
              <Detail title="Rejection reason">
                {record.rejectionReason ||
                  record.rejection_reason ||
                  record.metadata?.rejectionReason}
              </Detail>
              <Detail title="Return tracking number">
                {record.reverseShipment?.trackingNumber ||
                  record.reverseShipment?.awbNumber ||
                  record.trackingNumber}
              </Detail>
              <Detail title="Return courier">
                {record.reverseShipment?.courierName}
              </Detail>
              <Detail
                title={
                  replacement
                    ? "Exchange visit scheduled for"
                    : "Pickup scheduled for"
                }
              >
                {date(record.reverseShipment?.pickupScheduledAt)}
              </Detail>
              <Detail title="Completed on">
                {date(record.completedAt || record.completed_at)}
              </Detail>
            </dl>
            {affected.length > 0 && (
              <div className="mt-4 border-t border-[#EEE8DC] pt-3">
                <h4 className="text-sm font-semibold">Affected items</h4>
                <ul className="mt-2 space-y-3">
                  {affected.map((entry, itemIndex) => {
                    const item = requestItemDetails(entry, items);
                    return (
                      <li
                        key={`${item.id}-${itemIndex}`}
                        className="text-sm text-[#1F2430]"
                      >
                        <p className="font-medium">{item.title}</p>
                        {item.variant && <p>Variant: {item.variant}</p>}
                        {item.attributes && <p>{item.attributes}</p>}
                        {item.sku && (
                          <p className="text-xs text-[#707070]">
                            SKU: {item.sku}
                          </p>
                        )}
                        <p className="mt-1">
                          {item.quantity != null &&
                            `Requested quantity: ${item.quantity}`}
                          {item.approved != null &&
                            ` · Approved: ${item.approved}`}
                          {item.received != null &&
                            ` · Received: ${item.received}`}
                        </p>
                        {item.collected != null && (
                          <p>Collected quantity: {item.collected}</p>
                        )}
                        {!replacement && item.refundAmount !== null && (
                          <p>Item refund amount: {money(item.refundAmount)}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="mt-4 border-t border-[#EEE8DC] pt-3">
              <h4 className="text-sm font-semibold">
                {replacement ? "Replacement" : "Refund"} details
              </h4>
              {replacement ? (
                <p className="mt-2 text-sm">
                  No additional payment is required for the replacement.
                </p>
              ) : (
                <>
                  {entries.length > 1 && (
                    <p className="mt-1 text-xs text-[#707070]">
                      Amounts below cover all items in this request.
                    </p>
                  )}
                  <dl className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Detail title="Refund status">
                      {refund.status ? label(refund.status) : "Not available"}
                    </Detail>
                    <Detail title="Request refund total">
                      {money(refund.total)}
                    </Detail>
                    <Detail title="Requested refund">
                      {money(refund.requested)}
                    </Detail>
                    <Detail title="Approved refund">
                      {money(refund.approved)}
                    </Detail>
                    <Detail title="Amount refunded">
                      {money(refund.refunded)}
                    </Detail>
                    <Detail title="Wallet refund allocation">
                      {money(refund.wallet)}
                    </Detail>
                    <Detail title="Payment provider refund allocation">
                      {money(refund.provider)}
                    </Detail>
                    <Detail title="Refund method">
                      {refund.method ? label(refund.method) : null}
                    </Detail>
                    <Detail title="Refund reference">{refund.reference}</Detail>
                    <Detail title="Shipping refund">
                      {money(
                        record.refundBreakup?.shippingRefund ??
                          record.metadata?.shippingRefundAmount ??
                          null,
                      )}
                    </Detail>
                    <Detail title="Platform fee refund">
                      {money(
                        record.refundBreakup?.platformFeeRefund ??
                          record.metadata?.platformFeeRefundAmount ??
                          null,
                      )}
                    </Detail>
                    <Detail title="Platform fee tax refund">
                      {money(
                        record.refundBreakup?.platformFeeTaxRefund ?? null,
                      )}
                    </Detail>
                    <Detail title="Refund processed on">
                      {date(refund.processedAt)}
                    </Detail>
                  </dl>
                </>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
