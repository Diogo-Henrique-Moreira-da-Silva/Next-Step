const express = require("express");
const { generateTutorReply } = require("../services/groqService");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const { message, history } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Campo 'message' obrigatorio e deve ser texto.",
      });
    }

    if (message.length > 1200) {
      return res.status(413).json({
        error: "Mensagem muito longa. Limite de 1200 caracteres.",
      });
    }

    const reply = await generateTutorReply({
      message,
      history,
    });

    return res.status(200).json({
      reply,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
