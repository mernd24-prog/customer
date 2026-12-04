import AuthCard from "../../../components/ui/AuthCard";
import FormField from "../../../components/ui/FormField";
import AuthOtpField from "../components/AuthOtpField";
import Seo from "../../../components/ui/Seo";
import { AUTH_ROUTES } from "../routes/apiRoutes";
import AppErrorBoundary from "../../../components/ui/AppErrorBoundary";
import useResetPassword from "../controllers/useResetPassword";
import { LoaderCircle } from "lucide-react";
import { DynamicButton } from "../../../components/ui/button";
import { PillButton } from "../../../components/ui/button/buttonSpecialized";

export default function ResetPasswordPage() {
  const {
    otpVerified,
    verifyResetOtp,
    backToOtp,
    register,
    handleSubmit,
    watch,
    setValue,
    errors,
    isValid,
    loading,
    resendLoading,
    error,
    submit,
    handleResendOtp,
  } = useResetPassword();

  return (
    <AppErrorBoundary>
      <Seo title="Reset Password | Sam Global" />
      <AuthCard
        title={otpVerified ? "Reset Password" : "Verify OTP"}
        subtitle={otpVerified
          ? `Create and confirm your new password.`
          : "Enter the OTP sent to your email to continue."}
        icon="/image/png/done.png"
        image="/image/png/authImage.png"
        maxWidth="max-w-[56rem]"
      >
        <form className="grid gap-4" onSubmit={otpVerified ? handleSubmit(submit) : verifyResetOtp} noValidate>
          {!otpVerified && <>
          <FormField
            id="email"
            label="Email Address"
            type="email"
            registration={register("email")}
            error={errors.email}
            autoComplete="email"
            placeholder="you@example.com"
            required
          />

          <AuthOtpField
            label="Otp Code"
            registration={register("otp")}
            watch={watch}
            setValue={setValue}
            error={errors.otp?.message}
          />

          </>}

          {otpVerified && <>
          <FormField
            id="newPassword"
            label="New Password"
            type="password"
            registration={register("newPassword")}
            error={errors.newPassword}
            autoComplete="new-password"
            placeholder="Enter a Strong New Password"
            required
          />

          <FormField
            id="confirmPassword"
            label="Confirm Password"
            type="password"
            registration={register("confirmPassword")}
            error={errors.confirmPassword}
            autoComplete="new-password"
            placeholder="Confirm Your New Password"
            required
          />
          
          
          </>}

          {error && (
            <div
              className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3  text-sm text-red-700"
              role="alert"
            >
              {error}
            </div>
          )}

          <PillButton
            type="submit"
            size="md"
            shape="rounded"
            loading={loading}
            disabled={loading || resendLoading || (otpVerified ? !isValid : !watch("email") || String(watch("otp") || "").length !== 6)}
            className="w-full"
          >
            {otpVerified ? "Reset Password" : "Verify OTP"}
          </PillButton>

          {!otpVerified && <p className="flex items-center justify-center text-[0.8rem] text-muted">
            Didn&apos;t receive the OTP?{" "}
            <DynamicButton
              type="button"
              variant="link"
              className="ml-1 inline-flex w-[124px] justify-start whitespace-nowrap"
              disabled={resendLoading}
              onClick={handleResendOtp}
            >
              {resendLoading && <LoaderCircle size={14} className="mr-1 animate-spin" />}
              {resendLoading ? "Resending OTP..." : "Resend OTP"}
            </DynamicButton>
          </p>}

          {otpVerified && (
            <p className="text-center text-[0.8rem] text-muted">
              Need to update your email or code?{" "}
              <DynamicButton type="button" variant="link" disabled={loading} onClick={backToOtp}>
                Change email or OTP
              </DynamicButton>
            </p>
          )}

          {/* <p className="text-center text-[0.8rem] text-muted">
            Remember your password?{" "}
            <DynamicButton
              type="button"
              variant="link"
              to={AUTH_ROUTES.login}
            >
              Back to Login
            </DynamicButton>
          </p> */}
        </form>
      </AuthCard>
    </AppErrorBoundary>
  );
}
