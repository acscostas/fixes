export type Frequencia = "semanal" | "quinzenal" | "mensal" | "trimestral";

export type Topico =
  | "insight_ia"
  | "visual_personalizado"
  | "convite_encontro"
  | "conexao"
  | "parabens"
  | "follow_up";

export interface Contato {
  id: string;
  nome: string;
  marca: string;
  cargo: string;
  cidade: string;
  fuso: string;
  whatsapp: string;
  interesses: string;
  notas: string;
  frequencia: Frequencia;
  ultimoContato: string | null;
  criadoEm: string;
}

export interface MensagemEnviada {
  id: string;
  contatoId: string;
  topico: Topico;
  texto: string;
  enviadaEm: string;
}

export interface GerarMensagemPayload {
  contato: Pick<Contato, "nome" | "marca" | "cargo" | "cidade" | "interesses" | "notas">;
  topico: Topico;
  contexto: string;
  historico: string[];
}
