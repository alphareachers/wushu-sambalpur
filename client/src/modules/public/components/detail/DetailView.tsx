import { Link } from "react-router-dom";
import { getEvents } from "../../../../services/eventsService";
import { getGalleryAlbums } from "../../../../services/galleryService";
import { getNews } from "../../../../services/newsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { MediaImage, MediaVideo, Slot } from "../../../../shared/components/ui/MediaHelpers";
import { RecordFields } from "../../../../shared/components/ui/RecordFields";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { gridCount, routePath } from "../../../../shared/utils/routing";
import { isSafeUrl } from "../../../../shared/utils/security";
import type { ContentArea, ContentRecord } from "../../../../types";
import { AlbumMedia } from "../gallery/AlbumMedia";
import { RelatedLinks } from "./RelatedLinks";

const mediaLabels: Record<ContentArea, string> = {
  events: "Camp / Event image",
  gallery: "Album cover",
  news: "Dispatch photograph",
  achievements: "Supporting photograph",
  dojos: "Dojo photograph",
  members: "Portrait",
  recognitions: "Recognition emblem",
};

export function DetailView({
  group,
  item,
  video = false,
  sub = false,
  parent,
}: {
  group: ContentArea;
  item?: ContentRecord;
  video?: boolean;
  sub?: boolean;
  parent?: ContentRecord;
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
  const eventId = item && "eventId" in item ? item.eventId : undefined;
  const albumId = item && "albumId" in item ? item.albumId : undefined;
  const itemBody = item && "body" in item ? item.body : undefined;
  const itemSummary = item && "summary" in item ? item.summary : undefined;
  const documentUrl = item && "documentUrl" in item ? item.documentUrl : undefined;
  const subEvents = item && "subEvents" in item ? item.subEvents : undefined;
  const albumMedia = item && "media" in item ? item.media : undefined;
  const mediaType = item && "type" in item ? item.type : undefined;
  const itemVideo = item && "video" in item ? item.video : undefined;

  const event = eventId ? eventsList.find((record) => record.id === eventId) : undefined;
  const album = albumId ? galleryList.find((record) => record.id === albumId) : undefined;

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
          {(group === "news" || group === "events" || itemBody) && (
            <div className="detail-body-block">
              <h3>{group === "news" ? "Article" : "Details"}</h3>
              <p className="detail-prose">
                {itemBody || itemSummary || "Details to be confirmed."}
              </p>
            </div>
          )}
          {documentUrl && isSafeUrl(documentUrl) && (
            <a className="text-link" href={documentUrl} target="_blank" rel="noopener noreferrer">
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
              links: (subEvents ?? []).map(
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
            <div
              className="listing-grid detail-related-grid"
              data-count={gridCount(eventRelated.length)}
            >
              {eventRelated.map((block) => (
                <RelatedLinks key={block.label} label={block.label} links={block.links} />
              ))}
            </div>
          ) : null;
        })()}
      {group === "events" && !sub && !item && (
        <Link className="text-link" to={routePath("events/template/sub/template")}>
          Preview sub-event layout ↗
        </Link>
      )}
      {group === "gallery" && (
        <AlbumMedia media={albumMedia ?? []} video={video || mediaType === "videos"} />
      )}
      {group !== "gallery" && itemVideo && isSafeUrl(itemVideo.src) && (
        <div className="album-media-wrap">
          <h2>Highlight video</h2>
          <MediaVideo media={itemVideo} poster={item?.image?.src} className="video-layout" />
        </div>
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
            <div
              className="listing-grid detail-related-grid"
              data-count={gridCount(mediaRelated.length)}
            >
              {mediaRelated.map((block) => (
                <RelatedLinks key={block.label} label={block.label} links={block.links} />
              ))}
            </div>
          ) : null;
        })()}
      <Link
        className="text-link detail-back-link"
        to={routePath(sub ? `events/${parent?.id ?? "template"}` : group)}
      >
        ← Back to {sub ? "event" : "listing"}
      </Link>
    </>
  );
}
