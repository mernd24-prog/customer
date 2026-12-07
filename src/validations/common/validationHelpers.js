import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { REGEX } from "./regex";

export const ERROR_MESSAGES = Object.freeze({
  required: (field) => `${field} is required`,
  min: (field, length) => `${field} must be at least ${length} characters`,
  max: (field, length) => `${field} must be ${length} characters or less`,
  email: "Enter a valid email",
  phone: "Enter a valid 10-digit Indian mobile number",
  safeText: "Only letters, numbers, spaces, and basic punctuation are allowed",
  name: (field) =>
    `${field} can contain letters, spaces, apostrophes, dots, and hyphens only`,
  firstName: "First Name can contain letters, spaces, apostrophes, dots, and hyphens only",
  lastName: "Last Name can contain letters, spaces, apostrophes, dots, and hyphens only",
  passwordMin: "Password must be at least 8 characters",
  passwordUppercase: "Password must contain at least one uppercase letter",
  passwordLowercase: "Password must contain at least one lowercase letter",
  passwordNumber: "Password must contain at least one number",
  passwordSpecial: "Password must contain at least one special character",
  passwordMatch: "Passwords do not match",
  passwordSameAsCurrent: "New password must be different from current password",
  otp: "Enter the 6-digit OTP",
  postalCode: "Enter a valid postal code",
  indianPostalCode: "Enter a valid 6-digit PIN code",
  url: "Enter a valid URL",
});

const normalizeCountry = (country = "") =>
  String(country)
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");

export const getPostalCodeRule = (country) => {
  const normalizedCountry = normalizeCountry(country);
  const indianCountries = ["india", "bharat", "in"];

  if (indianCountries.includes(normalizedCountry)) {
    return {
      pattern: REGEX.indianPostalCode,
      message: ERROR_MESSAGES.indianPostalCode,
    };
  }

  return undefined;
};

export const validatePostalCodeForCountry = (postalCode, country) => {
  const value = String(postalCode || "").trim();
  const rule = getPostalCodeRule(country);

  if (!rule) {
    return REGEX.postalCode.test(value)
      ? { valid: true }
      : { valid: false, message: ERROR_MESSAGES.postalCode };
  }

  return rule.pattern.test(value)
    ? { valid: true }
    : { valid: false, message: rule.message };
};

export const trimString = z.string().trim();

export const compactSpaces = (value = "") =>
  String(value).replace(/\s+/g, " ").trim();

export const sanitizeTextInput = (value = "") =>
  compactSpaces(value)
    .split("")
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code > 31 && code !== 127;
    })
    .join("");

export const hasNoMarkup = (value = "") => !/[<>]/.test(value);

export const DEFAULT_SEARCH_QUERY_MAX_LENGTH = 255;

export const sanitizeSearchQuery = (
  value = "",
  maxLength = DEFAULT_SEARCH_QUERY_MAX_LENGTH,
) => sanitizeTextInput(value).replace(/[<>]/g, "").slice(0, maxLength);

export const isValidSearchQuery = (value = "", options = {}) => {
  const { min = 1, max = 100 } = options;
  const query = sanitizeSearchQuery(value, max);

  return query.length >= min && query.length <= max;
};

