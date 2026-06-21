function parseAllowedOrigins() {
  const envOrigins = process.env.CORS_ORIGINS || "";

  return envOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function buildCorsOptions() {
  const allowedOrigins = parseAllowedOrigins();

  return {
    origin(origin, callback) {
      // Permite chamadas sem origin (ex: curl e testes backend-backend).
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origem nao permitida por CORS."));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  };
}

module.exports = {
  buildCorsOptions,
};
