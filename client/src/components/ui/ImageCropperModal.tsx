"use client";
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Cropper, { ReactCropperElement } from "react-cropper";
// import "cropperjs/dist/cropper.css";
import { X, Crop } from "lucide-react";

interface ImageCropperModalProps {
  imageSrc: string;
  onCropDone: (file: File) => void;
  onCancel: () => void;
}

export default function ImageCropperModal({ imageSrc, onCropDone, onCancel }: ImageCropperModalProps) {
  const cropperRef = useRef<ReactCropperElement>(null);
  
  // ⚡ NEW: Track the aspect ratio. Defaults to 16:9
  const [aspectRatio, setAspectRatio] = useState<number>(16 / 9);

  const handleSave = () => {
    const cropper = cropperRef.current?.cropper;
    if (cropper) {
      // ⚡ FIX: Removed hardcoded 1200x675 width/height.
      // Now it respects whatever aspect ratio you chose, while preventing insanely huge files!
      cropper.getCroppedCanvas({
        maxWidth: 1920,
        maxHeight: 1920,
        imageSmoothingQuality: "high"
      }).toBlob((blob) => {
        if (blob) {
          const croppedFile = new File([blob], `cropped-${Date.now()}.jpg`, { type: "image/jpeg" });
          onCropDone(croppedFile);
        }
      }, "image/jpeg", 0.9);
    }
  };

  // Helper to display current ratio
  const getRatioLabel = () => {
    if (aspectRatio === 16 / 9) return "16:9";
    if (aspectRatio === 9 / 16) return "9:16";
    if (aspectRatio === 4 / 3) return "4:3";
    if (aspectRatio === 1) return "1:1";
    if (Number.isNaN(aspectRatio)) return "Freeform";
    return "";
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Crop photo" className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      {/* Cropper styles load only when an admin opens the cropper (was loaded on every public page before) */}
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css" precedence="default" />
        
      <div className="pop-in bg-tile border border-line w-full max-w-4xl rounded-3xl overflow-hidden shadow-float flex flex-col">
        
        <div className="flex items-center justify-between p-4 border-b border-line">
          <h3 className="text-lg font-bold text-fg flex items-center gap-2">
            <Crop className="w-5 h-5 text-accent" /> Crop photo
            {/* Dynamic Label */}
            <span className="text-fg2 text-sm font-semibold ml-1">
              {getRatioLabel()}
            </span>
          </h3>
          <button type="button" aria-label="Close" onClick={onCancel} className="grid h-11 w-11 place-items-center text-fg bg-fill hover:bg-fill-strong rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ⚡ NEW: ASPECT RATIO TOOLBAR */}
        <div className="flex items-center justify-start sm:justify-center gap-2 p-3 border-b border-line overflow-x-auto custom-scrollbar">
          {[
            { label: '16:9 (Hero)', value: 16 / 9 },
            { label: '4:3 (Standard)', value: 4 / 3 },
            { label: '1:1 (Square)', value: 1 },
            { label: '9:16 (Shorts)', value: 9 / 16 },
            { label: 'Freeform', value: NaN },
          ].map((ratio) => {
            const isActive = Number.isNaN(ratio.value) ? Number.isNaN(aspectRatio) : aspectRatio === ratio.value;
            
            return (
              <button
                key={ratio.label}
                type="button"
                onClick={() => {
                  setAspectRatio(ratio.value);
                  // ⚡ THE FIX: Explicitly force the cropper instance to resize instantly!
                  if (cropperRef.current?.cropper) {
                    cropperRef.current.cropper.setAspectRatio(ratio.value);
                  }
                }}
                className={`h-10 px-4 text-sm font-semibold rounded-full transition-all whitespace-nowrap ${
                  isActive 
                    ? "bg-fg text-tile" 
                    : "bg-fill text-fg2 hover:bg-fill-strong"
                }`}
              >
                {ratio.label}
              </button>
            );
          })}
        </div>

        <div className="w-full bg-gray-900 h-[50vh] sm:h-[60vh] relative overflow-hidden">
          <Cropper
            src={imageSrc}
            style={{ height: "100%", width: "100%" }}
            initialAspectRatio={16 / 9}
            aspectRatio={aspectRatio} // ⚡ CHANGED: Now completely dynamic
            guides={true}
            ref={cropperRef}
            viewMode={1}
            background={false}
            responsive={true}
            autoCropArea={1}
            checkOrientation={false} 
          />
        </div>

        <div className="p-4 flex justify-end gap-3 border-t border-line">
          <button type="button" onClick={onCancel} className="h-11 px-5 text-sm font-semibold text-fg bg-fill hover:bg-fill-strong rounded-full transition-colors">
            Cancel
          </button>
          <button type="button" onClick={handleSave} className="h-11 px-6 text-sm font-semibold text-white bg-brand hover:bg-brand-deep rounded-full transition-colors">
            Apply Crop
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}