import type { Contato, Frequencia, Topico } from "@/types/conexoes";

export const TOPICOS: { id: Topico; label: string; descricao: string }[] = [
  { id: "insight_ia", label: "Insight de IA", descricao: "Tendência de IA na moda e o que significa para a marca" },
  { id: "visual_personalizado", label: "Visual com IA", descricao: "Oferecer uma peça da coleção reimaginada com IA" },
  { id: "convite_encontro", label: "Convite para encontro", descricao: "Café ou reunião em Milão, com proposta de horários" },
  { id: "conexao", label: "Fazer uma ponte", descricao: "Apresentar alguém da sua rede que faz sentido para ela" },
  { id: "parabens", label: "Parabéns / lançamento", descricao: "Reconhecer coleção, desfile ou conquista recente" },
  { id: "follow_up", label: "Follow-up", descricao: "Retomar uma conversa ou encontro anterior" },
];

export const FREQUENCIAS: { id: Frequencia; label: string; dias: number }[] = [
  { id: "semanal", label: "Semanal", dias: 7 },
  { id: "quinzenal", label: "Quinzenal", dias: 14 },
  { id: "mensal", label: "Mensal", dias: 30 },
  { id: "trimestral", label: "Trimestral", dias: 90 },
];

export const FUSOS: { id: string; label: string }[] = [
  { id: "Europe/Rome", label: "Milão / Roma" },
  { id: "America/Sao_Paulo", label: "São Paulo" },
  { id: "Europe/Paris", label: "Paris" },
  { id: "Europe/London", label: "Londres" },
  { id: "Europe/Madrid", label: "Madri" },
  { id: "America/New_York", label: "Nova York" },
  { id: "Asia/Tokyo", label: "Tóquio" },
];

export const HORARIO_COMERCIAL = { inicio: 9, fim: 19 };

export function horaLocal(fuso: string, agora = new Date()) {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  }).formatToParts(agora);
  const get = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  const hora = Number(get("hour")) % 24;
  const diaSemana = new Intl.DateTimeFormat("en-US", { timeZone: fuso, weekday: "short" }).format(agora);
  return {
    texto: `${get("hour")}:${get("minute")}`,
    diaSemana: get("weekday").replace(".", ""),
    hora,
    fimDeSemana: diaSemana === "Sat" || diaSemana === "Sun",
  };
}

export function bomMomentoParaEnviar(fuso: string, agora = new Date()) {
  const { hora, fimDeSemana } = horaLocal(fuso, agora);
  return !fimDeSemana && hora >= HORARIO_COMERCIAL.inicio && hora < HORARIO_COMERCIAL.fim;
}

export function diasAteProximoToque(contato: Contato, agora = new Date()) {
  if (!contato.ultimoContato) return 0;
  const dias = FREQUENCIAS.find((f) => f.id === contato.frequencia)?.dias ?? 30;
  const decorridos = Math.floor((agora.getTime() - new Date(contato.ultimoContato).getTime()) / 86_400_000);
  return dias - decorridos;
}

export function linkWhatsApp(numero: string, texto: string) {
  const digitos = numero.replace(/\D/g, "");
  const base = digitos ? `https://wa.me/${digitos}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(texto)}`;
}
