"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, MessageCircle, Pencil, Trash2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { IconGenerate, IconLoader } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { TOPICOS, bomMomentoParaEnviar, horaLocal, linkWhatsApp } from "@/lib/conexoes";
import { useConexoesStore } from "@/store/conexoesStore";
import type { Contato, Topico } from "@/types/conexoes";

interface Props {
  contato: Contato;
  onEditar: () => void;
}

export function MensagemComposer({ contato, onEditar }: Props) {
  const mensagens = useConexoesStore((s) => s.mensagens);
  const registrarEnvio = useConexoesStore((s) => s.registrarEnvio);
  const removerContato = useConexoesStore((s) => s.removerContato);

  const [topico, setTopico] = useState<Topico>("insight_ia");
  const [contexto, setContexto] = useState("");
  const [texto, setTexto] = useState("");
  const [gerando, setGerando] = useState(false);

  const historico = mensagens.filter((m) => m.contatoId === contato.id);
  const local = horaLocal(contato.fuso);
  const bomMomento = bomMomentoParaEnviar(contato.fuso);

  const gerar = async () => {
    setGerando(true);
    try {
      const res = await fetch("/api/mensagens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contato: {
            nome: contato.nome,
            marca: contato.marca,
            cargo: contato.cargo,
            cidade: contato.cidade,
            interesses: contato.interesses,
            notas: contato.notas,
          },
          topico,
          contexto,
          historico: historico.map((m) => m.texto),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro ?? "Falha ao gerar");
      setTexto(data.texto);
      if (data.origem === "modelo") {
        toast.info("Rascunho de modelo pronto — configure a chave da Anthropic para mensagens personalizadas por IA");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao gerar mensagem");
    } finally {
      setGerando(false);
    }
  };

  const copiar = async () => {
    await navigator.clipboard.writeText(texto);
    toast.success("Mensagem copiada");
  };

  const enviar = () => {
    window.open(linkWhatsApp(contato.whatsapp, texto), "_blank", "noopener");
    registrarEnvio(contato.id, topico, texto);
    toast.success(`Registrado: mensagem para ${contato.nome.split(" ")[0]}`);
    setTexto("");
    setContexto("");
  };

  const remover = () => {
    if (confirm(`Remover ${contato.nome} e o histórico de mensagens?`)) removerContato(contato.id);
  };

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{contato.nome}</h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {[contato.cargo, contato.marca, contato.cidade].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon-sm" onClick={onEditar} aria-label="Editar contato">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={remover} aria-label="Remover contato">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      <div
        className={cn(
          "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
          bomMomento
            ? "border-[hsl(var(--feedback-positive))]/30 text-[hsl(var(--feedback-positive))]"
            : "border-[hsl(var(--feedback-warning-border))] bg-[hsl(var(--feedback-warning-bg))] text-[hsl(var(--feedback-warning))]"
        )}
      >
        <Clock className="h-3.5 w-3.5 flex-shrink-0" />
        <span>
          Agora são <strong>{local.texto}</strong> ({local.diaSemana}) para {contato.nome.split(" ")[0]}.{" "}
          {bomMomento ? "Bom momento para enviar." : "Fora do horário comercial — prepare agora e envie depois."}
        </span>
      </div>

      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Tópico</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {TOPICOS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTopico(t.id)}
              className={cn(
                "text-left rounded-md border px-3 py-2 transition-colors",
                topico === t.id
                  ? "border-[hsl(var(--accent-primary))] bg-white"
                  : "border-[hsl(var(--border))] bg-white/60 hover:bg-white"
              )}
            >
              <span className="block text-xs font-medium">{t.label}</span>
              <span className="block text-[11px] leading-snug text-[hsl(var(--muted-foreground))] mt-0.5">{t.descricao}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Contexto (opcional)</h3>
        <Textarea
          value={contexto}
          onChange={(e) => setContexto(e.target.value)}
          rows={2}
          placeholder="Ex.: estarei em Milão de 18 a 24/02; viu o desfile de ontem; quero apresentar a Ana, que faz modelagem 3D..."
        />
        <Button variant="generate" size="default" onClick={gerar} disabled={gerando}>
          {gerando ? <IconLoader className="h-4 w-4 animate-spin" /> : <IconGenerate className="h-4 w-4" />}
          {texto ? "Gerar outra versão" : "Gerar mensagem"}
        </Button>
      </section>

      {texto && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Rascunho — revise antes de enviar</h3>
          <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} className="bg-white text-sm leading-relaxed" />
          <div className="flex gap-2">
            <Button size="default" onClick={copiar}>
              <Copy className="h-4 w-4" /> Copiar
            </Button>
            <Button size="default" variant="default" onClick={enviar}>
              <MessageCircle className="h-4 w-4" /> Abrir no WhatsApp
            </Button>
          </div>
          {!contato.whatsapp && (
            <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
              Sem número cadastrado: o WhatsApp vai pedir para você escolher o contato.
            </p>
          )}
        </section>
      )}

      {historico.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]">Histórico</h3>
          <ul className="space-y-2">
            {historico.map((m) => (
              <li key={m.id} className="rounded-md border border-[hsl(var(--border))] bg-white px-3 py-2">
                <div className="flex justify-between text-[11px] text-[hsl(var(--muted-foreground))] mb-1">
                  <span>{TOPICOS.find((t) => t.id === m.topico)?.label}</span>
                  <span>{new Date(m.enviadaEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}</span>
                </div>
                <p className="text-xs whitespace-pre-wrap">{m.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
