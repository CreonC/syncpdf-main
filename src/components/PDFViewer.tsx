import React, { useState, useRef, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import DrawingCanvas from './DrawingCanvas';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  file: File | null;
  currentPage: number;
  zoom: number;
  onLoadSuccess: (numPages: number) => void;
}

const PDFViewer: React.FC<PDFViewerProps> = ({
  file,
  currentPage,
  zoom,
  onLoadSuccess
}) => {
  const [pageDimensions, setPageDimensions] = useState({ width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    onLoadSuccess(numPages);
  }, [onLoadSuccess]);

  const handlePageLoadSuccess = useCallback((page: any) => {
    const viewport = page.getViewport({ scale: 1 });
    setPageDimensions({
      width: viewport.width,
      height: viewport.height
    });
  }, []);

  if (!file) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <p className="text-lg mb-2">No PDF loaded</p>
          <p className="text-sm">Upload a PDF to start annotating</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="flex-1 overflow-auto flex justify-center py-8 px-4"
    >
      <div 
        className="relative shadow-2xl"
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: 'top center'
        }}
      >
        <Document
          file={file}
          onLoadSuccess={handleLoadSuccess}
          loading={
            <div className="flex items-center justify-center h-[800px] w-[600px] bg-card">
              <div className="animate-pulse text-muted-foreground">Loading PDF...</div>
            </div>
          }
          error={
            <div className="flex items-center justify-center h-[800px] w-[600px] bg-card">
              <div className="text-destructive">Error loading PDF</div>
            </div>
          }
        >
          <div className="relative">
            <Page
              pageNumber={currentPage}
              onLoadSuccess={handlePageLoadSuccess}
              renderTextLayer={true}
              renderAnnotationLayer={true}
              className="block"
            />
            
            {/* Drawing Canvas Overlay */}
            {pageDimensions.width > 0 && (
              <DrawingCanvas
                width={pageDimensions.width}
                height={pageDimensions.height}
                pageNumber={currentPage}
                scale={1}
              />
            )}
          </div>
        </Document>
      </div>
    </div>
  );
};

export default PDFViewer;
