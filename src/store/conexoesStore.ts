"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Contato, MensagemEnviada, Topico } from "@/types/conexoes";

type NovoContato = Omit<Contato, "id" | "criadoEm" | "ultimoContato">;

interface ConexoesState {
  contatos: Contato[];
  mensagens: MensagemEnviada[];
  selecionadoId: string | null;

  adicionarContato: (c: NovoContato) => string;
  atualizarContato: (id: string, parcial: Partial<Contato>) => void;
  removerContato: (id: string) => void;
  selecionar: (id: string | null) => void;
  registrarEnvio: (contatoId: string, topico: Topico, texto: string) => void;
}

const novoId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const useConexoesStore = create<ConexoesState>()(
  persist(
    (set) => ({
      contatos: [],
      mensagens: [],
      selecionadoId: null,

      adicionarContato: (c) => {
        const id = novoId();
        set((s) => ({
          contatos: [...s.contatos, { ...c, id, criadoEm: new Date().toISOString(), ultimoContato: null }],
          selecionadoId: id,
        }));
        return id;
      },
      atualizarContato: (id, parcial) =>
        set((s) => ({ contatos: s.contatos.map((c) => (c.id === id ? { ...c, ...parcial } : c)) })),
      removerContato: (id) =>
        set((s) => ({
          contatos: s.contatos.filter((c) => c.id !== id),
          mensagens: s.mensagens.filter((m) => m.contatoId !== id),
          selecionadoId: s.selecionadoId === id ? null : s.selecionadoId,
        })),
      selecionar: (id) => set({ selecionadoId: id }),
      registrarEnvio: (contatoId, topico, texto) => {
        const agora = new Date().toISOString();
        set((s) => ({
          mensagens: [{ id: novoId(), contatoId, topico, texto, enviadaEm: agora }, ...s.mensagens],
          contatos: s.contatos.map((c) => (c.id === contatoId ? { ...c, ultimoContato: agora } : c)),
        }));
      },
    }),
    { name: "iazzas-conexoes" }
  )
);
