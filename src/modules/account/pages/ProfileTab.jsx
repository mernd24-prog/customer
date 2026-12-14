import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Mail, Phone, UserRound, SquarePen } from "lucide-react";

import OtpInput from "../../../components/ui/OtpInput";
import { useToastThunk } from "../../../hooks/useToastThunk";
import { fetchMe, updateMe } from "../../../features/user/userSlice";
import { apiRequest } from "../../../api/client";
import { endpoints, FILE_UPLOAD_MODULES } from "../../../api/endpoints";
import { profileSchema } from "../../../validations/validationSchemas";
import {
  sendProfileEmailOtp,
  verifyProfileEmailOtp,
} from "../../auth/slices/authSlice";
import { notify } from "../../../utils/notify";
import {
  useProfileImageState,
  invalidateProfileImageCache,
} from "../../../hooks/useProfileImage";
import ConfirmModal from "../../../components/ui/overlay/ConfirmModal";
import FormField from "../../../components/ui/FormField";
import { AccountFormActions } from "../components";

import { DynamicButton } from "../../../components/ui/button";
import { GoldButton } from "../../../components/ui/button/buttonSpecialized";
const FALLBACK_AVATAR = "/image/png/person.png";
const isSyntheticMobileEmail = (value = "") =>
  String(value).toLowerCase().endsWith("@mobile.samglobal.local");
const getContactEmail = (value = "") =>
  isSyntheticMobileEmail(value) ? "" : value;

const getUploadedFileUrl = (result) => {
  const data = result?.data || result || {};

  const file =
    data?.file ||
    data?.uploadedFile ||
    data?.attachment ||
    data?.files?.[0] ||
    data?.items?.[0] ||
    data?.[0];

  return (
    data?.url ||
    data?.imageURL ||
    data?.fileUrl ||
    data?.fileURL ||
    data?.path ||
    data?.location ||
    data?.secureUrl ||
    file?.url ||
    file?.imageURL ||
    file?.fileUrl ||
    file?.fileURL ||
    file?.path ||
    file?.location ||
    file?.secureUrl ||
    ""
  );
};

const ensureAbsoluteUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase =
    import.meta.env.VITE_API_BASE_URL ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${apiBase.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
};

const getAvatar = (user) =>
  user?.profile?.avatarUrl || user?.profile?.avatar || FALLBACK_AVATAR;
const unwrapProfileUser = (result) =>
  result?.data?.user || result?.data?.data?.user || result?.data || result;
const isProfileComplete = (user) =>
  Boolean(
    String(user?.profile?.firstName || "").trim() &&
      String(user?.profile?.lastName || "").trim() &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(user?.email || "").trim()) &&
      user?.emailVerified === true,
  );

