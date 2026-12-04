import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { ShieldCheck } from "lucide-react";

import Seo from "../../components/ui/Seo";
import FormField from "../../components/ui/FormField";
import ApiState from "../../components/ui/ApiState";
import { PillButton } from "../../components/ui/button/buttonSpecialized";
import { useToastThunk } from "../../hooks/useToastThunk";
import {
  fetchWarrantyById,
  fetchOrderWarranties,
  registerWarranty,
  claimWarranty,
} from "../../features/warranty/warrantySlice";
import { decodeRouteToken, getOpaqueWarrantyPath } from "../../utils/routeTokens";

export function WarrantyPage({ detail = false }) {
  const { warrantyId, warrantyToken } = useParams();
  const navigate = useNavigate();
  const tokenPayload = decodeRouteToken(warrantyToken, "warranty");
  const resolvedWarrantyId = tokenPayload?.id || warrantyId;
  const dispatch = useDispatch();
  const state = useSelector((s) => s.warranty);
  const run = useToastThunk();
  const lookupForm = useForm();
  const registerForm = useForm();

  useEffect(() => {
    if (detail) dispatch(fetchWarrantyById({ warrantyId: resolvedWarrantyId }));
  }, [detail, dispatch, resolvedWarrantyId]);

  useEffect(() => {
    if (!detail || !warrantyId || !resolvedWarrantyId) return;
    navigate(getOpaqueWarrantyPath(resolvedWarrantyId), { replace: true });
  }, [detail, navigate, resolvedWarrantyId, warrantyId]);

  const warranty = state.current;
  const warranties = Array.isArray(state.list) ? state.list : [];
  const warrantyDetails = warranty?.warrantyDetails || warranty || {};
  const warrantyReference = warranty?.warrantyId || warranty?._id || resolvedWarrantyId;

  return (
    <>
      <Seo
        title={
          detail ? "Warranty Details | Sam Global" : "My Warranties | Sam Global"
        }
      />
      <div className="w-container py-8">
        <h1 className="mb-6  text-2xl font-bold text-ink">
          {detail ? "Warranty Details" : "My Warranties"}
        </h1>

        {!detail && (
          <form
            className="mb-6 rounded-[12px] border border-border bg-white p-5"
            onSubmit={lookupForm.handleSubmit((v) => {
              dispatch(fetchOrderWarranties({ orderId: v.orderId }));
              lookupForm.reset();
            })}
          >
            <h2 className="mb-3  text-sm font-semibold text-ink">
              Look Up by Order Id
            </h2>
            <div className="flex gap-3">
              <div className="min-w-0 flex-1">
                <FormField
                  id="warranty-lookup-order-id"
                  label="Order ID"
                  placeholder="Enter Order ID"
                  registration={lookupForm.register("orderId", { required: true })}
                  error={lookupForm.formState.errors.orderId}
                />
              </div>
              <PillButton
                type="submit"
                className="px-6"
              >
                Search
              </PillButton>
            </div>
          </form>
        )}

        <ApiState
          loading={state.loading}
          error={state.error}
          empty={!warranty && !warranties.length && !state.loading}
          emptyTitle="No warranties found"
          emptyText="Your registered warranties will appear here."
        >
          {(warranty || warranties.length > 0) && (
            <div className="rounded-[12px] border border-border bg-white">
              {warranty && (
                <div className="p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-soft">
                      <ShieldCheck size={18} className="text-gold" />
                    </div>
                    <div>
                      <p className=" text-sm font-semibold text-ink">
                        {warrantyDetails.type
                          ? warrantyDetails.type.replace(/_/g, " ")
                          : "Product Warranty"}
                      </p>
                      <p className=" text-xs text-gray">
                        Id: {warrantyReference}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-2 text-sm">
                    {warrantyDetails.period && (
                      <div className="flex gap-2">
                        <span className="text-muted">Period:</span>
                        <span className="font-medium text-ink">
                          {`${warrantyDetails.period} ${warrantyDetails.periodUnit || ""}`.trim()}
                        </span>
                      </div>
                    )}
                    {(warranty.endDate || warranty.expiresAt) && (
                      <div className="flex gap-2">
                        <span className="text-muted">Expires:</span>
                        <span className="font-medium text-ink">
                          {new Date(warranty.endDate || warranty.expiresAt).toLocaleDateString(
                            "en-IN",
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                  {detail && (
                    <div className="mt-5">
                      <PillButton
                        className="px-6"
                        onClick={() =>
                          run(
                            dispatch,
                            claimWarranty({
                              warrantyId: warrantyReference,
                              reason: "Issue reported",
                              description: "Customer warranty claim",
                            }),
                            "Claim submitted",
                          )
                        }
                      >
                        File a Claim
                      </PillButton>
                    </div>
                  )}
                </div>
              )}
              {warranties.map((w, i) => {
                const details = w.warrantyDetails || w;
                const reference = w.warrantyId || w._id || w.id;
                return (
                <div
                  key={reference || i}
                  className="flex items-center justify-between border-t border-border px-5 py-4 first:border-t-0"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={16} className="text-gold" />
                    <div>
                      <p className=" text-sm font-medium text-ink">
                        {details.type
                          ? details.type.replace(/_/g, " ")
                          : "Warranty"}
                      </p>
                      <p className=" text-xs text-gray">
                        {details.period
                          ? `${details.period} ${details.periodUnit || ""}`.trim()
                          : "Coverage details unavailable"}
                      </p>
                    </div>
                  </div>
                  <Link to={getOpaqueWarrantyPath(reference)}>
                    <PillButton
                      size="sm"
                      className="h-8 px-3 text-xs"
                    >
                      View
                    </PillButton>
                  </Link>
                </div>
                );
              })}
            </div>
          )}

          {/* Register warranty form */}
          <form
            className="mt-6 rounded-[12px] border border-border bg-white p-5"
            onSubmit={registerForm.handleSubmit((v) =>
              run(
                dispatch,
                registerWarranty({
                  orderId: v.orderId,
                  productId: v.productId,
                  variantId: v.variantId || undefined,
                }),
                "Warranty registered",
              ),
            )}
          >
            <h2 className="mb-4  text-sm font-semibold text-ink">
              Register a Warranty
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField
                id="warranty-register-order-id"
                label="Order ID"
                placeholder="Order ID"
                registration={registerForm.register("orderId", { required: true })}
                error={registerForm.formState.errors.orderId}
              />
              <FormField
                id="warranty-register-product-id"
                label="Product ID"
                placeholder="Product ID"
                registration={registerForm.register("productId", { required: true })}
                error={registerForm.formState.errors.productId}
              />
              <FormField
                id="warranty-register-variant-id"
                label="Variant ID (Optional)"
                placeholder="Variant Id (Optional)"
                registration={registerForm.register("variantId")}
              />
            </div>
            <div className="mt-4">
              <PillButton
                type="submit"
                className="h-10 px-6 text-sm"
              >
                Register Warranty
              </PillButton>
            </div>
          </form>
        </ApiState>
      </div>
    </>
  );
}
