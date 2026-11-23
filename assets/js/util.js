const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,}$/;
const TALK_ID_PATTERN = /^[a-z0-9-]+$/;

export function updatePageMetadata(title, description, url) {
  document.title = title;
  const values = {'description': description, 'og:title': title, 'og:description': description,
    'twitter:title': title, 'twitter:description': description, 'og:url': url,
    'og:locale': document.documentElement.lang.startsWith('zh') ? 'zh_CN' : 'en_US'};
  for (const [key, value] of Object.entries(values)) {
    const meta = document.querySelector(`meta[name="${key}"], meta[property="${key}"]`);
    if (meta) meta.content = value;
  }
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.append(canonical);
  }
  canonical.href = url;
  const data = document.querySelector('script[type="application/ld+json"]');
  if (data) {
    const schema = JSON.parse(data.textContent);
    Object.assign(schema, {'@id': url, url, name: title, description,
      inLanguage: document.documentElement.lang});
    data.textContent = JSON.stringify(schema);
  }
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function setText(el, value) {
  if (el) el.textContent = value ?? '';
}

export function isTalkId(value) {
  return TALK_ID_PATTERN.test(String(value || ''));
}

export function extractDriveId(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  if (DRIVE_ID_PATTERN.test(trimmed) && !trimmed.includes('/')) return trimmed;
  const fileMatch = trimmed.match(/\/(?:file|open)\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && DRIVE_ID_PATTERN.test(fileMatch[1])) return fileMatch[1];
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch && DRIVE_ID_PATTERN.test(idMatch[1])) return idMatch[1];
  return '';
}

export function drivePreviewUrl(input) {
  const id = extractDriveId(input);
  return id ? `https://drive.google.com/file/d/${id}/preview` : '';
}

export function driveViewUrl(input) {
  const id = extractDriveId(input);
  return id ? `https://drive.google.com/file/d/${id}/view` : '';
}

export function talkPageUrl(id, embed = false) {
  if (!isTalkId(id)) return '';
  const params = new URLSearchParams({ id });
  if (embed) params.set('embed', '1');
  return `talk.html?${params.toString()}`;
}

export function localized(entry, lang, fallback = '') {
  if (!entry || typeof entry !== 'object') return fallback;
  return entry[lang] || entry.en || entry.zh || fallback;
}

export function isEmbedded() {
  if (new URLSearchParams(location.search).get('embed') === '1') return true;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function hardenExternalLinks(root = document) {
  root.querySelectorAll('a[target="_blank"]').forEach((anchor) => {
    const rel = new Set((anchor.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    anchor.setAttribute('rel', Array.from(rel).join(' '));
  });
}
