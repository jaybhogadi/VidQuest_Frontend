
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, FileText,Plus } from 'lucide-react';
import { Trash2 } from "lucide-react";

  import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// If you have shadcn/ui Dialog installed, use it (recommended):
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


interface MCQOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface MCQ {
  id: string;
  question: string;
  options: MCQOption[];
  segmentId: string;
  explanation?: string;
}

interface MCQDisplayProps {
  mcqs: MCQ[];
  onDownload: (editedMCQs: MCQ[]) => void;
}

const MCQDisplay: React.FC<MCQDisplayProps> = ({ mcqs, onDownload }) => {
  const [editingMCQId, setEditingMCQId] = useState<string | null>(null);
  const [editableMCQ, setEditableMCQ] = useState<MCQ | null>(null);
  const [localMCQs, setLocalMCQs] = useState<MCQ[]>([]);

const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
// derive disabled state from current data (updates on every render)
const disableActions = localMCQs.length === 0;
// open dialog for a given mcq id

const askDelete = (id: string) => setPendingDeleteId(id);

// cancel dialog
const cancelDelete = () => setPendingDeleteId(null);

const confirmDelete = () => {
  if (!pendingDeleteId) return;
  setLocalMCQs(prev => prev.filter(mcq => mcq.id !== pendingDeleteId));
  if (editingMCQId === pendingDeleteId) {
    setEditingMCQId(null);
    setEditableMCQ(null);
  }
  setPendingDeleteId(null);
};

  // ✅ Ensure localMCQs gets updated when props.mcqs changes
  useEffect(() => {
    setLocalMCQs(mcqs);
  }, [mcqs]);

 

const handleDelete = (id: string) => {
  if (!window.confirm("Delete this question?")) return;

  setLocalMCQs(prev => prev.filter(mcq => mcq.id !== id));

  if (editingMCQId === id) {
    setEditingMCQId(null);
    setEditableMCQ(null);
    }
  };

// add-question dialog state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newQ, setNewQ] = useState<{
    question: string;
    a: string;
    b: string;
    c: string;
    d: string;
    correct: "A" | "B" | "C" | "D";
    explanation: string;
  }>({
    question: "",
    a: "",
    b: "",
    c: "",
    d: "",
    correct: "A",
    explanation: "",
  });

   // keep local in sync with incoming props
  useEffect(() => {
    setLocalMCQs(mcqs);
  }, [mcqs]);


  const handleSave = () => {
    if (editableMCQ) {
      setLocalMCQs((prev) =>
        prev.map((mcq) => (mcq.id === editableMCQ.id ? editableMCQ : mcq))
      );
      setEditingMCQId(null);
      setEditableMCQ(null);
    }
  };

  const handleCancel = () => {
    setEditingMCQId(null);
    setEditableMCQ(null);
  };

  const handleAddSave = () => {
    const { question, a, b, c, d, correct, explanation } = newQ;

    // simple validation
    if (
      !question.trim() ||
      !a.trim() ||
      !b.trim() ||
      !c.trim() ||
      !d.trim()
    ) {
      alert("Please fill question and all four options.");
      return;
    }

    const created: MCQ = {
      id:
        (globalThis.crypto && "randomUUID" in globalThis.crypto
          ? crypto.randomUUID()
          : String(Date.now())),
      question: question.trim(),
      options: [
        { id: "A", text: a.trim(), isCorrect: correct === "A" },
        { id: "B", text: b.trim(), isCorrect: correct === "B" },
        { id: "C", text: c.trim(), isCorrect: correct === "C" },
        { id: "D", text: d.trim(), isCorrect: correct === "D" },
      ],
      segmentId: "full",
      explanation: explanation.trim(),
    };

    setLocalMCQs((prev) => [...prev, created]);
    setIsAddOpen(false);
    setNewQ({
      question: "",
      a: "",
      b: "",
      c: "",
      d: "",
      correct: "A",
      explanation: "",
    });
  };

  


  return (
    <Card className="w-full h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-lg font-semibold">
          MCQs ({localMCQs.length})
        </CardTitle>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsAddOpen(true)}
            size="sm"
            className="gap-2"
            disabled={disableActions}
          >
            <Plus className="w-4 h-4" />
            Add question
          </Button>
        <Button
          onClick={() => {
          const effectiveList =editingMCQId && editableMCQ ? localMCQs.map(q => (q.id === editingMCQId ? editableMCQ : q)): localMCQs;
          onDownload(effectiveList)
         }}
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={disableActions}
        >
          <Download className="w-4 h-4" />
          Download
        </Button>
      </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6 max-h-96 overflow-y-auto">
          {localMCQs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>MCQs will appear here once processing is complete</p>
            </div>
          ) : (
            localMCQs.map((mcq, index) => {
              const isEditing = editingMCQId === mcq.id;
              const currentMCQ = isEditing ? editableMCQ! : mcq;

              return (
                <Card key={mcq.id} className="border-gray-200">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      {isEditing ? (
                        <input
                          value={currentMCQ.question}
                          onChange={(e) =>
                            setEditableMCQ({ ...currentMCQ, question: e.target.value })
                          }
                          className="w-full border rounded p-2"
                        />
                      ) : (
                        <h3 className="font-medium text-gray-900 leading-relaxed">
                          {index + 1}. {mcq.question}
                        </h3>
                      )}
                      <Button variant="destructive" size="sm" onClick={() => askDelete(mcq.id)} className="flex items-center gap-1" title="Delete this question">
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                      {/* <Badge variant="secondary" className="shrink-0">
                        Segment {parseInt(mcq.segmentId) + 1}
                      </Badge> */}
                    </div>

                    <div className="space-y-2">
                      {currentMCQ.options.map((option, i) => (
                        <div key={option.id} className="flex gap-2 items-center">
                          <span className="font-medium">
                            {String.fromCharCode(65 + i)}.
                          </span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={option.text}
                              onChange={(e) => {
                                const updatedOptions = [...currentMCQ.options];
                                updatedOptions[i].text = e.target.value;
                                setEditableMCQ({ ...currentMCQ, options: updatedOptions });
                              }}
                              className="flex-1 border rounded p-2"
                            />
                          ) : (
                            <span>{option.text}</span>
                          )}
                        </div>
                      ))}
                    </div>

                    {isEditing ? (
                      <textarea
                        value={currentMCQ.explanation || ''}
                        onChange={(e) =>
                          setEditableMCQ({ ...currentMCQ, explanation: e.target.value })
                        }
                        className="w-full border rounded p-2"
                        placeholder="Explanation (optional)"
                      />
                    ) : (
                      currentMCQ.explanation && (
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <strong>Explanation:</strong> {mcq.explanation}
                          </p>
                        </div>
                      )
                    )}

                    <div className="flex gap-2">
                      {isEditing ? (
                        <>
                          <Button size="sm" onClick={handleSave}>
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={handleCancel}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          onClick={() => {
                            setEditingMCQId(mcq.id);
                            setEditableMCQ({ ...mcq });
                          }}
                          variant="outline"
                          size="sm"
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
            
          )}
          <AlertDialog open={!!pendingDeleteId} onOpenChange={(open) => !open && cancelDelete()}>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete this question?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone. The MCQ will be removed from the list.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel onClick={cancelDelete}>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={confirmDelete}>
        Delete
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
   
{/* Add-question modal */}
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add a new question</DialogTitle>
              </DialogHeader>

              <div className="space-y-3">
                <label className="text-sm font-medium">Question</label>
                <input
                  className="w-full border rounded p-2"
                  value={newQ.question}
                  onChange={(e) =>
                    setNewQ((q) => ({ ...q, question: e.target.value }))
                  }
                  placeholder="Enter question text"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Option A</label>
                    <input
                      className="w-full border rounded p-2"
                      value={newQ.a}
                      onChange={(e) =>
                        setNewQ((q) => ({ ...q, a: e.target.value }))
                      }
                      placeholder="Text for A"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Option B</label>
                    <input
                      className="w-full border rounded p-2"
                      value={newQ.b}
                      onChange={(e) =>
                        setNewQ((q) => ({ ...q, b: e.target.value }))
                      }
                      placeholder="Text for B"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Option C</label>
                    <input
                      className="w-full border rounded p-2"
                      value={newQ.c}
                      onChange={(e) =>
                        setNewQ((q) => ({ ...q, c: e.target.value }))
                      }
                      placeholder="Text for C"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Option D</label>
                    <input
                      className="w-full border rounded p-2"
                      value={newQ.d}
                      onChange={(e) =>
                        setNewQ((q) => ({ ...q, d: e.target.value }))
                      }
                      placeholder="Text for D"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Correct answer</label>
                  <select
                    className="w-full border rounded p-2 mt-1"
                    value={newQ.correct}
                    onChange={(e) =>
                      setNewQ((q) => ({
                        ...q,
                        correct: e.target.value as "A" | "B" | "C" | "D",
                      }))
                    }
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">
                    Explanation (optional)
                  </label>
                  <textarea
                    className="w-full border rounded p-2"
                    rows={3}
                    value={newQ.explanation}
                    onChange={(e) =>
                      setNewQ((q) => ({ ...q, explanation: e.target.value }))
                    }
                    placeholder="Why is this answer correct?"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddSave}
                className="bg-blue-600 text-white hover:bg-blue-700"
                >Add question</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
};

export default MCQDisplay;
