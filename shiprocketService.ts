// Native fetch (Node 18+)

/* ------------------------------------------------------------------ */
/* Shiprocket API Client                                              */
/* ------------------------------------------------------------------ */

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external';

async function shiprocketRequest(
  endpoint: string,
  { method = 'GET', body, auth = true }: { method?: string; body?: any; auth?: boolean } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(auth ? { Authorization: `Bearer ${await getAuthToken()}` } : {}),
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shiprocket API error (${res.status}): ${text}`);
  }

  return res.json();
}

/* ------------------------------------------------------------------ */
/* Auth Token (cached)                                                */
/* ------------------------------------------------------------------ */

let cachedToken: { token: string; expiry: number } | null = null;

async function getAuthToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiry) {
    return cachedToken.token;
  }

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;

  if (!email || !password) {
    throw new Error('Shiprocket credentials not configured');
  }

  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shiprocket auth failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  cachedToken = {
    token: data.token,
    expiry: Date.now() + 24 * 60 * 60 * 1000 - 60 * 1000, // 24h minus 1min buffer
  };
  return data.token;
}

/* ------------------------------------------------------------------ */
/* Create Shiprocket Order                                            */
/* ------------------------------------------------------------------ */

export interface CreateShiprocketOrderInput {
  order_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_address: string;
  customer_city: string;
  customer_state: string;
  customer_pincode: string;
  customer_country: string;
  pickup_location: string;
  items: Array<{
    name: string;
    sku: string;
    units: number;
    selling_price: number;
    discount: number;
    tax: number;
    hsn: string;
    weight: number;
  }>;
  order_items: string; // JSON string of items
  weight: number;
  payment_method: string;
  shipping_charges: number;
  transaction_charges: number;
  total_discount: number;
  total_tax: number;
  total_amount: number;
  sub_total: number;
}

export async function createShiprocketOrder(input: CreateShiprocketOrderInput) {
  try {
    const data = await shiprocketRequest('/orders/create', {
      method: 'POST',
      body: input,
    });
    return {
      success: true,
      awbCode: data.data?.awb_code || data.awb_code,
      orderId: data.data?.order_id || data.order_id,
      shipmentId: data.data?.shipment_id || data.shipment_id,
      raw: data,
    };
  } catch (error: any) {
    console.error('[shiprocket] Order creation failed:', error.message);
    return { success: false, error: error.message };
  }
}

/* ------------------------------------------------------------------ */
/* Track Shiprocket Shipment                                          */
/* ------------------------------------------------------------------ */

export async function trackShiprocket(awbCode: string) {
  try {
    const data = await shiprocketRequest(`/courier/track/${awbCode}`);
    return {
      success: true,
      tracking: data.data || data,
      raw: data,
    };
  } catch (error: any) {
    console.error('[shiprocket] Tracking failed:', error.message);
    return { success: false, error: error.message };
  }
}

/* ------------------------------------------------------------------ */
/* Serviceability Check                                               */
/* ------------------------------------------------------------------ */

export async function checkServiceability({
  pickupPincode,
  deliveryPincode,
  weight,
  cod = true,
}: {
  pickupPincode: string;
  deliveryPincode: string;
  weight: number;
  cod?: boolean;
}) {
  try {
    const data = await shiprocketRequest(
      `/courier/serviceability?pickup_postcode=${pickupPincode}&delivery_postcode=${deliveryPincode}&weight=${weight}&cod=${cod ? 1 : 0}`
    );
    return { success: true, data };
  } catch (error: any) {
    console.error('[shiprocket] Serviceability check failed:', error.message);
    return { success: false, error: error.message };
  }
}

/* ------------------------------------------------------------------ */
/* Fallback Mock AWB (when Shiprocket not configured)                 */
/* ------------------------------------------------------------------ */

export function generateMockAWB() {
  return 'SRWLT' + Math.floor(10000000 + Math.random() * 90000000);
}
