import { getRecognitions } from "../../../services/recognitionsService";
import { Cards } from "../../../shared/components/cards/Cards";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export function RecognitionsPage() {
  const { data: items, loading, error, retry } = useAsyncData(getRecognitions);
  if (loading || error || !items) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  return <Cards group="recognitions" items={items} />;
}
