import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle,
  ChevronRight,
  Headset,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Wallet,
} from "lucide-react";
import { useForm } from "react-hook-form";

import Seo from "../../components/ui/Seo";
import PageIntroBanner from "../../components/ui/PageIntroBanner";
import CustomDropdown from "../../components/ui/CustomDropdown";
import BaseModal from "../../components/ui/overlay/BaseModal";
import PageContainer from "../../components/ui/layout/PageContainer";
import Loader from "../../components/ui/Loader";
import FormField from "../../components/ui/FormField";
import { getCmsPayload, useCmsRecord } from "../../hooks/useCmsRecord";
import { FALLBACK_CONTACT_PAGE } from "../../data/fallbackCmsData";
import { contactSchema } from "../../validations/validationSchemas";
import {
  getSectionByTitle,
  mapContactInformation,
} from "./contactUtils";
import { DynamicButton } from "../../components/ui/button";
import { PillButton } from "../../components/ui/button/buttonSpecialized";
import { apiRequest } from "../../api/client";
import { endpoints } from "../../api/endpoints";
import { useAuthModal } from "../../modules/auth/context/AuthModalContext";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const inquiryTypes = [
  { label: "General Inquiry", icon: MessageCircle, subject: "General Inquiry", category: "OTHER" },
  { label: "Order Issue", icon: Headset, subject: "Order Issue", category: "ORDER_ISSUE" },
  { label: "Payment Issue", icon: Wallet, subject: "Payment Issue", category: "PAYMENT_ISSUE" },
  { label: "Return & Refund", icon: Wallet, subject: "Return & Refund", category: "REFUND_RETURN_ISSUE" },
];

