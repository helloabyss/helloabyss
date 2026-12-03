"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorBox, Field, inputCls, PageHeader } from "@/components/ui";
import { api, useAction } from "@/lib/api";

export default function NewContract() {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const [f, setF] = useState({ title: "", kpi_name: "", kpi_unit: "", kpi_direction: "decrease", baseline: "", target: "", deadline: "", audience: "", audience_size: "", business_context: "", behaviors: "", constraints: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const c = await api("/contracts", { body: {
        title: f.title, kpi_name: f.kpi_name, kpi_unit: f.kpi_unit, kpi_direction: f.kpi_direction,
        baseline: Number(f.baseline), target: Number(f.target), deadline: f.deadline, audience: f.audience,
        audience_size: f.audience_size ? Number(f.audience_size) : undefined, business_context: f.business_context,
        behaviors: lines(f.behaviors).map((description) => ({ description })), constraints: lines(f.constraints),
      } });
      router.push(`/contracts/${c.id}`);
    });
  };

  return (
    <>
      <PageHeader title="New outcome contract" subtitle="Start from the business problem, not the course." crumbs={[{ href: "/contracts", label: "Contracts" }]} />
      <form onSubmit={submit}>
        <Card>
          <div className="grid gap-x-6 md:grid-cols-2">
            <Field id="title" label="Contract title"><input id="title" required className={inputCls} value={f.title} onChange={set("title")} /></Field>
            <Field id="audience" label="Audience" hint="Who has to perform differently?"><input id="audience" required className={inputCls} value={f.audience} onChange={set("audience")} /></Field>
            <Field id="kpi_name" label="Business KPI" hint="e.g. Preventable incidents per million miles"><input id="kpi_name" required className={inputCls} value={f.kpi_name} onChange={set("kpi_name")} /></Field>
            <Field id="kpi_unit" label="Unit"><input id="kpi_unit" required className={inputCls} value={f.kpi_unit} onChange={set("kpi_unit")} /></Field>
            <Field id="kpi_direction" label="Better is"><select id="kpi_direction" className={inputCls} value={f.kpi_direction} onChange={set("kpi_direction")}><option value="decrease">Lower</option><option value="increase">Higher</option></select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="baseline" label="Baseline"><input id="baseline" required type="number" step="any" className={inputCls} value={f.baseline} onChange={set("baseline")} /></Field>
              <Field id="target" label="Target"><input id="target" required type="number" step="any" className={inputCls} value={f.target} onChange={set("target")} /></Field>
            </div>
            <Field id="deadline" label="Deadline"><input id="deadline" required type="date" className={inputCls} value={f.deadline} onChange={set("deadline")} /></Field>
            <Field id="audience_size" label="Audience size (optional)"><input id="audience_size" type="number" className={inputCls} value={f.audience_size} onChange={set("audience_size")} /></Field>
          </div>
          <Field id="behaviors" label="Target behaviours (one per line)" hint="What would people DO differently if the KPI moved?"><textarea id="behaviors" required rows={4} className={inputCls} value={f.behaviors} onChange={set("behaviors")} /></Field>
          <Field id="business_context" label="Business context"><textarea id="business_context" rows={3} className={inputCls} value={f.business_context} onChange={set("business_context")} /></Field>
          <Field id="constraints" label="Constraints (one per line)" hint="e.g. Max 15 minutes per week; must work on a phone"><textarea id="constraints" rows={2} className={inputCls} value={f.constraints} onChange={set("constraints")} /></Field>
          <ErrorBox error={error} />
          <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create draft contract"}</Button>
        </Card>
      </form>
    </>
  );
}
