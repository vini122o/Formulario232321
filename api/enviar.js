// Função da Vercel: recebe o formulário e envia ao Discord.
// O webhook fica só no servidor. Mantenha o repositório PRIVADO.
const WEBHOOK_PADRAO = "https://discord.com/api/webhooks/1567506876617334838/J57Cro2QobUmag1ZIILXsbcUzl-0ueRwrmndIuCyqNi-8mN2AhXV8HD6ZAWOGYZwpitn";

const SECOES = [
  ["👤 Dados pessoais", 0x8b5cf6, [
    ["nick", "Nick no Minecraft", 16],
    ["discord", "Usuário do Discord", 37],
    ["idade", "Idade", 2],
    ["plataforma", "Plataforma", 20],
  ]],
  ["🕒 Disponibilidade", 0x7c6cf0, [
    ["horas", "Horas por dia", 30],
    ["turno", "Turno", 30],
    ["microfone", "Tem microfone?", 5],
  ]],
  ["📝 Perfil", 0x6366f1, [
    ["experiencia", "Experiência como staff", 700],
    ["motivo", "Por que quer ser Ajudante?", 700],
  ]],
  ["🧩 Situações", 0xa855f7, [
    ["novato", "Novato não sabe como começar", 700],
    ["ofensa", "Jogador ofendendo no chat", 700],
    ["hack", "Suspeita de hack", 700],
    ["conflito", "Amigo quebrando regras", 700],
  ]],
];

// Limite simples por IP (vale enquanto a função estiver ativa)
const envios = new Map();
const ESPERA_MS = 2 * 60 * 1000;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ erro: "Método não permitido." });

  const url = process.env.DISCORD_WEBHOOK_URL || WEBHOOK_PADRAO;
  if (!url) return res.status(500).json({ erro: "Formulário sem configuração. Avise a administração." });

  const dados = req.body && typeof req.body === "object" ? req.body : {};
  if (dados.site) return res.status(200).json({ ok: true }); // armadilha para bots

  const ip = String(req.headers["x-forwarded-for"] || "?").split(",")[0];
  if (Date.now() - (envios.get(ip) || 0) < ESPERA_MS) {
    return res.status(429).json({ erro: "Aguarde 2 minutos antes de enviar de novo." });
  }

  const embeds = [];
  for (const [titulo, cor, campos] of SECOES) {
    const fields = [];
    for (const [id, rotulo, max] of campos) {
      const valor = String(dados[id] ?? "").trim();
      if (!valor) return res.status(400).json({ erro: `Preencha o campo: ${rotulo}` });
      if (valor.length > max) return res.status(400).json({ erro: `Texto longo demais: ${rotulo}` });
      fields.push({ name: rotulo, value: valor, inline: max <= 40 });
    }
    embeds.push({ title: titulo, color: cor, fields });
  }

  const idade = Number(dados.idade);
  if (!Number.isInteger(idade) || idade < 10 || idade > 99) {
    return res.status(400).json({ erro: "Idade inválida." });
  }

  embeds.at(-1).timestamp = new Date().toISOString();
  embeds.at(-1).footer = { text: "Withercraft • Recrutamento" };

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Withercraft | Recrutamento",
        content: "📥 **Nova candidatura para Ajudante**",
        allowed_mentions: { parse: [] }, // impede @everyone nas respostas
        embeds,
      }),
    });
    if (!r.ok) throw new Error(`Discord respondeu ${r.status}`);
  } catch (e) {
    console.error(e.message);
    return res.status(502).json({ erro: "Não foi possível enviar. Tente novamente." });
  }

  envios.set(ip, Date.now());
  return res.status(200).json({ ok: true });
}
