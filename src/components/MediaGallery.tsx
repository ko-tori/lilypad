import { ExternalLink, Globe, Music, PlayCircle, X } from 'lucide-react';
import { getDomainFromUrl, getVimeoEmbedUrl, getYouTubeEmbedUrl } from '../lib/media';
import type { LinkAttachment, MediaAttachment } from '../types';

export function MediaGallery({
  media,
  onRemove,
}: {
  media: MediaAttachment[];
  onRemove?: (id: string) => void;
}) {
  if (!media || media.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {media.map((item) => {
        const ytEmbed = item.type === 'video' ? getYouTubeEmbedUrl(item.url) : null;
        const vimeoEmbed = item.type === 'video' ? getVimeoEmbedUrl(item.url) : null;

        return (
          <figure
            key={item.id}
            className={`group relative overflow-hidden rounded-2xl border border-[#e2dcd0] bg-white ${
              media.length === 1 || ytEmbed || vimeoEmbed ? 'sm:col-span-2' : ''
            }`}
          >
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="absolute right-2.5 top-2.5 z-10 rounded-full bg-[#1b362b]/80 p-1.5 text-white hover:bg-[#1b362b] transition-colors cursor-pointer"
                title="Remove media"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {ytEmbed || vimeoEmbed ? (
              <div className="aspect-video w-full bg-[#13201a]">
                <iframe
                  src={ytEmbed || vimeoEmbed || ''}
                  title={item.caption || 'Embedded video'}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : item.type === 'video' ? (
              <video
                src={item.url}
                controls
                className="max-h-[420px] w-full bg-black object-contain"
              />
            ) : item.type === 'audio' ? (
              <div className="flex items-center gap-3 p-4 bg-[#f7f5ef]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e3efe7] text-[#275340]">
                  <Music className="h-5 w-5" />
                </span>
                <audio src={item.url} controls className="w-full h-9" />
              </div>
            ) : (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="block">
                <img
                  src={item.url}
                  alt={item.caption || 'Attached study media'}
                  className="max-h-[440px] w-full object-cover bg-[#f4f1ea]"
                  loading="lazy"
                />
              </a>
            )}

            {item.caption && (
              <figcaption className="flex items-center gap-1.5 border-t border-[#ece7dc] bg-[#fbfaf7] px-4 py-2.5 text-xs text-[#54655c]">
                {item.type === 'video' && <PlayCircle className="h-3.5 w-3.5 text-[#316950] shrink-0" />}
                <span>{item.caption}</span>
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}

export function LinksList({
  links,
  onRemove,
}: {
  links: LinkAttachment[];
  onRemove?: (id: string) => void;
}) {
  if (!links || links.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {links.map((link) => (
        <div
          key={link.id}
          className="flex items-start justify-between gap-3 rounded-2xl border border-[#e2dcd0] bg-white p-3.5 transition-colors hover:border-[#c2d8ca]"
        >
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 flex-1 items-start gap-3 group"
          >
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef4f0] text-[#2e644b] group-hover:bg-[#dfeee4] transition-colors">
              <Globe className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-sm text-[#1b362b] group-hover:text-[#2c664b] truncate">
                  {link.title || getDomainFromUrl(link.url)}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7d8d84]" />
              </div>
              {link.description && (
                <p className="mt-0.5 text-xs text-[#5d6e65] line-clamp-2">{link.description}</p>
              )}
              <p className="mt-1 text-[11px] font-medium text-[#7b8b82] truncate">
                {getDomainFromUrl(link.url)}
              </p>
            </div>
          </a>

          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(link.id)}
              className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] hover:text-[#1b362b] cursor-pointer"
              title="Remove link"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
