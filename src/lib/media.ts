import { supabase } from './supabase';

export function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const id = parsed.searchParams.get('v');
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getVimeoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'vimeo.com') {
      const match = parsed.pathname.match(/^\/(\d+)/);
      return match ? `https://player.vimeo.com/video/${match[1]}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function inferMediaType(url: string): 'image' | 'video' | 'audio' {
  if (getYouTubeEmbedUrl(url) || getVimeoEmbedUrl(url)) return 'video';
  const lower = url.toLowerCase().split('?')[0];
  if (/\.(mp3|wav|ogg|m4a|aac)$/.test(lower)) return 'audio';
  if (/\.(mp4|webm|mov)$/.test(lower)) return 'video';
  return 'image';
}

export function getDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function uploadTopicMediaFile(
  file: File,
  userId: string
): Promise<{ url: string; storagePath: string; type: 'image' | 'audio' }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const storagePath = `${userId}/${safeName}`;

  const { error } = await supabase.storage
    .from('topic-media')
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Failed to upload media file');
  }

  const { data } = supabase.storage.from('topic-media').getPublicUrl(storagePath);
  const type = file.type.startsWith('audio/') ? 'audio' : 'image';
  return { url: data.publicUrl, storagePath, type };
}
