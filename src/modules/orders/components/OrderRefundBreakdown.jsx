import { formatMoney } from "../../../utils/ecommerce";

export default function OrderRefundBreakdown({
  title = "Estimated refundable amount",
  amount = 0,
  currency = "INR",
  subtitle,
  rows = [],
  summaryRows = [],
  paidAmount,
  paidLabel = "Paid",
  paidSuffix = "",
  details = [],
  note,
  footer,
  amountClassName = "text-[#16803C]",
  className = "",
}) {
  return (
    <section className={`grid gap-2.5 rounded-lg border border-[#E7D9B8] bg-[#FFFBF0] p-2.5 sm:p-4 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-[#1B1D60] sm:text-sm">{title}</h3>
          {paidAmount !== undefined ? (
            <p className="text-[10px] leading-[1.35] text-[#5E6472] sm:text-[11px] sm:leading-4">
              {paidLabel} {formatMoney(paidAmount, currency)}{paidSuffix}
            </p>
          ) : subtitle && <p className="text-[10px] leading-[1.35] text-[#5E6472] sm:text-[11px] sm:leading-4">{subtitle}</p>}
        </div>
        <span className={`shrink-0 text-base font-extrabold sm:text-2xl ${amountClassName}`}>
          {formatMoney(amount, currency)}
        </span>
      </div>

      {summaryRows.length > 0 && (
        <div className="grid gap-1.5 border-t border-dashed border-[#E7D9B8] pt-2 text-[11px] sm:gap-2 sm:pt-2.5 sm:text-xs">
          {summaryRows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <span className={`min-w-0 break-words ${row.tone === "danger" ? "font-medium text-[#5E6472]" : row.tone === "pending" ? "font-medium text-[#8A6B25]" : "font-medium text-[#5E6472]"}`}>{row.label}</span>
              <span className={`shrink-0 font-bold ${row.tone === "danger" ? "text-red-600" : row.tone === "pending" ? "text-[#8A6B25]" : "text-[#1B1D60]"}`}>
                {row.sign || ""}{formatMoney(row.value, currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      {details.length > 0 && (
        <div className="grid gap-1.5 border-t border-[#E7D9B8] pt-2 text-[10px] sm:gap-2 sm:pt-2.5 sm:text-[11px]">
          {details.map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <span className="min-w-0 break-words text-[#5E6472]">{row.label}</span>
              <span className={`shrink-0 font-bold ${row.tone === "credit" ? "text-[#16803C]" : row.tone === "danger" ? "text-red-600" : row.tone === "pending" ? "text-[#8A6B25]" : "text-[#1B1D60]"}`}>
                {row.valueText || `${row.sign || ""}${formatMoney(row.value, currency)}${row.status ? ` · ${row.status}` : ""}`}
              </span>
            </div>
          ))}
        </div>
      )}

      {note && <p className="text-[10px] leading-snug text-[#5E6472] sm:text-[11px]">{note}</p>}

      {rows.length > 0 && (
        <div className="grid gap-1.5 border-t border-dashed border-[#E7D9B8] pt-2 text-[11px] sm:gap-2 sm:pt-2.5 sm:text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-3">
              <span className={`min-w-0 break-words ${row.tone === "muted" ? "font-medium text-[#5E6472]" : row.tone === "pending" ? "font-semibold text-[#8A6B25]" : "font-semibold text-[#2E2E2E]"}`}>{row.label}</span>
              <span className={`shrink-0 font-bold ${row.tone === "muted" ? "text-red-600" : row.tone === "pending" ? "text-[#8A6B25]" : row.tone === "credit" ? "text-[#1B1D60]" : "text-[#5E6472]"}`}>
                {row.tone === "muted" ? "− " : row.tone === "credit" && row.value > 0 && !row.noPlus ? "+ " : ""}
                {row.displayValue || formatMoney(Math.abs(Number(row.value || 0)), currency)}
              </span>
            </div>
          ))}
        </div>
      )}

      {footer && <div className="text-[10px] leading-snug text-[#5E6472] sm:text-[11px]">{footer}</div>}
    </section>
  );
}
