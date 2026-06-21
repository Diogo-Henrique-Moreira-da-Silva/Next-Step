require("dotenv").config();

const cors = require("cors");
const express = require("express");
const rateLimit = require("express-rate-limit");

const chatRoutes = require("./routes/chatRoutes");
const { buildCorsOptions } = require("./config/corsOptions");

const app = express();

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  max: Number(process.env.RATE_LIMIT_MAX || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error:
      "Limite de requisicoes atingido. Aguarde alguns minutos antes de tentar novamente.",
  },
});

app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));
app.use(cors(buildCorsOptions()));
app.use("/api/chat", limiter, chatRoutes);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "nextstep-english-chatbot-bff",
    time: new Date().toISOString(),
  });
});

// Middleware central para respostas de erro coerentes e sem vazar detalhes internos.
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let publicMessage = statusCode >= 500 ? "Erro interno no servidor." : err.message;

  if (err.message === "Origem nao permitida por CORS.") {
    statusCode = 403;
    publicMessage = "Origem nao permitida por CORS.";
  }

  const causeMessage = err.cause && typeof err.cause.message === "string"
    ? err.cause.message
    : "";

  if (statusCode === 429 || /quota|Too Many Requests|exceeded your current quota/i.test(causeMessage)) {
    statusCode = 429;
    publicMessage =
      "A chave Gemini configurada nao possui cota disponivel no projeto. Ative billing, verifique a quota ou use uma chave com acesso valido.";
  }

  console.error("[chatbot-bff]", {
    message: err.message,
    statusCode,
    cause: causeMessage || null,
  });

  res.status(statusCode).json({
    error: publicMessage,
  });
});

const PORT = Number(process.env.PORT || 3001);

app.listen(PORT, () => {
  console.log(`[chatbot-bff] Rodando na porta ${PORT}`);
});
