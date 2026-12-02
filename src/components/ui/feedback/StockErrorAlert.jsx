import { GoldOutlineButton } from "../button/buttonSpecialized";

export default function StockErrorAlert({
  title,
  reasonSummary,
  items = [],
  actionLabel,
  onAction,
  actionClassName = "",
  onItemClick,
  className = "",
}) {
  const itemNameClass =
    items.length === 1
      ? "inline-block max-w-full truncate align-bottom"
      : "inline-block max-w-[50%] truncate align-bottom";

  return (
    <section
      role="alert"
      aria-live="polite"
      className={`rounded-lg border border-red-200 bg-gradient-to-r from-red-50 to-white px-4 py-2 sm:px-5 sm:py-2.5 ${className}`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center sm:h-10 sm:w-10">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-7 w-7 sm:h-8 sm:w-8"
            >
              <path
                d="M10.27 3.86a2 2 0 0 1 3.46 0l8.1 14.02A2 2 0 0 1 20.1 21H3.9a2 2 0 0 1-1.73-3.12l8.1-14.02Z"
                fill="#DC2626"
              />
              <path
                d="M12 9v4"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="17" r="1" fill="white" />
            </svg>
          </div>

          <div className="min-w-0 flex-1 border-l border-red-200 pl-3 sm:pl-4">
            <h3 className="text-sm font-bold leading-5 text-red-700 sm:text-base">
              {title}
              {reasonSummary && (
                <span className="ml-1 font-semibold">({reasonSummary})</span>
              )}
            </h3>
            {items.length > 0 && (
              <div className="mt-0 min-w-0 truncate whitespace-nowrap text-xs leading-4 text-slate-700 sm:text-sm">
                {items.map((item, index) => (
                  <span key={item.lineKey || item.productId || index}>
                    {index > 0 && (
                      <span
                        aria-hidden="true"
                        className="mx-2 inline-block h-4 w-px align-middle bg-red-200"
                      />
                    )}
                    {onItemClick ? (
                      <button
                        type="button"
                        onClick={() => onItemClick(item)}
                        className={`text-left font-semibold text-[#1B1D60] hover:text-red-700 hover:underline focus-visible:outline-none focus-visible:underline ${itemNameClass}`}
                      >
                        {item.title || item.name || "Product"}
                      </button>
                    ) : (
                      <span
                        className={`font-semibold text-[#1B1D60] ${itemNameClass}`}
                      >
                        {item.title || item.name || "Product"}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {actionLabel && onAction && (
          <GoldOutlineButton
          size='xs'
          
            onClick={onAction}
            className={`border !border-red-400  !text-red-700 hover:!bg-red-50${actionClassName}`}
          >
            {actionLabel}
          </GoldOutlineButton>
        )}
      </div>
    </section>
  );
}
