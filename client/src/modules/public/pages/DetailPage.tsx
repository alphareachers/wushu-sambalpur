import { useParams } from "react-router-dom";
import { getEntryById } from "../../../services/siteContentService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import type { ContentArea } from "../../../types";
import { DetailView } from "../components/detail/DetailView";

export function DetailPage({ group }: { group: ContentArea }) {
  const { id, subId } = useParams();
  const {
    data: parent,
    loading,
    error,
    retry,
  } = useAsyncData(() => (id ? getEntryById(group, id) : Promise.resolve(undefined)), [group, id]);

  if (loading || error) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const subEvent = group === "events" && !!subId;
  const subEvents = parent && "subEvents" in parent ? parent.subEvents : undefined;
  const entry = subEvent ? subEvents?.find((item) => item.id === subId) : parent;

  return (
    <DetailView
      key={`${group}/${id ?? ""}/${subId ?? ""}`}
      group={group}
      item={entry}
      sub={subEvent}
      parent={parent}
    />
  );
}
