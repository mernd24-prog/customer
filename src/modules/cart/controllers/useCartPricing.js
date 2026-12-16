import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { apiRequest } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { fetchMe } from '../../../features/user/userSlice';
import { stableRequestKey } from '../../../utils/requests/inFlight';
import { buildOrderItems, getClientDeliverabilityBlockers } from '../../checkout/utils/checkoutUtils';
import { getCartQuotePricing } from '../../checkout/utils/quotePricing';
import { getCartItemIssue } from '../utils/cartValidation';

export default function useCartPricing(items, currentUser) {
  const dispatch = useDispatch();
  const user = useSelector(state => state.user);
  const userId = currentUser?.id || currentUser?._id || currentUser?.userId || '';
  useEffect(() => {
    if (userId && !user.current && !user.loading) dispatch(fetchMe());
    // Fetch once on entry/account change, not on quote updates or failure.
  }, [dispatch, userId]);
  const profile = user.current || currentUser;
  const addresses = profile?.addresses || [];
  const address = addresses.find(value => value.isDefault) || addresses[0];
  const shippingAddress = address ? {
    fullName: address.fullName || '', dialCode: address.dialCode || '', phone: address.phone || '',
    line1: address.line1, line2: address.line2 || '', city: address.city,
    state: address.state, postalCode: address.postalCode, country: address.country,
  } : null;
  const hasAddress = Boolean(shippingAddress && ['line1', 'city', 'state', 'postalCode', 'country'].every(key => shippingAddress[key]));
  const clientItems = items.map(item => ({ ...item, productId: item._resolvedProduct || item._raw?.productId || item.productId }));
  const issues = items.map(item => ({ item, reason: getCartItemIssue(item) })).filter(value => value.reason);
  const deliveryIssues = hasAddress ? getClientDeliverabilityBlockers(clientItems, shippingAddress) : [];
  const blocked = issues.length > 0 || deliveryIssues.length > 0;
  const payload = hasAddress && userId && items.length && !blocked ? {
    currency: 'INR', paymentProvider: 'razorpay', walletAmount: 0,
    shippingAddress,
    items: buildOrderItems(items).map(({ price, ...item }) => item),
  } : null;
  const key = payload ? stableRequestKey([String(userId), payload]) : '';
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ key: '', data: null, error: '', loading: false });
  // Use primitive request identity, so equivalent Redux objects/rerenders cannot
  // restart the timer or request. Keep the payload paired with that identity.
  const request = useMemo(() => key ? JSON.parse(key)[1] : null, [key]);
  useEffect(() => {
    if (!request) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setState({ key, data: null, error: '', loading: true });
      apiRequest({ method: 'post', url: endpoints.orders.quote, data: request, dedupe: true })
        .then(result => { if (active) setState({ key, data: result.data, error: '', loading: false }); })
        .catch(error => { if (active) setState({ key, data: null, error: error?.message || 'Unable to check delivery and pricing. Try again.', loading: false }); });
    }, 450);
    return () => { active = false; window.clearTimeout(timer); };
  }, [key, request, retry]);
  const quote = key && state.key === key ? state.data : null;
  const error = key && state.key === key ? state.error : '';
  const loading = Boolean(key && (state.key !== key || state.loading));
  const amounts = getCartQuotePricing(quote);
  const deliveryError = deliveryIssues.length ? deliveryIssues.map(issue => `${issue.title}: ${issue.reason}`).join(' ') : '';
  return {
    quote, amounts, loading, error, deliveryError, deliveryIssues, hasAddress,
    destination: hasAddress ? `${shippingAddress.city}, ${shippingAddress.postalCode}` : '',
    retry: () => { setState({ key, data: null, error: '', loading: true }); setRetry(value => value + 1); },
  };
}
