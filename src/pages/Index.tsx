import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AnnotationProvider, useAnnotation } from '@/context/AnnotationContext';
import Header from '@/components/Header';
import ToolBar from '@/components/ToolBar';
import PDFViewer from '@/components/PDFViewer';
import QRSyncModal from '@/components/QRSyncModal';
import { FileUp, File as FileIcon } from 'lucide-react';
import { toast } from 'sonner';

const IndexContent: React.FC = () => {
  const { sharedPdfData, sharedPdfName, sharePdf } = useAnnotation();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle shared PDF from sync
  useEffect(() => {
    if (sharedPdfData && sharedPdfName && !pdfFile) {
      // Convert base64 to File
      fetch(sharedPdfData)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], sharedPdfName, { type: 'application/pdf' });
          setPdfFile(file);
          setFileName(sharedPdfName);
          setCurrentPage(1);
          toast.success(`Synced: ${sharedPdfName}`);
        });
    }
  }, [sharedPdfData, sharedPdfName, pdfFile]);

  // Keyboard shortcuts for page navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault();
          setCurrentPage(prev => Math.max(1, prev - 1));
          break;
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
        case ' ':
          e.preventDefault();
          setCurrentPage(prev => Math.min(totalPages, prev + 1));
          break;
        case 'Home':
          e.preventDefault();
          setCurrentPage(1);
          break;
        case 'End':
          e.preventDefault();
          setCurrentPage(totalPages);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalPages]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setFileName(file.name);
      setCurrentPage(1);
      sharePdf(file); // Share with connected devices
      toast.success(`Loaded: ${file.name}`);
    } else if (file) {
      toast.error('Please upload a valid PDF file');
    }
  }, [sharePdf]);

  const triggerFileUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleLoadSuccess = useCallback((numPages: number) => {
    setTotalPages(numPages);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setFileName(file.name);
      setCurrentPage(1);
      sharePdf(file); // Share with connected devices
      toast.success(`Loaded: ${file.name}`);
    } else {
      toast.error('Please upload a valid PDF file');
    }
  }, [sharePdf]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div 
      className="h-screen flex flex-col bg-background"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Header */}
      <Header
        currentPage={currentPage}
        totalPages={totalPages}
        zoom={zoom}
        fileName={fileName}
        onPageChange={setCurrentPage}
        onZoomChange={setZoom}
        onOpenSync={() => setShowSyncModal(true)}
        onUploadPdf={triggerFileUpload}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Toolbar */}
        <div className="absolute left-4 top-4 z-20">
          <ToolBar />
        </div>

        {/* PDF Viewer or Upload Prompt */}
        {pdfFile ? (
          <PDFViewer
            file={pdfFile}
            currentPage={currentPage}
            zoom={zoom}
            onLoadSuccess={handleLoadSuccess}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <button
              onClick={triggerFileUpload}
              className="group flex flex-col items-center gap-6 p-12 border-2 border-dashed border-border hover:border-foreground/50 rounded-2xl transition-all duration-300 max-w-md w-full mx-4 fade-in"
            >
              <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center group-hover:bg-accent transition-colors">
                <FileUp className="w-10 h-10 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-semibold mb-2">Upload PDF</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Drag and drop or click to upload
                </p>
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <FileIcon className="w-4 h-4" />
                  <span>PDF files up to 100MB</span>
                </div>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* QR Sync Modal */}
      <QRSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
      />
    </div>
  );
};

const Index: React.FC = () => {
  return (
    <AnnotationProvider>
      <IndexContent />
    </AnnotationProvider>
  );
};

export default Index;
