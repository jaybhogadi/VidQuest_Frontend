import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import axios from "axios";

const API_BASE = import.meta.env.VITE_FASTAPI_URL;

export interface UploadResponse {
  path_name: string;
  requestId: string;
  numMCQs: string
}

interface VideoUploaderProps {
  onUpload: (videoData: UploadResponse) => void;
  isUploading: boolean;
}

const MAX_MB = 500;

const VideoUploader: React.FC<VideoUploaderProps> = ({ onUpload, isUploading }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [numMCQs, setNumMCQs] = useState<number>(5); // Default number of MCQs
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    // setUploading(true)
    if (!f) return;

    // Basic validations
    if (!(f.type?.startsWith("video/") || /\.(mp4|mov|mkv|webm)$/i.test(f.name))) {
      toast({ title: "Invalid file", description: "Please select a video file.", variant: "destructive" });
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      toast({ title: "File too large", description: `Please select a file < ${MAX_MB} MB.`, variant: "destructive" });
      return;
    }
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file) {
      toast({ title: "No file selected", description: "Choose a video to upload.", variant: "destructive" });
      return;
    }
    // console.log("coming to this function")
    // setUploading(true);
    try {
      // Same requestId must be used for WS and /process
      const requestId =
        typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());

      const form = new FormData();
      form.append("file", file);              // <-- FastAPI expects field name 'file'
      form.append("requestId", requestId);    // <-- FastAPI expects this Form field

      const resp = await axios.post<{ status: string; message: string; path_name: string; requestId?: string }>(
        `${API_BASE}/upload-file`,
        form,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (pe) => {
            const pct = Math.round(((pe.loaded ?? 0) * 100) / Math.max(pe.total ?? 1, 1));
            // optional: show a toast or progress bar
            // console.log(`Upload: ${pct}%`);
          },
        }
      );
      // updateStep("upload", { status: "complete", pct: 100 });

      const returnedRequestId = resp.data.requestId || requestId;
      const path_name = resp.data.path_name;

      if (!path_name) {
        throw new Error("Upload succeeded but 'path_name' missing in response.");
      }

      toast({ title: "Upload successful", description: "File saved. Starting processing..." });

      // Hand off to parent: parent will open WS and POST /process
      onUpload({ path_name, requestId: returnedRequestId , numMCQs: numMCQs.toString()});

      // Reset chooser
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      if (axios.isAxiosError(err)) {
        toast({
          title: "Upload failed",
          description: err.response?.data?.detail || err.message || "Server error",
          variant: "destructive",
        });
      } else if (err instanceof Error) {
        toast({ title: "Upload failed", description: err.message, variant: "destructive" });
      } else {
        toast({ title: "Upload failed", description: "Unknown error", variant: "destructive" });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Upload Video</CardTitle>
        <CardDescription>Upload an MP4 (or other video) to generate transcript and MCQs</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            disabled={uploading || isUploading}
            className="
              cursor-pointer
              file:mr-2 file:py-1 file:px-2
              file:rounded-md file:border-0
              file:text-xs file:font-medium
              file:bg-blue-600 file:text-white
              hover:file:bg-blue-700
              disabled:file:bg-transparent disabled:file:text-black disabled:file:cursor-default
            "
          />
          {file && (
            <div className="text-sm text-gray-500">
              <div className="flex items-center space-x-2">
              <label className="block text-sm font-medium text-gray-700">
              Selected:
              </label>
              <p>{file.name}</p></div>

              <div className="flex items-center space-x-2">
              <label className="block text-sm font-medium text-gray-700">
              File Size:
              </label>
              <p>{(file.size / (1024 * 1024)).toFixed(2)} MB</p></div>

              {/* <p>Size: {(file.size / (1024 * 1024)).toFixed(2)} MB</p> */}
           

            <div className="flex items-center space-x-2">
            <label htmlFor="numMCQs" className="block text-sm font-medium text-gray-700">
              Number of MCQs:
            </label>
            <select
              id="numMCQs"
              value={numMCQs}
              onChange={(e) => setNumMCQs(Number(e.target.value))}
               className="block w-20 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
              {Array.from({ length: 30 }, (_, i) => i + 1).map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))}
            </select>
            </div>
             </div>
         
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleUpload} 
        className="bg-blue-600 text-white hover:bg-blue-700 w-full"
        disabled={!file || uploading || isUploading} >
          {uploading ? "Uploading..." : "Upload & Start"}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default VideoUploader;
