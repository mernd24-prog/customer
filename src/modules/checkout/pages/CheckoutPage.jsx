import { useCallback, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import useCheckout from "../controllers/useCheckout";
import AppErrorBoundary from "../../../components/ui/AppErrorBoundary";
import { getPaymentProviderLabel } from "../utils/checkoutUtils";
import Seo from "../../../components/ui/Seo";
import ApiState from "../../../components/ui/ApiState";
import Breadcrumbs from "../../common/components/Breadcrumbs";
import OrderDetailLayout, {
  OrderDetailAside,
} from "../../orders/components/OrderDetailLayout";
import AddressSelection from "../components/AddressSelection";
import DiscountsSection from "../components/DiscountsSection";
import CheckoutSummary from "../components/CheckoutSummary";
import AddressEditModal from "../../common/components/address/AddressEditModal";
import GuestOtpAuthModal from "../../../components/ui/overlay/GuestOtpAuthModal";
import BaseModal from "../../../components/ui/overlay/BaseModal";
import Loader from "../../../components/ui/Loader";
import { CHECKOUT_PAGE_SKELETON } from "../../../components/ui/skeleton/layouts";
import { PageContainer } from "../../../components/ui/layout";
import { GoldButton } from "../../../components/ui/button/buttonSpecialized";
import { DynamicInput } from "../../../components/ui/input";
import { StockErrorAlert } from "../../../components/ui";
import ProfileTab from "../../account/pages/ProfileTab";

export default function CheckoutPage() {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const {
    navigate,
    currentUser,
    profileUser,
    profileCompletionIssues,
    showGuestOtpModal,
    setShowGuestOtpModal,
    cartState,
    quoteError,
    isPostPaymentProcessing,
    items,
    subtotal,
    shipping,
    total,
    paymentProvider,
    setPaymentProvider,
    paymentOptions,
    addresses,
    addressLabels,
    countries,
    states,
    cities,
    postalCodes,
    register,
    handleSubmit,
    setValue,
    watch,
    errors,
    useNewAddress,
    selectedAddressId,
    handleInvalidCheckout,
    handleAddNewAddress,
    handleCloseNewAddress,
    checkoutActionLoading,
    savingAddress,
    handleSaveShippingAddressOnly,
    submit,
    quoteData,
    quoteLoading,
    checkoutDialCodes,
    selectedCountry,
    selectedState,
    selectedCity,
    watchedPostalCode,
    deliverabilityBlockers,
    excludeBlockedItem,
    isBuyNowCheckout,
    couponCodeInput,
    couponError,
    appliedCouponCode,
    handleCouponCodeChange,
    applyCoupon,
    isCouponApplying,
    quoteShippingAddress,
  } = useCheckout();

  const handleCloseGuestOtp = useCallback(() => {
    setShowGuestOtpModal(false);
    if (!currentUser) navigate("/cart");
  }, [setShowGuestOtpModal, currentUser, navigate]);

  const handleSuccessGuestOtp = useCallback(() => {
    setShowGuestOtpModal(false);
  }, [setShowGuestOtpModal]);

  const handleExcludeUnavailableItems = useCallback(() => {
    if (isBuyNowCheckout) return;
    deliverabilityBlockers.forEach(excludeBlockedItem);
  }, [deliverabilityBlockers, excludeBlockedItem, isBuyNowCheckout]);

  const isAddressAvailable = Boolean(
    !useNewAddress &&
      addresses.length > 0 &&
      selectedAddressId &&
      quoteShippingAddress
  );
  const deliveryBlockerReasons = [
    ...new Set(
      deliverabilityBlockers.map((blocker) => {
        const reason = String(blocker.reason || "");
        if (/^delivery unavailable[.!]?$/i.test(reason.trim())) {
          return "Delivery unavailable";
        }
        if (/not deliverable|allowed pincode|pin ?code/i.test(reason)) {
          const postalCode = reason.match(/\b\d{6}\b/)?.[0];
          return `Delivery unavailable${postalCode ? ` to ${postalCode}` : ""}`;
        }
        return reason;
      }),
    ),
  ].filter(Boolean);
  const specificDeliveryReason = deliveryBlockerReasons.find((reason) =>
    reason.startsWith("Delivery unavailable to "),
  );
  const singleUnavailableProduct =
    items.length === 1 && deliverabilityBlockers.length === 1;
  const singleDeliveryUnavailable =
    singleUnavailableProduct &&
    deliveryBlockerReasons.some((reason) => reason.startsWith("Delivery unavailable"));
  const singleDeliveryPostalCode = specificDeliveryReason?.match(/\b\d{6}\b/)?.[0];
  const multipleDeliveryUnavailable =
    deliverabilityBlockers.length > 1 &&
    deliveryBlockerReasons.some((reason) => reason.startsWith("Delivery unavailable"));
  const multipleDeliveryPostalCode = singleDeliveryPostalCode;
  const deliveryReasonSummary = deliveryBlockerReasons
    .filter(
      (reason) =>
        reason !== "Delivery unavailable" || !specificDeliveryReason,
    )
    .join(", ");

  return (
    <AppErrorBoundary>
      {(checkoutActionLoading || isPostPaymentProcessing) && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--customer-cream)]">
          <Loader size="xl" />
        </div>
      )}

      <GuestOtpAuthModal
        open={showGuestOtpModal}
        onClose={handleCloseGuestOtp}
        onSuccess={handleSuccessGuestOtp}
      />

      <Seo title="Checkout | Sam Global" />

      <ApiState
        loading={
          cartState.loading ||
          (!cartState.lastFetchedAt && !cartState.error)
        }
        error={cartState.error}
        empty={items.length === 0}
        skeletonLayout={CHECKOUT_PAGE_SKELETON}
        skeletonContainerClass="bg-transparent pt-6 pb-8 sm:pt-8 sm:pb-12"
        emptyTitle="Your Cart is Empty"
        emptyText="Add products to your cart before checking out."
      >
        <PageContainer className="mt-0 mb-0" contentClassName="min-w-0">
          <form
            onSubmit={handleSubmit(submit, handleInvalidCheckout)}
            noValidate
          >
            <div className="mb-4 sm:mb-5">
              <Breadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Cart", href: "/cart" },
                  { label: "Checkout" },
                ]}
                heading="Checkout"
                rightContent={null}
              />
            </div>

            <DynamicInput
              unwrapped
              variant="uiHidden"
              type="hidden"
              value={String(useNewAddress)}
              registration={register("useNewAddress")}
            />

            <DynamicInput
              unwrapped
              variant="uiHidden"
              type="hidden"
              value={selectedAddressId || ""}
              registration={register("selectedAddressId")}
            />

            <OrderDetailLayout>
              <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:gap-6">
                {errors.root?.message && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errors.root.message}
                  </div>
                )}

                {currentUser && profileCompletionIssues.length > 0 && (
                  <StockErrorAlert
                    title="Complete your profile to place your order"
                    reasonSummary={profileCompletionIssues.join(" · ")}
                    actionLabel="Complete Profile"
                    onAction={() => setShowProfileModal(true)}
                  />
                )}

                {addresses.length === 0 && !useNewAddress && (
                  <StockErrorAlert
                    title="No delivery address saved"
                    reasonSummary="Add an address to calculate shipping and continue checkout."
                  />
                )}

                {deliverabilityBlockers.length > 0 && (
                  <StockErrorAlert
                    title={
                      singleDeliveryUnavailable
                        ? `This product can't be delivered${singleDeliveryPostalCode ? ` to ${singleDeliveryPostalCode}` : " to this address"}`
                        : multipleDeliveryUnavailable
                        ? `${deliverabilityBlockers.length} Items Unavailable for Delivery${multipleDeliveryPostalCode ? ` to ${multipleDeliveryPostalCode}` : ""}`
                        : deliverabilityBlockers.length === 1
                        ? "1 item is unavailable"
                        : `${deliverabilityBlockers.length} items are unavailable`
                    }
                    reasonSummary={
                      singleDeliveryUnavailable || multipleDeliveryUnavailable
                        ? ""
                        : deliveryReasonSummary
                    }
                    items={deliverabilityBlockers}
                    actionLabel={
                      !isBuyNowCheckout && items.length > 1
                        ? "Remove unavailable items"
                        : undefined
                    }
                    onAction={handleExcludeUnavailableItems}
                  />
                )}

                  {addresses.length > 0 && (
                    <AddressSelection
                      addresses={addresses}
                      selectedAddressId={selectedAddressId}
                      useNewAddress={useNewAddress}
                      setValue={setValue}
                      errors={errors}
                      countries={countries}
                      onAddNewAddress={handleAddNewAddress}
                      quoteError={quoteError}
                    />
                  )}

                  {addresses.length === 0 && !useNewAddress && (
                    <div className="rounded-lg border border-dashed border-[#D9B86D] bg-[#FFFDF8] px-4 py-8 text-center sm:px-6">
                      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#F5E9C9] text-[#1B1D60] sm:size-14">
                        <MapPin size={22} />
                      </div>

                      <h3 className="text-base font-bold leading-6 text-[#1B1D60] sm:text-[1.05rem]">
                        No addresses saved yet
                      </h3>

                      <p className="mt-2 text-sm leading-5 text-[#64708A]">
                        Please add address to continue.
                      </p>

                      <GoldButton
                        onClick={handleAddNewAddress}
                        leftIcon={<Plus size={24} />}
                        className="mt-5 w-full max-w-[200px]"
                      >
                        Add Address
                      </GoldButton>
                    </div>
                  )}

                  {useNewAddress && (
                    <AddressEditModal
                      isOpen={true}
                      onClose={handleCloseNewAddress}
                      onSave={handleSaveShippingAddressOnly}
                      form={{
                        register,
                        setValue,
                        watch,
                        formState: { errors },
                      }}
                      idPrefix="shipping"
                      loading={savingAddress}
                      countries={countries}
                      states={states}
                      cities={cities}
                      postalCodes={postalCodes}
                      dialCodes={checkoutDialCodes}
                      selectedCountry={selectedCountry}
                      selectedState={selectedState}
                      selectedCity={selectedCity}
                      selectedPostalCode={watchedPostalCode}
                      addressLabels={addressLabels}
                      title="Shipping Address"
                      submitLabel="Save Address"
                      icon={MapPin}
                    />
                  )}

                  <DiscountsSection
                    couponCodeInput={couponCodeInput}
                    couponError={couponError}
                    appliedCouponCode={appliedCouponCode}
                    onCouponCodeChange={handleCouponCodeChange}
                    onApplyCoupon={applyCoupon}
                    isCouponApplying={isCouponApplying}
                    quoteLoading={quoteLoading}
                  />
              </div>

              <OrderDetailAside>
                <CheckoutSummary
                  items={items}
                  subtotal={subtotal}
                  shipping={shipping}
                  shippingUnavailable={
                    !quoteShippingAddress ||
                    deliverabilityBlockers.length > 0
                  }
                  total={total}
                  quote={quoteData}
                  quoteLoading={quoteLoading || isCouponApplying}
                  quoteError={quoteError}
                  loading={checkoutActionLoading}
                  paymentOptions={paymentOptions}
                  selectedPaymentProvider={paymentProvider}
                  onPaymentProviderChange={setPaymentProvider}
                  getPaymentProviderLabel={getPaymentProviderLabel}
                  disabled={
                    Boolean(quoteError) ||
                    isCouponApplying ||
                    deliverabilityBlockers.length > 0 ||
                    !isAddressAvailable ||
                    profileCompletionIssues.length > 0
                  }
                />
              </OrderDetailAside>
            </OrderDetailLayout>
          </form>
          {showProfileModal && (
            <BaseModal
              onClose={() => setShowProfileModal(false)}
              maxWidth="max-w-2xl"
              className="max-h-[calc(100dvh-24px)]"
            >
              <div className="px-4 py-5 sm:px-6 sm:py-6">
                <div className="mb-4 pr-8">
                  <h2 className="text-lg font-bold text-[#1B1D60] sm:text-xl">
                    Complete your profile
                  </h2>
                  <p className="mt-1 text-sm text-[#64708A]">
                    Add your name and verify your email to continue checkout.
                  </p>
                </div>
                <ProfileTab
                  user={profileUser || currentUser}
                  startInEditMode
                  onProfileComplete={() => setShowProfileModal(false)}
                />
              </div>
            </BaseModal>
          )}
        </PageContainer>
      </ApiState>
    </AppErrorBoundary>
  );
}
