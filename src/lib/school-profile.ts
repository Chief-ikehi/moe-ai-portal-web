export type ResearchFeeLine = {
  item?: string;
  local?: string;
  international?: string;
  notes?: string;
  source?: string;
};

export type ResearchProfile = {
  campus?: string;
  gaps?: string;
  otherCosts?: string;
  fees?: ResearchFeeLine[];
  levelLabel?: string;
};

export function researchProfile(raw: unknown): ResearchProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const profile = (raw as { profile?: unknown }).profile;
  if (!profile || typeof profile !== 'object') return null;
  return profile as ResearchProfile;
}

export function hiddenFact(value?: string | null): boolean {
  if (!value?.trim()) return true;
  const text = value.trim();
  if (/^(n\/a|unknown)\.?$/i.test(text)) return true;
  if (/^not (retrieved|stated|found|confirmed|separated|published|resolved)\b/i.test(text))
    return true;
  if (/^not published\b/i.test(text)) return true;
  return false;
}

export function clipText(value: string, max: number): string {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  const short = space > max * 0.6 ? cut.slice(0, space) : cut;
  return `${short.trim()}…`;
}

export function websiteHref(value?: string | null): string | null {
  const text = value?.trim() ?? '';
  return /^https?:\/\//i.test(text) ? text : null;
}
