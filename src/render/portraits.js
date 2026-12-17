// Painted portraits (DreamShaper 8, made on Adam's Mac) live in public/assets/portraits/painted/.
// Story characters use their CHARS key; Lucky's regulars (keys reg1, reg2...) use a slug of their name.
export const paintSlug = (key, chars) => (/^reg\d+$/.test(key) ? chars?.[key]?.name || key : key).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function portraitURL(key, chars) { return `${import.meta.env?.BASE_URL ?? './'}assets/portraits/painted/${paintSlug(key, chars)}.webp`; }
