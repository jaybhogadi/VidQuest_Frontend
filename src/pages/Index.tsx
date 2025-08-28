import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import VideoUploader from "@/components/VideoUploader";
import ProgressTracker from "@/components/ProgressTracker";
import TranscriptDisplay from "@/components/TranscriptDisplay";
import MCQDisplay from "@/components/MCQDisplay";
import { toast } from "@/hooks/use-toast";

type StepStatus = "idle" | "in-progress" | "complete" | "error";
type StepId = "upload" | "transcribe" | "mcq";

interface StepRow {
  id: StepId;
  label: string;
  status: StepStatus;
  pct?: number;
}

interface TranscriptSegment {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  timestamp: string;
}
interface MCQ {
  id: string;
  question: string;
  options: Array<{ id: string; text: string; isCorrect: boolean }>;
  segmentId: string;
  explanation?: string;
}


type StreamSegment = { id: number; start: number; end: number; text: string };

const toTimestamp = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const upsertSegment = (
  prev: TranscriptSegment[],
  seg: StreamSegment
): TranscriptSegment[] => {
  const row: TranscriptSegment = {
    id: String(seg.id),
    startTime: seg.start,
    endTime: seg.end,
    text: seg.text,
    timestamp: toTimestamp(seg.start),
  };
  const ix = prev.findIndex(p => p.id === String(seg.id));
  if (ix === -1) return [...prev, row].sort((a, b) => a.startTime - b.startTime);
  const next = prev.slice();
  next[ix] = row;
  return next.sort((a, b) => a.startTime - b.startTime);
};