// Runs checks in order and reports only the FIRST failure, so a field never
// shows several messages at once (Zod would otherwise run every check and the
// visible message could change between submits/re-validation).
const firstFailure = (checks) => (value, ctx) => {
  for (const [isValid, message] of checks) {
    if (!isValid(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
      return;
    }
  }
};

export const requiredString = (field, options = {}) => {
  const {
    min = 1,
    max = 120,
    pattern,
    patternMessage = ERROR_MESSAGES.safeText,
    refinements = [],
  } = options;

  return z.preprocess(
    (value) => {
      if (value === undefined || value === null) return "";
      return typeof value === "string" ? sanitizeTextInput(value) : value;
    },
    z.string().superRefine(
      firstFailure([
        [(v) => v.length > 0, ERROR_MESSAGES.required(field)],
        [(v) => v.length >= min, ERROR_MESSAGES.min(field, min)],
        [(v) => v.length <= max, ERROR_MESSAGES.max(field, max)],
        [hasNoMarkup, patternMessage],
        [(v) => !pattern || pattern.test(v), patternMessage],
        ...refinements,
      ]),
    ),
  );
};

export const optionalString = (max = 250) =>
  z.preprocess(
    (value) => {
      if (typeof value !== "string") return value;

      const sanitized = sanitizeTextInput(value);
      return sanitized === "" ? undefined : sanitized;
    },
    trimString
      .max(max, ERROR_MESSAGES.max("This field", max))
      .refine(hasNoMarkup, ERROR_MESSAGES.safeText)
      .optional(),
  );

export const safeTextField = (field, options = {}) =>
  requiredString(field, {
    ...options,
    pattern: options.pattern || REGEX.safeText,
    patternMessage: options.patternMessage || ERROR_MESSAGES.safeText,
  });

export const optionalSafeTextField = (
  max = 250,
  pattern = REGEX.safeText,
  message = ERROR_MESSAGES.safeText,
) =>
  optionalString(max).refine((value) => !value || pattern.test(value), {
    message,
  });

export const nameField = (field, options = {}) =>
  requiredString(field, {
    min: 2,
    max: 50,
    ...options,
    pattern: REGEX.name,
    patternMessage: ERROR_MESSAGES.name(field),
  });

export const firstNameField = (options = {}) =>
  requiredString("First Name", {
    min: 2,
    max: 40,
    ...options,
    pattern: REGEX.lettersOnly,
    patternMessage: ERROR_MESSAGES.firstName,
  });

export const lastNameField = (options = {}) =>
  requiredString("Last Name", {
    min: 1,
    max: 50,
    ...options,
    pattern: REGEX.lettersOnly,
    patternMessage: ERROR_MESSAGES.lastName,
  });

export const addressLineField = (field, options = {}) =>
  requiredString(field, {
    min: 3,
    max: 120,
    ...options,
    pattern: REGEX.addressLine,
    patternMessage: `Enter a valid ${field.toLowerCase()}`,
    refinements: [
      [(value) => /\p{L}/u.test(value), `${field} must include at least one letter`],
    ],
  });

export const optionalAddressLineField = (max = 120) =>
  optionalString(max).refine(
    (value) => !value || (REGEX.addressLine.test(value) && /\p{L}/u.test(value)),
    {
      message: "Address Line 2 must include at least one letter",
    },
  );

export const locationField = (field, options = {}) =>
  requiredString(field, {
    min: 1,
    max: 80,
    pattern: /^[\p{L}\p{N}\s.,'’"()/&:+#-]+$/u,
    patternMessage: `Enter a valid ${field.toLowerCase()}`,
    ...options,
  });

export const couponCodeField = optionalString(30)
  .transform((value) => value?.toUpperCase())
  .refine((value) => !value || value.length >= 3, {
    message: "Code must be at least 3 characters",
  })
  .refine((value) => !value || REGEX.couponCode.test(value), {
    message: "Enter a valid coupon or influencer code",
  });

export const referralCodeField = optionalString(30)
  .transform((value) => value?.toUpperCase())
  .refine((value) => !value || REGEX.couponCode.test(value), {
    message: "Enter a valid referral code",
  });

export const panField = z.preprocess(
  (value) =>
    typeof value === "string" ? sanitizeTextInput(value).toUpperCase() : value,
  trimString
    .min(1, ERROR_MESSAGES.required("PAN number"))
    .regex(REGEX.pan, "Enter a valid PAN number"),
);

export const aadhaarField = z.preprocess(
  (value) => (typeof value === "string" ? value.replace(/\s/g, "") : value),
  trimString
    .min(1, ERROR_MESSAGES.required("Aadhaar number"))
    .regex(REGEX.aadhaar, "Aadhaar must be 12 digits"),
);

export const skuField = z.preprocess(
  (value) =>
    typeof value === "string" ? sanitizeTextInput(value).toUpperCase() : value,
  trimString
    .min(3, ERROR_MESSAGES.min("SKU", 3))
    .max(40, ERROR_MESSAGES.max("SKU", 40))
    .regex(REGEX.sku, "Enter a valid SKU"),
);

export const emailField = trimString
  .toLowerCase()
  .min(1, ERROR_MESSAGES.required("Email"))
  .max(254, ERROR_MESSAGES.max("Email", 254))
  .regex(REGEX.email, ERROR_MESSAGES.email)
  .refine((value) => {
    // 1. Must contain '@' separating local part and domain
    if (!value.includes("@")) return false;
    const parts = value.split("@");
    if (parts.length !== 2) return false;
    const [localPart, domain] = parts;
    if (!localPart || !domain) return false;

    // 2. Must contain '.' separating domain name and TLD
    if (!domain.includes(".")) return false;
    const domainParts = domain.split(".");
    if (domainParts.length < 2) return false;

    const domainName = domainParts[domainParts.length - 2].toLowerCase();
    const tld = domainParts[domainParts.length - 1].toLowerCase();

    if (!domainName || !tld) return false;

    // Strict validation: Only allow known, valid email providers to prevent fake/disposable emails
    const fullDomain = `${domainName}.${tld}`;
    const allowedDomains = [
      "gmail.com",
      "googlemail.com",
      "yahoo.com",
      "yahoo.in",
      "ymail.com",
      "hotmail.com",
      "outlook.com",
      "live.com",
      "msn.com",
      "icloud.com",
      "me.com",
      "mac.com",
      "aol.com",
      "rediffmail.com",
      "protonmail.com",
      "proton.me",
      "zoho.com",
      "zoho.in",
      "mail.com",
      "conative.in",
    ];

    if (!allowedDomains.includes(fullDomain)) {
      return false;
    }

    return true;
  }, ERROR_MESSAGES.email);

export const normalizePhoneNumber = (value = "") =>
  String(value).replace(/\D/g, "").slice(0, 10);

export const phoneField = z.preprocess(
  (value) =>
    typeof value === "string" ? normalizePhoneNumber(value) : (value ?? ""),
  z.string().superRefine(
    firstFailure([
      [(v) => v.length > 0, ERROR_MESSAGES.required("Phone number")],
      [(v) => REGEX.phone.test(v), ERROR_MESSAGES.phone],
    ]),
  ),
);

export const passwordField = z
  .string()
  .min(8, ERROR_MESSAGES.passwordMin)
  .max(16, ERROR_MESSAGES.max("Password", 16));

export const loginPasswordField = z
  .string({
    required_error: ERROR_MESSAGES.required("Password"),
    invalid_type_error: ERROR_MESSAGES.required("Password"),
  })
  .min(1, ERROR_MESSAGES.required("Password"))
  .max(16, ERROR_MESSAGES.max("Password", 16));

export const confirmPasswordField = z
  .string({
    required_error: ERROR_MESSAGES.required("Confirm password"),
    invalid_type_error: ERROR_MESSAGES.required("Confirm password"),
  })
  .min(1, ERROR_MESSAGES.required("Confirm password"))
  .max(16, ERROR_MESSAGES.max("Confirm password", 16));

export const strongPasswordField = passwordField
  .regex(REGEX.passwordUppercase, ERROR_MESSAGES.passwordUppercase)
  .regex(REGEX.passwordLowercase, ERROR_MESSAGES.passwordLowercase)
  .regex(REGEX.passwordNumber, ERROR_MESSAGES.passwordNumber)
  .regex(REGEX.passwordSpecial, ERROR_MESSAGES.passwordSpecial)

  .refine((value) => !/\s/.test(value), "Password cannot contain spaces");

export const otpField = trimString.regex(REGEX.otp, ERROR_MESSAGES.otp);

export const postalCodeField = z.preprocess(
  (value) => (typeof value === "string" ? value.trim() : (value ?? "")),
  z.string().superRefine(
    firstFailure([
      [(v) => v.length > 0, ERROR_MESSAGES.required("Postal Code")],
      [(v) => REGEX.postalCode.test(v), ERROR_MESSAGES.postalCode],
    ]),
  ),
);

// Required-only postal code; the format is checked per country at schema level
// (see validatePostalCodeForCountry) so only one message is ever shown.
export const requiredPostalCodeField = z.preprocess(
  (value) => (typeof value === "string" ? value.trim() : (value ?? "")),
  z.string().min(1, ERROR_MESSAGES.required("Postal Code")),
);

export const commonFieldValidators = Object.freeze({
  email: emailField,
  password: strongPasswordField,
  loginPassword: loginPasswordField,
  name: nameField("Name"),
  firstName: firstNameField(),
  lastName: lastNameField(),
  phone: phoneField,
  otp: otpField,
  postalCode: postalCodeField,
  confirmPassword: confirmPasswordField,
});

export const indianPostalCodeField = trimString
  .min(1, ERROR_MESSAGES.required("PIN code"))
  .regex(REGEX.indianPostalCode, ERROR_MESSAGES.indianPostalCode);

export const idField = (field = "Selection") =>
  requiredString(field, {
    min: 1,
    max: 80,
    pattern: /^[A-Za-z0-9_-]+$/,
    patternMessage: `Enter a valid ${field.toLowerCase()}`,
  });

export const moneyField = (field, options = {}) => {
  const { min = 0, max = 99999999 } = options;

  return z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const trimmedValue = value.trim();
        return trimmedValue === "" ? undefined : trimmedValue;
      }

      return value;
    },
    z.coerce
      .number({
        required_error: `${field} is required`,
        invalid_type_error: `${field} must be a valid amount`,
      })
      .finite(`${field} must be a valid amount`)
      .min(min, `${field} cannot be less than ${min}`)
      .max(max, `${field} cannot be greater than ${max}`),
  );
};

