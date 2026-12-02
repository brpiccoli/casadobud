/**
 * Simulador do app Companion (Contrato §8).
 * TODO(Bruno): conectar ao Supabase service role e implementar:
 *   simular risco --participante N --nivel alto
 *   simular pesquisa_saude --participante N
 *   simular checkin --atleta N
 *
 * Uso previsto (dev): `npx tsx scripts/simular_app.ts <comando> ...`
 */

const HELP = `Uso: simular_app <comando>

Comandos (stubs — Onda 0):
  risco --participante <n> --nivel <atencao|alto|iminente>
  pesquisa_saude --participante <n>
  checkin --atleta <n>

Bloqueado até migração/seeds aplicados no branch Supabase.`;

function main(argv: string[]) {
  const [, , command] = argv;
  if (!command || command === 'help' || command === '--help') {
    console.log(HELP);
    return;
  }

  console.warn(
    `[simular_app] comando "${command}" ainda é stub. Aplique supabase/migrations + seeds antes de usar.`,
  );
  process.exitCode = 1;
}

main(process.argv);
