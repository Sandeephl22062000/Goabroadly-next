"use client";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/input";

export function AuditFilters({ types, users, type, user }: { types: string[]; users: { id: string; name: string }[]; type?: string; user?: string }) {
  const router = useRouter();
  const go = (next: { type?: string; user?: string }) => {
    const p = new URLSearchParams(Object.entries({ type, user, ...next }).filter((e): e is [string, string] => !!e[1]));
    router.push(`/audit?${p.toString()}`);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Select aria-label="What" className="w-auto" value={type ?? ""} onChange={e => go({ type: e.target.value || undefined })}>
        <option value="">Everything</option>{types.map(t => <option key={t} value={t}>{t}</option>)}
      </Select>
      <Select aria-label="Who" className="w-auto" value={user ?? ""} onChange={e => go({ user: e.target.value || undefined })}>
        <option value="">Everyone</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </Select>
    </div>
  );
}
