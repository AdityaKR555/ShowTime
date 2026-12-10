import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUploadButton from "@/components/common/ImageUploadButton";

export const MAX_IMAGES = 8;
export const isHttpUrl = (value) => /^https?:\/\/\S+$/i.test(value);

// Editable list of gallery image links (max 8). `value` is an array of strings.
export default function ImagesEditor({ value = [], onChange, eventId, error }) {
  const update = (index, url) => onChange(value.map((item, i) => (i === index ? url : item)));
  const remove = (index) => onChange(value.filter((_, i) => i !== index));

  return (
    <div className="grid gap-3">
      {value.length === 0 && <p className="text-sm text-muted-foreground">No gallery images yet.</p>}
      {value.map((url, index) => (
        <div key={index} className="flex items-center gap-2" data-testid="gallery-row">
          {isHttpUrl(url) && <img src={url} alt="" className="size-10 shrink-0 rounded-lg border object-cover" onError={(event) => (event.currentTarget.style.visibility = "hidden")} />}
          <Input value={url} onChange={(event) => update(index, event.target.value)} placeholder="https://..." aria-label={`Gallery image ${index + 1} link`} />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label={`Remove gallery image ${index + 1}`}>
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={value.length >= MAX_IMAGES} onClick={() => onChange([...value, ""])}>
          <Plus /> Add image link
        </Button>
        <ImageUploadButton eventId={eventId} label="Upload image" onUploaded={(url) => onChange([...value, url])} />
        <span className="text-xs text-muted-foreground">
          {value.length} / {MAX_IMAGES}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
