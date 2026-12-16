import { allocateMoney } from "../utils/moneyAllocation";
import { formatMoney } from '../../../utils/ecommerce/money';
import { requestItemId, requestItemRefundAmount, requestRefundDetails } from '../utils/orderRequestDetails';

// Reuse request allocations so a product card never displays the whole request.
export default function OrderRequestRefundSummary({ cancellations = [], returns = [], selectedItemId, currency }) {
  return [...cancellations.map(record => ({ record, type: 'cancellation' })),
    ...returns.map(record => ({ record, type: 'return' }))].map(({ record, type }) => {
    if (['rejected', 'cancelled', 'qc_failure_upheld'].includes(record.status) ||
        ['replacement', 'exchange'].includes(record.resolution)) return null;
    const details = requestRefundDetails(record, type);
    const entry = selectedItemId == null ? null : record.items?.find(item => requestItemId(item) === String(selectedItemId));
    if (selectedItemId != null && !entry) return null;
    const amount = entry ? requestItemRefundAmount(record, entry, type) : details.total;
    const status = String(details.status || '').toLowerCase();
    if ((amount === null || amount <= 0) && status !== 'not_required') return null;
    const awaitingApproval = ['requested', 'pending', 'under_review'].includes(record.status);
    const label = awaitingApproval ? 'Estimated refund' : status === 'completed' ? 'Refund completed'
      : status === 'failed' ? 'Refund failed'
      : status === 'manual_review' ? 'Refund under review'
      : ['pending', 'provider_pending', 'processing', 'queued'].includes(status) ? 'Refund pending'
      : status === 'not_required' ? 'Refund not required'
      : 'Estimated refund';
    const feeTotal = Number(record.metadata?.platformFeeRefundAmount || 0);
    const fee = entry ? (record.metadata?.itemRefundAllocations?.[requestItemId(entry)]?.platformFeeAmount ?? allocateMoney(feeTotal, (record.items || []).map(item => item.refundAmount ?? item.refund_amount ?? 0))[(record.items || []).indexOf(entry)]) : feeTotal;
    return <div key={`${type}-${record.id || record._id}`} className="border-t border-[#04258626] pt-3">
      <div className="flex items-center justify-between gap-3 small font-semibold">
        <span>{type === 'cancellation' ? 'Cancellation' : 'Return'} · {label}</span>
        <span className="shrink-0 text-[#1B1D60]">{status === 'not_required' ? '—' : formatMoney(amount, currency)}</span>
      </div>
      {fee > 0 && <p className="mt-1 text-xs leading-5 text-[#65718b]">Includes {formatMoney(fee, currency)} in platform fees (including applicable GST).</p>}
      <p className="mt-1 text-xs leading-5 text-[#65718b]">
        {status === 'not_required' ? 'No refund is due for this request.' : 'The original purchase total is unchanged by this refund.'}
      </p>
    </div>;
  });
}
