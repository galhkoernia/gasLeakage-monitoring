import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, SectionHeader } from "../../../components/ui/Card";
import { EventTable } from "../../../components/ui/EventTable";
import { StateBoundary } from "../../../components/ui/States";
import { useTelemetry } from "../../telemetry/hooks/useTelemetry";
import { useSettings } from "../../../lib/settings";
import { resolveTelemetryStatus } from "../../../utils/status";
import type { AlarmEvent, RangeKey } from "../../../types";

export function RecentEvents({
  deviceId,
  limit = 5,
  className = "",
}: {
  deviceId: string;
  limit?: number;
  className?: string;
}) {
  const range: RangeKey = "1h";
  const q = useTelemetry(deviceId, range);
  const { settings } = useSettings();
  const readings = q.data ?? [];
  const events: AlarmEvent[] = readings.slice(1).flatMap((point, index) => {
    const previous = readings[index];
    const previousStatus = resolveTelemetryStatus(previous, settings);
    const status = resolveTelemetryStatus(point, settings);
    if (status === previousStatus) return [];
    const event = status === "NORMAL"
      ? "Gas level recovered"
      : status === "DANGER"
        ? "Gas level above danger threshold"
        : "Gas level high";
    return [{ id: `${point.t}-${index}`, time: point.t, deviceId, event, value: point.value, status }];
  }).reverse();
  return (
    <Card className={className}>
      <SectionHeader
        title="Recent Events"
        action={
          <Link
            to="/alarms"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline"
          >
            View All <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      <StateBoundary
        isLoading={q.isLoading}
        isError={q.isError}
        isEmpty={!events.length}
        loadingMessage="Loading telemetry..."
        errorMessage="Failed to load telemetry"
        emptyMessage="No telemetry events recorded."
        onRetry={() => void q.refetch()}
      >
        <EventTable events={events.slice(0, limit)} />
      </StateBoundary>
    </Card>
  );
}
