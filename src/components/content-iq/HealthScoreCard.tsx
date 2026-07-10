import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ContentStatus, STATUS_BADGE_CLASS, STATUS_LABEL, deriveOverallStatus } from "./types";

interface HealthScoreCardProps {
  categoryStatuses: ContentStatus[];
}

export const HealthScoreCard = ({ categoryStatuses }: HealthScoreCardProps) => {
  const overallStatus = deriveOverallStatus(categoryStatuses);
  const caption =
    overallStatus === "covered"
      ? "Your content library is comprehensive and sales-ready"
      : overallStatus === "partial"
      ? "Solid foundation with room to strengthen key areas"
      : "Critical content gaps to address for sales effectiveness";

  return (
    <Card className="w-full">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <Badge className={`${STATUS_BADGE_CLASS[overallStatus]} px-4 py-1 text-base`}>
            {STATUS_LABEL[overallStatus]}
          </Badge>
          <p className="text-sm text-muted-foreground max-w-xs">
            {caption}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
