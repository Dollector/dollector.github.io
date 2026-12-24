export function secureRandom() {
  const words = crypto.getRandomValues(new Uint32Array(2))
  return ((words[0]! >>> 11) * 2 ** 32 + words[1]!) / 2 ** 53
}
