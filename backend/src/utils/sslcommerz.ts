import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export interface SslInitPayload {
  total_amount: string;
  currency: string;
  tran_id: string;
  success_url: string;
  fail_url: string;
  cancel_url: string;
  ipn_url: string;
  cus_name: string;
  cus_email: string;
  cus_phone: string;
  cus_add1: string;
  cus_city: string;
  cus_postcode: string;
  cus_country: string;
  shipping_method: string;
  num_of_item: string;
  ship_name: string;
  ship_add1: string;
  ship_city: string;
  ship_country: string;
  ship_postcode: string;
  product_name: string;
  product_category: string;
  product_profile: string;
}

export interface SslValidationResponse {
  status: string;
  tran_id: string;
  val_id: string;
  amount: string;
  currency: string;
  bank_tran_id?: string;
  card_type?: string;
  [key: string]: unknown;
}

const getInitUrl = (): string => {
  if (env.NODE_ENV === 'test' && process.env.SSL_TEST_BASE_URL) {
    return `${process.env.SSL_TEST_BASE_URL}/gwprocess/v4/api.php`;
  }
  return env.SSL_IS_LIVE
    ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
    : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';
};

const getValidatorUrl = (): string => {
  if (env.NODE_ENV === 'test' && process.env.SSL_TEST_BASE_URL) {
    return `${process.env.SSL_TEST_BASE_URL}/validator/api/validationserverAPI.php`;
  }
  return env.SSL_IS_LIVE
    ? 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php'
    : 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';
};

export const initSslCommerzSession = async (
  payload: SslInitPayload
): Promise<string> => {
  if (!env.SSL_STORE_ID || !env.SSL_STORE_PASSWORD) {
    throw new ApiError(500, 'SSLCommerz credentials are not configured');
  }

  const params = new URLSearchParams({
    store_id: env.SSL_STORE_ID,
    store_passwd: env.SSL_STORE_PASSWORD,
    ...payload,
  });

  const response = await axios.post<{
    status?: string;
    GatewayPageURL?: string;
    failedreason?: string;
  }>(getInitUrl(), params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15000,
  });

  if (
    response.data?.status !== 'SUCCESS' ||
    !response.data?.GatewayPageURL
  ) {
    console.error('[SSLCommerz init failed]', {
      httpStatus: response.status,
      status: response.data?.status,
      failedreason: response.data?.failedreason,
    });
    throw new ApiError(
      502,
      response.data?.failedreason || 'Failed to initialize SSLCommerz session'
    );
  }

  return response.data.GatewayPageURL;
};

export const validateSslCommerzPayment = async (
  valId: string
): Promise<SslValidationResponse> => {
  if (!env.SSL_STORE_ID || !env.SSL_STORE_PASSWORD) {
    throw new ApiError(500, 'SSLCommerz credentials are not configured');
  }

  const response = await axios.get<SslValidationResponse>(getValidatorUrl(), {
    params: {
      val_id: valId,
      store_id: env.SSL_STORE_ID,
      store_passwd: env.SSL_STORE_PASSWORD,
      format: 'json',
    },
    timeout: 15000,
  });

  return response.data;
};
