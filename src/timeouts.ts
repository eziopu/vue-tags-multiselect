const basic: number = 100

export const TAG_INPUT_FOCUS: number = 20
export const APP_INPUT_BLUR: number = basic * 2 // isActiveElementContainApp
// tag 輸入框失焦後，等焦點落定再判斷是否還在元件內（比主輸入框短：編輯結束時焦點常直接回主輸入框）
export const TAG_INPUT_BLUR: number = basic / 2
// 就地編輯打到重複的值：停手這麼久才提示，不在打字途中一直閃
export const TAG_VALUE_REPEAT_DELAY: number = basic * 5
// 重複提示顯示的時間
export const TAG_VALUE_REPEAT_FLASH: number = basic * 10
// 螢幕閱讀器公告延後一點才放上 live region，不和焦點移動的朗讀重疊
export const ANNOUNCE_DELAY: number = basic
