import React, { useRef, useEffect, useCallback } from 'react';
import { useAnnotation, Point, Stroke } from '@/context/AnnotationContext';

interface DrawingCanvasProps {
  width: number;
  height: number;
  pageNumber: number;
  scale: number;
}

const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ width, height, pageNumber, scale }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef<Point[]>([]);
  const lastPointRef = useRef<Point | null>(null);

  const {
    strokes,
    currentTool,
    currentColor,
    currentSize,
    currentOpacity,
    addStroke,
    setIsDrawing
  } = useAnnotation();

  const getPointerPosition = useCallback((e: React.PointerEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
      pressure: e.pressure || 0.5
    };
  }, [scale]);

  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = stroke.opacity;
    
    if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.lineWidth = stroke.size * 8;
    } else if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = stroke.size * 4;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = stroke.size;
    }
    
    ctx.strokeStyle = stroke.color;
    ctx.beginPath();
    
    const points = stroke.points;
    ctx.moveTo(points[0].x, points[0].y);
    
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    
    if (points.length > 1) {
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    }
    
    ctx.stroke();
    ctx.restore();
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = contextRef.current;
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const pageStrokes = strokes.filter(s => s.pageNumber === pageNumber);
    pageStrokes.forEach(stroke => drawStroke(ctx, stroke));
  }, [strokes, pageNumber, drawStroke]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = width;
    canvas.height = height;
    
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      contextRef.current = ctx;
      redrawCanvas();
    }
  }, [width, height, redrawCanvas]);

  useEffect(() => {
    redrawCanvas();
  }, [strokes, redrawCanvas]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (currentTool === 'select') return;
    
    e.preventDefault();
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.setPointerCapture(e.pointerId);
    }
    
    isDrawingRef.current = true;
    setIsDrawing(true);
    currentStrokeRef.current = [];
    
    const point = getPointerPosition(e);
    currentStrokeRef.current.push(point);
    lastPointRef.current = point;
  }, [currentTool, getPointerPosition, setIsDrawing]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDrawingRef.current || currentTool === 'select') return;
    
    e.preventDefault();
    const point = getPointerPosition(e);
    
    // Smooth out the drawing by only adding points that are far enough apart
    if (lastPointRef.current) {
      const dx = point.x - lastPointRef.current.x;
      const dy = point.y - lastPointRef.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 2) return;
    }
    
    currentStrokeRef.current.push(point);
    lastPointRef.current = point;
    
    // Real-time drawing preview
    const ctx = contextRef.current;
    if (ctx && currentStrokeRef.current.length >= 2) {
      const previewStroke: Stroke = {
        id: 'preview',
        tool: currentTool,
        points: [...currentStrokeRef.current],
        color: currentTool === 'eraser' ? '#ffffff' : currentColor,
        size: currentSize,
        opacity: currentTool === 'highlighter' ? 0.4 : currentOpacity,
        pageNumber,
        timestamp: Date.now()
      };
      
      redrawCanvas();
      drawStroke(ctx, previewStroke);
    }
  }, [currentTool, currentColor, currentSize, currentOpacity, pageNumber, getPointerPosition, redrawCanvas, drawStroke]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDrawingRef.current) return;
    
    e.preventDefault();
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.releasePointerCapture(e.pointerId);
    }
    
    isDrawingRef.current = false;
    setIsDrawing(false);
    
    if (currentStrokeRef.current.length >= 2) {
      addStroke({
        tool: currentTool,
        points: [...currentStrokeRef.current],
        color: currentTool === 'eraser' ? '#ffffff' : currentColor,
        size: currentSize,
        opacity: currentTool === 'highlighter' ? 0.4 : currentOpacity,
        pageNumber
      });
    }
    
    currentStrokeRef.current = [];
    lastPointRef.current = null;
  }, [currentTool, currentColor, currentSize, currentOpacity, pageNumber, addStroke, setIsDrawing]);

  const handlePointerLeave = useCallback((e: React.PointerEvent) => {
    if (isDrawingRef.current) {
      handlePointerUp(e);
    }
  }, [handlePointerUp]);

  const getCursorClass = () => {
    switch (currentTool) {
      case 'eraser':
        return 'eraser-cursor';
      case 'pen':
      case 'highlighter':
        return 'draw-cursor';
      default:
        return 'cursor-default';
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className={`annotation-canvas absolute inset-0 ${getCursorClass()}`}
      style={{
        width: width * scale,
        height: height * scale,
        transform: `scale(${scale})`,
        transformOrigin: 'top left'
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerUp}
    />
  );
};

export default DrawingCanvas;
