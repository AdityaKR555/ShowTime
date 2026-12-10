import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Eye, Loader2, Plus, Save, Trash2, TriangleAlert } from "lucide-react";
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
import DynamicField, { getEmptyAnswers } from "@/components/events/DynamicField";
import useFetch from "@/hooks/useFetch";
import { getFormFields, saveFormFields } from "@/services/eventService";
import { getErrorMessage } from "@/services/api";
import { toFieldName } from "@/utils/format";
import { uid } from "@/utils/uid";

const FIELD_TYPES = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "dropdown", label: "Dropdown" },
  { value: "radio", label: "Radio buttons" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "date", label: "Date" },
  { value: "file", label: "File upload" },
];
const CHOICE_TYPES = ["dropdown", "radio", "checkbox"];
const NAME_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;

const toEditable = (fields) =>
  [...fields]
    .sort((a, b) => a.order - b.order)
    .map((field) => ({
      key: uid(),
      label: field.label,
      name: field.name,
      type: field.type,
      placeholder: field.placeholder || "",
      required: Boolean(field.required),
      options: field.options || [],
      // Optional validation rules, kept as strings while typing ("" = no rule)
      minLength: field.minLength ?? "",
      maxLength: field.maxLength ?? "",
      min: field.min ?? "",
      max: field.max ?? "",
      // Saved fields keep their name; new fields follow the label until the name is edited by hand.
      nameLocked: true,
    }));

// Turns a rule typed in an input into a number, or null when empty.
const ruleValue = (value) => (value === "" || value === null || value === undefined ? null : Number(value));
const isRuleInvalid = (value) => value !== "" && !Number.isFinite(Number(value));

const cleanOptions = (options) => options.map((option) => option.trim()).filter(Boolean);

// Same rules as the backend. Returns [{ index, message }] (index null = applies to the whole form).
function validateFields(fields) {
  const problems = [];
  if (fields.length === 0) return [{ index: null, message: "Add at least one field." }];
  if (fields.length > 30) problems.push({ index: null, message: "A form can have at most 30 fields." });

  const seen = new Set();
  fields.forEach((field, index) => {
    if (!field.label.trim() || field.label.trim().length > 80) problems.push({ index, message: "Label must be 1 to 80 characters." });
    if (!NAME_PATTERN.test(field.name)) {
      problems.push({ index, message: "Field name needs 2 to 40 characters: lowercase letters, numbers or underscores, starting with a letter." });
    } else if (seen.has(field.name)) {
      problems.push({ index, message: `The name "${field.name}" is already used by another field.` });
    }
    seen.add(field.name);
    if (field.placeholder.length > 120) problems.push({ index, message: "Placeholder must be 120 characters or fewer." });

    // Custom validation rules
    if ([field.minLength, field.maxLength, field.min, field.max].some(isRuleInvalid)) {
      problems.push({ index, message: "Validation rules must be numbers." });
    } else {
      const [minLength, maxLength, min, max] = [field.minLength, field.maxLength, field.min, field.max].map(ruleValue);
      if (minLength !== null && (!Number.isInteger(minLength) || minLength < 0)) problems.push({ index, message: "Minimum length must be a whole number, 0 or more." });
      if (maxLength !== null && (!Number.isInteger(maxLength) || maxLength < 1 || maxLength > 5000)) problems.push({ index, message: "Maximum length must be a whole number from 1 to 5000." });
      if (minLength !== null && maxLength !== null && minLength > maxLength) problems.push({ index, message: "Minimum length cannot be greater than maximum length." });
      if (min !== null && max !== null && min > max) problems.push({ index, message: "Minimum value cannot be greater than maximum value." });
    }

    if (CHOICE_TYPES.includes(field.type)) {
      const options = cleanOptions(field.options);
      if (options.length < 2) problems.push({ index, message: "Add at least two options." });
      if (options.length > 50) problems.push({ index, message: "Use 50 options or fewer." });
      if (options.some((option) => option.length > 100)) problems.push({ index, message: "Each option must be 100 characters or fewer." });
      if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        problems.push({ index, message: "Options must be different from each other." });
      }
    }
  });

  const hasEmail = fields.some((field) => field.type === "email" && field.required);
  const hasName = fields.some(
    (field) => field.required && (/^(name|full_?name)$/i.test(field.name) || /full name|your name/i.test(field.label))
  );
  if (!hasName) problems.push({ index: null, message: "The form needs a required name field, for example a field named full_name." });
  if (!hasEmail) problems.push({ index: null, message: "The form needs a required Email field (type: Email)." });
  return problems;
}