export const optionalMoneyField = (field, options = {}) => {
  const { min = 0, max = 99999999 } = options;

  return z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const trimmedValue = value.trim();
        return trimmedValue === "" ? undefined : trimmedValue;
      }

      return value;
    },
    z.coerce
      .number({ invalid_type_error: `${field} must be a valid amount` })
      .finite(`${field} must be a valid amount`)
      .min(min, `${field} cannot be less than ${min}`)
      .max(max, `${field} cannot be greater than ${max}`)
      .optional(),
  );
};

export const quantityField = (field = "Quantity", options = {}) => {
  const { min = 1, max = 999 } = options;

  return z.preprocess(
    (value) => {
      if (typeof value === "string") {
        const trimmedValue = value.trim();
        return trimmedValue === "" ? undefined : trimmedValue;
      }

      return value;
    },
    z.coerce
      .number({
        required_error: `${field} is required`,
        invalid_type_error: `${field} must be a valid number`,
      })
      .int(`${field} must be a whole number`)
      .min(min, `${field} must be at least ${min}`)
      .max(max, `${field} cannot be greater than ${max}`),
  );
};

export const optionalUrlField = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  trimString
    .refine(
      (value) =>
        value.startsWith("data:image/") ||
        z.string().url().safeParse(value).success,
      ERROR_MESSAGES.url,
    )
    .optional(),
);

export const matchFields = (
  leftField,
  rightField,
  message = ERROR_MESSAGES.passwordMatch,
) => ({
  message,
  path: [rightField],
  validate: (values) => values[leftField] === values[rightField],
});

export const withMatchingFields = (schema, leftField, rightField, message) => {
  const rule = matchFields(leftField, rightField, message);

  return schema.refine(rule.validate, {
    message: rule.message,
    path: rule.path,
  });
};

export const createZodResolver = (schema) => zodResolver(schema);

export const getFieldError = (errors, name) =>
  name.split(".").reduce((value, key) => value?.[key], errors);

export const applyServerErrors = (setError, errors = {}) => {
  Object.entries(errors).forEach(([field, messages]) => {
    const message = Array.isArray(messages) ? messages[0] : messages;

    if (message) {
      setError(field, { type: "server", message });
    }
  });
};

export const pickSchemaFields = (schema, keys) =>
  schema.pick(keys.reduce((shape, key) => ({ ...shape, [key]: true }), {}));
