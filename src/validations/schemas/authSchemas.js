import { z } from "zod";
import {
  aadhaarField,
  commonFieldValidators,
  confirmPasswordField,
  emailField,
  firstNameField,
  lastNameField,
  loginPasswordField,
  nameField,
  otpField,
  panField,
  passwordField,
  phoneField,
  referralCodeField,
  strongPasswordField,
  withMatchingFields,
} from "../common/commonValidations";

export const loginSchema = z.object({
  email: commonFieldValidators.email,
  password: commonFieldValidators.loginPassword,
});

export const forgotPasswordSchema = z.object({
  email: commonFieldValidators.email,
});

export const verifyOtpSchema = z.object({
  email: commonFieldValidators.email,
  otp: commonFieldValidators.otp,
});

export const otpSchema = verifyOtpSchema;
export const emailSchema = forgotPasswordSchema;

export const registerSchema = z.object({
  firstName: commonFieldValidators.firstName,
  lastName: commonFieldValidators.lastName,
  email: commonFieldValidators.email,
  dialCode: z.string().optional(),
  phone: commonFieldValidators.phone,
  password: commonFieldValidators.password,
  referralCode: referralCodeField,
});

export const registerOtpSchema = withMatchingFields(
  registerSchema.extend({
    confirmPassword: confirmPasswordField,
  }),
  "password",
  "confirmPassword",
);

export const buyerRegisterSchema = registerOtpSchema;

// export const resetPasswordSchema = withMatchingFields(
//   z.object({
//     email: emailField,
//     otp: otpField,
//     newPassword: strongPasswordField,
//     confirmPassword: confirmPasswordField,
//   }),
//   "newPassword",
//   "confirmPassword",
// );

export const resetSchema = withMatchingFields(
  z.object({
    email: commonFieldValidators.email,
    otp: commonFieldValidators.otp,
    newPassword: commonFieldValidators.password,
    confirmPassword: confirmPasswordField,
  }),
  "newPassword",
  "confirmPassword",
);

export { profileSchema } from "./profileSchemas";

export const securitySchema = withMatchingFields(
  z
    .object({
      currentPassword: passwordField.or(z.literal("")).optional(),
      newPassword: strongPasswordField,
      confirmPassword: confirmPasswordField,
    })
    .refine((values) => values.currentPassword !== values.newPassword, {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }),
  "newPassword",
  "confirmPassword",
);

export const kycSchema = z.object({
  legalName: nameField("Legal name", { max: 100 }),
  panNumber: panField,
  aadhaarNumber: aadhaarField,
});
