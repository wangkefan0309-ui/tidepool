export function hasC0Control(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    if (value.charCodeAt(index) < 0x20) return true;
  }
  return false;
}

export function replaceAsciiControls(value: string, replacement: string): string {
  let result = '';
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code >= 0x20 && code !== 0x7f) continue;
    result += value.slice(start, index) + replacement;
    start = index + 1;
  }
  return result + value.slice(start);
}
