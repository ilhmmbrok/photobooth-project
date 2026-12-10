import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, SwitchCamera, Upload, X } from "lucide-react";
import type { LiveCapture } from "../../types";
import {
  isLiveSupported,
  startClipRecorder,
  type ClipRecorder,
} from "../../lib/liveClip";

type Facing = "user" | "environment";
type Status = "starting" | "ready" | "running" | "error";
type CaptureMode = "photo" | "live";

/** Lama merekam setelah jepretan (ms). Sebelum jepretan ±0,8 detik sudah ikut terekam. */
const CLIP_TAIL_MS = 1500;

interface CameraCaptureProps {
  photoCount: number;
  onDone: (photos: string[], live?: LiveCapture) => void;
  onUseUpload: () => void;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function CameraCapture({
  photoCount,
  onDone,
  onUseUpload,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelRef = useRef(false);
  const facingRef = useRef<Facing>("user");
  const requestRef = useRef(0);
  const disposedRef = useRef(true);
  const recorderRef = useRef<ClipRecorder | null>(null);

  const [facing, setFacing] = useState<Facing>("user");
  const [status, setStatus] = useState<Status>("starting");
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [shots, setShots] = useState<string[]>([]);
  const [liveSupported] = useState(isLiveSupported);
  const [captureMode, setCaptureMode] = useState<CaptureMode>("photo");
  const [recording, setRecording] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startStream = useCallback(
    async (nextFacing: Facing) => {
      const token = ++requestRef.current;
      stopStream();
      setStatus("starting");
      setError(null);
      facingRef.current = nextFacing;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: nextFacing,
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        });
        if (token !== requestRef.current || disposedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        setStatus("ready");
      } catch (err) {
        if (token !== requestRef.current || disposedRef.current) return;
        const message =
          err instanceof DOMException &&
          (err.name === "NotAllowedError" || err.name === "SecurityError")
            ? "Akses kamera ditolak. Izinkan kamera di browser, atau unggah foto sebagai gantinya."
            : "Kamera tidak tersedia. Kamu bisa mengunggah foto sebagai gantinya.";
        setError(message);
        setStatus("error");
      }
    },
    [stopStream],
  );

