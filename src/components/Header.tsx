import React from 'react';
import { useAnnotation } from '@/context/AnnotationContext';
import { Wifi, WifiOff, Monitor, QrCode, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface HeaderProps {
  currentPage: number;
  totalPages: number;
  zoom: number;
  fileName: string;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
  onOpenSync: () => void;
  onUploadPdf: () => void;
}

const Header: React.FC<HeaderProps> = ({
  currentPage,
  totalPages,
  zoom,
  fileName,
  onPageChange,
  onZoomChange,
  onOpenSync,
  onUploadPdf
}) => {
  const { connectedDevices, isSyncing } = useAnnotation();

  return (
    <header className="h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-4 z-10">
      {/* Left Section - File Info */}
      <div className="flex items-center gap-4">
        <button
          onClick={onUploadPdf}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-secondary transition-colors"
        >
          <FileUp className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium text-sm truncate max-w-[200px]">
            {fileName || 'Open PDF'}
          </span>
        </button>
      </div>

      {/* Center Section - Page Navigation */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="h-8 w-8"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        
        <div className="flex items-center gap-2 px-3 py-1 bg-secondary rounded-lg">
          <span className="font-mono text-sm">
            {currentPage} / {totalPages || 1}
          </span>
        </div>
        
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className="h-8 w-8"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Right Section - Zoom & Sync */}
      <div className="flex items-center gap-3">
        {/* Zoom Controls */}
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onZoomChange(Math.max(0.5, zoom - 0.25))}
            className="h-7 w-7"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="font-mono text-sm w-14 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onZoomChange(Math.min(3, zoom + 0.25))}
            className="h-7 w-7"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>

        {/* Sync Status */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary rounded-lg">
              {isSyncing ? (
                <Wifi className="w-4 h-4 text-sync-indicator sync-pulse" />
              ) : connectedDevices > 1 ? (
                <Wifi className="w-4 h-4 text-sync-indicator" />
              ) : (
                <WifiOff className="w-4 h-4 text-muted-foreground" />
              )}
              <span className="text-sm font-mono">
                {connectedDevices}
                <Monitor className="w-3 h-3 inline ml-1 text-muted-foreground" />
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="bg-card border-border">
            <p className="text-sm">
              {connectedDevices > 1 
                ? `${connectedDevices} devices synced` 
                : 'No other devices connected'}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* QR Sync Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSync}
          className="gap-2"
        >
          <QrCode className="w-4 h-4" />
          <span className="hidden sm:inline">Sync</span>
        </Button>
      </div>
    </header>
  );
};

export default Header;
