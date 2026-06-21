const Groq = require("groq-sdk");
const { ENGLISH_TUTOR_SYSTEM_PROMPT } = require("../prompts/englishTutorPrompt");

// Decisão de arquitetura: o cliente Groq é instanciado uma única vez (singleton)
// para evitar overhead de autenticação e reutilizar conexões HTTP keep-alive.
let cachedClient = null;

function getClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    const error = new Error(
      "Variavel GROQ_API_KEY nao configurada no backend.",
    );
    error.statusCode = 500;
    throw error;
  }

  cachedClient = new Groq({ apiKey });
  return cachedClient;
}

// Diferenca fundamental em relacao ao Gemini:
// A Groq (e qualquer endpoint compativel com OpenAI) nao separa
// "instrucao de sistema" de "historico". Tudo vai em um unico array
// de mensagens ordenado: [system, ...historico, user_atual].
// Isso simplifica o codigo: nao ha objeto "chat" com sessao — cada
// requisicao e stateless e o contexto e montado aqui.
function buildMessages(message, history) {
  // 1) Mensagem de sistema fixa — define o comportamento do tutor.
  const messages = [
    {
      role: "system",
      content: ENGLISH_TUTOR_SYSTEM_PROMPT,
    },
  ];

  // 2) Historico recente da conversa (ate 10 turnos = 20 mensagens).
  // O widget envia role "user" e "assistant", que batem exatamente
  // com o formato Groq/OpenAI — sem necessidade de remapeamento.
  if (Array.isArray(history)) {
    const sanitized = history
      .filter(
        (item) =>
          item &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0,
      )
      .slice(-20);

    for (const item of sanitized) {
      messages.push({
        role: item.role,
        content: item.content.trim(),
      });
    }
  }

  // 3) Mensagem atual do aluno — sempre a ultima do array.
  messages.push({ role: "user", content: message.trim() });

  return messages;
}

async function generateTutorReply({ message, history }) {
  try {
    const client = getClient();
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

    const completion = await client.chat.completions.create({
      model,
      messages: buildMessages(message, history),
      // max_tokens evita respostas longas que consomem mais cota.
      max_tokens: 512,
      // Temperature 0.6 equilibra criatividade pedagogica e precisao gramatical.
      temperature: 0.6,
    });

    const output = completion.choices[0]?.message?.content;

    if (!output || !output.trim()) {
      const error = new Error("Resposta vazia recebida da Groq.");
      error.statusCode = 502;
      throw error;
    }

    return output.trim();
  } catch (err) {
    // Preserva o status HTTP original da Groq (ex: 429 rate-limit, 503 overload)
    // para que o middleware de erro do Express devolva o codigo correto ao frontend.
    const upstream = err.status || err.statusCode || 502;
    const error = new Error("Falha ao consultar o servico de IA.");
    error.statusCode = upstream;
    error.cause = err;
    throw error;
  }
}

module.exports = {
  generateTutorReply,
};
