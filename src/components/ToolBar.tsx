import React from 'react';
import { useAnnotation, Tool } from '@/context/AnnotationContext';
import { Pen, Highlighter, Eraser, MousePointer, Undo2, RotateCw, Trash2, Redo2 } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const ToolBar: React.FC = () => {
  const {
    currentTool,
    currentColor,
    currentSize,
    setCurrentTool,
    setCurrentColor,
    setCurrentSize,
    undo,
    redo,
    clearStrokes
  } = useAnnotation();

  const tools: { id: Tool; icon: React.ReactNode; label: string }[] = [
    { id: 'select', icon: <MousePointer className="w-5 h-5" />, label: 'Select' },
    { id: 'pen', icon: <Pen className="w-5 h-5" />, label: 'Pen' },
    { id: 'highlighter', icon: <Highlighter className="w-5 h-5" />, label: 'Highlighter' },
    { id: 'eraser', icon: <Eraser className="w-5 h-5" />, label: 'Eraser' },
  ];

  const penColors = [
    '#ffffff',
    '#ef4444',
    '#22c55e',
    '#3b82f6',
    '#eab308',
    '#ec4899',
  ];

  const highlightColors = [
    'hsl(48, 96%, 53%)',
    'hsl(142, 71%, 45%)',
    'hsl(330, 81%, 60%)',
    'hsl(217, 91%, 60%)',
  ];

  const activeColors = currentTool === 'highlighter' ? highlightColors : penColors;

  return (
    <div className="glass-panel p-3 flex flex-col gap-4 slide-up">
      {/* Tools */}
      <div className="flex flex-col gap-1">
        {tools.map((tool) => (
          <Tooltip key={tool.id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => setCurrentTool(tool.id)}
                className={`tool-button ${currentTool === tool.id ? 'active' : ''}`}
                aria-label={tool.label}
              >
                {tool.icon}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="bg-card border-border">
              <p className="text-sm font-medium">{tool.label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Colors */}
      {currentTool !== 'select' && currentTool !== 'eraser' && (
        <div className="flex flex-col gap-2 items-center">
          {activeColors.map((color) => (
            <Tooltip key={color}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setCurrentColor(color)}
                  className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
                    currentColor === color ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Color ${color}`}
                />
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-card border-border">
                <p className="text-sm">Color</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      )}

      {/* Size Slider */}
      {currentTool !== 'select' && (
        <>
          <div className="h-px bg-border" />
          <div className="flex flex-col gap-2 px-1">
            <span className="text-xs text-muted-foreground font-mono">{currentSize}px</span>
            <Slider
              value={[currentSize]}
              onValueChange={([value]) => setCurrentSize(value)}
              min={1}
              max={currentTool === 'eraser' ? 40 : 20}
              step={1}
              className="w-full"
            />
          </div>
        </>
      )}

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Actions */}
      <div className="flex flex-col gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={undo}
              className="tool-button"
              aria-label="Undo"
            >
              <Undo2 className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-card border-border">
            <p className="text-sm">Undo <span className="text-muted-foreground text-xs">(Ctrl/Cmd+Z)</span></p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={redo}
              className="tool-button"
              aria-label="Redo"
            >
              <Redo2 className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-card border-border">
            <p className="text-sm">Redo <span className="text-muted-foreground text-xs">(Ctrl/Cmd+Shift+Z / Ctrl/Cmd+Y)</span></p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => clearStrokes()}
              className="tool-button text-destructive hover:text-destructive"
              aria-label="Clear All"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-card border-border">
            <p className="text-sm">Clear All</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};

export default ToolBar;
