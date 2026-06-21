// DEPRECIADO: este arquivo foi substituido por groqService.js.
// Mantido para nao quebrar eventuais imports legados durante a transicao.
// Remova-o apos confirmar que nenhum outro modulo o importa.
module.exports = require("./groqService");

// -- codigo original removido na refatoracao para Groq --

let cachedModel = null;

function getModel() {
  if (cachedModel) {
    return cachedModel;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const modelName = process.env.GEMINI_MODEL || "gemini-2.0-flash";

  if (!apiKey) {
    const error = new Error("Variavel GEMINI_API_KEY nao configurada no backend.");
    error.statusCode = 500;
    throw error;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  cachedModel = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: ENGLISH_TUTOR_SYSTEM_PROMPT,
  });

  return cachedModel;
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) {
    return [];
  }

  const normalized = history
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0,
    )
    .slice(-10)
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content.trim() }],
    }));

  // O SDK do Gemini exige que a primeira mensagem do histórico seja do usuário.
  // Como o widget envia uma mensagem inicial de boas-vindas do assistente, removemos
  // esse primeiro item quando ele aparece no início do contexto.
  if (normalized[0]?.role === "model") {
    return normalized.slice(1);
  }

  return normalized;
}

async function generateTutorReply({ message, history }) {
  try {
    const model = getModel();
    const normalizedHistory = normalizeHistory(history);
    const chat = normalizedHistory.length > 0
      ? model.startChat({ history: normalizedHistory })
      : model.startChat();

    const result = await chat.sendMessage(message.trim());
    const output = result.response.text();

    if (!output || !output.trim()) {
      const error = new Error("Resposta vazia recebida do Gemini.");
      error.statusCode = 502;
      throw error;
    }

    return output.trim();
  } catch (err) {
    const error = new Error("Falha ao consultar o servico de IA.");
    error.statusCode = err.statusCode || err.status || 502;
    error.cause = err;
    throw error;
  }
}

module.exports = {
  generateTutorReply,
};
