import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Circle, Clock, AlertCircle } from "lucide-react";

export type StepStatus = "idle" | "in-progress" | "complete" | "error";

export interface Step {
  id: string;
  label: string;
  status: StepStatus;
  pct?: number;          // 0..100 (optional)
}

interface ProgressTrackerProps {
  steps: Step[];
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({ steps }) => {
  const getStatusIcon = (status: StepStatus) => {
    switch (status) {
      case "complete":
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case "in-progress":
        return <Clock className="h-6 w-6 text-blue-500 animate-pulse" />;
      case "error":
        return <AlertCircle className="h-6 w-6 text-red-500" />;
      default:
        return <Circle className="h-6 w-6 text-gray-300" />;
    }
  };

  const getStatusColor = (status: StepStatus) => {
    switch (status) {
      case "complete":
        return "bg-green-500";
      case "in-progress":
        return "bg-blue-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-gray-300";
    }
  };

  const barWidth = (status: StepStatus, pct?: number) => {
    if (status === "complete") return "100%";
    if (status === "error") return "100%";
    if (status === "in-progress") {
      const v = Math.max(5, Math.min( (pct ?? 0), 99 )); // keep visible sliver
      return `${v}%`;
    }
    return "0%";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Processing Status</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {steps.map((step) => (
            <div key={step.id} className="flex items-center">
              <div className="mr-3">{getStatusIcon(step.status)}</div>
              <div className="flex-grow">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{step.label}</p>
                  <span className="text-sm text-gray-500">
                    {step.status === "complete"
                      ? "100%"
                      : step.status === "error"
                      ? "—"
                      : step.pct != null
                      ? `${Math.round(step.pct)}%`
                      : step.status === "in-progress"
                      ? "…"
                      : "0%"}
                  </span>
                </div>
                <div className="h-2 w-full bg-gray-200 rounded-full mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${getStatusColor(step.status)}`}
                    style={{
                      width: barWidth(step.status, step.pct),
                      transition: "width 300ms ease",
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default ProgressTracker;