export default function RegistrationFormTab({ eventId, locked, onSaved }) {
  const { data, loading, error, reload } = useFetch(() => getFormFields(eventId), [eventId]);
  const [fields, setFields] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (data) {
      setFields(toEditable(data.fields));
      setDirty(false);
    }
  }, [data]);

  if (loading || (!fields && !error)) return <Skeleton className="h-96 rounded-2xl" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const change = (updater) => {
    setFields(updater);
    setDirty(true);
  };
  const updateField = (key, patch) => change((list) => list.map((field) => (field.key === key ? { ...field, ...patch } : field)));
  const removeField = (key) => change((list) => list.filter((field) => field.key !== key));
  const moveField = (index, direction) =>
    change((list) => {
      const next = [...list];
      const target = index + direction;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const addField = (type) =>
    change((list) => [
      ...list,
      {
        key: uid(),
        label: "",
        name: "",
        type,
        placeholder: "",
        required: false,
        options: CHOICE_TYPES.includes(type) ? ["Option 1", "Option 2"] : [],
        minLength: "",
        maxLength: "",
        min: "",
        max: "",
        nameLocked: false,
      },
    ]);

  const addStandardFields = () =>
    change(() => [
      { key: uid(), label: "Full Name", name: "full_name", type: "text", placeholder: "", required: true, options: [], minLength: "", maxLength: "", min: "", max: "", nameLocked: true },
      { key: uid(), label: "Email", name: "email", type: "email", placeholder: "", required: true, options: [], minLength: "", maxLength: "", min: "", max: "", nameLocked: true },
      { key: uid(), label: "Phone", name: "phone", type: "phone", placeholder: "", required: false, options: [], minLength: "", maxLength: "", min: "", max: "", nameLocked: true },
    ]);

  const changeLabel = (field, label) => {
    const patch = { label };
    if (!field.nameLocked) patch.name = toFieldName(label);
    updateField(field.key, patch);
  };

  const changeType = (field, type) => {
    const patch = { type };
    if (CHOICE_TYPES.includes(type)) {
      patch.options = cleanOptions(field.options).length >= 2 ? field.options : ["Option 1", "Option 2"];
    } else {
      patch.options = [];
    }
    // Rules only make sense for some types, so clear the ones that no longer apply.
    if (!["text", "textarea"].includes(type)) Object.assign(patch, { minLength: "", maxLength: "" });
    if (type !== "number") Object.assign(patch, { min: "", max: "" });
    updateField(field.key, patch);
  };

  const problems = validateFields(fields);

  const handleSave = async () => {
    setShowProblems(true);
    if (problems.length > 0) {
      toast.error("Please fix the highlighted problems first.");
      return;
    }

    // Only fields the backend accepts are sent (no keys, no _id).
    const payload = fields.map((field, index) => ({
      label: field.label.trim(),
      name: field.name,
      type: field.type,
      placeholder: field.placeholder.trim(),
      required: field.required,
      ...(CHOICE_TYPES.includes(field.type) ? { options: cleanOptions(field.options) } : {}),
      ...(["text", "textarea"].includes(field.type) ? { minLength: ruleValue(field.minLength), maxLength: ruleValue(field.maxLength) } : {}),
      ...(field.type === "number" ? { min: ruleValue(field.min), max: ruleValue(field.max) } : {}),
      order: index,
    }));

    setSaving(true);
    try {
      const result = await saveFormFields(eventId, payload);
      setFields(toEditable(result.fields));
      setDirty(false);
      setShowProblems(false);
      toast.success(result.message || "Registration form saved.");
      onSaved?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save the form."));
    } finally {
      setSaving(false);
    }
  };

  const previewFields = fields.map((field) => ({ ...field, minLength: ruleValue(field.minLength), maxLength: ruleValue(field.maxLength), min: ruleValue(field.min), max: ruleValue(field.max), options: cleanOptions(field.options), label: field.label || "Untitled field", name: field.name || field.key }));
  const globalProblems = problems.filter((problem) => problem.index === null);

  return (
    <div className="grid gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Attendees fill in this form to register. It must include a required name and a required email field.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setPreviewOpen(true)} disabled={fields.length === 0}>
            <Eye /> Preview
          </Button>
          <Button onClick={handleSave} disabled={saving || locked || !dirty}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} Save form
          </Button>
        </div>
      </div>

      {showProblems && globalProblems.length > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <ul className="grid gap-1">
            {globalProblems.map((problem) => (
              <li key={problem.message}>{problem.message}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset disabled={locked || saving} className="grid min-w-0 gap-4">
        {fields.length === 0 && (
          <div className="glass rounded-2xl px-6 py-10 text-center">
            <p className="font-medium">No fields yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Start with the basics, then add anything else you want to ask.</p>
            <Button className="mt-4" onClick={addStandardFields}>
              <Plus /> Start with name, email and phone
            </Button>
          </div>
        )}

        <SortableList items={fields} getId={(field) => field.key} onReorder={change} className="grid gap-4">
        {(field, index, dragHandle) => {
          const fieldProblems = problems.filter((problem) => problem.index === index);
          const isChoice = CHOICE_TYPES.includes(field.type);
          return (
            <Card key={field.key} className={showProblems && fieldProblems.length ? "ring-1 ring-destructive/60" : ""}>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  {dragHandle}
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold">{index + 1}</span>
                  <CardTitle className="truncate">{field.label || "Untitled field"}</CardTitle>
                  <Badge variant="secondary" className="hidden sm:inline-flex">
                    {FIELD_TYPES.find((type) => type.value === field.type)?.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => moveField(index, -1)} aria-label="Move field up">
                    <ArrowUp />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === fields.length - 1} onClick={() => moveField(index, 1)} aria-label="Move field down">
                    <ArrowDown />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => removeField(field.key)} aria-label="Delete field">
                    <Trash2 />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Label" required>
                    <Input value={field.label} placeholder="Full Name" onChange={(event) => changeLabel(field, event.target.value)} />
                  </FormField>
                  <FormField label="Field type">
                    <Select value={field.type} onValueChange={(value) => changeType(field, value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FIELD_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Field name" hint="Used to store the answer. Lowercase letters, numbers and underscores.">
                    <Input
                      value={field.name}
                      className="font-mono text-[13px]"
                      onChange={(event) => updateField(field.key, { name: event.target.value, nameLocked: true })}
                    />
                  </FormField>
                  {!isChoice && field.type !== "file" && (
                    <FormField label="Placeholder">
                      <Input value={field.placeholder} placeholder="Optional hint text" onChange={(event) => updateField(field.key, { placeholder: event.target.value })} />
                    </FormField>
                  )}
                </div>

                {isChoice && (
                  <FormField label="Options" hint="One option per line. At least two.">
                    <Textarea
                      rows={4}
                      value={field.options.join("\n")}
                      onChange={(event) => updateField(field.key, { options: event.target.value.split("\n") })}
                    />
                  </FormField>
                )}

                {["text", "textarea"].includes(field.type) && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Minimum length" hint="Optional. Characters.">
                      <Input type="number" min={0} value={field.minLength} onChange={(event) => updateField(field.key, { minLength: event.target.value })} aria-label="Minimum length" />
                    </FormField>
                    <FormField label="Maximum length" hint="Optional. Up to 5000.">
                      <Input type="number" min={1} max={5000} value={field.maxLength} onChange={(event) => updateField(field.key, { maxLength: event.target.value })} aria-label="Maximum length" />
                    </FormField>
                  </div>
                )}
                {field.type === "number" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Minimum value" hint="Optional.">
                      <Input type="number" value={field.min} onChange={(event) => updateField(field.key, { min: event.target.value })} aria-label="Minimum value" />
                    </FormField>
                    <FormField label="Maximum value" hint="Optional.">
                      <Input type="number" value={field.max} onChange={(event) => updateField(field.key, { max: event.target.value })} aria-label="Maximum value" />
                    </FormField>
                  </div>
                )}
                {field.type === "file" && <p className="text-sm text-muted-foreground">Attendees upload a JPG, PNG, WEBP or PDF (max 5 MB). This needs Cloudinary to be set up on the server.</p>}

                <label className="flex w-fit items-center gap-3 text-sm font-medium">
                  <Switch checked={field.required} onCheckedChange={(checked) => updateField(field.key, { required: checked })} />
                  Required
                </label>

                {showProblems && fieldProblems.length > 0 && (
                  <ul className="grid gap-1 text-xs font-medium text-destructive" role="alert">
                    {fieldProblems.map((problem) => (
                      <li key={problem.message}>{problem.message}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        }}
        </SortableList>

        {fields.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-fit" disabled={fields.length >= 30}>
                <Plus /> Add field
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {FIELD_TYPES.map((type) => (
                <DropdownMenuItem key={type.value} onClick={() => addField(type.value)}>
                  {type.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </fieldset>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Form preview</DialogTitle>
            <DialogDescription>This is how attendees will see the form. Nothing here is submitted.</DialogDescription>
          </DialogHeader>
          <PreviewForm fields={previewFields} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PreviewForm({ fields }) {
  const [answers, setAnswers] = useState(() => getEmptyAnswers(fields));
  return (
    <div className="grid gap-4">
      {fields.map((field) => (
        <DynamicField key={field.key || field.name} field={field} value={answers[field.name]} onChange={(value) => setAnswers((current) => ({ ...current, [field.name]: value }))} />
      ))}
    </div>
  );
}
