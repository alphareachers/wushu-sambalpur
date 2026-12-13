import type { ContentRecord } from "../../../types";
import { DetailView } from "../components/detail/DetailView";

export function DetailPage({
  route,
  page,
  entry,
  subEvent,
  parent,
}: {
  route: string;
  page: string;
  entry?: ContentRecord;
  subEvent: boolean;
  parent?: ContentRecord;
}) {
  return <DetailView key={route} group={page} item={entry} sub={subEvent} parent={parent} />;
}
