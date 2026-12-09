import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import toast from "react-hot-toast";
import { api, getApiError } from "../lib/api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024; // 2 Mo

interface Props {
  value: string;
  previewUrl?: string | null;
  schoolId: string | null | undefined;
  sessionId: string | number;
  isSessionActive: (sessionId: string | number) => boolean;
  onChange: (objectKey: string, sessionId: string | number) => void;
  onUploadingChange: (
    uploading: boolean,
    sessionId: string | number,
  ) => void;
}

export default function PhotoUpload({
  value,
  previewUrl,
  schoolId,
  sessionId,
  isSessionActive,
  onChange,
  onUploadingChange,
}: Props) {
  const [uploadedPreview, setUploadedPreview] = useState<string>();
  const [isUploading, setIsUploading] = useState(false);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const uploadedKey = useRef<string | null>(null);
  const previousValue = useRef(value);
  const sessionRef = useRef(sessionId);
  const previousSessionRef = useRef(sessionId);
  const sessionActiveRef = useRef(isSessionActive);
  const onChangeRef = useRef(onChange);
  const onUploadingChangeRef = useRef(onUploadingChange);
  const mountedRef = useRef(false);
  const uploadGenerationRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    sessionRef.current = sessionId;
    sessionActiveRef.current = isSessionActive;
    onChangeRef.current = onChange;
    onUploadingChangeRef.current = onUploadingChange;
  }, [sessionId, isSessionActive, onChange, onUploadingChange]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      uploadGenerationRef.current += 1;
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!uploadedPreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(uploadedPreview);
  }, [uploadedPreview]);

  useEffect(() => {
    if (previousSessionRef.current === sessionId) return;
    previousSessionRef.current = sessionId;
    uploadGenerationRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    uploadedKey.current = null;
    setUploadedPreview(undefined);
    setPhotoRemoved(false);
    setIsUploading(false);
    onUploadingChangeRef.current(false, sessionId);
  }, [sessionId]);

  useEffect(() => {
    if (value === previousValue.current) return;
    previousValue.current = value;

    if (value && value === uploadedKey.current) {
      uploadedKey.current = null;
      setPhotoRemoved(false);
      return;
    }

    setUploadedPreview(undefined);
    setPhotoRemoved(!value);
  }, [value]);

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; // Récupère le premier fichier sélectionné
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error(
        "Type non supporté. Formats acceptés : JPEG, PNG, GIF, WEBP.",
      );
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error("La photo ne doit pas dépasser 2 Mo");
      return;
    }

    const uploadGeneration = ++uploadGenerationRef.current;
    const uploadSession = sessionId;
    const isCurrentUpload = () =>
      mountedRef.current &&
      uploadGenerationRef.current === uploadGeneration &&
      sessionRef.current === uploadSession &&
      sessionActiveRef.current(uploadSession);

    setIsUploading(true);
    onUploadingChangeRef.current(true, uploadSession);
    try {
      if (!schoolId) throw new Error("École cible introuvable pour la photo.");

      const { data: uploadInfo } = await api.post<{
        objectKey: string;
        uploadUrl: string;
        headers: Record<string, string>;
      }>("/api/profils/photo-upload-url", {
        schoolId,
        mimeType: file.type,
        contentLength: file.size,
      });
      if (!isCurrentUpload()) return;

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeout = window.setTimeout(() => controller.abort(), 90_000);
      try {
        const response = await fetch(uploadInfo.uploadUrl, {
          method: "PUT",
          headers: uploadInfo.headers,
          body: file,
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Échec de l'envoi vers R2 (${response.status}).`);
        }
      } finally {
        window.clearTimeout(timeout);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }

      if (!isCurrentUpload()) return;
      uploadedKey.current = uploadInfo.objectKey;
      setPhotoRemoved(false);
      setUploadedPreview(URL.createObjectURL(file));
      onChangeRef.current(uploadInfo.objectKey, uploadSession);
    } catch (error) {
      if (!isCurrentUpload()) return;
      toast.error(
        error instanceof Error && !("response" in error)
          ? error.message
          : getApiError(error, "Impossible d'envoyer la photo. Réessayez."),
      );
    } finally {
      if (isCurrentUpload()) {
        setIsUploading(false);
        onUploadingChangeRef.current(false, uploadSession);
      }
    }
  };

  const isImageUrl = value.startsWith("data:") || value.startsWith("http");
  const displayedPhoto = photoRemoved
    ? ""
    : uploadedPreview !== undefined
      ? uploadedPreview
      : (previewUrl ?? (isImageUrl ? value : ""));

  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">Photo de profil (optionnel)</legend>
      {displayedPhoto && (
        <div className="flex items-center gap-3 mb-2">
          <img
            src={displayedPhoto}
            alt="Aperçu"
            className="w-14 h-14 rounded-full object-cover border border-base-300"
          />
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            disabled={isUploading}
            onClick={() => {
              uploadedKey.current = null;
              setPhotoRemoved(true);
              setUploadedPreview("");
              onChangeRef.current("", sessionId);
            }}
          >
            Supprimer
          </button>
        </div>
      )}
      <input
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        className="file-input w-full"
        disabled={isUploading}
        onChange={handleChange}
      />
      {isUploading && <span className="loading loading-spinner loading-sm" />}
    </fieldset>
  );
}
