import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ErrorState from "@/components/common/ErrorState";
import FormField from "@/components/common/FormField";
import SortableList from "@/components/common/SortableList";
import LandingView from "@/components/events/LandingView";
import useFetch from "@/hooks/useFetch";
import { getLandingPage, previewLandingPage, saveLandingPage } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";
import { COLOR_PRESETS, FONTS, SECTION_TYPES, TEMPLATES, getSectionConfig, makeEmptySection } from "@/utils/landing";
import { uid } from "@/utils/uid";

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

// Backend landing page -> editable state (adds a temporary `key` to every section).
function toEditable(landingPage) {
  return {
    template: landingPage?.template || "modern",
    theme: {
      primaryColor: landingPage?.theme?.primaryColor || "#2F5D4B",
      backgroundColor: landingPage?.theme?.backgroundColor || "#FFFFFF",
      fontFamily: landingPage?.theme?.fontFamily || "Inter",
    },
    sections: [...(landingPage?.sections || [])]
      .sort((a, b) => a.order - b.order)
      .map((section) => ({ ...section, content: section.content || {}, key: uid() })),
  };
}

export default function LandingPageTab({ eventId, locked }) {
  const { data, loading, error, reload } = useFetch(() => getLandingPage(eventId), [eventId]);
  const [form, setForm] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, loading: false, event: null, error: "" });

  useEffect(() => {
    if (data) {
      setForm(toEditable(data.landingPage));
      setDirty(false);
    }
  }, [data]);

  if (loading || (!form && !error)) return <Skeleton className="h-96 rounded-2xl" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const change = (updater) => {
    setForm((current) => updater(current));
    setDirty(true);
  };
  const setTheme = (patch) => change((current) => ({ ...current, theme: { ...current.theme, ...patch } }));
  const updateSection = (key, patch) =>
    change((current) => ({ ...current, sections: current.sections.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));
  const updateContent = (key, patch) =>
    change((current) => ({
      ...current,
      sections: current.sections.map((s) => (s.key === key ? { ...s, content: { ...s.content, ...patch } } : s)),
    }));
  const removeSection = (key) => change((current) => ({ ...current, sections: current.sections.filter((s) => s.key !== key) }));
  const moveSection = (index, direction) =>
    change((current) => {
      const sections = [...current.sections];
      const target = index + direction;
      if (target < 0 || target >= sections.length) return current;
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
  const addSection = (type) =>
    change((current) => ({ ...current, sections: [...current.sections, { ...makeEmptySection(type, current.sections.length), key: uid() }] }));

  const handleSave = async () => {
    if (!HEX.test(form.theme.primaryColor) || !HEX.test(form.theme.backgroundColor)) {
      toast.error("Colors must be hex values such as #2F5D4B.");
      return;
    }
    if (form.sections.length > 20) {
      toast.error("A landing page can have at most 20 sections.");
      return;
    }
    if (form.sections.some((section) => section.title.length > 150)) {
      toast.error("Section titles must be 150 characters or fewer.");
      return;
    }

    // Only fields the backend accepts are sent. Order comes from the position in the list.
    const landingPage = {
      template: form.template,
      theme: form.theme,
      sections: form.sections.map((section, index) => ({
        ...(section._id ? { _id: section._id } : {}),
        type: section.type,
        title: section.title,
        content: section.content,
        order: index,
        isVisible: section.isVisible,
      })),
    };

    setSaving(true);
    try {
      const result = await saveLandingPage(eventId, landingPage);
      setForm(toEditable(result.landingPage));
      setDirty(false);
      toast.success(result.message || "Landing page saved.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save the landing page."));
    } finally {
      setSaving(false);
    }
  };

  const openPreview = async () => {
    setPreview({ open: true, loading: true, event: null, error: "" });
    try {
      const result = await previewLandingPage(eventId);
      setPreview({ open: true, loading: false, event: result.event, error: "" });
    } catch (err) {
      setPreview({ open: true, loading: false, event: null, error: getErrorMessage(err) });
    }
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {dirty ? "You have unsaved changes. Save before previewing to see them." : "Preview shows the last saved version."}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={openPreview}>
            <Eye /> Preview
          </Button>
          <Button onClick={handleSave} disabled={saving || locked || !dirty}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} Save changes
          </Button>
        </div>
      </div>

      <fieldset disabled={locked || saving} className="grid min-w-0 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Style</CardTitle>
            <CardDescription>Template, colors and font used on your public event page.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <FormField label="Template">
              <Select value={form.template} onValueChange={(value) => change((c) => ({ ...c, template: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEMPLATES.map((template) => (
                    <SelectItem key={template.value} value={template.value}>
                      {template.label}: {template.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Font">
              <Select value={form.theme.fontFamily} onValueChange={(value) => setTheme({ fontFamily: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONTS.map((font) => (
                    <SelectItem key={font} value={font}>
                      {font}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <ColorField label="Primary color" value={form.theme.primaryColor} onChange={(value) => setTheme({ primaryColor: value })} presets />
            <ColorField label="Background color" value={form.theme.backgroundColor} onChange={(value) => setTheme({ backgroundColor: value })} />
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold">Sections</h3>
            <p className="text-sm text-muted-foreground">Shown in this order below the event details.</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={form.sections.length >= 20}>
                <Plus /> Add section
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {SECTION_TYPES.map((item) => (
                <DropdownMenuItem key={item.type} onClick={() => addSection(item.type)}>
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {form.sections.length === 0 && (
          <div className="glass rounded-2xl px-6 py-10 text-center text-sm text-muted-foreground">
            No sections yet. Your page will show the event name, details and description. Add sections like Schedule or FAQ to tell more.
          </div>
        )}

        <SortableList items={form.sections} getId={(section) => section.key} onReorder={(sections) => change((current) => ({ ...current, sections }))} className="grid gap-4">
        {(section, index, dragHandle) => (
          <SectionEditor
            dragHandle={dragHandle}
            section={section}
            isFirst={index === 0}
            isLast={index === form.sections.length - 1}
            onChange={(patch) => updateSection(section.key, patch)}
            onContentChange={(patch) => updateContent(section.key, patch)}
            onMove={(direction) => moveSection(index, direction)}
            onRemove={() => removeSection(section.key)}
          />
        )}
        </SortableList>
      </fieldset>

      <Dialog open={preview.open} onOpenChange={(open) => setPreview((current) => ({ ...current, open }))}>
        <DialogContent className="h-[90vh] max-w-6xl gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b p-4 pr-12">
            <DialogTitle>Landing page preview</DialogTitle>
            <DialogDescription>This is how the saved page looks to visitors. The registration panel appears once the event is published.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {preview.loading && <Skeleton className="m-4 h-96" />}
            {preview.error && (
              <div className="p-4">
                <ErrorState message={preview.error} onRetry={openPreview} />
              </div>
            )}
            {preview.event && <LandingView event={preview.event} />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ColorField({ label, value, onChange, presets }) {
  const valid = HEX.test(value);
  return (
    <FormField label={label} error={valid ? "" : "Use a hex color like #2F5D4B."}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valid && value.length === 7 ? value : "#000000"}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-1"
          aria-label={`${label} picker`}
        />
        <Input value={value} onChange={(event) => onChange(event.target.value)} maxLength={7} className="font-mono uppercase" aria-invalid={!valid} />
      </div>
      {presets && (
        <div className="mt-1 flex flex-wrap gap-2">
          {COLOR_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onChange(color)}
              className="size-7 rounded-full border-2 border-card shadow-sm ring-1 ring-border transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
              aria-label={`Use ${color}`}
            />
          ))}
        </div>
      )}
    </FormField>
  );
}

function SectionEditor({ dragHandle, section, isFirst, isLast, onChange, onContentChange, onMove, onRemove }) {
  const config = getSectionConfig(section.type);
  const items = Array.isArray(section.content.items) ? section.content.items : [];

  const setItem = (index, patch) => onContentChange({ items: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  const addItem = () => onContentChange({ items: [...items, {}] });
  const removeItem = (index) => onContentChange({ items: items.filter((_, i) => i !== index) });

  return (
    <Card className={section.isVisible ? "" : "opacity-70"}>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {dragHandle}
          <Badge>{config?.label || section.type}</Badge>
          {!section.isVisible && <Badge variant="secondary">Hidden</Badge>}
        </div>
        <div className="flex items-center gap-1">
          <label className="mr-1 flex items-center gap-2 text-xs text-muted-foreground">
            Visible
            <Switch checked={section.isVisible} onCheckedChange={(checked) => onChange({ isVisible: checked })} aria-label="Section visible" />
          </label>
          <Button type="button" variant="ghost" size="icon-sm" disabled={isFirst} onClick={() => onMove(-1)} aria-label="Move up">
            <ArrowUp />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" disabled={isLast} onClick={() => onMove(1)} aria-label="Move down">
            <ArrowDown />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label="Remove section" className="text-destructive hover:text-destructive">
            <Trash2 />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="grid gap-4">
        <FormField label="Section title" error={section.title.length > 150 ? "Maximum 150 characters." : ""}>
          <Input value={section.title} onChange={(event) => onChange({ title: event.target.value })} />
        </FormField>

        {config?.fields?.map((field) => (
          <FormField key={field.key} label={field.label}>
            {field.multiline ? (
              <Textarea rows={4} value={section.content[field.key] || ""} onChange={(event) => onContentChange({ [field.key]: event.target.value })} />
            ) : (
              <Input value={section.content[field.key] || ""} onChange={(event) => onContentChange({ [field.key]: event.target.value })} />
            )}
          </FormField>
        ))}

        {config?.list && (
          <div className="grid gap-3">
            {items.map((item, index) => (
              <div key={index} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_auto]">
                <div className="grid gap-2 sm:grid-cols-2">
                  {config.list.fields.map((field) => (
                    <Input
                      key={field.key}
                      placeholder={field.label}
                      aria-label={`${field.label} ${index + 1}`}
                      value={item[field.key] || ""}
                      onChange={(event) => setItem(index, { [field.key]: event.target.value })}
                    />
                  ))}
                </div>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeItem(index)} aria-label={`Remove ${config.list.itemLabel} ${index + 1}`}>
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="w-fit" onClick={addItem}>
              <Plus /> Add {config.list.itemLabel}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
