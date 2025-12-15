import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export type Tool = 'pen' | 'highlighter' | 'eraser' | 'select';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
}

export interface Stroke {
  id: string;
  tool: Tool;
  points: Point[];
  color: string;
  size: number;
  opacity: number;
  pageNumber: number;
  timestamp: number;
}

interface SyncMessage {
  type: 'stroke' | 'clear' | 'undo' | 'sync-request' | 'sync-response' | 'pdf-shared' | 'pdf-request';
  payload: any;
  sessionId: string;
  timestamp: number;
}

interface AnnotationContextType {
  strokes: Stroke[];
  currentTool: Tool;
  currentColor: string;
  currentSize: number;
  currentOpacity: number;
  isDrawing: boolean;
  sessionId: string;
  connectedDevices: number;
  isSyncing: boolean;
  sharedPdfData: string | null;
  sharedPdfName: string | null;
  setCurrentTool: (tool: Tool) => void;
  setCurrentColor: (color: string) => void;
  setCurrentSize: (size: number) => void;
  setCurrentOpacity: (opacity: number) => void;
  addStroke: (stroke: Omit<Stroke, 'id' | 'timestamp'>) => void;
  removeStroke: (id: string) => void;
  clearStrokes: (pageNumber?: number) => void;
  undo: () => void;
  redo: () => void;
  setIsDrawing: (drawing: boolean) => void;
  broadcastStroke: (stroke: Stroke) => void;
  sharePdf: (file: File) => void;
}

const AnnotationContext = createContext<AnnotationContextType | null>(null);

export const useAnnotation = () => {
  const context = useContext(AnnotationContext);
  if (!context) {
    throw new Error('useAnnotation must be used within AnnotationProvider');
  }
  return context;
};

