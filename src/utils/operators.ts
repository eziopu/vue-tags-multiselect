import type { OperatorInput, OperatorOption } from '../types'
import { DEFAULT_OPERATOR } from '../models'

/**
 * 把 `<v-tag-dropdown :operators>` 正規化成 `{ value, label }` 陣列。
 * 沒設定（或空陣列）時回傳只有預設「等於」的陣列，所以結果至少有一個。
 */
export default function normalizeOperators(
  input: readonly OperatorInput[] | undefined
): OperatorOption[] {
  const operators = (input ?? []).map((operator) =>
    typeof operator === 'string'
      ? { value: operator, label: operator }
      : { value: operator.value, label: operator.label ?? operator.value }
  )
  return operators.length > 0 ? operators : [{ value: DEFAULT_OPERATOR, label: DEFAULT_OPERATOR }]
}
