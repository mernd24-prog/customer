import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  RefreshCw,
} from "lucide-react";
import Seo from "../../../components/ui/Seo";
import ApiState from "../../../components/ui/ApiState";
import Breadcrumbs from "../../common/components/Breadcrumbs";
import {
  GoldOutlineButton,
  PillButton,
} from "../../../components/ui/button/buttonSpecialized";
import { fetchOrderById } from "../../orders/slices/orderSlice";
import { fetchMe } from "../../../features/user/userSlice";
import { reconcilePayment } from "../../../features/payment/paymentSlice";
import { paymentPayload } from "../../../utils/razorpay";

import {
  findFetchedOrder,
  getDeliveryDateRange,
  formatOrderDate,
  getOrderNumber,
} from "../../../utils/orderHelpers";

import {
  decodeRouteToken,
  getOpaqueOrderPath,
  getOpaquePaymentResultPath,
} from "../../../utils/routeTokens";

import PageContainer from "../../../components/ui/layout/PageContainer";
import PaymentStatusCard from "../components/PaymentStatusCard";

export function PaymentResultPage() {
  const dispatch = useDispatch();
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentCheckMessage, setPaymentCheckMessage] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const orderState = useSelector((state) => state.order);
  const userState = useSelector((state) => state.user);

  const [searchParams] = useSearchParams();

  const orderTokenPayload = decodeRouteToken(searchParams.get("o"), "order");
  const orderId = orderTokenPayload?.id || searchParams.get("orderId");
  const reason = searchParams.get("reason") || "";

  useEffect(() => {
    if (!searchParams.get("orderId") || !orderId) return;

    const status = location.pathname.includes("/payment/failed")
      ? "failed"
      : "success";

    navigate(getOpaquePaymentResultPath(status, orderId, reason), {
      replace: true,
    });
  }, [location.pathname, navigate, orderId, reason, searchParams]);

  const order = findFetchedOrder(orderState, orderId);
  const displayOrderRef = getOrderNumber(order) || orderId;
  const currentUser = userState.current || userState.data || {};

  const orderStatus = String(
    order?.status || order?.orderStatus || "",
  ).toLowerCase();

  const paymentStatus = String(
    order?.paymentStatus || order?.payment_status || "",
  ).toLowerCase();

  const isCod =
    String(
      order?.paymentProvider ||
        order?.payment_provider ||
        order?.paymentMethod ||
        "",
    ).toLowerCase() === "cod";

  const isConfirmed =
    Boolean(order) &&
    (isCod ? paymentStatus === "authorized" : paymentStatus === "captured") &&
    !["pending_payment", "payment_failed"].includes(orderStatus);

  const isActuallyFailed =
    paymentStatus === "failed" || orderStatus === "payment_failed";

  const isPending = Boolean(orderId) && !isConfirmed && !isActuallyFailed;

  const deliveryDateRange = getDeliveryDateRange(order || {});

  const deliveryLabel = deliveryDateRange
    ? deliveryDateRange.minDate
      ? `${formatOrderDate(deliveryDateRange.minDate)} – ${formatOrderDate(
          deliveryDateRange.maxDate,
        )}`
      : formatOrderDate(deliveryDateRange.maxDate)
    : "To be confirmed";

  useEffect(() => {
    if (!orderId) return;
    dispatch(fetchOrderById({ orderId }));
  }, [dispatch, orderId]);

  useEffect(() => {
    if (!orderId || !isPending) return undefined;

    const interval = window.setInterval(() => {
      dispatch(fetchOrderById({ orderId }));
    }, 3000);

    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
    }, 30000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [dispatch, isPending, orderId]);

  useEffect(() => {
    if (!currentUser?.id && !currentUser?._id && !userState.loading) {
      dispatch(fetchMe());
    }
  }, [currentUser?._id, currentUser?.id, dispatch, userState.loading]);

  const status = isConfirmed
    ? "success"
    : isActuallyFailed
      ? "failed"
      : "pending";

  const breadcrumbItems = [
    {
      label: "Home",
      href: "/",
    },
    {
      label: "Cart",
      href: "/cart",
    },
    {
      label: "Checkout",
    },
    {
      label:
        status === "success"
          ? "Order Placed"
          : status === "failed"
            ? "Payment Failed"
            : "Payment Pending",
    },
  ];

  if (!orderId) {
    return (
      <>
        <Seo title="Payment Status | Sam Global" />

        <PageContainer>
          <div className="flex min-h-[60vh] w-full items-center justify-center">
            <div className="w-full max-w-md rounded-[var(--customer-radius)] border border-border bg-white p-8 text-center">
              <h1 className="text-2xl font-bold text-ink">
                Order reference missing
              </h1>

              <p className="mt-2 text-sm text-muted">
                Open My Orders to check whether an order was created.
              </p>

              <PillButton onClick={() => navigate("/orders")} className="mt-5">
                View Orders
              </PillButton>
            </div>
          </div>
        </PageContainer>
      </>
    );
  }

  const title =
    status === "success"
      ? "Order Placed Successfully!"
      : status === "failed"
        ? "Payment Failed"
        : reason === "dismissed"
          ? "Payment Not Completed"
          : "Payment Confirmation Pending";

  const description =
    status === "success" ? (
      <>
        Thank You for Shopping with Sam Global.
        <br className="hidden sm:block" />
        Your order has been received and is being prepared for shipment.
      </>
    ) : status === "failed" ? (
      "Payment was not confirmed. Your order is saved. Check its status before retrying, and please do not pay twice."
    ) : reason === "dismissed" ? (
      "You closed Razorpay before payment completed. Your order is saved; check its status before retrying, and please do not pay twice."
    ) : (
      "Payment confirmation is still pending. You can check the status here. Please do not pay twice."
    );

  const paymentActionClassName =
    "justify-center !text-[#17145f] hover:!text-[#17145f]";
  const paymentMessageIsConfirmed = /confirmed/i.test(paymentCheckMessage);
  const paymentMessageNeedsReview = /review/i.test(paymentCheckMessage);
  const PaymentMessageIcon = paymentMessageIsConfirmed
    ? CheckCircle2
    : paymentMessageNeedsReview
      ? Info
      : AlertCircle;
  const paymentMessageStyle = paymentMessageIsConfirmed
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : "border-amber-200 bg-amber-50 text-amber-900";
  const actionButton = (
    <GoldOutlineButton
      shape="circle"
      size="sm"
      rightIcon={<ArrowRight />}
      className={paymentActionClassName}
      onClick={() => {
        if (!orderId) {
          navigate("/orders");
          return;
        }
        if (status === "failed" || reason === "dismissed") {
          navigate("/orders");
          return;
        }
        dispatch(fetchOrderById({ orderId }))
          .unwrap()
          .catch(() => null)
          .finally(() => navigate(getOpaqueOrderPath(orderId)));
      }}
    >
      {status === "success"
        ? "View order details"
        : status === "failed" || reason === "dismissed"
          ? "All pending orders"
          : "View order status"}
    </GoldOutlineButton>
  );

  const paymentActions = (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        {status !== "success" && !isCod && (
          <GoldOutlineButton
            shape="circle"
            size="sm"
            disabled={checkingPayment}
            className={paymentActionClassName}
            rightIcon={
              <RefreshCw
                className={checkingPayment ? "animate-spin" : ""}
                size={16}
              />
            }
            onClick={async () => {
              if (checkingPayment) return;
              setCheckingPayment(true);
              setPaymentCheckMessage("");
              try {
                const result = paymentPayload(
                  await dispatch(reconcilePayment({ orderId })).unwrap(),
                );
                setPaymentCheckMessage(
                  result.reviewRequired
                    ? "Payment is under finance review. Please wait before trying again."
                    : result.status === "captured"
                      ? "Payment is confirmed. Your order status is being refreshed."
                      : "Payment is still pending. Please do not pay twice.",
                );
                await dispatch(fetchOrderById({ orderId })).unwrap();
              } catch (error) {
                setPaymentCheckMessage(
                  error.message ||
                    "Unable to check payment status. Please try again shortly.",
                );
              } finally {
                setCheckingPayment(false);
              }
            }}
          >
            {checkingPayment ? "Checking..." : "Check payment status"}
          </GoldOutlineButton>
        )}
        {actionButton}
      </div>
      {paymentCheckMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`flex w-fit max-w-full items-start gap-2 rounded-lg border px-4 py-3 text-left text-xs leading-relaxed sm:text-sm ${paymentMessageStyle}`}
        >
          <PaymentMessageIcon
            aria-hidden="true"
            size={17}
            className="mt-0.5 shrink-0"
          />
          <span className="min-w-0">{paymentCheckMessage}</span>
        </div>
      )}
    </div>
  );

  return (
    <>
      <Seo
        title={
          status === "success"
            ? "Payment Successful | Sam Global"
            : status === "failed"
              ? "Payment Failed | Sam Global"
              : "Payment Status | Sam Global"
        }
      />

      <PageContainer>
        <ApiState
          loading={orderState.loading && !order}
          error={orderState.error && !order}
          empty={!order}
        >
          <div className="grid gap-6 xl:gap-12">
            <section>
              <Breadcrumbs
                items={breadcrumbItems}
                className="mb-6 flex flex-wrap items-center gap-[10px] sm:mb-8 sm:gap-[12px] lg:gap-[15px]"
              />
            </section>

            <div className="mx-auto flex w-full justify-center">
              <div className="w-full max-w-3xl">
                <PaymentStatusCard
                  status={status}
                  title={title}
                  description={description}
                  action={paymentActions}
                  orderRef={displayOrderRef}
                  deliveryLabel={
                    status === "success" ||
                    (deliveryLabel && deliveryLabel !== "To be confirmed")
                      ? deliveryLabel
                      : null
                  }
                />
              </div>
            </div>
          </div>
        </ApiState>
      </PageContainer>
    </>
  );
}
