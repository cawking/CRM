/**
 * Vercel Best Practice: client-side fetching optimization
 * 클라이언트 사이드 데이터 페칭을 위한 유틸리티
 */

// 메모리 캐시 (LRU Cache처럼 동작)
const cache = new Map<string, { data: any; timestamp: number }>()
const CACHE_TTL = 60000 // 1분

// 진행 중인 요청 추적 (중복 요청 방지)
const pendingRequests = new Map<string, Promise<any>>()

export interface FetchOptions extends RequestInit {
  cache?: boolean
  dedupe?: boolean
}

/**
 * 캐싱과 중복 제거를 지원하는 fetch wrapper
 */
export async function fetchWithCache<T = any>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const { cache: useCache = true, dedupe = true, ...fetchOptions } = options
  const cacheKey = `${url}:${JSON.stringify(fetchOptions)}`

  // 캐시 확인
  if (useCache) {
    const cached = cache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data
    }
  }

  // 중복 요청 확인
  if (dedupe && pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey)!
  }

  // 새 요청 생성
  const request = fetch(url, fetchOptions)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      }
      const data = await res.json()

      // 캐시 저장
      if (useCache) {
        cache.set(cacheKey, { data, timestamp: Date.now() })

        // 캐시 크기 제한 (100개)
        if (cache.size > 100) {
          const firstKey = cache.keys().next().value
          cache.delete(firstKey)
        }
      }

      return data
    })
    .finally(() => {
      pendingRequests.delete(cacheKey)
    })

  if (dedupe) {
    pendingRequests.set(cacheKey, request)
  }

  return request
}

/**
 * 병렬 fetch를 위한 헬퍼
 */
export async function fetchParallel<T extends any[]>(
  requests: Array<{ url: string; options?: FetchOptions }>
): Promise<T> {
  return Promise.all(
    requests.map(({ url, options }) => fetchWithCache(url, options))
  ) as Promise<T>
}

/**
 * AbortController를 사용한 취소 가능한 fetch
 */
export function createCancellableFetch<T = any>(
  url: string,
  options: FetchOptions = {}
): {
  promise: Promise<T>
  cancel: () => void
} {
  const controller = new AbortController()

  const promise = fetchWithCache<T>(url, {
    ...options,
    signal: controller.signal,
  })

  return {
    promise,
    cancel: () => controller.abort(),
  }
}

/**
 * 캐시 무효화
 */
export function invalidateCache(pattern?: string) {
  if (!pattern) {
    cache.clear()
    return
  }

  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key)
    }
  }
}

/**
 * 캐시 상태 확인
 */
export function getCacheStats() {
  return {
    size: cache.size,
    entries: Array.from(cache.entries()).map(([key, value]) => ({
      key,
      age: Date.now() - value.timestamp,
    })),
  }
}