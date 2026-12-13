import type { Entry } from "../../../types";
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
  entry?: Entry;
  subEvent: boolean;
  parent?: Entry;
}) {
  return <DetailView key={route} group={page} item={entry} sub={subEvent} parent={parent} />;
}
