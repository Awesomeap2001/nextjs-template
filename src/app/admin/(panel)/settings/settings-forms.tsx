"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyRoundIcon,
  LockIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";

import {
  adminClearSecretSetting,
  adminUpdateSettings,
} from "@/actions/settings";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatTimeAgo } from "@/lib/date";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AdminSettingRow } from "@/services/settings";
import {
  SETTING_CATEGORIES,
  SETTING_KEYS,
  SETTINGS,
  settingsCategoryFormSchema,
  type SettingCategoryId,
  type SettingKey,
} from "@/validations/settings";

type FormValues = Record<string, string | number | boolean>;

const CATEGORY_ICONS: Record<
  SettingCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  general: SlidersHorizontalIcon,
  security: ShieldCheckIcon,
  integrations: KeyRoundIcon,
};

interface SettingsFormsProps {
  rows: AdminSettingRow[];
  canManage: boolean;
  canManageSecrets: boolean;
}

export function SettingsForms({
  rows,
  canManage,
  canManageSecrets,
}: SettingsFormsProps) {
  const rowByKey = new Map(rows.map((r) => [r.key, r]));

  return (
    <div className="space-y-10">
      {SETTING_CATEGORIES.map((category) => {
        const keys = SETTING_KEYS.filter(
          (key) => SETTINGS[key].category === category.id,
        );
        if (!keys.length) return null;

        const Icon = CATEGORY_ICONS[category.id];
        return (
          <section
            key={category.id}
            id={category.id}
            className="grid gap-4 lg:grid-cols-[220px_1fr] lg:gap-10"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-lg border">
                  <Icon className="size-4" />
                </span>
                <h2 className="text-sm font-semibold">{category.label}</h2>
              </div>
              <p className="text-muted-foreground text-sm lg:pl-[42px]">
                {category.description}
              </p>
            </div>
            <CategoryCard
              categoryId={category.id}
              keys={keys}
              rowByKey={rowByKey}
              canManage={canManage}
              canManageSecrets={canManageSecrets}
            />
          </section>
        );
      })}
    </div>
  );
}

