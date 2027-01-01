// Decide, a cada medida, quanto da qualidade escolhida a rede aguenta agora.
// Não mexe em nada: recebe números e devolve o nível. Assim dá para testar sem abrir o aplicativo.

/**
 * Fração da largura do modo e quadros por segundo de cada nível, do melhor para o mais leve.
 * Medido em 01/01/2027 com uma tela de texto em 2560x1440 a 3 Mbit/s: no tamanho inteiro a nitidez fica em 36 dB;
 * encolhida para dois terços, cai para 18 dB e o texto não se lê. Por isso só "velocidade" encolhe a tela.
 */
const NIVEIS = {
  quality: [[1, 60], [1, 45], [1, 30], [1, 20], [1, 12]],
  balanced: [[1, 60], [1, 45], [1, 30], [1, 20], [1, 10]],
  speed: [[1, 60], [0.8, 60], [0.66, 45], [0.55, 30], [0.45, 24]],
};
/** Taxa (kbit/s) abaixo da qual o nível não se sustenta. */
const PRECISA = [4000, 2200, 1200, 600, 0];
export const NOMES = ['Completa', 'Alta', 'Média', 'Reduzida', 'Mínima'];

export const nivelInicial = () => ({ nivel: 0, ruim: 0, bom: 0, espera: 3, desde: 0 });

/**
 * est: estado anterior; m: { limite: 'none'|'cpu'|'bandwidth', kbps: taxa disponível (0 se não souber) }
 * Desce depois de duas medidas ruins. Sobe um nível por vez, depois de `espera` medidas boas;
 * se a subida não se sustentar, a espera dobra (até 60), para a imagem não ficar oscilando.
 */
export function proximo(est, m) {
  const e = { ...est, desde: est.desde + 1 };
  const aperto = m.limite === 'cpu' || (m.limite === 'bandwidth' && (!m.kbps || m.kbps < PRECISA[e.nivel]));
  // Limitada pela banda e sem taxa para o nível de cima: está no lugar certo, nem desce nem tenta subir.
  const justo = m.limite === 'bandwidth' && e.nivel > 0 && (!m.kbps || m.kbps < PRECISA[e.nivel - 1]);
  if (aperto) { e.ruim += 1; e.bom = 0; } else { e.bom = justo ? 0 : e.bom + 1; e.ruim = 0; }
  if (e.ruim >= 2 && e.nivel < PRECISA.length - 1) {
    let alvo = e.nivel + 1;
    if (m.limite === 'bandwidth' && m.kbps) while (alvo < PRECISA.length - 1 && m.kbps < PRECISA[alvo] && alvo < e.nivel + 2) alvo += 1;
    if (est.subiu && e.desde <= 8) e.espera = Math.min(60, e.espera * 2);
    return { ...e, nivel: alvo, ruim: 0, bom: 0, desde: 0, subiu: false };
  }
  if (e.nivel > 0 && e.bom >= e.espera) return { ...e, nivel: e.nivel - 1, bom: 0, ruim: 0, desde: 0, subiu: true };
  if (e.subiu && e.desde > 30) return { ...e, espera: 3, subiu: false };
  return e;
}

/** Largura máxima e quadros por segundo de um nível, dentro do modo escolhido. */
export function limites(modo, nivel, maxWidth) {
  const [f, fps] = (NIVEIS[modo] || NIVEIS.balanced)[nivel];
  return { largura: Math.max(Math.min(960, maxWidth), Math.round(maxWidth * f)), fps };
}

/**
 * O processador não acompanha o codec atual: qual usar no lugar. Só troca os que são feitos por programa (AV1 e VP9)
 * por um que costuma ter aceleração da placa. Sem opção melhor, devolve null e quem chama reduz os quadros.
 */
export function codecMaisLeve(atual, codecs) {
  if (!/av1|vp9/i.test(atual || '')) return null;
  const acha = (m, f) => codecs.find((c) => c.mimeType.toLowerCase() === m && (!f || f.test(c.sdpFmtpLine || '')));
  return acha('video/h265') || acha('video/h264', /profile-level-id=64/i) || acha('video/h264', /packetization-mode=1/) || null;
}

/** Tempo de montar cada quadro contra o tempo que existe entre dois quadros. */
export const processadorNoLimite = (msPorQuadro, fps) => fps > 0 && msPorQuadro > (1000 / fps) * 0.8;
