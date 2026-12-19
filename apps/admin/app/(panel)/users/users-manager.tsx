"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { Field } from "@/components/form/field";
import { useActionRunner } from "@/components/form/use-action-form";
import type { ActionResult } from "@/lib/action-types";
import { formatDateTime } from "@/lib/utils";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { createUser, deleteUser, resetPassword, updateUser } from "./actions";

type Role = "SUPER_ADMIN" | "EDITOR";
type User = { id: string; name: string; email: string; role: Role; isActive: boolean; mustChangePassword: boolean; lastLoginAt: string | null; createdAt: string };
type Mode = { kind: "create" } | { kind: "edit"; user: User } | { kind: "reset"; user: User } | null;

export function UsersManager({ users, meId }: { users: User[]; meId: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const { run } = useActionRunner();
  return (
    <div className="grid gap-3">
      <div><Button variant="brand" onClick={() => setMode({ kind: "create" })}><Plus />Add user</Button></div>
      <div className="rounded-2xl border bg-card shadow-lift">
        <Table>
          <THead><tr><Th>Name</Th><Th>Role</Th><Th>Status</Th><Th>Last sign-in</Th><Th /></tr></THead>
          <TBody>
            {users.map(u => (
              <Tr key={u.id}>
                <Td><span className="font-medium">{u.name}</span>{u.id === meId && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}<span className="block text-xs text-muted-foreground">{u.email}</span></Td>
                <Td>{u.role === "SUPER_ADMIN" ? "Super admin" : "Editor"}</Td>
                <Td>{!u.isActive ? <Badge variant="outline">Deactivated</Badge> : u.mustChangePassword ? <Badge variant="warning">Must set password</Badge> : <Badge variant="success">Active</Badge>}</Td>
                <Td className="text-muted-foreground">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Never"}</Td>
                <Td className="text-right">
                  <Button size="sm" variant="ghost" onClick={() => setMode({ kind: "edit", user: u })}><Pencil />Edit</Button>
                  {u.id !== meId && <>
                    <Button size="sm" variant="ghost" onClick={() => setMode({ kind: "reset", user: u })}><KeyRound />Reset password</Button>
                    <ConfirmButton variant="ghost" ariaLabel={`Delete ${u.name}`} title={`Delete ${u.name}?`} description="They can no longer sign in. Their posts and past activity stay, without their name. To keep the account for later, deactivate it instead."
                      onConfirm={async () => { if (await run(() => deleteUser({ id: u.id }))) router.refresh(); }} />
                  </>}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>
      {mode && <UserDialog mode={mode} meId={meId} onClose={() => setMode(null)} />}
    </div>
  );
}

function UserDialog({ mode, meId, onClose }: { mode: NonNullable<Mode>; meId: string; onClose: () => void }) {
  const router = useRouter();
  const u = mode.kind === "create" ? null : mode.user;
  const [name, setName] = useState(u?.name ?? ""), [email, setEmail] = useState(u?.email ?? "");
  const [role, setRole] = useState<Role>(u?.role ?? "EDITOR"), [active, setActive] = useState(u?.isActive ?? true);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, run } = useActionRunner();
  const submit = async () => {
    setErrors({});
    const call = (): Promise<ActionResult> =>
      mode.kind === "create" ? createUser({ name, email, role, password })
        : mode.kind === "edit" ? updateUser({ id: mode.user.id, name, role, isActive: active })
          : resetPassword({ id: mode.user.id, password });
    const r = await run(async () => { const res = await call(); if (!res.ok && res.fieldErrors) setErrors(res.fieldErrors); return res; });
    if (r) { onClose(); router.refresh(); }
  };
  const self = u?.id === meId;
  const title = mode.kind === "create" ? "Add user" : mode.kind === "edit" ? `Edit ${u?.name}` : `Reset ${u?.name}'s password`;
  return (
    <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {mode.kind === "reset" ? "They are signed out everywhere and must choose their own password when they next sign in. Share the temporary password with them privately."
              : mode.kind === "create" ? "Share the temporary password privately; they must choose their own when they first sign in." : "Changing the role or deactivating signs them out everywhere."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {mode.kind !== "reset" && <>
            <Field label="Name" htmlFor="u-name" error={errors.name}><Input id="u-name" value={name} onChange={e => setName(e.target.value)} /></Field>
            {mode.kind === "create" && <Field label="Email" htmlFor="u-email" error={errors.email}><Input id="u-email" type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>}
            <Field label="Role" htmlFor="u-role" hint={self ? "You can't change your own role." : undefined}>
              <Select id="u-role" value={role} disabled={self} onChange={e => setRole(e.target.value as Role)}><option value="EDITOR">Editor</option><option value="SUPER_ADMIN">Super admin</option></Select>
            </Field>
            {mode.kind === "edit" && <label className="flex items-center gap-2 text-sm"><Switch checked={active} disabled={self} onCheckedChange={setActive} />{active ? "Can sign in" : "Deactivated"}</label>}
          </>}
          {mode.kind !== "edit" && (
            <Field label="Temporary password" htmlFor="u-pass" error={errors.password} hint="At least 12 characters, mixing letters with numbers or symbols.">
              <Input id="u-pass" type="text" autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} />
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="brand" disabled={pending} onClick={submit}>{mode.kind === "create" ? "Add user" : mode.kind === "edit" ? "Save" : "Reset password"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
