# robo-backup — CLAUDE.md

> Lido pelo Claude Code no início de TODA sessão aberta nesta pasta.
> Decisão importante tomada? Peça: **"anote isso no CLAUDE.md"**.

## O que é este projeto

Um robô de backup local para o Renato, que roda **só nesta máquina** e **só para ele**.
Copia as pastas listadas no `config.json` para uma pasta nova carimbada com data e hora,
guarda as últimas N versões e apaga as mais antigas.

Ele **não roda sozinho**: é o Renato quem manda, com um duplo-clique. O que roda sozinho é
apenas um **lembrete toda quarta-feira às 20:00**, que pergunta se ele quer fazer o backup.
Essa foi uma escolha dele — automatizar o lembrete, não a ação.

## Stack / ferramentas

- **Node.js 24** puro, sem nenhuma dependência externa (`npm install` não é necessário)
- `backup.js` — o programa
- `config.json` — o que salvar, para onde, quantas versões guardar
- `Rodar-backup.bat` / `Simular-backup.bat` — duplo-clique
- `lembrete.ps1` — a janelinha de quarta-feira
- Agendador de Tarefas do Windows — tarefa `Robo Backup - Lembrete semanal`

## Como rodar / testar

Duplo-clique em **`Simular-backup.bat`** primeiro — ele mostra tudo que faria sem copiar
nem apagar nada. Depois **`Rodar-backup.bat`** para valer.

Pelo terminal:

```bash
node backup.js --simular
node backup.js
```

## Como fazer backup (do próprio projeto)

Ainda **sem repositório remoto**. Quando houver:

```bash
git add <arquivos daquela mudança>
git commit -m "descrição honesta"
git push
```

## Convenções

- **Toda mudança que mexe em apagar arquivo é testada com `--simular` antes.**
- O script só apaga pastas cujo nome casa exatamente com `backup-AAAA-MM-DD_HHMM` —
  ou seja, **apenas backups que ele mesmo criou**. Essa checagem não pode ser afrouxada.
- O `config.json` valida que o destino não está dentro de uma das origens (senão o backup
  copiaria a si mesmo infinitamente).
- Mensagens na tela em português claro, sem jargão — o Renato é iniciante.
- Arquivos `.bat` são escritos só com caracteres ASCII (acento quebra no console do Windows).

## Limitação conhecida (importante)

O destino padrão é `C:\Users\Renato\Backups`, **no mesmo disco** que os originais — esta
máquina só tem o disco C:. Isso protege contra **apagar sem querer** e **estragar um arquivo**,
mas **não** protege contra o disco morrer. Backup de verdade precisa de uma cópia fora da
máquina (HD externo, ou pasta sincronizada em nuvem). Discutir com o Renato quando ele decidir.

## O que NUNCA fazer

- Nunca commitar as pastas de backup nem o `historico.log` (já estão no `.gitignore`)
- Nunca usar `git add -A` sem revisar
- Nunca afrouxar o padrão `PADRAO_BACKUP` do `backup.js` — é ele que impede o script de
  apagar uma pasta que não é dele
- Nunca fazer o script apagar a origem, em hipótese alguma. Este robô só copia.
- Nunca colocar o destino dentro de uma origem
