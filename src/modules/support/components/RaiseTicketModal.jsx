import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ticket, Sparkles, Info } from "lucide-react";

import ConfirmModal from "../../../components/ui/overlay/ConfirmModal";
import CustomDropdown from "../../../components/ui/CustomDropdown";
import FormField from "../../../components/ui/FormField";
import { useAuthModal } from "../../../modules/auth/context/AuthModalContext";
import { useSupportController } from "../controllers/useSupportController";
import { raiseTicketSchema } from "../../../validations/validationSchemas";

const CUSTOMER_SUPPORT_CATEGORIES = [
  { value: "ORDER_ISSUE", label: "Order Issue" },
  { value: "DELIVERY_ISSUE", label: "Delivery Issue" },
  { value: "PAYMENT_ISSUE", label: "Payment Issue" },
  { value: "REFUND_RETURN_ISSUE", label: "Return & Refund" },
  { value: "PRODUCT_ISSUE", label: "Product Issue" },
  { value: "ACCOUNT_ISSUE", label: "Account Issue" },
  { value: "OTHER", label: "Other" },
];

const INITIAL_FORM = {
  category: "ORDER_ISSUE",
  subject: "",
  message: "",
};
const MAX_SUBJECT_LENGTH = 220;
const MAX_MESSAGE_LENGTH = 5000;

export function RaiseTicketModal() {
  const {
    raiseTicketModalOpen,
    raiseTicketModalData,
    handleCloseRaiseTicketModal,
    submitTicket,
    supportSubmitting,
  } = useSupportController();

  const user = useSelector((state) => state.auth.current);
  const isSignedIn = Boolean(user);
  const { openAuthModal } = useAuthModal();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(raiseTicketSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: INITIAL_FORM,
  });
  const subjectValue = watch("subject", "");
  const messageValue = watch("message", "");
  const categoryValue = watch("category", INITIAL_FORM.category);
  const isFromAiChat = Boolean(
    raiseTicketModalData?.subject || raiseTicketModalData?.message,
  );

  // Form Hydration Lifecycle
  useEffect(() => {
    if (raiseTicketModalOpen) {
      if (raiseTicketModalData) {
        reset({
          category: raiseTicketModalData.category || INITIAL_FORM.category,
          subject: raiseTicketModalData.subject || "",
          message: raiseTicketModalData.message || "",
        });
      } else {
        reset(INITIAL_FORM);
      }
    }
  }, [raiseTicketModalOpen, raiseTicketModalData, reset]);

  const handleCategoryChange = (val) => {
    setValue("category", val, { shouldDirty: true, shouldValidate: true });
  };

  const onValidSubmit = async (form) => {
    if (!isSignedIn) {
      openAuthModal?.();
      return;
    }
    const success = await submitTicket(form);
    if (success) {
      reset(INITIAL_FORM);
    }
  };

  return (
    <ConfirmModal
      open={raiseTicketModalOpen}
      title="Raise a Support Ticket"
      description="Our support team will respond to your query directly."
      confirmLabel={supportSubmitting ? "Submitting..." : "Submit Ticket"}
      confirmLoading={supportSubmitting}
      confirmLoadingLabel="Submitting ticket…"
      confirmDisabled={supportSubmitting}
      cancelLabel="Cancel"
      onConfirm={handleSubmit(onValidSubmit)}
      onCancel={handleCloseRaiseTicketModal}
      icon={Ticket}
      iconBgClassName="bg-amber-50"
      iconClassName="text-[#CE9F2D]"
      iconSize={20}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        {/* AI Chat Pre-fill Alert */}
        {isFromAiChat && (
          <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
            <Sparkles size={16} className="text-[#CE9F2D] shrink-0" />
            <span className="leading-relaxed">
              Details have been pre-filled from your AI chat. You can review or
              edit before submitting.
            </span>
          </div>
        )}

        <CustomDropdown
          label="Issue Category"
          options={CUSTOMER_SUPPORT_CATEGORIES}
          value={categoryValue}
          onChange={handleCategoryChange}
          placeholder="Select Category"
        />

        <div className="space-y-1">
          <FormField
            id="support-ticket-subject"
            name="subject"
            label="Subject"
            registration={register("subject")}
            maxLength={MAX_SUBJECT_LENGTH}
            required
            error={errors.subject}
            reserveErrorSpace={false}
            placeholder="e.g. Order #1234 Delivery Delay"
          />
          <div className="text-right text-xs text-slate-500">
            {subjectValue.length}/{MAX_SUBJECT_LENGTH}
          </div>
        </div>

        <div className="space-y-1">
          <FormField
            as="textarea"
            id="support-ticket-message"
            name="message"
            label="Detailed Description"
            registration={register("message")}
            maxLength={MAX_MESSAGE_LENGTH}
            required
            error={errors.message}
            reserveErrorSpace={false}
            rows={4}
            placeholder="Describe your issue with order numbers, items, or screenshots..."
          />
          <div className="text-right text-xs text-slate-500">
            {messageValue.length.toLocaleString()}/{MAX_MESSAGE_LENGTH.toLocaleString()}
          </div>
        </div>

        {!isSignedIn && (
          <p className="text-center text-xs font-medium text-slate-500 flex items-center justify-center gap-1.5">
            <Info size={13} className="text-amber-600" />
            <span>You will be prompted to log in before submitting.</span>
          </p>
        )}
      </div>
    </ConfirmModal>
  );
}
