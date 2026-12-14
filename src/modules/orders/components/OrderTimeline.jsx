import ReturnQcReview from "./ReturnQcReview";

import { AlertTriangle, Check, X } from "lucide-react";
import { useMemo } from "react";

import {
  dateTime,
  TIMELINE_STEPS,
  STATUS_RANK,
  getCancellationSteps,
  getReturnSteps,
} from "../utils/orderTimelineUtils";

import { formatDate } from "../utils/orderItems";

export function OrderTimeline({
  isReplacement = false,
  isCancelled,
  isReturned,
  groupCancellation,
  resolvedGroupReturn,
  group,
  events,
  currentRank,
  shipment,
  expectedDelivery,
  currency,
  formatMoney,
  isCodOrder,
}) {
  const shipmentFailure = useMemo(() => {
    const failedStatuses = new Set([
      "failed",
      "delivery_failed",
      "failed_delivery",
      "shipment_failed",
      "undeliverable",
    ]);
    const failureEvent = (events || []).find((event) =>
      failedStatuses.has(
        String(event?.status || event?.to_status || event?.toStatus || "")
          .trim()
          .toLowerCase(),
      ),
    );
    const shipmentStatus = String(
      shipment?.status || shipment?.shipmentStatus || shipment?.deliveryStatus || "",
    ).toLowerCase();
    const itemFailed = (group?.items || []).some((item) =>
      failedStatuses.has(
        String(item?.delivery_status || item?.deliveryStatus || item?.effective_status || "").toLowerCase(),
      ),
    );
    if (!failureEvent && !failedStatuses.has(shipmentStatus) && !itemFailed) return null;

    const explicitSellerNote =
      failureEvent?.sellerNote ||
      failureEvent?.seller_note ||
      failureEvent?.metadata?.sellerNote ||
      failureEvent?.metadata?.seller_note ||
      (String(failureEvent?.source || "").toLowerCase() === "seller_panel"
        ? failureEvent?.note || failureEvent?.location
        : "") ||
      shipment?.sellerNote ||
      shipment?.seller_note ||
      shipment?.metadata?.sellerNote ||
      shipment?.metadata?.seller_note ||
      (group?.items || []).map((item) => item?.sellerNote || item?.seller_note).find(Boolean);
    const rawReason =
      explicitSellerNote ||
      failureEvent?.metadata?.failureReason ||
      failureEvent?.metadata?.reason ||
      failureEvent?.failureReason ||
      failureEvent?.failure_reason ||
      failureEvent?.reason ||
      failureEvent?.note ||
      failureEvent?.location ||
      shipment?.failureReason ||
      shipment?.failure_reason ||
      shipment?.failureNote ||
      shipment?.failure_note ||
      shipment?.reason ||
      (group?.items || []).map((item) => item?.failureReason || item?.failure_reason || item?.delivery_note || item?.deliveryNote).find(Boolean) ||
      "";
    const reason = String(rawReason).trim();
    return {
      time: failureEvent?.event_time || failureEvent?.created_at || null,
      label: explicitSellerNote ? "Seller note" : "Delivery update",
      reason: reason
        ? reason
        : "The delivery could not be completed. Contact support for the latest update.",
    };
  }, [events, group, shipment]);

  const stepsToRender = useMemo(() => {
    if (isCancelled || isReturned) {
      if (isCancelled) {
        return getCancellationSteps(
          groupCancellation,
          group,
          currency,
          formatMoney,
          isCodOrder,
        );
      }

      return getReturnSteps(
        resolvedGroupReturn,
        group,
        currency,
        formatMoney,
        isCodOrder,
      );
    }

    return null;
  }, [
    isCancelled,
    isReturned,
    groupCancellation,
    resolvedGroupReturn,
    group,
    currency,
    formatMoney,
    isCodOrder,
  ]);

  // Cancelled and returned order timeline
  if (stepsToRender) {
    return (
      <div className="min-w-0">
      <div className="flex min-w-0 flex-col md:flex-row md:items-start md:justify-center">
        {stepsToRender.map((step, stepIndex) => {
          const isCompleted = step.completed;

          const isCancelledStep =
            step.status === "cancelled" ||
            step.status === "cancellation_requested" || step.exception;

          const isLast = stepIndex === stepsToRender.length - 1;
          const lineDelay = `${stepIndex * 0.35}s`;
          const ballDelay = `${stepIndex * 0.35}s`;

          const displayTime = step.time ? dateTime(step.time) : null;

          const isNextStepCompleted =
            stepIndex < stepsToRender.length - 1 &&
            stepsToRender[stepIndex + 1].completed;

          const nextIsCancelled =
            stepIndex < stepsToRender.length - 1 &&
            (stepsToRender[stepIndex + 1].status === "cancelled" ||
              stepsToRender[stepIndex + 1].status ===
                "cancellation_requested");

          const lineColor = nextIsCancelled
            ? "bg-[#E53935]"
            : "bg-[#26A541]";

          return (
            <div
              key={step.status}
              className="relative min-w-0 pb-6 pl-7 last:pb-0 md:flex-1 md:pb-0 md:pl-0 md:pt-7 md:text-center"
            >
              {!isLast && (
                <span className="absolute left-[7px] top-[10px] bottom-[-14px] z-0 w-[2px] bg-[#E0E0E0] md:bottom-auto md:left-1/2 md:right-[-50%] md:top-[7px] md:h-[2px] md:w-auto" />
              )}

              {!isLast && isCompleted && isNextStepCompleted && (
                <span
                  className={`absolute left-[7px] top-[10px] bottom-[-14px] z-0 w-[2px] origin-top animate-timeline-line md:bottom-auto md:left-1/2 md:right-[-50%] md:top-[7px] md:h-[2px] md:w-auto md:origin-left ${lineColor}`}
                  style={{ animationDelay: lineDelay }}
                />
              )}

              {isCompleted ? (
                <span
                  className={`absolute left-0 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded-full ${
                    isCancelledStep
                      ? "animate-ball-fill-red"
                      : "animate-ball-fill-green"
                  } ${
                    isLast || !isNextStepCompleted
                      ? "animate-timeline-pulse"
                      : ""
                  } md:left-1/2 md:top-0 md:-translate-x-1/2`}
                  style={{ animationDelay: ballDelay }}
                >
                  {step.exception ? (
                    <AlertTriangle className="h-2.5 w-2.5 stroke-[3] text-current" />
                  ) : isCancelledStep ? (
                    <X className="h-2.5 w-2.5 stroke-[3] text-current" />
                  ) : (
                    <Check className="h-2.5 w-2.5 stroke-[3] text-current" />
                  )}
                </span>
              ) : (
                <span className="absolute left-0 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded-full border border-[#D7D7D7] bg-[#F5F5F5] md:left-1/2 md:top-0 md:-translate-x-1/2">
                  <Check className="h-2.5 w-2.5 stroke-[2] text-[#B0B0B0]" />
                </span>
              )}

              <div className="min-w-0 md:px-2">
                <p
                  className={`text-sm font-semibold md:text-center ${
                    isCompleted
                      ? isCancelledStep
                        ? "text-[#E53935]"
                        : "text-[#2E2E2E]"
                      : "text-[#6F7480]"
                  }`}
                >
                  {isReplacement && !stepsToRender
                  ? ({ confirmed: "Replacement being prepared", shipped: "Replacement dispatched", in_transit: "Replacement in transit", delivered: "Replaced" }[step.status] || step.label)
                  : step.label}
                </p>

                {isCompleted && displayTime && (
                  <p className="mt-1 text-[11px] font-medium text-[#6F7480] md:text-center">
                    {displayTime}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {stepsToRender.filter(step => step.exception && step.notice).map(step => (
        <div
          key={`${step.status}-notice`}
          role="status"
          className="mt-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-900">{step.status === "pickup_failed" ? "Awaiting pickup arrangements" : step.status === "doorstep_qc" ? "Inspection update" : "Refund update"}</p>
            <p className="mt-1 text-xs leading-5 text-amber-900">{step.notice}</p>
          </div>
        </div>
      ))}
      {isReturned && ["qc_failed", "qc_failure_upheld"].includes(resolvedGroupReturn?.status) && <ReturnQcReview request={resolvedGroupReturn} />}
      </div>
    );
  }

  // Regular order tracking timeline
  const regularSteps = shipmentFailure
    ? [
        ...TIMELINE_STEPS.filter(
          (step) => currentRank >= STATUS_RANK[step.status],
        ),
        { status: "delivery_failed", label: "Delivery Failed" },
      ]
    : TIMELINE_STEPS;

  return (
    <div className="min-w-0">
    <div className="flex min-w-0 flex-col md:flex-row md:items-start md:justify-center">
      {regularSteps.map((step, stepIndex) => {
        const isFailureStep = step.status === "delivery_failed";
        const stepRank = STATUS_RANK[step.status];
        const isCompleted = isFailureStep || currentRank >= stepRank;

        const matchingEvent = isCompleted
          ? isFailureStep
            ? events?.find((event) =>
                ["failed", "delivery_failed", "failed_delivery", "shipment_failed", "undeliverable"].includes(
                  String(event?.status || event?.to_status || event?.toStatus || "").toLowerCase(),
                ),
              )
            : events?.find(
              (e) =>
                e.status === step.status ||
                e.to_status === step.status ||
                e.toStatus === step.status ||
                (step.status === "delivered" &&
                  (e.status === "delivered" ||
                    e.to_status === "delivered" ||
                    e.toStatus === "delivered" ||
                    e.status === "fulfilled" ||
                    e.to_status === "fulfilled" ||
                    e.reason === "seller_marked_delivered" ||
                    e.status === "completed" ||
                    e.to_status === "completed")) ||
                (step.status === "in_transit" &&
                  (e.status === "in_transit" ||
                    e.to_status === "in_transit" ||
                    e.status === "out_for_delivery" ||
                    e.to_status === "out_for_delivery")) ||
                (step.status === "shipped" &&
                  (e.status === "picked_up" ||
                    e.to_status === "picked_up" ||
                    e.status === "shipped" ||
                    e.to_status === "shipped")) ||
                (step.status === "confirmed" &&
                  (e.status === "initiated" ||
                    e.to_status === "initiated" ||
                    e.status === "pending_payment" ||
                    e.to_status === "pending_payment" ||
                    e.status === "confirmed" ||
                    e.to_status === "confirmed")),
            )
          : null;

        const displayTime = matchingEvent
          ? dateTime(
              matchingEvent.event_time ||
                matchingEvent.created_at ||
                matchingEvent.createdAt,
            )
          : null;

        const isExpectedDelivery =
          step.status === "delivered" ||
          step.status === "out_for_delivery";

        const showExpected =
          !isCompleted && isExpectedDelivery && expectedDelivery;

        const nextStep = regularSteps[stepIndex + 1];
        const isNextFailed = nextStep?.status === "delivery_failed";
        const isNextStepCompleted = Boolean(
          nextStep &&
            (nextStep.status === "delivery_failed" ||
              currentRank >= STATUS_RANK[nextStep.status]),
        );

        const isLast = stepIndex === regularSteps.length - 1;
        const lineDelay = `${stepIndex * 0.35}s`;
        const ballDelay = `${stepIndex * 0.35}s`;

        const isCurrentActive =
          isCompleted && (!isNextStepCompleted || isLast);

        let fallbackTime = isFailureStep
          ? shipmentFailure?.time
          : shipment?.updated_at;

        if (step.status === "confirmed") {
          fallbackTime =
            group?.items?.[0]?.created_at ||
            group?.items?.[0]?.createdAt ||
            fallbackTime;
        }

        const finalDisplayTime =
          displayTime || (fallbackTime ? dateTime(fallbackTime) : null);

        return (
          <div
            key={step.status}
            className="relative min-w-0 pb-6 pl-7 last:pb-0 md:flex-1 md:pb-0 md:pl-0 md:pt-7 md:text-center"
          >
            {!isLast && (
              <span className="absolute left-[7px] top-[10px] bottom-[-14px] z-0 w-[2px] bg-[#E0E0E0] md:bottom-auto md:left-1/2 md:right-[-50%] md:top-[7px] md:h-[2px] md:w-auto" />
            )}

            {!isLast && isCompleted && isNextStepCompleted && (
              <span
                className={`absolute left-[7px] top-[10px] bottom-[-14px] z-0 w-[2px] origin-top animate-timeline-line md:bottom-auto md:left-1/2 md:right-[-50%] md:top-[7px] md:h-[2px] md:w-auto md:origin-left ${isNextFailed ? "bg-red-500" : "bg-[#26A541]"}`}
                style={{ animationDelay: lineDelay }}
              />
            )}

            {isCompleted ? (
              <span
                className={`absolute left-0 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded-full ${isFailureStep ? "bg-red-600 text-white" : "animate-ball-fill-green"} ${
                  isFailureStep
                    ? "animate-timeline-pulse-red"
                    : isCurrentActive
                      ? "animate-timeline-pulse"
                      : ""
                } md:left-1/2 md:top-0 md:-translate-x-1/2`}
                style={{ animationDelay: ballDelay }}
              >
                {isFailureStep ? <AlertTriangle className="h-2.5 w-2.5 stroke-[3] text-current" /> : <Check className="h-2.5 w-2.5 stroke-[3] text-current" />}
              </span>
            ) : (
              <span className="absolute left-0 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded-full border border-[#D7D7D7] bg-[#F5F5F5] md:left-1/2 md:top-0 md:-translate-x-1/2">
                <Check className="h-2.5 w-2.5 stroke-[2] text-[#B0B0B0]" />
              </span>
            )}

            <div className="min-w-0 md:px-2">
              <p
                className={`text-sm font-semibold md:text-center ${
                  isFailureStep ? "text-red-700" : isCompleted ? "text-[#2E2E2E]" : "text-[#6F7480]"
                }`}
              >
                {isReplacement && !stepsToRender
                  ? ({ confirmed: "Replacement being prepared", shipped: "Replacement dispatched", in_transit: "Replacement in transit", delivered: "Replaced" }[step.status] || step.label)
                  : step.label}
              </p>

              {isFailureStep ? (
                finalDisplayTime && <p className="mt-1 text-xs font-medium text-red-700 md:text-center">{finalDisplayTime}</p>
              ) : isCompleted ? (
                finalDisplayTime ? (
                  <p className="mt-1 text-xs font-medium text-[#1B1D60] md:text-center">
                    {finalDisplayTime}
                  </p>
                ) : null
              ) : showExpected ? (
                <p className="mt-1 text-xs font-medium text-[#1B1D60] md:text-center">
                  Expected by {formatDate(expectedDelivery)}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
    {shipmentFailure && (
      <div className="mt-4 flex min-w-0 items-start gap-2.5 rounded-lg border border-red-200 bg-white px-3 py-2.5 text-left sm:gap-3 sm:px-4 sm:py-3">
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-red-800">{shipmentFailure.label}</p>
          <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-[#5E6472]">{shipmentFailure.reason}</p>
        </div>
      </div>
    )}
    </div>
  );
}
