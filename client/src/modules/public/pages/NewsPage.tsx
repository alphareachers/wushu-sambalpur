import { getNewsSorted } from "../../../services/newsService";
import { Cards } from "../../../shared/components/cards/Cards";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export function NewsPage() {
  const { data: items, loading, error, retry } = useAsyncData(() => getNewsSorted());
  if (loading || error || !items) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  return <Cards group="news" items={items} />;
}