function defaultValuesFor(
  keys: SettingKey[],
  rowByKey: Map<SettingKey, AdminSettingRow>,
): FormValues {
  return Object.fromEntries(
    keys.map((key): [string, string | number | boolean] => {
      const def = SETTINGS[key];
      if (def.secret) return [key, ""];
      const value = rowByKey.get(key)?.value ?? def.default;
      if (typeof value === "boolean" || typeof value === "number") {
        return [key, value];
      }
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}

function lastUpdatedFor(
  keys: SettingKey[],
  rowByKey: Map<SettingKey, AdminSettingRow>,
): Date | null {
  const dates = keys
    .map((key) => rowByKey.get(key)?.updatedAt)
    .filter((d): d is Date => d != null);
  if (!dates.length) return null;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

function CategoryCard({
  categoryId,
  keys,
  rowByKey,
  canManage,
  canManageSecrets,
}: {
  categoryId: SettingCategoryId;
  keys: SettingKey[];
  rowByKey: Map<SettingKey, AdminSettingRow>;
  canManage: boolean;
  canManageSecrets: boolean;
}) {
  const router = useRouter();
  const lastUpdated = lastUpdatedFor(keys, rowByKey);

  const form = useForm<FormValues>({
    resolver: zodResolver(
      settingsCategoryFormSchema(categoryId),
    ) as Resolver<FormValues>,
    defaultValues: defaultValuesFor(keys, rowByKey),
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const state = await adminUpdateSettings(values);
    if (state.error) {
      toast.error(state.error);
      return;
    }
    toast.success(state.success ?? "Settings saved");
    // Keep entered values, but never leave a submitted secret in the input.
    form.reset(
      Object.fromEntries(
        keys.map((key) => [key, SETTINGS[key].secret ? "" : values[key]]),
      ),
    );
    router.refresh();
  });

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate>
        <CardContent>
          {/* Disables every control inside, Radix triggers included (they're buttons). */}
          <fieldset disabled={!canManage} className="contents">
            <FieldGroup>
              {keys.map((key, i) => (
                <React.Fragment key={key}>
                  {i > 0 && <FieldSeparator />}
                  <SettingField
                    settingKey={key}
                    form={form}
                    error={errors[key]}
                    isSet={rowByKey.get(key)?.isSet ?? false}
                    canManageSecrets={canManageSecrets}
                  />
                </React.Fragment>
              ))}
            </FieldGroup>
          </fieldset>
        </CardContent>
        <CardFooter className="mt-(--card-spacing) justify-between gap-4">
          <p
            className="text-muted-foreground truncate text-xs"
            suppressHydrationWarning
          >
            {isDirty ? (
              <span className="text-foreground inline-flex items-center gap-1.5 font-medium">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Unsaved changes
              </span>
            ) : lastUpdated ? (
              `Last updated ${formatTimeAgo(lastUpdated)}`
            ) : (
              "Using defaults"
            )}
          </p>
          {canManage && (
            <div className="flex shrink-0 items-center gap-2">
              {isDirty && !isSubmitting && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => form.reset()}
                >
                  Reset
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={!isDirty || isSubmitting}
              >
                {isSubmitting && <Spinner className="size-4" />}
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}

function SettingField({
  settingKey,
  form,
  error,
  isSet,
  canManageSecrets,
}: {
  settingKey: SettingKey;
  form: ReturnType<typeof useForm<FormValues>>;
  error?: { message?: string };
  isSet: boolean;
  canManageSecrets: boolean;
}) {
  const def = SETTINGS[settingKey];
  const id = `setting-${settingKey}`;

  if (def.input === "switch") {
    return (
      <Field orientation="horizontal" data-invalid={!!error}>
        <FieldContent>
          <FieldLabel htmlFor={id}>{def.label}</FieldLabel>
          <FieldDescription>{def.description}</FieldDescription>
        </FieldContent>
        <Controller
          control={form.control}
          name={settingKey}
          render={({ field }) => (
            <Switch
              id={id}
              checked={field.value === true}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Field>
    );
  }

  if (def.input === "password") {
    return (
      <Field data-invalid={!!error}>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={id}>{def.label}</FieldLabel>
          <div className="flex items-center gap-1.5">
            <Badge variant={isSet ? "secondary" : "outline"}>
              <span
                className={
                  isSet
                    ? "size-1.5 rounded-full bg-emerald-500"
                    : "bg-muted-foreground/40 size-1.5 rounded-full"
                }
              />
              {isSet ? "Configured" : "Not set"}
            </Badge>
            {isSet && canManageSecrets && (
              <RemoveSecretButton settingKey={settingKey} label={def.label} />
            )}
          </div>
        </div>
        <PasswordInput
          id={id}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!!error}
          disabled={!canManageSecrets}
          placeholder={
            isSet ? "•••••••• — leave blank to keep current" : "Enter key"
          }
          {...form.register(settingKey)}
        />
        <FieldDescription>
          {canManageSecrets ? (
            def.description
          ) : (
            <span className="inline-flex items-center gap-1">
              <LockIcon className="size-3" />
              Only a superadmin can change this value.
            </span>
          )}
        </FieldDescription>
        <FieldError errors={[error]} />
      </Field>
    );
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{def.label}</FieldLabel>
      {def.input === "textarea" ? (
        <Textarea
          id={id}
          rows={3}
          aria-invalid={!!error}
          {...form.register(settingKey)}
        />
      ) : def.input === "number" ? (
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          aria-invalid={!!error}
          // Block the sign/exponent keys — "-", "+", "e" would let a negative or 1e3 through.
          onKeyDown={(event) => {
            if (["-", "+", "e", "E"].includes(event.key))
              event.preventDefault();
          }}
          {...form.register(settingKey, { valueAsNumber: true })}
        />
      ) : (
        <Input
          id={id}
          spellCheck={false}
          aria-invalid={!!error}
          {...form.register(settingKey)}
        />
      )}
      <FieldDescription>{def.description}</FieldDescription>
      <FieldError errors={[error]} />
    </Field>
  );
}

function RemoveSecretButton({
  settingKey,
  label,
}: {
  settingKey: SettingKey;
  label: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const remove = () =>
    startTransition(async () => {
      const state = await adminClearSecretSetting(settingKey);
      if (state.error) {
        toast.error(state.error);
        return;
      }
      toast.success(state.success ?? "Removed");
      router.refresh();
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive h-6 px-2 text-xs"
          disabled={pending}
        >
          {pending ? "Removing…" : "Remove"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            The stored value is deleted immediately and any feature using it
            stops working until a new key is saved. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove}>
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
