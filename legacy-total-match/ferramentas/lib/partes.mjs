/* Um teste em partes ao mesmo tempo: cada parte é o MESMO arquivo com outros argumentos, num processo próprio; a saída sai na ordem.
   emPartes(import.meta.url, [["--so", "N14"], ["--menos", "N14"]], quantas ao mesmo tempo) → o código de saída (0 = todas passaram) */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export async function emPartes(url, partes, vagas) {
  const t0 = performance.now(), saida = partes.map(() => null);
  let prox = 0, impressas = 0, falhas = 0;
  const uma = i => new Promise(fim => {
    const p = spawn(process.execPath, [fileURLToPath(url), ...partes[i]], { stdio: ["ignore", "pipe", "pipe"] });
    let t = "";
    p.stdout.on("data", d => { t += d; }); p.stderr.on("data", d => { t += d; });
    p.on("close", c => { if (c !== 0) falhas++; saida[i] = t; while (impressas < partes.length && saida[impressas] != null) process.stdout.write(saida[impressas++]); fim(); });
  });
  const fila = async () => { while (prox < partes.length) await uma(prox++); };
  await Promise.all(Array.from({ length: Math.min(vagas, partes.length) }, fila));
  console.log(`${falhas ? "REPROVOU" : "PASSOU"}: ${partes.length - falhas} de ${partes.length} partes, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  return falhas ? 1 : 0;
}
