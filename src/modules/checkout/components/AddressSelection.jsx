import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  MapPin,
  Phone,
  SquarePen
} from "lucide-react";
import Button from "../../../components/ui/buttons/Button";
import AddressFormFields, {
  ADDRESS_LABEL_OPTIONS,
} from "../../common/components/address/AddressFormFields";
import AddressEditModal from "../../common/components/address/AddressEditModal";
import { updateAddress, fetchMe } from "../../../features/user/userSlice";
import {
  fetchCities,
  fetchStates,
  fetchZipCodes,
} from "../../../features/global/globalSlice";
import DetailSectionCard from "../../../components/ui/layout/DetailSectionCard";
import BaseModal from "../../../components/ui/overlay/BaseModal";
import { useToastThunk } from "../../../hooks/useToastThunk";
import { normalizeDialCode } from "../../../utils/common";
import { addressSchema } from "../../../validations/validationSchemas";
import { validatePostalCodeForCountry } from "../../../validations";
import { scrollToFirstFormError } from "../../../utils/formErrors";
import { fetchFullList } from "../../../utils/pages/checkoutUtils";


import DynamicButton from "../../../components/ui/button/button.jsx";
import LoadMoreButton from "../../../components/ui/button/LoadMoreButton";
import { DynamicInput } from "../../../components/ui/input";

const getAddressId = (addr) => addr?._id || addr?.id || "";

const addressLabels = ADDRESS_LABEL_OPTIONS;
const normalizeLabelValue = (value) => {
  const normalized = String(value || "").toLowerCase();
  return ["home", "work", "other"].includes(normalized) ? normalized : "home";
};
const getLocationValue = (item) => {
  if (item == null) return "";
  if (typeof item !== "object") return String(item);
  return String(
    item.name ||
      item.value ||
      item.label ||
      item.countryName ||
      item.stateName ||
      item.cityName ||
      "",
  );
};

const getLocationId = (item) =>
  typeof item === "object" && item
    ? item._id || item.id || item.value || ""
    : "";

const normalizeForMatch = (value) =>
  getLocationValue(value).trim().toLowerCase();

const findLocationOption = (options, value) => {
  const normalizedValue = normalizeForMatch(value);
  return options.find(
    (option) =>
      normalizeForMatch(option) === normalizedValue ||
      String(getLocationId(option)) === String(value),
  );
};

