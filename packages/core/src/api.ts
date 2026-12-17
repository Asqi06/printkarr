import type { ServerConfig } from './types';

export interface ApiClientOptions {
  baseUrl?: string;
}

export function createApiClient(opts: ApiClientOptions = {}) {
  const baseUrl = (opts.baseUrl || '').replace(/\/$/, '');

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(init?.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as any)?.error || `Request failed (${res.status})`);
    }
    return data as T;
  }

  return {
    baseUrl,
    getConfig: () => request<ServerConfig>('/api/config'),
    getWallet: () => request<{ ok?: boolean; balance: number }>('/api/customer/wallet'),
    sendOtp: (phone: string) =>
      request<{ ok: boolean; challengeToken: string; demoOtp?: string }>('/api/auth/otp', {
        method: 'POST',
        body: JSON.stringify({ action: 'send', phone }),
      }),
    verifyOtp: (payload: { phone: string; otp: string; challengeToken: string; name?: string }) =>
      request<{ ok: boolean; user: { id: string; name: string; phone: string } }>('/api/auth/otp', {
        method: 'POST',
        body: JSON.stringify({ action: 'verify', ...payload }),
      }),
    quoteCart: (payload: Record<string, unknown>) =>
      request<{ ok: boolean; quote: unknown }>('/api/cart/checkout', {
        method: 'POST',
        body: JSON.stringify({ action: 'quote', ...payload }),
      }),
    createCartOrder: (payload: Record<string, unknown>) =>
      request<{
        ok: boolean;
        orderId: string;
        cod?: boolean;
        paidByWallet?: boolean;
        razorpay?: {
          keyId: string;
          orderId: string;
          amountPaise: number;
          currency: string;
          name: string;
          description: string;
          prefill?: { name?: string; contact?: string };
        };
        redirectUrl?: string;
      }>('/api/cart/checkout', {
        method: 'POST',
        body: JSON.stringify({ action: 'create', ...payload }),
      }),
    verifyRazorpayPayment: (payload: {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) =>
      request<{ ok: boolean; redirectUrl?: string }>('/api/order/create', {
        method: 'POST',
        body: JSON.stringify({ action: 'verify', ...payload }),
      }),
  };
}
