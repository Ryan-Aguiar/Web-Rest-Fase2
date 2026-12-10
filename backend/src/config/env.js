import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/arenauni",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "2h",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  frontendUrls: (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};

export function exigirConfiguracao() {
  if (!env.jwtSecret || env.jwtSecret.length < 16 ||
      env.jwtSecret === "troque-este-segredo-por-um-texto-longo-e-aleatorio")
    throw new Error(
      "Defina JWT_SECRET (mínimo 16 caracteres) no arquivo .env. Veja .env.example.",
    );
}
