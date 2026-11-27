# Prova — Hardware Educacional (Pedagogia, IFTO)

Pacote pronto para publicar na Netlify: site estático (`index.html`) + 1 função
serverless (`netlify/functions/registrar.js`) que registra os resultados dos
alunos usando o armazenamento nativo da Netlify (Netlify Blobs) — **não precisa
configurar banco de dados nem variáveis de ambiente**.

## Como publicar

### Opção A — Arrastar e soltar (mais rápido)
1. Acesse https://app.netlify.com/drop
2. Arraste a pasta inteira (com `index.html`, `netlify.toml`, `package.json` e
   a pasta `netlify/functions`) para a página.
3. Aguarde o deploy terminar. Pronto — a Netlify detecta `netlify.toml` e
   publica a função automaticamente.

### Opção B — Site conectado ao Git (recomendado para poder atualizar depois)
1. Crie um repositório (GitHub/GitLab/Bitbucket) e suba todos os arquivos
   deste pacote.
2. Em app.netlify.com → **Add new site → Import an existing project** e
   selecione o repositório.
3. Build command: deixe em branco. Publish directory: `.` (raiz).
   O `netlify.toml` já define isso, então os campos devem vir preenchidos
   sozinhos.
4. Deploy.

Em ambas as opções, a Netlify lê o `package.json` e instala a dependência
`@netlify/blobs` automaticamente antes de publicar a função.

## O que já vem configurado

- **Login por matrícula**: os 27 alunos cadastrados em `ALUNOS` (dentro do
  `index.html`) acessam só com o número de matrícula.
- **20 questões, prova valendo 50 pontos**, ordem de questões e alternativas
  embaralhada de forma diferente (mas fixa) para cada matrícula.
- **Registro antitrapaça em 2 camadas**:
  - no navegador do aluno (localStorage), impede refazer no mesmo aparelho;
  - no servidor (função `registrar`), impede refazer em qualquer aparelho,
    pois a 1ª tentativa gravada é a que vale — mesmo que o aluno limpe o
    navegador.
  - a nota enviada ao servidor é **recalculada no próprio servidor** a partir
    do gabarito (arquivo `registrar.js`), e não a nota calculada no navegador,
    então não dá para fraudar editando o código do site.
- **Formulário Netlify Forms** (`resultados-hardware-educacional-pedagogia`)
  como registro auxiliar: toda submissão também aparece em
  *Site → Forms* no painel da Netlify, útil como backup/planilha.
- **Área do professor** (botão "Área do professor" na tela de login):
  - senha: `hardware2026ifto` (altere em dois lugares se quiser trocar —
    veja abaixo);
  - mostra notas, acertos, tempo de prova, quem ainda não fez a prova,
    exporta CSV, permite apagar/liberar nova tentativa de uma matrícula
    específica ou apagar tudo.

## Para alterar a senha do professor

A senha aparece em **dois arquivos** e precisa ser igual nos dois:
1. `index.html` → constante `CFG.SENHA_PROF`.
2. `netlify/functions/registrar.js` → constante `SENHA_PROF`.

## Para alterar o gabarito/questões no futuro

Se um dia você editar as questões no `index.html` (`QUESTOES`/`GABARITO`),
**lembre-se de atualizar também o array `GABARITO` dentro de
`netlify/functions/registrar.js`** — é ele que recalcula a nota no servidor,
então os dois precisam ficar sempre sincronizados.

## Estrutura dos arquivos

```
index.html                     ← a prova em si (abra localmente para testar sem servidor)
netlify.toml                   ← configuração da Netlify (pasta de funções, publish dir)
package.json                   ← dependência @netlify/blobs usada pela função
netlify/functions/registrar.js ← função serverless (registro/consulta/apagar resultados)
```

Qualquer dúvida na publicação, me chame por aqui.