  useEffect(() => {
    disposedRef.current = false;
    const timer = window.setTimeout(() => {
      void startStream("user");
    }, 0);
    return () => {
      window.clearTimeout(timer);
      disposedRef.current = true;
      cancelRef.current = true;
      void recorderRef.current?.stop().catch(() => undefined);
      recorderRef.current = null;
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const captureFrame = (): string => {
    const video = videoRef.current;
    if (!video) throw new Error("Video belum siap.");
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 960;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D tidak tersedia.");
    if (facingRef.current === "user") {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.92);
  };

  const discardRecorder = () => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    setRecording(false);
    void recorder?.stop().catch(() => undefined);
  };

  const runSequence = async () => {
    if (status !== "ready") return;
    const withClips = captureMode === "live" && liveSupported;
    cancelRef.current = false;
    setShots([]);
    setStatus("running");
    const results: string[] = [];
    const clips: Blob[] = [];
    try {
      for (let i = 0; i < photoCount; i++) {
        for (let c = 3; c >= 1; c--) {
          if (cancelRef.current) return;
          setCountdown(c);
          if (withClips && c === 2 && streamRef.current) {
            recorderRef.current = startClipRecorder(streamRef.current);
            setRecording(true);
          }
          await wait(720);
        }
        if (cancelRef.current) return;
        setCountdown(null);
        setFlash(true);
        await wait(90);
        results.push(captureFrame());
        setShots([...results]);
        setFlash(false);

        if (recorderRef.current) {
          await wait(CLIP_TAIL_MS);
          const recorder = recorderRef.current;
          if (cancelRef.current || !recorder) return;
          recorderRef.current = null;
          clips.push(await recorder.stop());
          setRecording(false);
        }
        await wait(450);
      }
      if (cancelRef.current) return;
      onDone(
        results,
        withClips && clips.length === results.length
          ? { clips, mirrored: facingRef.current === "user" }
          : undefined,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengambil foto.");
      setStatus("error");
    } finally {
      discardRecorder();
      if (!cancelRef.current) {
        setStatus((current) => (current === "running" ? "ready" : current));
      }
    }
  };

  const cancelSequence = () => {
    cancelRef.current = true;
    discardRecorder();
    setCountdown(null);
    setFlash(false);
    setStatus("ready");
  };

  const switchCamera = () => {
    const next: Facing = facing === "user" ? "environment" : "user";
    setFacing(next);
    void startStream(next);
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-ink">
        {/* UKURAN KAMERA: ubah aspect-[...] di baris berikut kalau mau ukuran lain */}
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
          <video
            ref={videoRef}
            className="absolute inset-0 size-full object-cover"
            style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }}
            playsInline
            muted
            aria-label="Pratinjau kamera"
          />

          {flash && (
            <div className="absolute inset-0 bg-white" aria-hidden="true" />
          )}

          {countdown !== null && (
            <div className="absolute inset-0 grid place-items-center bg-black/30">
              <span
                className="font-display text-[120px] font-bold leading-none text-white drop-shadow-lg"
                aria-live="assertive"
              >
                {countdown}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-2">
            <div className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white">
              <Camera size={14} className="shrink-0" aria-hidden="true" />
              {facing === "user" ? "Kamera depan" : "Kamera belakang"}
            </div>

            {recording && (
              <div className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white">
                <span
                  className="size-2 animate-pulse rounded-full bg-accent"
                  aria-hidden="true"
                />
                LIVE
              </div>
            )}
          </div>

          {status === "starting" && (
            <div className="absolute inset-0 grid place-items-center bg-ink/60 text-sm font-semibold text-white">
              Menyiapkan kamera…
            </div>
          )}

          {status === "error" && (
            <div className="absolute inset-0 grid place-items-center bg-ink/80 p-6 text-center">
              <div className="max-w-sm">
                <p className="text-sm font-semibold text-white">{error}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void startStream(facing)}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    Coba lagi
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onUseUpload}
                  >
                    <Upload size={16} aria-hidden="true" />
                    Pakai unggah
                  </button>
                </div>
              </div>
            </div>
          )}

          {status === "running" && (
            <button
              type="button"
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/70"
              onClick={cancelSequence}
            >
              <X size={14} aria-hidden="true" />
              Batal
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-ink px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-full border border-white/20 p-0.5"
              role="radiogroup"
              aria-label="Jenis hasil"
            >
              {(["photo", "live"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={captureMode === value}
                  disabled={
                    status === "running" || (value === "live" && !liveSupported)
                  }
                  title={
                    value === "live" && !liveSupported
                      ? "Browser ini belum mendukung perekaman video"
                      : undefined
                  }
                  onClick={() => setCaptureMode(value)}
                  className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                    captureMode === value
                      ? "bg-white text-ink"
                      : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  {value === "photo" ? "Foto biasa" : "Live photo"}
                </button>
              ))}
            </div>
            <p className="text-sm font-semibold text-white/70">
              {shots.length > 0
                ? `${shots.length} / ${photoCount} foto`
                : `${photoCount} foto untuk strip ini`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="grid size-11 place-items-center rounded-full border border-white/20 text-white hover:bg-white/10 disabled:opacity-40"
              onClick={switchCamera}
              disabled={status === "running" || status === "starting"}
              aria-label="Ganti kamera"
            >
              <SwitchCamera size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void runSequence()}
              disabled={status !== "ready"}
            >
              <Camera size={18} aria-hidden="true" />
              {status === "running" ? "Berjalan…" : "Mulai jepret"}
            </button>
          </div>
        </div>
      </div>

      {shots.length > 0 && status !== "running" && (
        <div className="card p-4">
          <p className="label">Hasil jepretan</p>
          <div className="flex flex-wrap gap-2">
            {shots.map((shot, index) => (
              <img
                key={index}
                src={shot}
                alt={`Foto ${index + 1}`}
                className="h-20 w-24 rounded-lg object-cover"
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">
            Ulangi jepretan dengan menekan “Mulai jepret” lagi — hasil lama akan
            diganti.
          </p>
        </div>
      )}
    </div>
  );
}
