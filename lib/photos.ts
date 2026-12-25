export const MAX_PHOTOS = 3
export const MAX_PHOTO_LENGTH = 128000
export function isJournalPhoto(value: string) {
  if (value.length > MAX_PHOTO_LENGTH || !value.startsWith("data:image/jpeg;base64,/9j/")) return false
  const raw = value.slice("data:image/jpeg;base64,".length)
  if (raw.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) return false
  return atob(raw.slice(-8)).endsWith("\xff\xd9")
}
