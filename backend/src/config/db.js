import mongoose from "mongoose";
import { env } from "./env.js";

async function migrarJogadores(db) {
  const nomes = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  if (!nomes.has("jogadors")) return;
  const antiga = db.collection("jogadors");
  if (nomes.has("jogadores")) {
    if (await antiga.estimatedDocumentCount())
      throw new Error("Existem coleções jogadors e jogadores. Faça backup e concilie os registros antes de iniciar.");
    return;
  }
  await antiga.rename("jogadores");
}

export async function conectarBanco({ dbName } = {}) {
  mongoose.set("strictQuery", true);
  const conexao = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 8000,
    ...(dbName ? { dbName } : {}),
    autoCreate: false,
    autoIndex: false,
  });
  await migrarJogadores(conexao.connection.db);
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
  return conexao.connection;
}
