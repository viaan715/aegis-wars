import { useEffect, useRef, useState } from 'react';
import { IN_CLAUDE } from '../claudePage.js';

/** Live camera view plus a photo upload. Calls onPhoto with a canvas or file, once for each if `multiple`. */
export default function PhotoCamera({ hint, note, onPhoto, onSkip, multiple = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');

  function stop() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }
  useEffect(() => stop, []);

  async function start() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1440 } },
      });
      // They may have left the page while the permission prompt was open.
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setLive(true);
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? IN_CLAUDE
            ? 'The camera isn’t available here. If you just allowed it, press Open camera again. If not, choose a photo.'
            : 'The camera is blocked. Allow it in your browser’s site settings, or choose a photo instead.'
          : 'No camera is available here. Choose a photo instead.'
      );
    }
  }

  function snap() {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    stop();
    setLive(false);
    onPhoto(canvas);
  }

  return (
    <div className="space-y-4">
      <div className="on-banner relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-b-3xl rounded-t-md bg-banner text-white">
        <video ref={videoRef} playsInline muted aria-label="Camera view" className={live ? 'max-h-[65dvh] w-full object-contain' : 'hidden'} />
        {!live && (
          <div className="max-w-sm p-6 text-center">
            <p className="mb-4 text-lg">{hint}</p>
            <button type="button" onClick={start} className="btn-yolk">
              Open camera
            </button>
          </div>
        )}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        {live && (
          <button type="button" onClick={snap} className="btn-primary">
            Take photo
          </button>
        )}
        <label className="btn-secondary cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-link">
          {multiple ? 'Choose photos' : 'Choose a photo'}
          <input
            type="file"
            accept="image/*"
            multiple={multiple}
            className="sr-only"
            onChange={(e) => {
              const files = [...e.target.files];
              e.target.value = ''; // so the same photo can be chosen again
              files.forEach(onPhoto);
            }}
          />
        </label>
        {onSkip && (
          <button type="button" onClick={onSkip} className="link min-h-[44px]">
            Type it in instead
          </button>
        )}
      </div>
      <p className="text-sm text-muted">{note}</p>
    </div>
  );
}
