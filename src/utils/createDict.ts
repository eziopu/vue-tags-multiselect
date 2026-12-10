/**
 * 以使用端給的字串（dropdown 的 value、option 的 value）當 key 的查表物件。
 * 沒有原型：key 是 `constructor`、`toString`、`__proto__` 這類名稱時，查不到的 key 不會讀到
 * Object 原型上的東西（`{}['constructor']` 是 `Object` 函式）。
 */
export default function createDict<T>(
  entries: Iterable<readonly [string, T]> = []
): Record<string, T> {
  const dict = Object.create(null) as Record<string, T>
  for (const [key, value] of entries) {
    dict[key] = value
  }
  return dict
}
