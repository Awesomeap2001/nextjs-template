"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
  adminLogin,
  bootstrapAdmin,
  type AdminActionState,
} from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SubmitButton({ bootstrap }: { bootstrap: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending
        ? "Please wait…"
        : bootstrap
          ? "Create admin & continue"
          : "Sign in"}
    </Button>
  );
}

export function AdminLoginForm({ bootstrap }: { bootstrap: boolean }) {
  const [state, formAction] = useActionState<AdminActionState, FormData>(
    bootstrap ? bootstrapAdmin : adminLogin,
    {},
  );

  return (
    <form
      action={formAction}
      className="bg-card grid gap-4 rounded-xl border p-6"
    >
      {bootstrap ? (
        <div className="grid gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" autoComplete="name" required />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={bootstrap ? "new-password" : "current-password"}
          required
        />
      </div>
      {state.error ? (
        <p className="text-destructive text-sm">{state.error}</p>
      ) : null}
      <SubmitButton bootstrap={bootstrap} />
    </form>
  );
}