export const AnnotationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentTool, setCurrentTool] = useState<Tool>('pen');
  const [currentColor, setCurrentColor] = useState('#ffffff');
  const [currentSize, setCurrentSize] = useState(2);
  const [currentOpacity, setCurrentOpacity] = useState(1);
  const [isDrawing, setIsDrawing] = useState(false);
  const [sessionId] = useState(() => {
    // Check URL for session ID first
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('session') || uuidv4().slice(0, 8);
  });
  const [connectedDevices, setConnectedDevices] = useState(1);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sharedPdfData, setSharedPdfData] = useState<string | null>(null);
  const [sharedPdfName, setSharedPdfName] = useState<string | null>(null);
  
  const broadcastChannel = useRef<BroadcastChannel | null>(null);
  const undoStack = useRef<Stroke[]>([]);
  const redoStack = useRef<Stroke[]>([]);
  const isJoiningSession = useRef(window.location.search.includes('session='));

  useEffect(() => {
    // Create broadcast channel for cross-tab/device sync
    broadcastChannel.current = new BroadcastChannel('pdf-annotation-sync');
    
    broadcastChannel.current.onmessage = (event: MessageEvent<SyncMessage>) => {
      const message = event.data;
      if (message.sessionId === sessionId && message.type !== 'sync-response' && message.type !== 'pdf-shared') return;
      
      setIsSyncing(true);
      setConnectedDevices(prev => Math.max(2, prev));
      
      switch (message.type) {
        case 'stroke':
          setStrokes(prev => [...prev, message.payload]);
          break;
        case 'clear':
          if (message.payload.pageNumber !== undefined) {
            setStrokes(prev => prev.filter(s => s.pageNumber !== message.payload.pageNumber));
          } else {
            setStrokes([]);
          }
          break;
        case 'undo':
          setStrokes(prev => prev.filter(s => s.id !== message.payload.strokeId));
          break;
        case 'pdf-request':
          // Someone is requesting the PDF
          if (sharedPdfData && sharedPdfName) {
            broadcastChannel.current?.postMessage({
              type: 'pdf-shared',
              payload: { pdfData: sharedPdfData, pdfName: sharedPdfName, strokes },
              sessionId,
              timestamp: Date.now()
            });
          }
          break;
        case 'pdf-shared':
          // Received PDF from host
          setSharedPdfData(message.payload.pdfData);
          setSharedPdfName(message.payload.pdfName);
          if (message.payload.strokes) {
            setStrokes(message.payload.strokes);
          }
          break;
        case 'sync-request':
          broadcastChannel.current?.postMessage({
            type: 'sync-response',
            payload: { strokes, pdfData: sharedPdfData, pdfName: sharedPdfName },
            sessionId,
            timestamp: Date.now()
          });
          break;
        case 'sync-response':
          setStrokes(message.payload.strokes);
          if (message.payload.pdfData) {
            setSharedPdfData(message.payload.pdfData);
            setSharedPdfName(message.payload.pdfName);
          }
          break;
      }
      
      setTimeout(() => setIsSyncing(false), 500);
    };

    // If joining a session, request the PDF
    if (isJoiningSession.current) {
      setTimeout(() => {
        broadcastChannel.current?.postMessage({
          type: 'pdf-request',
          payload: {},
          sessionId,
          timestamp: Date.now()
        });
      }, 500);
    }

    return () => {
      broadcastChannel.current?.close();
    };
  }, [sessionId, sharedPdfData, sharedPdfName, strokes]);

  const sharePdf = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setSharedPdfData(base64);
      setSharedPdfName(file.name);
      
      // Broadcast PDF to connected devices
      broadcastChannel.current?.postMessage({
        type: 'pdf-shared',
        payload: { pdfData: base64, pdfName: file.name, strokes },
        sessionId,
        timestamp: Date.now()
      });
    };
    reader.readAsDataURL(file);
  }, [sessionId, strokes]);

  const addStroke = useCallback((strokeData: Omit<Stroke, 'id' | 'timestamp'>) => {
    const stroke: Stroke = {
      ...strokeData,
      id: uuidv4(),
      timestamp: Date.now()
    };
    setStrokes(prev => [...prev, stroke]);
    undoStack.current.push(stroke);
    // New action invalidates future redo history
    redoStack.current = [];
    
    // Broadcast to other devices
    broadcastChannel.current?.postMessage({
      type: 'stroke',
      payload: stroke,
      sessionId,
      timestamp: Date.now()
    });
  }, [sessionId]);

  const broadcastStroke = useCallback((stroke: Stroke) => {
    broadcastChannel.current?.postMessage({
      type: 'stroke',
      payload: stroke,
      sessionId,
      timestamp: Date.now()
    });
  }, [sessionId]);

  const removeStroke = useCallback((id: string) => {
    setStrokes(prev => prev.filter(s => s.id !== id));
    broadcastChannel.current?.postMessage({
      type: 'undo',
      payload: { strokeId: id },
      sessionId,
      timestamp: Date.now()
    });
  }, [sessionId]);

  const clearStrokes = useCallback((pageNumber?: number) => {
    if (pageNumber !== undefined) {
      setStrokes(prev => prev.filter(s => s.pageNumber !== pageNumber));
    } else {
      setStrokes([]);
    }
    broadcastChannel.current?.postMessage({
      type: 'clear',
      payload: { pageNumber },
      sessionId,
      timestamp: Date.now()
    });
  }, [sessionId]);

  const undo = useCallback(() => {
    const lastStroke = undoStack.current.pop();
    if (lastStroke) {
      // Store for possible redo
      redoStack.current.push(lastStroke);
      removeStroke(lastStroke.id);
    }
  }, [removeStroke]);

  const redo = useCallback(() => {
    const stroke = redoStack.current.pop();
    if (stroke) {
      setStrokes(prev => [...prev, stroke]);
      undoStack.current.push(stroke);
      // Broadcast re-applied stroke
      broadcastChannel.current?.postMessage({
        type: 'stroke',
        payload: stroke,
        sessionId,
        timestamp: Date.now()
      });
    }
  }, [sessionId]);

  // Global keyboard shortcuts for undo/redo
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  return (
    <AnnotationContext.Provider
      value={{
        strokes,
        currentTool,
        currentColor,
        currentSize,
        currentOpacity,
        isDrawing,
        sessionId,
        connectedDevices,
        isSyncing,
        sharedPdfData,
        sharedPdfName,
        setCurrentTool,
        setCurrentColor,
        setCurrentSize,
        setCurrentOpacity,
        addStroke,
        removeStroke,
        clearStrokes,
        undo,
        redo,
        setIsDrawing,
        broadcastStroke,
        sharePdf
      }}
    >
      {children}
    </AnnotationContext.Provider>
  );
};