export default function ContactUs() {
  const isSignedIn = useSelector((state) => Boolean(state.auth.current));
  const { openAuthModal } = useAuthModal();
  const availableInquiries = isSignedIn ? inquiryTypes : inquiryTypes.slice(0, 1);
  const { page: cmsPage, loading } = useCmsRecord("contact-us");

  const cmsPayload = getCmsPayload(cmsPage);
  const cmsSections = Array.isArray(cmsPayload?.sections)
    ? cmsPayload.sections
    : [];
  const fallbackSections = Array.isArray(FALLBACK_CONTACT_PAGE?.sections)
    ? FALLBACK_CONTACT_PAGE.sections
    : [];

  const cmsContactSection = getSectionByTitle(cmsSections, "contact-info");
  const fallbackContactSection = getSectionByTitle(
    fallbackSections,
    "contact-info",
  );

  const cmsContactInformation = mapContactInformation(cmsContactSection);
  const fallbackContactInformation = mapContactInformation(
    fallbackContactSection,
  );

  const contactInformation =
    cmsContactInformation.length > 0
      ? cmsContactInformation
      : fallbackContactInformation;

  const pageTitle =
    cmsPayload?.title?.trim() || FALLBACK_CONTACT_PAGE?.title || "Contact Us";

  const pageDescription =
    cmsPayload?.description?.trim() ||
    cmsPayload?.excerpt?.trim() ||
    FALLBACK_CONTACT_PAGE?.excerpt ||
    "Get in touch with Sam Global for support, inquiries, or feedback.";

  const businessEmail =
    contactInformation.find((item) => item.title.toLowerCase() === "email")
      ?.value || "maintenancestesting@gmail.com";

  const [submitted, setSubmitted] = useState(false);
  const [loadingForm, setLoadingForm] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactSchema),
    mode: "onChange",
    defaultValues: {
      ...INITIAL_FORM,
      subject: isSignedIn ? INITIAL_FORM.subject : "General Inquiry",
    },
  });

  const currentSubject = watch("subject") || "";
  const dropdownOptions = availableInquiries.map((inquiry) => inquiry.subject);
  const selectedInquiry = availableInquiries.find(
    (inquiry) => inquiry.subject === currentSubject,
  );

  useEffect(() => {
    if (!isSignedIn && currentSubject !== "General Inquiry") {
      setValue("subject", "General Inquiry", { shouldValidate: true });
    } else if (isSignedIn && currentSubject === "General Inquiry") {
      setValue("subject", "", { shouldValidate: true });
    }
  }, [isSignedIn, currentSubject, setValue]);

  const handleInquirySelect = (inquiry) => {
    setValue("subject", inquiry.subject, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (values) => {
    setLoadingForm(true);
    try {
      await apiRequest({
        method: "post",
        url: isSignedIn ? endpoints.support.queries : endpoints.support.publicQueries,
        data: isSignedIn
          ? {
              category: selectedInquiry?.category || "OTHER",
              subject: values.subject,
              message: values.message,
              metadata: {
                source: "customer_contact_form",
                contactName: values.name,
                contactEmail: values.email,
                contactPhone: values.phone,
              },
            }
          : { ...values, inquiryType: "General Inquiry", metadata: { source: "public_contact_form" } },
      });
      setLoadingForm(false);
      setSubmitted(true);
      reset(INITIAL_FORM);
    } catch (error) {
      setLoadingForm(false);
      throw error;
    }
  };

  return (
    <>
      <Seo
        title={`${pageTitle} - Sam Global`}
        metaDescription={pageDescription}
      />

      {loading && !cmsPage ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader size="xl" />
        </div>
      ) : (
        <>
          <PageIntroBanner title={pageTitle} description={pageDescription} />

          <section className="w-full py-5 sm:py-6">
            <PageContainer>
              <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,2fr)]">
                <aside className="rounded-lg border border-[#E5E8F0] bg-white p-4 shadow-[0_8px_24px_rgba(23,27,63,0.06)] sm:p-5">
                  <div className="mb-4">
                    <h2 className="text-xl font-bold tracking-tight text-[#171B65] sm:text-2xl">
                      Get in Touch
                    </h2>
                    <div className="mt-2 h-0.5 w-12 bg-[#D4A12F]" />
                    <p className="mt-2 text-sm text-[#626982]">
                      We&apos;d love to hear from you.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {contactInformation.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={`${item.title}-${index}`}
                          className="group flex items-start gap-3"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FBF5E9] text-[#B98212] transition-colors duration-200 group-hover:bg-[#D4A12F] group-hover:text-white">
                            <Icon size={19} strokeWidth={1.8} />
                          </div>

                          <div className="min-w-0 flex-1 pt-0.5">
                            <p className="text-sm font-semibold text-[#171B3F]">
                              {item.title === "email"
                                ? "Email Us"
                                : item.title === "phone"
                                  ? "Call Us"
                                  : item.title === "address"
                                    ? "Visit Us"
                                    : item.title}
                            </p>
                            <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-5 text-[#626982] cursaor-pointer">
                              {item.value}
                            </p>
                            {item.title.toLowerCase() === "phone" && (
                              <p className="mt-0.5 text-xs text-[#858BA0]">
                                Mon – Sat, 10:00 AM – 7:00 PM
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="my-4 border-t border-[#E5E8F0]" />

                
                  <div className="mt-4 rounded-lg border border-[#E9D9B5] bg-[#FFFAEF] p-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#171B65]">
                      Brand & Business Inquiries
                    </p>
                    <p className="mt-1.5 text-sm leading-5 text-[#626982]">
                      Looking to partner with us or expand with Sam Global?
                    </p>
                    <p className="mt-1.5 break-all text-sm font-semibold text-[#171B65] cursor-pointer">
                      {businessEmail}
                    </p>
                  </div>
                </aside>

                {/* Contact form */}
                <div className="rounded-lg border border-[#E5E8F0] bg-white p-4 shadow-[0_8px_24px_rgba(23,27,63,0.06)] sm:p-5">
                  <div className="mb-4">
                    <h2 className="text-xl font-bold tracking-tight text-[#171B65] sm:text-2xl">
                      How Can We Help You?
                    </h2>
                    <div className="mt-2 h-0.5 w-12 bg-[#D4A12F]" />
                    <p className="mt-2 text-sm leading-5 text-[#626982]">
                      {isSignedIn
                        ? "Select a topic and share your details. Our team will get back to you at the earliest."
                        : "Send us a general inquiry and our team will get back to you at the earliest."}
                    </p>
                  </div>

                  {!isSignedIn && (
                    <div className="mb-5 flex flex-col gap-3 rounded-lg border border-[#E9D9B5] bg-gradient-to-r from-[#FFFAEF] to-[#F1F2FF] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <LockKeyhole size={16} className="mt-0.5 shrink-0 text-[#B98212]" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#171B3F]">
                            Need help with an Order, Payment, or Return?
                          </p>
                          <p className="mt-0.5 text-xs leading-4 text-[#626982]">
                            Sign in to select your order directly and get faster, order-linked support.
                          </p>
                        </div>
                      </div>
                      <DynamicButton
                        type="button"
                        onClick={openAuthModal}
                        className="h-9 shrink-0 rounded-md border border-[#D4A12F] bg-white px-3 text-xs font-semibold text-[#171B65] hover:bg-[#FFF5DF]"
                      >
                        Log in for order support
                      </DynamicButton>
                    </div>
                  )}

                  {isSignedIn && (
                    <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {availableInquiries.map((inquiry) => {
                        const Icon = inquiry.icon;
                        const isSelected = selectedInquiry?.subject === inquiry.subject;

                        return (
                          <DynamicButton
                            key={inquiry.label}
                            onClick={() => handleInquirySelect(inquiry)}
                            aria-pressed={isSelected}
                            variant={isSelected ? "contactChipActive" : "contactChip"}
                            className="!h-auto !min-h-11 !w-full !min-w-0 !justify-start !gap-2 !whitespace-normal !px-2 !py-2 sm:!justify-center sm:!px-3"
                          >
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${isSelected ? "bg-white text-[#B98212] shadow-xs" : "bg-[#F5F6FA] text-[#171B65] group-hover:bg-white group-hover:text-[#B98212]"}`}>
                              <Icon size={18} strokeWidth={1.8} />
                            </span>
                            <span className="min-w-0 break-words text-left text-xs font-semibold leading-4 sm:text-center">
                              {inquiry.label}
                            </span>
                          </DynamicButton>
                        );
                      })}
                    </div>
                  )}

                  {submitted && (
                    <BaseModal
                      onClose={() => setSubmitted(false)}
                      maxWidth="max-w-md"
                    >
                      <div className="p-6 sm:p-8">
                        <div className="flex flex-col items-center text-center">
                          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-green-50">
                            <CheckCircle className="h-9 w-9 text-green-600" />
                          </div>
                          <h3 className="text-2xl font-bold text-[#171B65]">
                            Thank You!
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-[#626982]">
                            Your message has been submitted successfully. Our
                            team will contact you within 24 hours.
                          </p>
                          <PillButton
                            size="md"
        
                            className="mt-5 "
                            onClick={() => setSubmitted(false)}
                          >
                            Done
                          </PillButton>
                        </div>
                      </div>
                    </BaseModal>
                  )}

                  <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="grid items-start gap-x-4 gap-y-2 sm:grid-cols-2">
                      <div className="min-w-0 self-start">
                        <FormField
                          id="contact-name"
                          label="Full Name"
                          required
                          type="text"
                          autoComplete="name"
                          placeholder="Enter your full name"
                          registration={register("name")}
                          error={errors.name}
                          reserveErrorSpace={false}
                          maxLength={80}
                        />
                      </div>

                      <div className="min-w-0 self-start">
                        <FormField
                          id="contact-email"
                          label="Email Address"
                          required
                          type="email"
                          autoComplete="email"
                          placeholder="Enter your email address"
                          registration={register("email")}
                          error={errors.email}
                          reserveErrorSpace={false}
                          maxLength={254}
                        />
                      </div>

                      <div className="min-w-0 self-start">
                        <FormField
                          id="contact-phone"
                          label="Phone Number"
                          required
                          type="tel"
                          autoComplete="tel"
                          placeholder="Enter your 10-digit phone number"
                          registration={register("phone")}
                          error={errors.phone}
                          reserveErrorSpace={false}
                          maxLength={10}
                        />
                      </div>

                      {isSignedIn && (
                        <div>
                          <CustomDropdown
                          options={dropdownOptions}
                          label="Subject"
                          required
                          value={currentSubject}
                          onChange={(val) => {
                            setValue("subject", val, {
                              shouldValidate: true,
                              shouldDirty: true,
                            });
                          }}
                          placeholder="Select a subject"
                          error={errors.subject}
                          />
                        </div>
                      )}

                      <div className="sm:col-span-2">
                        <FormField
                          as="textarea"
                          id="contact-message"
                          label="Message"
                          required
                          rows={4}
                          placeholder="Describe your query in detail..."
                          registration={register("message")}
                          error={errors.message}
                          reserveErrorSpace={false}
                          maxLength={1000}
                        />
                      </div>
                    </div>

                    <div className=" flex flex-col gap-3 border-t border-[#EEF0F5] pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-2 text-[#626982]">
                        <Info size={17} className="mt-0.5 shrink-0 text-[#171B65]" />
                        <p className="text-xs leading-5">
                          We typically respond within 24 hours.
                          <span className="block text-[#858BA0]">
                            Mon – Sat, 10:00 AM – 7:00 PM
                          </span>
                        </p>
                      </div>

                      <PillButton
                        size="sm"
                        type="submit"
                        disabled={loadingForm}
                      >
                        <Send size={16} />
                        {loadingForm ? "Sending..." : "Send Message"}
                      </PillButton>
                    </div>
                  </form>
                </div>
              </div>
            </PageContainer>
          </section>
        </>
      )}
    </>
  );
}
