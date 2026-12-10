import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadEventImage } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";

// Image upload needs Cloudinary on the backend, so it is switched on with an env variable.
export const IMAGE_UPLOAD_ENABLED = import.meta.env.VITE_ENABLE_IMAGE_UPLOAD === "true";

export default function ImageUploadButton({ eventId, onUploaded, label = "Upload image" }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  if (!IMAGE_UPLOAD_ENABLED || !eventId) return null;

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const data = await uploadEventImage(eventId, file);
      onUploaded(data.image.url);
      toast.success("Image uploaded.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Image upload failed."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={handleFile} />
      <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        {label}
      </Button>
    </>
  );
}