export default function AddressSelection({
  addresses,
  selectedAddressId,
  useNewAddress,
  setValue,
  errors,
  countries = [],
  onAddNewAddress,
  quoteError,
}) {
  const dispatch = useDispatch();
  const run = useToastThunk();
  const { loading } = useSelector((s) => s.user);
  const editForm = useForm({
    resolver: zodResolver(addressSchema),
    shouldFocusError: false,
  });
  const [editingId, setEditingId] = useState(null);
  const [showAllAddresses, setShowAllAddresses] = useState(false);
  const [loadingMoreAddresses, setLoadingMoreAddresses] = useState(false);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [postalCodes, setPostalCodes] = useState([]);

  let displayAddresses = [...addresses].sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return 0;
  });

  if (!showAllAddresses) {
    const selectedIdx = displayAddresses.findIndex(
      (a) => getAddressId(a) === selectedAddressId,
    );
    if (selectedIdx > 1) {
      const selected = displayAddresses[selectedIdx];
      
      
      displayAddresses.unshift(selected);
    }
  }

  const editCountry = editForm.watch("country");
  const editState = editForm.watch("state");
  const editCity = editForm.watch("city");
  const editPostalCode = editForm.watch("postalCode");

  const handleToggleAddresses = () => {
    if (showAllAddresses) {
      setShowAllAddresses(false);
      return;
    }

    setLoadingMoreAddresses(true);
    window.setTimeout(() => {
      setShowAllAddresses(true);
      setLoadingMoreAddresses(false);
    }, 250);
  };

  const editCountryObj = findLocationOption(countries, editCountry);
  const editDialCodes = editCountryObj?.dialCode
    ? [normalizeDialCode(editCountryObj.dialCode)]
    : Array.from(
        new Set(
          countries.map((c) => normalizeDialCode(c.dialCode)).filter(Boolean),
        ),
      ).sort((a, b) => Number(a.replace("+", "")) - Number(b.replace("+", "")));

  useEffect(() => {
    if (!editCountry) {
      setStates([]);
      return;
    }

    const countryObj = findLocationOption(countries, editCountry);
    const countryId = getLocationId(countryObj);
    if (!countryId) {
      setStates([]);
      return;
    }

    fetchFullList(dispatch, fetchStates, { countryId })
      .then((list) => setStates(list))
      .catch(() => setStates([]));
  }, [editCountry, countries, dispatch]);

  useEffect(() => {
    if (!editState || states.length === 0) return;
    const stateOption = findLocationOption(states, editState);
    const stateValue = getLocationValue(stateOption);
    if (stateValue && stateValue !== editState) {
      editForm.setValue("state", stateValue);
    }
  }, [states, editState, editForm]);

  useEffect(() => {
    if (!editState) {
      setCities([]);
      return;
    }

    const stateObj = findLocationOption(states, editState);
    const stateId = getLocationId(stateObj);
    if (!stateId) {
      setCities([]);
      return;
    }

    fetchFullList(dispatch, fetchCities, { stateId })
      .then((list) => setCities(list))
      .catch(() => setCities([]));
  }, [editState, states, dispatch]);

  useEffect(() => {
    if (!editCity || cities.length === 0) return;
    const cityOption = findLocationOption(cities, editCity);
    const cityValue = getLocationValue(cityOption);
    if (cityValue && cityValue !== editCity) {
      editForm.setValue("city", cityValue);
    }
  }, [cities, editCity, editForm]);

  useEffect(() => {
    if (!editCity) {
      setPostalCodes([]);
      return;
    }

    const cityObj = findLocationOption(cities, editCity);
    const cityId = getLocationId(cityObj);
    if (!cityId) {
      setPostalCodes([]);
      return;
    }

    fetchFullList(dispatch, fetchZipCodes, { cityId })
      .then((list) => setPostalCodes(list))
      .catch(() => setPostalCodes([]));
  }, [editCity, cities, dispatch]);

  useEffect(() => {
    const isValid =
      editPostalCode &&
      validatePostalCodeForCountry(editPostalCode, editCountry).valid;
    if (!isValid) return undefined;

    const timer = setTimeout(() => {
      dispatch(fetchZipCodes({ params: { zip: editPostalCode } }))
        .unwrap()
        .then((res) => {
          const data = res.data || res || {};
          if (data.city && data.state) {
            editForm.setValue("city", data.city, { shouldValidate: true });
            editForm.setValue("state", data.state, { shouldValidate: true });
            if (data.country) {
              editForm.setValue("country", data.country, {
                shouldValidate: true,
              });
            }
          }
        });
      //.catch((err) => console.error("Error fetching zip code:", err));
    }, 500);

    return () => clearTimeout(timer);
  }, [editForm, editPostalCode, editCountry, dispatch]);

  useEffect(() => {
    if (editCountry && editCountryObj?.dialCode) {
      editForm.setValue("dialCode", normalizeDialCode(editCountryObj.dialCode));
    }
  }, [editCountry, editCountryObj, editForm]);

  const startEdit = (addr) => {
    const addrId = getAddressId(addr);
    let dialCode = addr.dialCode;
    const countryValue = getLocationValue(addr.country || addr.countryName);
    if (!dialCode && countryValue && countries.length > 0) {
      const country = findLocationOption(countries, countryValue);
      if (country?.dialCode) dialCode = country.dialCode;
    }

    setEditingId(addrId);
    editForm.reset({
      ...addr,
      label: normalizeLabelValue(addr.label),
      country: countryValue,
      state: getLocationValue(addr.state || addr.stateName),
      city: getLocationValue(addr.city || addr.cityName),
      postalCode:
        addr.postalCode ||
        addr.postal_code ||
        addr.zipCode ||
        addr.pincode ||
        "",
      dialCode,
      isDefault: Boolean(addr.isDefault),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    editForm.reset();
  };

  const handleUpdate = async (values) => {
    const addressFields = Object.fromEntries(
      Object.entries(values).filter(([key]) => key !== "dialCode"),
    );
    addressFields.line1 = values.line1.trim();
    addressFields.line2 = values.line2?.trim() || "";
    addressFields.country = "India";
    await run(
      dispatch,
      updateAddress({
        addressId: editingId,
        ...addressFields,
        isDefault: Boolean(values.isDefault),
      }),
      "Address updated",
    );
    setEditingId(null);
    await dispatch(fetchMe());
  };

  const handleInvalidEdit = (validationErrors) => {
    scrollToFirstFormError(validationErrors, {
      idPrefix: `checkout-edit-${editingId}`,
    });
  };

  const infoClass =
    "flex items-start gap-2 font-medium leading-[18px] text-[#1B1D60] text-xs sm:text-base sm:leading-[22px] md:text-[15px] md:leading-[24px]";

  return (
    <DetailSectionCard
      title="Delivery Address"
      className="w-full"
      bodyClassName="flex flex-col w-full max-w-full gap-3 px-3 py-3 sm:px-5 sm:py-3"
      headerContent={
        <DynamicButton
          onClick={onAddNewAddress}
          className="inline-flex shrink-0 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[#3E4093] text-xs font-semibold leading-5 transition hover:bg-[#3E4093]/10 sm:text-sm sm:px-3 sm:py-2"
        >
          + Add Address
        </DynamicButton>
      }
    >
      <div className="flex flex-col gap-3">
        {(showAllAddresses
          ? displayAddresses
          : displayAddresses.slice(0, 2)
        ).map((addr) => {
          const addrId = getAddressId(addr);
          const isEditing = editingId === addrId;
          const postalCode = addr.postalCode || addr.postal_code || "";
          const label = String(addr.label || "Home");
          const isSingle = displayAddresses.length === 1;
          return (
            <div
              key={addrId}
              className={`border-b border-border transition-all duration-300 ease-in-out last:border-b-0 bg-white`}
            >
              <div className="flex w-full items-start gap-3 sm:gap-[15px]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold capitalize sm:text-xs ${
                        label?.toLowerCase() === "work"
                          ? "bg-[#1B1D60] text-white"
                          : "bg-[#CE9F2D] text-white"
                      }`}
                    >
                      {label}
                    </span>
                  </div>

                  {isSingle ? (
                    /* Single address: plain display, no radio */
                    <div className="my-2 flex w-full items-start gap-2 sm:gap-3">
                      <span className="min-w-0">
                        <span className="block font-bold text-base leading-6 text-[#2E2E2E] sm:text-lg sm:leading-7">
                          {addr.fullName || "Address"}
                        </span>
                        <div className="mt-2 flex flex-col gap-1.5">
                          {addr.phone && (
                            <span className={infoClass}>
                              <Phone size={18} className="text-gold-dark mt-1 shrink-0" />
                              {addr.phone}
                            </span>
                          )}
                          <span className={infoClass}>
                            <MapPin size={18} className="text-gold-dark mt-1 shrink-0" />
                            <span>
                              {[
                                addr.line1,
                                addr.line2,
                                addr.city,
                                addr.state,
                                postalCode,
                                addr.country || "India",
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </span>
                        </div>
                      </span>
                    </div>
                  ) : (
                    /* Multiple addresses: radio selection */
                    <label className="my-2 flex w-full cursor-pointer items-start gap-2 sm:gap-3">
                      <DynamicInput
                        unwrapped
                        variant="uiAddressRadio"
                        type="radio"
                        name="addressSelect"
                        value={addrId}
                        inputClassName="mt-1"
                        checked={selectedAddressId === addrId && !useNewAddress}
                        onChange={() => {
                          setValue("selectedAddressId", addrId, {
                            shouldValidate: true,
                          });
                          setValue("useNewAddress", false, {
                            shouldValidate: true,
                          });
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block font-bold text-base leading-6 text-[#2E2E2E] sm:text-lg sm:leading-7">
                          {addr.fullName || "Address"}
                        </span>
                        <div className="mt-2 flex flex-col gap-1.5">
                          {addr.phone && (
                            <span className={infoClass}>
                              <Phone size={18} className="text-gold-dark mt-1 shrink-0" />
                              {addr.phone}
                            </span>
                          )}
                          <span className={infoClass}>
                            <MapPin size={18} className="text-gold-dark mt-1 shrink-0 items-center" />
                            <span>
                              {[
                                addr.line1,
                                addr.line2,
                                addr.city,
                                addr.state,
                                postalCode,
                                addr.country || "India",
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </span>
                          </span>
                        </div>
                      </span>
                    </label>
                  )}
                </div>
                <DynamicButton
                  onClick={() => startEdit(addr)}
                  variant="unstyled"
                  size="none"
                  shape="none"
                  className="inline-flex lg:h-10 lg:w-10 h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#1B1D6099] bg-[#1B1D600D] p-2.5 text-[#1B1D60] transition-all duration-300 hover:border-[#CE9F2D] hover:bg-[#CE9F2D1A]"
                >
                  <SquarePen size={14} />
                </DynamicButton>
              </div>

              <AddressEditModal
                isOpen={isEditing}
                onClose={cancelEdit}
                onSave={editForm.handleSubmit(handleUpdate, handleInvalidEdit)}
                form={editForm}
                idPrefix={`checkout-edit-${addrId}`}
                loading={loading}
                countries={countries}
                states={states}
                cities={cities}
                postalCodes={postalCodes}
                dialCodes={editDialCodes}
                selectedCountry={editCountry}
                selectedState={editState}
                selectedCity={editCity}
                selectedPostalCode={editPostalCode}
                addressLabels={addressLabels}
              />
            </div>
          );
        })}

        {displayAddresses.length > 2 && (
          <div className="flex justify-center w-full mt-2 mb-4">
            <LoadMoreButton
              onClick={handleToggleAddresses}
              loading={loading || loadingMoreAddresses}
              showLess={showAllAddresses}
              variant="goldOutline"
              label="Show More Addresses"
              shape="square"
            >
              {showAllAddresses ? "Show Less" : "Show More Addresses"}
            </LoadMoreButton>
          </div>
        )}
      </div>
      {errors.selectedAddressId && (
        <p className="text-xs text-red-600  mt-1">
          {errors.selectedAddressId.message}
        </p>
      )}
    </DetailSectionCard>
  );
}
