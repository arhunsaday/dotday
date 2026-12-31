export function tagName(text: string) {
  return text.trim().toLowerCase().replace(/^#/, "").replace(/\s+/g, "-").slice(0, 24)
}

export function renamedTags(tags: string[], from: string, to: string) {
  return [...new Set(tags.map(tag => tag === from ? to : tag))]
}
