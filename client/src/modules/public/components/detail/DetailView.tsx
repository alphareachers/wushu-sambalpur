import { getEvents } from "../../../../services/eventsService";
import { getGalleryAlbums } from "../../../../services/galleryService";
import { getNews } from "../../../../services/newsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { MediaImage, Slot } from "../../../../shared/components/ui/MediaHelpers";
import { RecordFields } from "../../../../shared/components/ui/RecordFields";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { gridCount, href } from "../../../../shared/utils/routing";
import { isSafeUrl } from "../../../../shared/utils/security";
import type { Entry } from "../../../../types";
import { AlbumMedia } from "../gallery/AlbumMedia";
import { RelatedLinks } from "./RelatedLinks";

const mediaLabels: Record<string, string> = {
  events: "Camp / Event image",
  gallery: "Album cover",
  news: "Dispatch photograph",
  achievements: "Supporting photograph",
  dojos: "Dojo photograph",
  members: "Portrait",
  leadership: "Portrait",
  documents: "Document preview",
};

export function DetailView({
  group,
  item,
  video = false,
  sub = false,
  parent,
}: {
  group: string;
  item?: Entry;
  video?: boolean;
  sub?: boolean;
  parent?: Entry;
}) {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [eventsList, galleryList, newsList] = await Promise.all([
      getEvents(),
      getGalleryAlbums(),
      getNews(),
    ]);
    return { eventsList, galleryList, newsList };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { eventsList, galleryList, newsList } = data;
  const event = item?.eventId ? eventsList.find((record) => record.id === item.eventId) : undefined;
  const album = item?.albumId
    ? galleryList.find((record) => record.id === item.albumId)
    : undefined;

  return (
    <>
      {!item && <p className="section-label">Layout preview · no published record</p>}
      <div className="detail-grid">
        {mediaLabels[group] &&
          (item?.image ? (
            <MediaImage media={item.image} className="detail-image" />
          ) : (
            <Slot
              className="detail-image"
              label={group === "events" ? "Camp / Event banner" : mediaLabels[group]}
            />
          ))}
        <div className="glass-panel">
          <h2>{sub ? "Session information" : "Overview"}</h2>
          <RecordFields group={group} item={item} events={eventsList} />
          {(group === "news" || group === "events" || item?.body) && (
            <div className="mt-5">
              <h3>{group === "news" ? "Article" : "Details"}</h3>
              <p className="whitespace-pre-wrap">
                {item?.body || item?.summary || "Details to be confirmed."}
              </p>
            </div>
          )}
          {item?.documentUrl && isSafeUrl(item.documentUrl) && (
            <a
              className="text-link"
              href={item.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open document ↗
            </a>
          )}
        </div>
      </div>
      {group === "events" &&
        !sub &&
        (() => {
          const eventRelated = [
            {
              label: "Schedule & sub-events",
              links: (item?.subEvents ?? []).map(
                (child) => [child.title, `events/${item?.id}/sub/${child.id}`] as [string, string],
              ),
            },
            {
              label: "Related photo albums",
              links: galleryList
                .filter((record) => item && record.eventId === item.id)
                .map((record) => [record.title, `gallery/${record.id}`] as [string, string]),
            },
            {
              label: "Related news",
              links: newsList
                .filter((record) => item && record.eventId === item.id)
                .map((record) => [record.title, `news/${record.id}`] as [string, string]),
            },
          ].filter((block) => block.links.length > 0);
          return eventRelated.length ? (
            <div className="listing-grid mt-6" data-count={gridCount(eventRelated.length)}>
              {eventRelated.map((block) => (
                <RelatedLinks key={block.label} label={block.label} links={block.links} />
              ))}
            </div>
          ) : null;
        })()}
      {group === "events" && !sub && !item && (
        <a className="text-link" href={href("events/template/sub/template")}>
          Preview sub-event layout ↗
        </a>
      )}
      {group === "gallery" && (
        <AlbumMedia media={item?.media ?? []} video={video || item?.type === "videos"} />
      )}
      {(group === "news" || group === "gallery") &&
        (() => {
          const mediaRelated = [
            {
              label: "Related camp / event",
              links: event ? ([[event.title, `events/${event.id}`]] as [string, string][]) : [],
            },
            ...(group === "news"
              ? [
                  {
                    label: "Related gallery album",
                    links: album
                      ? ([[album.title, `gallery/${album.id}`]] as [string, string][])
                      : [],
                  },
                ]
              : []),
          ].filter((block) => block.links.length > 0);
          return mediaRelated.length ? (
            <div className="listing-grid mt-6" data-count={gridCount(mediaRelated.length)}>
              {mediaRelated.map((block) => (
                <RelatedLinks key={block.label} label={block.label} links={block.links} />
              ))}
            </div>
          ) : null;
        })()}
      <a className="text-link mt-6" href={href(sub ? `events/${parent?.id ?? "template"}` : group)}>
        ← Back to {sub ? "event" : "listing"}
      </a>
    </>
  );
}
