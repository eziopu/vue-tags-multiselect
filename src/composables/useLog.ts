import type { LogType, AppProps } from '../types'

export default function useLog(props: Readonly<AppProps>) {
  const types: Record<LogType, string> = {
    info: 'background: #17a2b8; color: #fff',
    warning: 'background: #ffc107; color: #212529',
    success: 'background: #28a745; color: #fff',
    error: 'background: #dc3545; color: #fff',
    method: 'background: #333; color: #007bff'
  }

  // ============== METHODS ==============

  const title = '[v-tags-multiselect]'

  /**
   * debugLog 的主要輸出：`[v-tags-multiselect]: 方法() 類型 內容`。
   * 參數位置固定（類型可省略），不依參數數量或內容猜意思
   * @param method 在做什麼（通常是函式名稱）
   * @param context 訊息
   */
  const log = (method: string, context: string, type: LogType = 'info'): void => {
    if (props.debugLog == false) {
      return
    }

    console.log(
      `${title}: ` + `%c ${method}() ` + `%c ` + `%c ${type} ` + `%c ${context}`,
      types['method'],
      '',
      types[type],
      ''
    )
  }

  const log2 = (content: string): void => {
    if (props.debugLog == true) {
      console.log(`  > ${content}`)
    }
  }

  const log3 = (content: string, parameter: unknown): void => {
    if (props.debugLog == false) {
      return
    }

    const getBlankString = (number: number): string => {
      if (0 >= number) {
        return '  '
      }
      return new Array(number).fill(' ').join('')
    }

    const spaces = getBlankString(title.length - content.length)

    console.log(`${spaces}${content}:`, parameter)
  }

  return {
    log,
    log2,
    log3
  }
}
