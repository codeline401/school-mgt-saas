import { useEffect, useRef, useState, type ChangeEvent } from "react";
import toast from "react-hot-toast";
import { api, getApiError } from "../lib/api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024; // 2 Mo

interface Props {
  value: string;
  previewUrl?: string | null;
  onChange: (objectKey: string) => void;
}

export default function PhotoUpload({ value, previewUrl, onChange }: Props) {
  const [uploadedPreview, setUploadedPreview] = useState<string>();
  const [isUploading, setIsUploading] = useState(false);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const uploadedKey = useRef<string | null>(null);
  const previousValue = useRef(value);

  useEffect(() => {
    if (value === previousValue.current) return;
    previousValue.current = value;

    if (value && value === uploadedKey.current) {
      uploadedKey.current = null;
      setPhotoRemoved(false);
      return;
    }

    if (uploadedPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(uploadedPreview);
    }
    setUploadedPreview(undefined);
    setPhotoRemoved(!value);
  }, [value, uploadedPreview]);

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

    setIsUploading(true);
    try {
      const { data: uploadInfo } = await api.post<{
        objectKey: string;
        uploadUrl: string;
        headers: Record<string, string>;
      }>("/api/profils/photo-upload-url", {
        mimeType: file.type,
        contentLength: file.size,
      });

      const controller = new AbortController();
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
      }

      if (uploadedPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(uploadedPreview);
      }
      uploadedKey.current = uploadInfo.objectKey;
      setPhotoRemoved(false);
      setUploadedPreview(URL.createObjectURL(file));
      onChange(uploadInfo.objectKey);
    } catch (error) {
      toast.error(
        error instanceof Error && !("response" in error)
          ? error.message
          : getApiError(error, "Impossible d'envoyer la photo. Réessayez."),
      );
    } finally {
      setIsUploading(false);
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
              if (uploadedPreview?.startsWith("blob:")) {
                URL.revokeObjectURL(uploadedPreview);
              }
              uploadedKey.current = null;
              setPhotoRemoved(true);
              setUploadedPreview("");
              onChange("");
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
