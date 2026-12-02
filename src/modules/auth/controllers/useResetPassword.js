import { useEffect, useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { zodResolver } from "@hookform/resolvers/zod";

import { AUTH_ROUTES } from "../routes/apiRoutes";
import {
  resetPassword,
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
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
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

  const submit = useCallback(async (values) => {
    setLoading(true);
    try {
      const response = await run(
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
  }, [dispatch, run, navigate]);

  const handleResendOtp = useCallback(() => {
    const email = watch("email");
    if (!email) return;
    setResendLoading(true);
    run(dispatch, resendOtp({ email, purpose: "forgot_password" }), "OTP resent")
      .catch(() => {})
      .finally(() => setResendLoading(false));
  }, [watch, dispatch, run]);

  return {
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
    handleResendOtp
  };
}
