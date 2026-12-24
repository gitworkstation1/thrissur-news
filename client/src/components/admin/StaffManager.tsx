"use client";
import { useEffect, useState } from "react";
import { Camera, Plus, Trash2, Users } from "lucide-react";
import { createStaffMember, deleteStaffMember, fetchStaff, uploadImage } from "@/lib/api";
import Select from "./Select";
import { field, label } from "./field";
import { Button, Empty, IconButton, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

export default function StaffManager() {
  const { toast, ask } = useAdmin();
  const [staff, setStaff] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Reporter");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const load = () => {
    setFailed(false);
    return fetchStaff().then(setStaff).catch(() => setFailed(true));
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!photo) return setPreview("");
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const close = () => { setAdding(false); setName(""); setRole("Reporter"); setPhoto(null); };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const avatarUrl = photo ? await uploadImage(photo, `staff-${name.trim().replace(/\s+/g, "-")}`) : "";
      await createStaffMember({ name: name.trim(), role, avatarUrl });
      await load();
      toast(`${name.trim()} added`);
      close();
    } catch (err: any) {
      toast(err.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };
  const remove = async (member: any) => {
    if (!(await ask({ title: `Remove ${member.name}?`, note: "Their name stays on stories already published, but you can't pick them for new ones.", yes: "Remove", no: "Keep" }))) return;
    try {
      await deleteStaffMember(member._id);
      setStaff((list) => list!.filter((s) => s._id !== member._id));
      toast(`${member.name} removed`);
    } catch (err: any) {
      toast(err.message, { bad: true });
    }
  };

  return (
    <>
      <PageHeader title="Staff Directory" note="The reporters and photographers you can credit on a story.">
        {!adding && <Button kind="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)} className="w-full sm:w-auto">Add Team Member</Button>}
      </PageHeader>

      {adding && (
        <form onSubmit={add} className={`view-in mb-8 p-4 sm:p-6 ${card}`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <label className="group flex cursor-pointer items-center gap-4 sm:block">
              <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-fill text-fg2 transition-colors group-hover:bg-fill-strong group-has-[:focus-visible]:ring-4 group-has-[:focus-visible]:ring-brand/40">
                {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <Camera className="h-6 w-6" />}
              </span>
              <span className="text-sm font-semibold text-fg sm:sr-only">{photo ? "Change photo" : "Add a photo (optional)"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            </label>
            <div className="flex-1">
              <label htmlFor="staff-name" className={label}>Name</label>
              <input id="staff-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Full name" />
            </div>
            <div className="sm:w-52">
              <span className={label}>Role</span>
              <Select label="Role" value={role} onChange={setRole} options={[{ value: "Reporter", label: "Reporter" }, { value: "Photographer", label: "Photographer" }]} />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" kind="primary" busy={busy}>Save Profile</Button>
          </div>
        </form>
      )}

      {failed ? <LoadError what="Your team" onRetry={load} /> : !staff ? <Loading rows={4} label="Loading the team" /> : !staff.length ? (
        <Empty icon={<Users className="h-6 w-6" />} title="No one here yet" note="Add your reporters and photographers so you can credit them.">
          {!adding && <Button kind="dark" onClick={() => setAdding(true)}>Add Team Member</Button>}
        </Empty>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          {["Reporter", "Photographer"].map((kind) => {
            const people = staff.filter((s) => s.role === kind);
            return (
              <section key={kind}>
                <h2 className="mb-3 flex items-baseline gap-2 text-lg font-bold text-fg">{kind}s <span className="text-sm font-medium tabular-nums text-fg2">{people.length}</span></h2>
                <ul className={`divide-y divide-line ${card}`}>
                  {people.map((member, i) => (
                    <li key={member._id} style={{ "--i": Math.min(i, 8) } as React.CSSProperties} className="card-in flex items-center gap-3 py-2 pl-4 pr-2">
                      <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-fill-strong font-semibold text-fg">
                        {member.avatarUrl ? <img src={member.avatarUrl} alt="" className="h-full w-full object-cover" /> : member.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-fg">{member.name}</span>
                      <IconButton danger label={`Remove ${member.name}`} onClick={() => remove(member)}><Trash2 className="h-[18px] w-[18px]" /></IconButton>
                    </li>
                  ))}
                  {!people.length && <li className="p-4 text-[15px] text-fg2">No {kind.toLowerCase()}s yet</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
