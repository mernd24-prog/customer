import { createApiSlice } from "../createApiSlice";
import { paymentThunks } from "../domainThunks";
export const { fetchPayments, fetchPaymentOptions, initiatePayment, verifyPayment, reconcilePayment } = paymentThunks;
export default createApiSlice({
  name: "payment",
  thunks: paymentThunks,
  actionThunks: ["initiatePayment", "verifyPayment", "reconcilePayment"],
}).reducer;
