import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAnnotation } from '@/context/AnnotationContext';
import { X, Copy, Check, Smartphone, Laptop, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface QRSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QRSyncModal: React.FC<QRSyncModalProps> = ({ isOpen, onClose }) => {
  const { sessionId, connectedDevices } = useAnnotation();
  const [copied, setCopied] = useState(false);
  
  const syncUrl = `${window.location.origin}?session=${sessionId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(syncUrl);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative glass-panel p-8 max-w-md w-full mx-4 scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary mb-4">
            <QrCode className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-semibold mb-2">Connect Devices</h2>
          <p className="text-muted-foreground text-sm">
            Scan this QR code on another device to sync annotations in real-time
          </p>
        </div>

        {/* QR Code */}
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-foreground rounded-xl">
            <QRCodeSVG
              value={syncUrl}
              size={180}
              level="H"
              bgColor="#ffffff"
              fgColor="#000000"
            />
          </div>
        </div>

        {/* Session Info */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground font-mono">Session ID</span>
              <span className="font-mono font-medium">{sessionId}</span>
            </div>
          </div>

          {/* Connected Devices */}
          <div className="flex items-center justify-center gap-4 py-3">
            <div className="flex items-center gap-2">
              <Laptop className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">+</span>
              <Smartphone className="w-5 h-5 text-muted-foreground" />
            </div>
            <span className="text-sm">
              <span className="font-semibold">{connectedDevices}</span>
              <span className="text-muted-foreground ml-1">
                device{connectedDevices !== 1 ? 's' : ''} connected
              </span>
            </span>
          </div>

          {/* Copy Link Button */}
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Link
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default QRSyncModal;
