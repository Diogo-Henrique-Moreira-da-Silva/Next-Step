# MVP Chatbot Escolar com Gemini

Implementacao de referencia para um chatbot de duvidas de ingles com:

- Backend BFF em Node.js + Express
- Integracao segura com Google Gemini no backend
- Widget frontend flutuante em JavaScript puro

## Estrutura

```text
mvp-chatbot-gemini/
  backend/
    .env.example
    package.json
    src/
      config/
        corsOptions.js
      prompts/
        englishTutorPrompt.js
      routes/
        chatRoutes.js
      services/
        geminiService.js
      server.js
  frontend/
    widget/
      chat-widget.css
      chat-widget.js
      index.html
```

## Como executar o backend

1. Entre na pasta backend.
2. Rode `npm install`.
3. Copie `.env.example` para `.env` e preencha `GEMINI_API_KEY`.
4. Inicie com `npm run dev`.

## Como testar o widget

1. Com backend ativo, abra `frontend/widget/index.html` no navegador.
2. O chat sera inicializado automaticamente e chamara `POST /api/chat`.

## Observacao de seguranca

A chave Gemini fica somente no backend (arquivo `.env`), sem exposicao no frontend.
