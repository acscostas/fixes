"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FREQUENCIAS, FUSOS } from "@/lib/conexoes";
import type { Contato, Frequencia } from "@/types/conexoes";

type Campos = Omit<Contato, "id" | "criadoEm" | "ultimoContato">;

const VAZIO: Campos = {
  nome: "",
  marca: "",
  cargo: "",
  cidade: "Milão",
  fuso: "Europe/Rome",
  whatsapp: "",
  interesses: "",
  notas: "",
  frequencia: "quinzenal",
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  inicial?: Contato | null;
  onSalvar: (c: Campos) => void;
}

const selectClass =
  "flex h-8 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export function ContatoDialog({ open, onOpenChange, inicial, onSalvar }: Props) {
  const [campos, setCampos] = useState<Campos>(inicial ?? VAZIO);
  const [ultimoInicial, setUltimoInicial] = useState(inicial);

  // Reinicia o formulário quando o diálogo abre para outro contato
  if (inicial !== ultimoInicial) {
    setUltimoInicial(inicial);
    setCampos(inicial ?? VAZIO);
  }

  const set = <K extends keyof Campos>(k: K, v: Campos[K]) => setCampos((c) => ({ ...c, [k]: v }));

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campos.nome.trim()) return;
    onSalvar({ ...campos, nome: campos.nome.trim() });
    onOpenChange(false);
    if (!inicial) setCampos(VAZIO);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle>{inicial ? "Editar contato" : "Novo contato"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={salvar} className="grid grid-cols-2 gap-3">
          <Campo label="Nome *">
            <Input value={campos.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Giulia Rossi" required autoFocus />
          </Campo>
          <Campo label="Marca">
            <Input value={campos.marca} onChange={(e) => set("marca", e.target.value)} placeholder="Maison X" />
          </Campo>
          <Campo label="Cargo">
            <Input value={campos.cargo} onChange={(e) => set("cargo", e.target.value)} placeholder="Diretora criativa" />
          </Campo>
          <Campo label="WhatsApp (com DDI)">
            <Input value={campos.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+39 333 123 4567" inputMode="tel" />
          </Campo>
          <Campo label="Cidade">
            <Input value={campos.cidade} onChange={(e) => set("cidade", e.target.value)} />
          </Campo>
          <Campo label="Fuso horário">
            <select className={selectClass} value={campos.fuso} onChange={(e) => set("fuso", e.target.value)}>
              {FUSOS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Frequência de contato">
            <select className={selectClass} value={campos.frequencia} onChange={(e) => set("frequencia", e.target.value as Frequencia)}>
              {FREQUENCIAS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </Campo>
          <div />
          <Campo label="Interesses" full>
            <Input value={campos.interesses} onChange={(e) => set("interesses", e.target.value)} placeholder="sustentabilidade, alfaiataria, campanhas digitais" />
          </Campo>
          <Campo label="Notas sobre a relação" full>
            <Textarea
              value={campos.notas}
              onChange={(e) => set("notas", e.target.value)}
              placeholder="Conhecemos no Pitti Uomo; ela quer testar IA para variações de cor..."
              rows={3}
            />
          </Campo>

          <DialogFooter className="col-span-2 mt-1">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" variant="generate">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Campo({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={full ? "col-span-2 space-y-1" : "space-y-1"}>
      <Label className="text-xs text-[hsl(var(--muted-foreground))]">{label}</Label>
      {children}
    </div>
  );
}
