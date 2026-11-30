"use client";
import { useEffect, useMemo, useState } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconPlus } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { diasAteProximoToque, horaLocal } from "@/lib/conexoes";
import { useConexoesStore } from "@/store/conexoesStore";
import { ContatoDialog } from "./ContatoDialog";
import { MensagemComposer } from "./MensagemComposer";
import type { Contato } from "@/types/conexoes";

export function ConexoesScreen() {
  const contatos = useConexoesStore((s) => s.contatos);
  const selecionadoId = useConexoesStore((s) => s.selecionadoId);
  const selecionar = useConexoesStore((s) => s.selecionar);
  const adicionarContato = useConexoesStore((s) => s.adicionarContato);
  const atualizarContato = useConexoesStore((s) => s.atualizarContato);

  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<Contato | null>(null);
  // O store persiste em localStorage; só renderiza depois de montar para evitar divergência de hidratação
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const ordenados = useMemo(
    () => [...contatos].sort((a, b) => diasAteProximoToque(a) - diasAteProximoToque(b)),
    [contatos]
  );
  const selecionado = contatos.find((c) => c.id === selecionadoId) ?? null;
  const pendentes = contatos.filter((c) => diasAteProximoToque(c) <= 0).length;

  const abrirNovo = () => {
    setEditando(null);
    setDialogAberto(true);
  };

  if (!montado) return null;

  return (
    <div className="h-full flex overflow-hidden">
      <aside className="w-72 flex-shrink-0 border-r border-[hsl(var(--border))] bg-white flex flex-col">
        <div className="p-4 border-b border-[hsl(var(--border))] flex items-center justify-between">
          <div>
            <h1 className="text-sm font-semibold">Conexões</h1>
            <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
              {contatos.length} contatos · {pendentes} para contatar
            </p>
          </div>
          <Button size="icon-sm" onClick={abrirNovo} aria-label="Novo contato">
            <IconPlus className="h-3.5 w-3.5" />
          </Button>
        </div>

        <ul className="flex-1 overflow-y-auto">
          {ordenados.map((c) => {
            const dias = diasAteProximoToque(c);
            return (
              <li key={c.id}>
                <button
                  onClick={() => selecionar(c.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-b border-[hsl(var(--border))] transition-colors",
                    c.id === selecionadoId ? "bg-[hsl(var(--background))]" : "hover:bg-[hsl(var(--background))]/60"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">{c.nome}</span>
                    <span className="text-[11px] text-[hsl(var(--muted-foreground))] flex-shrink-0">{horaLocal(c.fuso).texto}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-xs text-[hsl(var(--muted-foreground))] truncate">{c.marca || c.cargo || "—"}</span>
                    <StatusToque dias={dias} nunca={!c.ultimoContato} />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        {selecionado ? (
          <MensagemComposer
            key={selecionado.id}
            contato={selecionado}
            onEditar={() => {
              setEditando(selecionado);
              setDialogAberto(true);
            }}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <div className="h-12 w-12 rounded-xl border border-[hsl(var(--border))] bg-white flex items-center justify-center">
              <Users className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {contatos.length ? "Escolha um contato" : "Comece pela sua rede de moda"}
              </p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 max-w-xs">
                Cadastre marcas e estilistas, escolha um tópico e a IA escreve a mensagem. Você revisa e envia pelo WhatsApp.
              </p>
            </div>
            {!contatos.length && (
              <Button variant="generate" size="default" onClick={abrirNovo}>
                <IconPlus className="h-4 w-4" /> Adicionar contato
              </Button>
            )}
          </div>
        )}
      </main>

      <ContatoDialog
        open={dialogAberto}
        onOpenChange={setDialogAberto}
        inicial={editando}
        onSalvar={(campos) => (editando ? atualizarContato(editando.id, campos) : adicionarContato(campos))}
      />
    </div>
  );
}

function StatusToque({ dias, nunca }: { dias: number; nunca: boolean }) {
  if (nunca) return <Badge className="text-[hsl(var(--accent-primary))]">primeiro contato</Badge>;
  if (dias <= 0) return <Badge className="text-[hsl(var(--feedback-warning))]">contatar hoje</Badge>;
  return <Badge className="text-[hsl(var(--muted-foreground))]">em {dias}d</Badge>;
}

function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn("text-[10px] font-medium flex-shrink-0", className)}>{children}</span>;
}
