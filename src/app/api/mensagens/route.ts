import Anthropic from "@anthropic-ai/sdk";
import { TOPICOS } from "@/lib/conexoes";
import type { GerarMensagemPayload, Topico } from "@/types/conexoes";

const SYSTEM = `Você escreve mensagens de WhatsApp em nome de uma profissional brasileira de moda que mora em Milão.
Ela é uma ponte de negócios entre marcas, estilistas e pessoas da moda, e quer ser reconhecida como especialista em inteligência artificial aplicada à moda.

Regras:
- Escreva em português do Brasil, tom caloroso, elegante e direto — de uma pessoa para outra, nunca de empresa.
- Mensagem curta de WhatsApp: 2 a 5 frases, no máximo 600 caracteres. Sem assunto, sem assinatura formal.
- Personalize com o nome, a marca e os interesses do contato. Nunca invente fatos sobre a marca; se faltar informação, mantenha genérico.
- Mostre domínio de IA de forma concreta e útil para a marca, sem jargão e sem exagero.
- Termine com uma pergunta ou próximo passo leve que convide resposta.
- No máximo um emoji, e só se combinar com o tom.
- Responda apenas com o texto da mensagem, sem aspas nem comentários.`;

const INSTRUCOES: Record<Topico, string> = {
  insight_ia: "Compartilhe um insight atual e concreto sobre IA na moda (design, produto, campanha, varejo ou sustentabilidade) e conecte ao que isso pode significar para a marca do contato.",
  visual_personalizado: "Ofereça criar, com IA, uma visualização de uma peça ou conceito da coleção atual da marca (ex.: variações de cor, estampa ou styling), como algo exclusivo para ela ver.",
  convite_encontro: "Convide para um café ou reunião em Milão. Se o contexto trouxer datas ou horários, proponha duas opções concretas; senão, pergunte qual a melhor janela da semana.",
  conexao: "Proponha apresentar alguém da rede dela (descrito no contexto) e explique em uma frase por que essa conexão faz sentido para os dois lados.",
  parabens: "Parabenize por um lançamento, desfile, coleção ou conquista recente (detalhes no contexto) de forma genuína, e deixe uma porta aberta para conversar.",
  follow_up: "Retome a última conversa ou encontro (detalhes no contexto/histórico), agregue algo novo e proponha um próximo passo.",
};

const TEMPLATES: Record<Topico, (n: string, m: string) => string> = {
  insight_ia: (n, m) => `Oi ${n}, tudo bem? Vi uma aplicação de IA em desenvolvimento de coleção que me fez pensar na ${m}: dá para testar variações de cor e estampa em horas, antes de qualquer amostra física. Quer que eu te mostre como funcionaria na prática?`,
  visual_personalizado: (n, m) => `${n}, que bom falar com você! Estou fazendo alguns estudos com IA e tive vontade de reimaginar uma peça da coleção atual da ${m} — variações de cor e styling. Posso te mandar uma prévia?`,
  convite_encontro: (n) => `Oi ${n}! Estou em Milão nas próximas semanas e adoraria tomar um café com você para trocar ideias sobre IA e moda. Qual seria uma boa janela para você?`,
  conexao: (n) => `${n}, conheci uma pessoa recentemente que tem tudo a ver com o que vocês estão construindo. Acho que essa conversa pode render muito para os dois lados — posso apresentar vocês?`,
  parabens: (n, m) => `${n}, parabéns pelo lançamento da ${m}! Ficou lindo e muito coerente com a identidade da marca. Adoraria saber como foi o processo — vamos conversar?`,
  follow_up: (n) => `Oi ${n}, fiquei pensando na nossa última conversa e separei algumas ideias de como a IA pode encurtar etapas do processo criativo de vocês. Faz sentido marcarmos 20 minutos esta semana?`,
};

export async function POST(request: Request) {
  let body: GerarMensagemPayload;
  try {
    body = await request.json();
  } catch {
    return Response.json({ erro: "Requisição inválida" }, { status: 400 });
  }

  const { contato, topico, contexto, historico } = body;
  if (!contato?.nome || !TOPICOS.some((t) => t.id === topico)) {
    return Response.json({ erro: "Contato ou tópico inválido" }, { status: 400 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({
      texto: TEMPLATES[topico](contato.nome.split(" ")[0], contato.marca || "sua marca"),
      origem: "modelo",
    });
  }

  const ficha = [
    `Nome: ${contato.nome}`,
    contato.marca && `Marca: ${contato.marca}`,
    contato.cargo && `Cargo: ${contato.cargo}`,
    contato.cidade && `Cidade: ${contato.cidade}`,
    contato.interesses && `Interesses: ${contato.interesses}`,
    contato.notas && `Notas sobre a relação: ${contato.notas}`,
  ]
    .filter(Boolean)
    .join("\n");

  const ultimas = (historico ?? []).slice(0, 3);
  const prompt = `<contato>\n${ficha}\n</contato>

<objetivo>\n${INSTRUCOES[topico]}\n</objetivo>
${contexto?.trim() ? `\n<contexto>\n${contexto.trim()}\n</contexto>\n` : ""}${
    ultimas.length ? `\n<mensagens_anteriores>\n${ultimas.join("\n---\n")}\n</mensagens_anteriores>\nNão repita ideias das mensagens anteriores.\n` : ""
  }
Escreva a mensagem.`;

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    });

    if (response.stop_reason === "refusal") {
      return Response.json({ erro: "A IA não conseguiu gerar essa mensagem. Ajuste o contexto e tente de novo." }, { status: 422 });
    }

    const texto = response.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    return Response.json({ texto, origem: "ia" });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json({ erro: "Chave da API da Anthropic inválida" }, { status: 500 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ erro: "Muitas gerações seguidas — tente em alguns segundos" }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      return Response.json({ erro: `Erro na API (${error.status})` }, { status: 502 });
    }
    return Response.json({ erro: "Falha ao gerar mensagem" }, { status: 500 });
  }
}
