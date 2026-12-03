import { API } from './api'
import { createSellerApi, SellerApiError, SELLER_LIMITS } from '../../shared/seller'
import type { Key } from './locales/uz'

export const sellerApi = createSellerApi(API)
export const sellerLimits = {
  min: SELLER_LIMITS.nameMin, max: SELLER_LIMITS.nameMax,
  mb: SELLER_LIMITS.fileBytes / 1024 / 1024, rows: SELLER_LIMITS.rows,
}

export function sellerErrorKey(error: unknown): Key {
  if (!(error instanceof SellerApiError)) return 'seller.error.generic'
  const codes: Record<string, Key> = {
    store_name: 'seller.error.name', bad_file: 'seller.error.file', too_large: 'seller.error.large',
    too_many_rows: 'seller.error.rows', missing_columns: 'seller.error.columns',
    already_committed: 'seller.error.committed', network: 'seller.error.network', timeout: 'seller.error.timeout',
  }
  return codes[error.code] ?? ([404, 405, 501, 502, 503].includes(error.status) ? 'seller.error.unavailable' : 'seller.error.generic')
}
