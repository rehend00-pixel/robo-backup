// robo-backup — copia as pastas listadas no config.json para uma pasta com data.
// Rode com:  node backup.js            (faz o backup de verdade)
//            node backup.js --simular  (só mostra o que faria, sem copiar nada)

const fs = require('fs');
const path = require('path');

const SIMULAR = process.argv.includes('--simular');
const PASTA_DO_SCRIPT = __dirname;

// Só apagamos pastas que casam exatamente com este padrão — ou seja, apenas
// backups que este próprio script criou. Nada mais é tocado.
const PADRAO_BACKUP = /^backup-\d{4}-\d{2}-\d{2}_\d{4}$/;

function log(msg) {
  console.log(msg);
  linhasDoLog.push(msg);
}
const linhasDoLog = [];

function formatarTamanho(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function carimboDeData(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

function lerConfig() {
  const caminho = path.join(PASTA_DO_SCRIPT, 'config.json');
  if (!fs.existsSync(caminho)) {
    throw new Error(`Nao encontrei o config.json em ${caminho}`);
  }
  const cfg = JSON.parse(fs.readFileSync(caminho, 'utf8'));

  if (!Array.isArray(cfg.origens) || cfg.origens.length === 0) {
    throw new Error('O config.json precisa de pelo menos uma pasta em "origens".');
  }
  if (!cfg.destino) {
    throw new Error('O config.json precisa de um "destino".');
  }
  cfg.ignorar = cfg.ignorar || [];
  cfg.manterUltimos = Number.isInteger(cfg.manterUltimos) ? cfg.manterUltimos : 5;
  return cfg;
}

// Impede que o destino esteja dentro de uma das origens (backup copiando a si mesmo, infinito).
function validarCaminhos(cfg) {
  const destinoAbs = path.resolve(cfg.destino);
  for (const origem of cfg.origens) {
    const origemAbs = path.resolve(origem);
    if (destinoAbs === origemAbs || destinoAbs.startsWith(origemAbs + path.sep)) {
      throw new Error(
        `O destino (${destinoAbs}) esta dentro da origem (${origemAbs}). ` +
        'Isso faria o backup copiar a si mesmo sem parar. Escolha outro destino.'
      );
    }
  }
}

const contagem = { arquivos: 0, bytes: 0, erros: [] };

function copiarPasta(origem, destino, ignorar) {
  let itens;
  try {
    itens = fs.readdirSync(origem, { withFileTypes: true });
  } catch (e) {
    contagem.erros.push(`Nao consegui ler ${origem}: ${e.message}`);
    return;
  }

  for (const item of itens) {
    if (ignorar.includes(item.name)) continue;

    const de = path.join(origem, item.name);
    const para = path.join(destino, item.name);

    if (item.isDirectory()) {
      if (!SIMULAR) fs.mkdirSync(para, { recursive: true });
      copiarPasta(de, para, ignorar);
    } else if (item.isFile()) {
      try {
        const tamanho = fs.statSync(de).size;
        if (!SIMULAR) fs.copyFileSync(de, para);
        contagem.arquivos++;
        contagem.bytes += tamanho;
      } catch (e) {
        contagem.erros.push(`Falhou ao copiar ${de}: ${e.message}`);
      }
    }
    // Atalhos e links simbólicos são ignorados de propósito.
  }
}

function limparBackupsAntigos(destino, manterUltimos) {
  if (manterUltimos <= 0) {
    log('Rotacao desligada (manterUltimos = 0): nenhum backup antigo sera apagado.');
    return;
  }

  const antigos = fs.readdirSync(destino, { withFileTypes: true })
    .filter((d) => d.isDirectory() && PADRAO_BACKUP.test(d.name))
    .map((d) => d.name)
    .sort(); // o nome comeca com a data, entao ordem alfabetica = ordem cronologica

  const excedentes = antigos.slice(0, Math.max(0, antigos.length - manterUltimos));

  if (excedentes.length === 0) {
    log(`Rotacao: ${antigos.length} backup(s) guardado(s), limite e ${manterUltimos}. Nada a apagar.`);
    return;
  }

  for (const nome of excedentes) {
    const alvo = path.join(destino, nome);
    if (SIMULAR) {
      log(`  [simulacao] apagaria o backup antigo: ${nome}`);
    } else {
      fs.rmSync(alvo, { recursive: true, force: true });
      log(`  apagado backup antigo: ${nome}`);
    }
  }
}

function main() {
  const inicio = Date.now();

  log('');
  log('==================================================');
  log(SIMULAR ? '  SIMULACAO - nada sera copiado nem apagado' : '  ROBO DE BACKUP');
  log('==================================================');
  log('');

  const cfg = lerConfig();
  validarCaminhos(cfg);

  const nomeDaPasta = `backup-${carimboDeData()}`;
  const destinoFinal = path.join(cfg.destino, nomeDaPasta);

  log(`Destino: ${destinoFinal}`);
  log(`Ignorando: ${cfg.ignorar.join(', ') || '(nada)'}`);
  log('');

  if (!SIMULAR) fs.mkdirSync(destinoFinal, { recursive: true });

  for (const origem of cfg.origens) {
    if (!fs.existsSync(origem)) {
      log(`AVISO: a pasta nao existe, pulando: ${origem}`);
      contagem.erros.push(`Pasta inexistente: ${origem}`);
      continue;
    }
    const nome = path.basename(origem);
    const alvo = path.join(destinoFinal, nome);
    log(`Copiando ${origem}`);
    if (!SIMULAR) fs.mkdirSync(alvo, { recursive: true });
    copiarPasta(origem, alvo, cfg.ignorar);
  }

  log('');
  log(`Arquivos: ${contagem.arquivos}   Tamanho: ${formatarTamanho(contagem.bytes)}`);
  log(`Tempo: ${((Date.now() - inicio) / 1000).toFixed(1)}s`);
  log('');

  if (fs.existsSync(cfg.destino)) {
    limparBackupsAntigos(cfg.destino, cfg.manterUltimos);
  }

  log('');
  if (contagem.erros.length > 0) {
    log(`TERMINOU COM ${contagem.erros.length} PROBLEMA(S):`);
    for (const e of contagem.erros.slice(0, 20)) log(`  - ${e}`);
    if (contagem.erros.length > 20) log(`  ... e mais ${contagem.erros.length - 20}`);
  } else {
    log(SIMULAR ? 'Simulacao concluida. Nada foi alterado.' : 'BACKUP CONCLUIDO COM SUCESSO.');
  }
  log('');

  // Registra o histórico num arquivo de log dentro do destino.
  if (!SIMULAR) {
    try {
      const arquivoLog = path.join(cfg.destino, 'historico.log');
      const bloco = `\n===== ${new Date().toLocaleString('pt-BR')} =====\n` + linhasDoLog.join('\n') + '\n';
      fs.appendFileSync(arquivoLog, bloco, 'utf8');
    } catch (e) {
      console.log(`(nao consegui gravar o historico.log: ${e.message})`);
    }
  }

  process.exitCode = contagem.erros.length > 0 ? 1 : 0;
}

try {
  main();
} catch (e) {
  console.log('');
  console.log(`ERRO: ${e.message}`);
  console.log('');
  process.exitCode = 1;
}
