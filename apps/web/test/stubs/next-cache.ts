// stands in for "next/cache" in tests: outside Next.js there is no cache, so cached functions just run
export function unstable_cache<A extends unknown[], R>(fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return fn;
}
export function revalidateTag(_tag: string): void {}
