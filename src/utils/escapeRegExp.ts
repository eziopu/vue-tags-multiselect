// 把字串中的正則特殊字元跳脫，讓使用者輸入可以當成字面文字比對
export default function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
