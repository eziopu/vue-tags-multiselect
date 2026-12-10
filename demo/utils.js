export function objectKeyToArray (input, inputValue) {
  return Object.entries(input)
    .filter(([key, value]) => key != "" && value === inputValue)
    .map(([key]) => key)
}

export function toBoolean (input) {
  return input == "false" ? false : true;
}

/** 屬性名稱轉成段落標題：tagPosition／tag-position → Tag position */
export function toHeading(str = '') {
  const words = str.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function toKebabCase(str = '') {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

export function toCamelCase(str = '') {
  return str.replace(/-([a-z])/g, function (__match, p1) {
    return p1.toUpperCase();
  });
}

/** 一般物件（不含 null、陣列） */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
