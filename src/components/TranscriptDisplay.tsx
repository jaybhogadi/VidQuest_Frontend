
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Clock } from 'lucide-react';

interface TranscriptSegment {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  timestamp: string;
}

interface TranscriptDisplayProps {
  fullTranscript:string;
  segments: TranscriptSegment[];
  onDownload: () => void;
}

const TranscriptDisplay: React.FC<TranscriptDisplayProps> = ({ fullTranscript, segments, onDownload }) => {
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="w-full h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-lg font-semibold">Transcript</CardTitle>
        <Button
          onClick={onDownload}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Download className="w-4 h-4" />
          Download
        </Button>
      </CardHeader>
      {/* <CardContent>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {segments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Transcript will appear here once processing is complete</p>
            </div>
          ) : (
            segments.map((segment) => (
              <div
                key={segment.id}
                className={`p-4 rounded-lg border transition-all duration-200 cursor-pointer ${
                  selectedSegment === segment.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedSegment(
                  selectedSegment === segment.id ? null : segment.id
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-blue-600">
                    {formatTime(segment.startTime)} - {formatTime(segment.endTime)}
                  </span>
                  <span className="text-xs text-gray-500">
                    Segment {segments.indexOf(segment) + 1}
                  </span>
                </div>
                <p className="text-gray-800 leading-relaxed">
                  {segment.text}
                </p>
              </div>
            ))
          )}
        </div>
      </CardContent> */}
      <CardContent>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {!fullTranscript ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Transcript will appear here once processing is complete</p>
            </div>
          ) : (
          <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
            {fullTranscript}
          </p>
        )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TranscriptDisplay;
