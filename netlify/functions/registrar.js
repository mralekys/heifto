// Função Netlify (serverless) que registra, consulta e apaga os resultados da
// prova de Hardware Educacional, usando o armazenamento nativo "Netlify Blobs"
// (não exige banco de dados externo nem variáveis de ambiente: funciona assim
// que o site é publicado na Netlify).
//
// Endpoint: /.netlify/functions/registrar
//   GET  ?matricula=XXXX        -> { existe: bool, data?: isoString }
//   GET  ?senha=SENHA           -> { registros: [...] }                (professor)
//   POST { matricula, nome, respostas, duracaoSeg, data }
//        -> 201 { registro }                 (primeira tentativa registrada)
//        -> 409 { registro }                 (já existia uma tentativa)
//   DELETE ?senha=SENHA&matricula=XXXX  -> apaga 1 registro             (professor)
//   DELETE ?senha=SENHA&tudo=1          -> apaga todos os registros     (professor)

const { getStore } = require("@netlify/blobs");

/* Precisa ficar IDÊNTICO ao gabarito e à senha definidos no index.html (CFG). */
const GABARITO = [1, 2, 1, 2, 0, 2, 1, 1, 2, 1, 1, 0, 1, 2, 2, 1, 0, 1, 1, 1];
const LETRAS = "ABCDE";
const VALOR_TOTAL = 50;
const TOTAL = GABARITO.length;
const VALOR_Q = VALOR_TOTAL / TOTAL;
const SENHA_PROF = "hardware2026ifto";

const STORE_NAME = "hardware-educacional-resultados";

function corrigir(respostas) {
  let acertos = 0;
  for (let i = 0; i < TOTAL; i++) {
    if (respostas && respostas[i] === LETRAS[GABARITO[i]]) acertos++;
  }
  return { acertos, nota: Math.round(acertos * VALOR_Q * 100) / 100 };
}

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(statusCode, obj) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(obj) };
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: HEADERS };

  const store = getStore(STORE_NAME);
  const params = event.queryStringParameters || {};

  try {
    if (event.httpMethod === "GET") {
      if (params.senha) {
        if (params.senha !== SENHA_PROF) return json(401, { erro: "Senha incorreta." });
        const { blobs } = await store.list();
        const registros = [];
        for (const b of blobs) {
          const v = await store.get(b.key, { type: "json" });
          if (v) registros.push(v);
        }
        return json(200, { registros });
      }
      if (params.matricula) {
        const rec = await store.get(String(params.matricula), { type: "json" });
        return rec ? json(200, { existe: true, data: rec.data }) : json(200, { existe: false });
      }
      return json(400, { erro: "Informe 'matricula' ou 'senha'." });
    }

    if (event.httpMethod === "POST") {
      let body;
      try { body = JSON.parse(event.body || "{}"); } catch (e) { return json(400, { erro: "JSON inválido." }); }
      const matricula = String(body.matricula || "").trim();
      const respostas = body.respostas;
      if (!matricula || !respostas) return json(400, { erro: "Dados incompletos (matricula/respostas)." });

      const existente = await store.get(matricula, { type: "json" });
      if (existente) return json(409, { registro: existente });

      const { acertos, nota } = corrigir(respostas);
      const registro = {
        matricula,
        nome: body.nome || "",
        acertos,
        total: TOTAL,
        nota,
        respostas,
        data: body.data || new Date().toISOString(),
        duracaoSeg: body.duracaoSeg || 0,
      };
      await store.setJSON(matricula, registro);
      return json(201, { registro });
    }

    if (event.httpMethod === "DELETE") {
      if (params.senha !== SENHA_PROF) return json(401, { erro: "Senha incorreta." });
      if (params.tudo === "1") {
        const { blobs } = await store.list();
        await Promise.all(blobs.map((b) => store.delete(b.key)));
        return json(200, { ok: true });
      }
      if (params.matricula) {
        await store.delete(String(params.matricula));
        return json(200, { ok: true });
      }
      return json(400, { erro: "Informe 'matricula' ou 'tudo=1'." });
    }

    return json(405, { erro: "Método não suportado." });
  } catch (e) {
    return json(500, { erro: String((e && e.message) || e) });
  }
};