const Index: React.FC = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcriptSegments, setTranscriptSegments] = useState<TranscriptSegment[]>([]);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [progressSteps, setProgressSteps] = useState<StepRow[]>([
    { id: "upload", label: "Upload Video", status: "idle", pct: 0 },
    { id: "transcribe", label: "Generate Transcript", status: "idle", pct: 0 },
    { id: "mcq", label: "Generate MCQs", status: "idle", pct: 0 },
  ]);

  const WEB_SOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL;
  const API_BASE = import.meta.env.VITE_FASTAPI_URL;

  const wsRef = useRef<WebSocket | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const requestIdRef = useRef<string | null>(null);
  const [fullTranscript, setFullTranscript] = useState("");

  const setStep = (id: StepId, status: StepStatus) => {
    setProgressSteps(prev => prev.map(s => (s.id === id ? { ...s, status } : s)));
  };
  const updateStep = (id: StepId, patch: Partial<StepRow>) => {
    setProgressSteps(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)));
  };

  const closeWs = () => {
    if (pingTimerRef.current) {
      window.clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }
    wsRef.current = null;
  };

  const openWs = (requestId: string, numMCQs:string) => {
    const url = `${WEB_SOCKET_URL}/ws?requestId=${encodeURIComponent(requestId)}&numMCQs=${encodeURIComponent(numMCQs)}`;
    const ws = new WebSocket(url);

    ws.onopen = () => {
      pingTimerRef.current = window.setInterval(() => {
        try { ws.send("ping"); } catch {console.log("error while opening websocket connection")}
      }, 25000);
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);

        if (msg.type === "partial") {
          // Streaming transcript chunk (stage: "transcribe", pct: 0..95)
          updateStep("transcribe", {
            status: msg.pct >= 100 ? "complete" : "in-progress",
            pct: msg.pct,
          });
          setFullTranscript(prev =>prev ? `${prev} ${msg.segment.text}` : msg.segment.text);
          setTranscriptSegments(prev => upsertSegment(prev, msg.segment));
          return;
        }

        if (msg.type === "progress") {
          if (msg.stage === "queued") {
            updateStep("upload", { status: "complete", pct: 100 });
          } else if (msg.stage === "transcribe") {
            updateStep("transcribe", {
              status: msg.pct >= 100 ? "complete" : "in-progress",
              pct: msg.pct,
            });
          } else if (msg.stage === "generate") {
            updateStep("mcq", {
              status: msg.pct >= 100 ? "complete" : "in-progress",
              pct: msg.pct,
            });
          } else if (msg.stage === "done") {
            updateStep("mcq", { status: "complete", pct: 100 });
            setIsProcessing(false);
          }
          return;
        }

        if (msg.type === "result") {
          // Final MCQs
          const mapped: MCQ[] = (msg.mcqs || []).map((q: any, idx: number) => ({
            id: String(idx + 1),
            question: q.question,
            options: (q.options || []).map((o: any) => ({
              id: o.id,
              text: o.text,
              isCorrect: o.id === q.correct_answer,
            })),
            segmentId: "full",
            explanation: q.explanation || "",
          }));
          setMcqs(mapped);
          updateStep("mcq", { status: "complete", pct: 100 });
          setIsProcessing(false);
          return;
        }

        if (msg.type === "error") {
          toast({ title: "Processing failed", description: msg.error || "Unknown error", variant: "destructive" });
          updateStep("transcribe", { status: "error" });
          updateStep("mcq", { status: "error" });
          setIsProcessing(false);
          return;
        }
      } catch (err) {
        console.error("WS message parse error", err);
      }
    };

    ws.onerror = (e) => console.error("WS error", e);

    ws.onclose = () => {
      if (isProcessing && requestIdRef.current) {
        setTimeout(() => openWs(requestIdRef.current!,numMCQs!), 1000);
      } else {
        closeWs();
      }
    };

    wsRef.current = ws;
  };

  useEffect(() => () => closeWs(), []);

  // Called by <VideoUploader/>
  const handleVideoUpload = async (uploadResp: { path_name: string; requestId: string ,numMCQs: string}) => {
    try {
      setFullTranscript("");
      setTranscriptSegments([]);
      setMcqs([]);
      setIsProcessing(true);

      // reset steps
      setProgressSteps([
        { id: "upload", label: "Upload Video", status: "complete", pct: 100 },   // immediately mark as done after upload
        { id: "transcribe", label: "Generate Transcript", status: "idle", pct: 0 },
        { id: "mcq", label: "Generate MCQs", status: "idle", pct: 0 },
      ]);

      const { path_name, requestId , numMCQs} = uploadResp;
      if (!path_name || !requestId) throw new Error("Upload response missing path_name/requestId");

      requestIdRef.current = requestId;
      openWs(requestId,numMCQs);
      setStep("transcribe", "in-progress");

      await axios.post(
        `${API_BASE}/process`,
        { path_name, requestId, num_questions: numMCQs },
        { headers: { "Content-Type": "application/json" } }
      );
    } catch (error: any) {
      console.error("Start processing error:", error);
      toast({ title: "Failed to start processing", description: error?.message || "Unknown error", variant: "destructive" });
      setIsProcessing(false);
      setStep("transcribe", "error");
    }
  };
    const handleDownloadTranscript = () => {
    if (!transcriptSegments.length) {
      toast({ title: "No transcript available", description: "Generate transcript first", variant: "destructive" });
      return;
    }
    const text = transcriptSegments.map(s => `[${s.timestamp}] ${s.text}`).join("\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMCQs = (list?:MCQ[]) => {
    const data=(list && list.length? list: mcqs)
    if (!data.length) {
      toast({ title: "No MCQs available", description: "Generate MCQs first", variant: "destructive" });
      return;
    }
    const text = data.map((q, idx) => {
      const opts = q.options
        .map((o, i) => `${String.fromCharCode(65 + i)}. ${o.text}${o.isCorrect ? " (Correct)" : ""}`)
        .join("\n");
      return `Question ${idx + 1}: ${q.question}\n\n${opts}${q.explanation ? `\n\nExplanation: ${q.explanation}` : ""}`;
    }).join("\n\n---\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mcqs-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

//    return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
//       {/* ... */}
//       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//         <div className="lg:col-span-1 space-y-6">
//           <VideoUploader onUpload={handleVideoUpload} isUploading={isProcessing} />
//           {(isProcessing || transcriptSegments.length > 0) && (
//             <ProgressTracker steps={progressSteps} />
//           )}
//         </div>
//         {/* ... */}
//       </div>
//     </div>
//   );
// };

// export default Index;

return (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
    {/* HEADER */}
   <header className="bg-blue-600 text-white shadow-md">
  <div className="container mx-auto px-4 py-2 max-w-7xl flex items-center">
    {/* Left: Logo / Name with extra left padding */}
    <h1 className="text-2xl font-bold pl-6">🎥 ➡️ 📃 VidQuest</h1>

    {/* Tagline right after it */}
    <p className="text-md font-medium ml-6">
     <i> Upload your MP4 videos to automatically generate transcripts & MCQs </i>
    </p>
  </div>
</header>

    {/* </div> */}

    {/* MAIN */}
    <main className="container mx-auto px-4 pt-5 pb-3 max-w-7xl">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <VideoUploader onUpload={handleVideoUpload} isUploading={isProcessing} />
          {(isProcessing || transcriptSegments.length > 0) && (
            <ProgressTracker steps={progressSteps} />
          )}
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 xl:grid-cols-2 gap-6">
          <TranscriptDisplay
            fullTranscript={fullTranscript}
            segments={transcriptSegments}
            onDownload={handleDownloadTranscript}
          />
          <MCQDisplay mcqs={mcqs} onDownload={handleDownloadMCQs} />
        </div>
      </div>
    </main>
  </div>
);

};

export default Index;