export default function ProfileTab({
  user,
  startInEditMode = false,
  onProfileComplete,
}) {
  const dispatch = useDispatch();
  const run = useToastThunk();
  const { loading } = useSelector((state) => state.user);

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");
  const pendingAvatarFileRef = useRef(null);

  const [isEditing, setIsEditing] = useState(startInEditMode);
  const { src: profileAvatar, isLoading: isAvatarFetching } =
    useProfileImageState(getAvatar(user), user?.updatedAt);
  const [localPreview, setLocalPreview] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);
  const [email, setEmail] = useState(getContactEmail(user?.email));
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState("");

  const displayAvatar = localPreview || profileAvatar;
  const isAvatarLoading = isAvatarFetching || isAvatarUploading;
  const isEmailFormatValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    String(email || "").trim(),
  );

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    trigger,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      firstName: user?.profile?.firstName || "",
      lastName: user?.profile?.lastName || "",
    },
  });

  useEffect(() => {
    // Refreshing the user after email verification must not discard names
    // the user has entered but not saved yet.
    if (!isEditing) {
      reset({
        firstName: user?.profile?.firstName || "",
        lastName: user?.profile?.lastName || "",
      });
    }

    setAvatarError("");
    setEmail(getContactEmail(user?.email));
    setEmailOtp("");
    setEmailOtpSent(false);
    setEmailError("");
  }, [user, isEditing, reset]);

  const getRequestError = (error, fallback) => {
    const rawMessage =
      (typeof error === "string" ? error : "") ||
      error?.response?.data?.message ||
      error?.response?.data?.error?.message ||
      error?.data?.message ||
      error?.data?.error?.message ||
      error?.error?.message ||
      error?.message ||
      fallback;
    const message = String(rawMessage || fallback);

    if (/already (in use|exists)/i.test(message)) {
      return "This email belongs to another account. Please use a different email address.";
    }
    if (
      /verified email.*cannot be changed|cannot change.*verified email/i.test(
        message,
      )
    ) {
      return "Your email is already verified and cannot be changed.";
    }
    if (/invalid or expired otp|otp is invalid or has expired/i.test(message)) {
      return "This OTP is incorrect or has expired. Request a new email OTP and try again.";
    }
    if (/too many|daily.*limit|rate limit/i.test(message)) {
      return "Too many OTP requests or attempts. Please wait before trying again.";
    }
    if (/disabled|not configured/i.test(message)) {
      return "Email OTP delivery is currently unavailable. Please try again later or contact support.";
    }

    return message;
  };

  const handleSendEmailOtp = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailBusy(true);
    setEmailError("");
    try {
      await dispatch(sendProfileEmailOtp({ email: normalizedEmail })).unwrap();
      setEmail(normalizedEmail);
      setEmailOtp("");
      setEmailOtpSent(true);
      notify.success(`A 6-digit OTP was sent to email ${normalizedEmail}.`);
    } catch (error) {
      setEmailError(getRequestError(error, "Unable to send email OTP."));
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!/^\d{6}$/.test(emailOtp)) {
      setEmailError("Enter the complete 6-digit OTP sent to your email.");
      return;
    }
    setEmailBusy(true);
    setEmailError("");
    try {
      await dispatch(verifyProfileEmailOtp({ email, otp: emailOtp })).unwrap();
      // Email verification saves only the email. Keep the profile form open
      // so the user can save any unsaved first and last name afterward.
      setIsEditing(true);
      const latestUser = unwrapProfileUser(await dispatch(fetchMe()).unwrap());
      setEmailOtpSent(false);
      notify.success("Email verified. It is now secured and cannot be edited.");
      if (isProfileComplete(latestUser)) {
        if (pendingAvatarFileRef.current) {
          await uploadProfileImageFile(pendingAvatarFileRef.current);
        }
      }
    } catch (error) {
      setEmailError(
        getRequestError(error, "The email OTP is invalid or expired."),
      );
    } finally {
      setEmailBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const handleEdit = () => {
    reset({
      firstName: user?.profile?.firstName || "",
      lastName: user?.profile?.lastName || "",
    });

    setAvatarError("");
    setIsEditing(true);

    // Phone-only accounts intentionally start without names. Surface those
    // required-field errors as soon as profile editing begins instead of
    // leaving a disabled Save button with no explanation.
    window.setTimeout(() => {
      void trigger(["firstName", "lastName"]);
    }, 0);
  };

  const handleCancel = () => {
    reset({
      firstName: user?.profile?.firstName || "",
      lastName: user?.profile?.lastName || "",
    });

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setLocalPreview("");
    pendingAvatarFileRef.current = null;
    setAvatarError("");
    setIsEditing(false);
  };

  const uploadProfileImageFile = async (file) => {
    const firstName = String(
      getValues("firstName") || user?.profile?.firstName || "",
    ).trim();
    const lastName = String(
      getValues("lastName") || user?.profile?.lastName || "",
    ).trim();
    if (!firstName || !lastName) {
      setAvatarError("Add your first and last name before uploading a profile image.");
      return false;
    }

    setAvatarError("");
    setIsAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("module", FILE_UPLOAD_MODULES.profiles);

      const result = await apiRequest({
        method: "post",
        url: endpoints.fileUploader.upload,
        data: formData,
      });
      const uploadedUrl = getUploadedFileUrl(result);
      if (!uploadedUrl) {
        throw new Error("The server did not return the uploaded image URL.");
      }

      const absoluteUploadedUrl = ensureAbsoluteUrl(uploadedUrl);
      const { avatarUrl: _oldAvatar, ...restProfileOnUpload } =
        user?.profile || {};
      const profilePayload = { ...restProfileOnUpload, firstName, lastName };
      if (absoluteUploadedUrl && /^https?:\/\//i.test(absoluteUploadedUrl)) {
        profilePayload.avatarUrl = absoluteUploadedUrl;
      }

      await dispatch(updateMe({ profile: profilePayload })).unwrap();
      invalidateProfileImageCache();
      await dispatch(fetchMe()).unwrap();
      pendingAvatarFileRef.current = null;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
      setLocalPreview("");
      setAvatarError("");
      return true;
    } catch (error) {
      console.error("Profile image upload failed:", error);
      setAvatarError(error?.message || "Failed to upload profile image.");
      return false;
    } finally {
      setIsAvatarUploading(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select a valid image file.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Profile image must be 2 MB or smaller.");
      return;
    }

    pendingAvatarFileRef.current = file;
    setAvatarError("");

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const localUrl = URL.createObjectURL(file);
    previewUrlRef.current = localUrl;
    setLocalPreview(localUrl);
    const hasName =
      String(getValues("firstName") || user?.profile?.firstName || "").trim() &&
      String(getValues("lastName") || user?.profile?.lastName || "").trim();
    if (!hasName) {
      setAvatarError("Add your first and last name; your selected image will upload after profile completion.");
      return;
    }
    await uploadProfileImageFile(file);
  };

  const submit = async (values) => {
    if (!isEditing) return;

    const { avatarUrl, ...restProfile } = user?.profile || {};
    const profile = {
      ...restProfile,
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
    };
    if (avatarUrl && /^https?:\/\//i.test(avatarUrl)) {
      profile.avatarUrl = avatarUrl;
    }

    try {
      await run(dispatch, updateMe({ profile }), "Profile updated");

      const latestUser = unwrapProfileUser(await dispatch(fetchMe()).unwrap());
      if (isProfileComplete(latestUser)) {
        if (pendingAvatarFileRef.current) {
          const uploaded = await uploadProfileImageFile(
            pendingAvatarFileRef.current,
          );
          if (uploaded) onProfileComplete?.();
        } else {
          onProfileComplete?.();
        }
      }

      setIsEditing(false);
    } catch (error) {
      console.error("Profile update failed:", error);
    }
  };

  const fullName =
    [user?.profile?.firstName, user?.profile?.lastName]
      .filter(Boolean)
      .join(" ") ||
    user?.name ||
    "Your account";

  const fieldLabelClass =
    "text-sm lg:text-base font-medium text-[var(--customer-ink)]";
  const readonlyBoxClass =
    "flex h-11 min-h-[44px] min-w-0 items-center gap-2.5 rounded-md border border-[#E7D9B8]/70 bg-[#FAFAFC] px-3.5 text-sm sm:text-base font-normal text-[#171A3A]";
  const inputClass =
    "h-11 min-h-[44px] w-full rounded-md border border-[#04258633] bg-white px-3.5 text-sm sm:text-base font-normal text-[#171A3A] outline-none transition-colors focus:border-gold";
  return (
    <form
      onSubmit={handleSubmit(submit)}
      onKeyDown={(event) => {
        if (emailOtpSent && event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          if (emailOtp.length === 6 && !emailBusy) {
            void handleVerifyEmailOtp();
          }
        }
      }}
      noValidate
      className={`grid w-full min-w-0 ${
        startInEditMode ? "gap-4 sm:gap-5" : "gap-2"
      }`}
    >
      {/* Avatar + User Header Card */}
      <section className="flex min-w-0 w-full flex-col gap-3 rounded-md border border-[#E7D9B8]/70 bg-[#FFFDF8] p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4">
        <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div className="relative shrink-0">
            {isAvatarLoading ? (
              <div
                role="status"
                aria-label="Loading profile photo"
                className="flex size-16 items-center justify-center rounded-full border border-[#E6E8F0] bg-[#F2F4F8] sm:size-20"
              >
                <span className="size-5 animate-spin rounded-full border-2 border-gold border-t-transparent sm:size-6" />
              </div>
            ) : (
              <img
                src={displayAvatar}
                alt="Profile"
                width="80"
                height="80"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_AVATAR;
                }}
                className="size-16 rounded-full border-2 border-white bg-white object-cover shadow-xs sm:size-20"
              />
            )}
            {isEditing && (
              <>
                <DynamicButton
                  variant="primary"
                  size="xs"
                  shape="circle"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAvatarUploading || isAvatarFetching || loading}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 z-10 size-8"
                >
                  <Camera />
                </DynamicButton>
                <FormField
                  id="profile-avatar"
                  label=""
                  inputRef={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={isAvatarUploading || loading}
                  reserveErrorSpace={false}
                  className="hidden"
                />
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-[#171A3A] sm:text-lg lg:text-xl">
              {fullName}
            </h2>

            <p className="mt-0.5 truncate text-xs sm:text-sm font-normal text-[#64708A]">
              {getContactEmail(user?.email) || "Add an email address"}
            </p>

            {avatarError && (
              <div className="mt-1">
                <p role="alert" className="text-xs font-normal text-red-600">
                  {avatarError}
                </p>
                {pendingAvatarFileRef.current && isProfileComplete(user) && (
                  <DynamicButton
                    variant="link"
                    className="mt-1 text-xs"
                    disabled={isAvatarUploading}
                    onClick={() =>
                      void uploadProfileImageFile(pendingAvatarFileRef.current)
                    }
                  >
                    Retry image upload
                  </DynamicButton>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Edit Profile button */}
        {!isEditing && (
          <GoldButton
            onClick={handleEdit}
            leftIcon={<SquarePen size={15} />}
            className="w-full sm:w-auto"
          >
            <span>Edit Profile</span>
          </GoldButton>
        )}
      </section>

      {/* Row 1: First Name & Last Name */}
      <section className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
        <div className="grid min-w-0 content-start gap-1.5">
          {isEditing ? (
            <FormField
              id="firstName"
              label="First Name"
              type="text"
              autoComplete="given-name"
              placeholder="Enter first name"
              disabled={loading}
              registration={register("firstName")}
              error={errors.firstName}
              reserveErrorSpace={false}
            />
          ) : (
            <>
              <label htmlFor="firstName" className={fieldLabelClass}>First Name</label>
              <div className={readonlyBoxClass}>
                <UserRound size={17} className="shrink-0 text-[#8D92A3]" />
                <span className="min-w-0 truncate">
                  {user?.profile?.firstName || "—"}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="grid min-w-0 content-start gap-1.5">
          {isEditing ? (
            <FormField
              id="lastName"
              label="Last Name"
              type="text"
              autoComplete="family-name"
              placeholder="Enter last name"
              disabled={loading}
              registration={register("lastName")}
              error={errors.lastName}
              reserveErrorSpace={false}
            />
          ) : (
            <>
              <label htmlFor="lastName" className={fieldLabelClass}>Last Name</label>
              <div className={readonlyBoxClass}>
                <UserRound size={17} className="shrink-0 text-[#8D92A3]" />
                <span className="min-w-0 truncate">
                  {user?.profile?.lastName || "—"}
                </span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Row 2: Email & Phone */}
      <section className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-4">
        <div className="grid min-w-0 content-start gap-1.5">
          <label htmlFor="profile-email" className={fieldLabelClass}>
            Email{" "}
            {user?.emailVerified && (
              <span className="text-xs font-semibold text-emerald-700">
                (Verified)
              </span>
            )}
          </label>

          {user?.emailVerified || !isEditing ? (
            <div className={readonlyBoxClass}>
              <Mail size={17} className="shrink-0 text-[#8D92A3]" />
              <span className="min-w-0 break-all">
                {getContactEmail(user?.email) || "Add an email address"}
              </span>
            </div>
          ) : (
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="relative">
                    <Mail
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[#8D92A3]"
                    />
                    <FormField
                      id="profile-email"
                      label=""
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setEmailOtpSent(false);
                        setEmailOtp("");
                        setEmailError("");
                      }}
                      disabled={emailBusy}
                      placeholder="Add your email address"
                      className="!pl-10"
                      reserveErrorSpace={false}
                    />
                  </div>
                </div>
                <DynamicButton
                  variant="primary"
                  size="sm"
                  shape="rounded"
                  onClick={handleSendEmailOtp}
                  disabled={emailBusy || !isEmailFormatValid}
                >
                  {emailOtpSent ? "Resend OTP" : "Verify"}
                </DynamicButton>
              </div>

              {email.trim() && !isEmailFormatValid && !emailError && (
                <p role="alert" className="text-xs font-normal text-red-600">
                  Enter a valid email address, for example name@example.com.
                </p>
              )}

              {emailError && (
                <p role="alert" className="text-xs font-normal text-red-600">
                  {emailError}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid min-w-0 content-start gap-1.5">
          <label className={fieldLabelClass}>Phone</label>

          <div className={readonlyBoxClass}>
            <Phone size={17} className="shrink-0 text-[#8D92A3]" />
            <span className="min-w-0 truncate">{user?.phone || "—"}</span>
          </div>
          <span aria-hidden="true" className="min-h-4" />
        </div>
      </section>

      {/* Editing Action Buttons */}
      {isEditing && (
        <AccountFormActions
          borderTop
          className="!pt-2"
          onCancel={handleCancel}
          cancelDisabled={loading || isAvatarUploading}
          submitLabel="Save Profile"
          loading={loading}
          disabled={!isValid || loading || isAvatarUploading}
        />
      )}

      <ConfirmModal
        open={emailOtpSent}
        title="Verify your email"
        icon={Mail}
        iconBgClassName="bg-[#FFF4D6]"
        iconClassName="text-[#CE9F2D]"
        iconSize={22}
        description={`Enter the 6-digit code sent to ${email}.`}
        cancelLabel="Close"
        confirmLabel="Verify"
        confirmDisabled={emailBusy || emailOtp.length !== 6}
        confirmLoading={emailBusy}
        confirmLoadingLabel="Verifying email…"
        onCancel={() => {
          setEmailOtpSent(false);
          setEmailOtp("");
          setEmailError("");
        }}
        onConfirm={handleVerifyEmailOtp}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="mx-auto w-full max-w-[320px]">
            <OtpInput
              value={emailOtp}
              length={6}
              onChange={(value) =>
                setEmailOtp(
                  String(value || "")
                    .replace(/\D/g, "")
                    .slice(0, 6),
                )
              }
              error=""
            />
          </div>

          {emailError && (
            <p role="alert" className="text-sm text-red-600">
              {emailError}
            </p>
          )}

          <div className="flex justify-end">
            <DynamicButton
              variant="link"
              onClick={handleSendEmailOtp}
              disabled={emailBusy}
            >
              Resend code
            </DynamicButton>
          </div>
        </div>
      </ConfirmModal>
    </form>
  );
}
