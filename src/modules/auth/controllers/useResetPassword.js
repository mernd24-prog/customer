import { useEffect, useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { zodResolver } from "@hookform/resolvers/zod";

import { AUTH_ROUTES } from "../routes/apiRoutes";
import {
  resetPassword,
  verifyOtp,
  clearError,
  resendOtp,
} from "../slices/authSlice";
import { useToastThunk } from "../../../hooks/useToastThunk";
import { resetSchema } from "../../../validations/validationSchemas";

export default function useResetPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const run = useToastThunk();
  const { error } = useSelector((s) => s.auth);
  const [loading, setLoading] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [verifiedIdentity, setVerifiedIdentity] = useState(null);
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(resetSchema),
    mode: "onChange",
    defaultValues: {
      email: location.state?.email || "",
      otp: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const verifyResetOtp = async (event) => {
    event.preventDefault();
    if (loading || resendLoading || !(await trigger(["email", "otp"]))) return;
    const identity = { email: watch("email"), otp: watch("otp") };
    setLoading(true);
    dispatch(clearError());
    try {
      await run(dispatch, verifyOtp({ ...identity, purpose: "forgot_password" }), "OTP verified");
      setVerifiedIdentity(identity);
      setOtpVerified(true);
    } catch {
      // Keep the OTP form editable after verification fails.
    } finally {
      setLoading(false);
    }
  };

  const backToOtp = () => {
    setOtpVerified(false);
    setVerifiedIdentity(null);
    setValue("newPassword", "");
    setValue("confirmPassword", "");
    dispatch(clearError());
  };

  const submit = useCallback(async (values) => {
    if (!verifiedIdentity || values.email !== verifiedIdentity.email || values.otp !== verifiedIdentity.otp) {
      setOtpVerified(false);
      return;
    }
    setLoading(true);
    try {
      await run(
        dispatch,
        resetPassword({
          email: values.email,
          otp: values.otp,
          newPassword: values.newPassword,
        }),
        "Password reset successfully",
      );



      window.setTimeout(() => {
        navigate(AUTH_ROUTES.login, { state: { email: values.email } });
      }, 1500);
    } catch (requestError) {
      // Errors handled by thunk/toast
    } finally {
      setLoading(false);
    }
  }, [dispatch, run, navigate, verifiedIdentity]);

  const handleResendOtp = useCallback(() => {
    const email = watch("email");
    if (!email || loading || resendLoading) return;
    setOtpVerified(false);
    setVerifiedIdentity(null);
    dispatch(clearError());
    setValue("otp", "");
    setResendLoading(true);
    run(dispatch, resendOtp({ email, purpose: "forgot_password" }), "OTP resent")
      .catch(() => {})
      .finally(() => setResendLoading(false));
  }, [watch, dispatch, run, loading, resendLoading, setValue]);

  return {
    register,
    handleSubmit,
    watch,
    setValue,
    otpVerified,
    verifyResetOtp,
    backToOtp,
    errors,
    isValid,
    loading,
    resendLoading,
    error,
    submit,
    handleResendOtp
  };
}
