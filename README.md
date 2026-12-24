# Cozinha em Dia · v1.0

Controle financeiro local para pequenos negócios de alimentação. O uso principal não depende de servidor: os dados ficam no aparelho, o site é instalável (PWA), funciona offline após o primeiro carregamento e a pasta `dist/` pode ser publicada estaticamente no GitHub Pages. Sem dependências npm em toda a cadeia (aplicação, testes e scripts).

| Painel com dados de exemplo | Simulação de reajuste |
| --- | --- |
| ![Painel com meta, caixa e preços que aumentaram](docs/screenshots/01-painel-meta.png) | ![Diálogo de simulação de preço com taxa e sobra](docs/screenshots/02-simulacao-preco.png) |
| **Produtos com tendências de preço** | **Resumo e exportação** |
| ![Página de produtos com reajustes por ingrediente](docs/screenshots/03-produtos-tendencias.png) | ![Resumo do mês com planilha e exportação XLSX/CSV](docs/screenshots/04-relatorio-exportacao.png) |

## Demonstração em um clique

Na tela inicial — e também em **Mais → Negócio exemplo** — o botão **Carregar negócio exemplo (1 clique)** carrega o negócio fictício **“Lanches da Ana”**: 8 insumos com histórico de compras (pão, carne e tomate com reajuste recente), 5 produtos com ficha técnica e perda de aproveitamento, custos fixos, dias de funcionamento, vendas quitadas e a receber (fiado), compra de insumos, contas, retiradas, uma encomenda aberta e um estoque para conferir. Metas, ponto de equilíbrio, relatórios e tendências acendem na hora, e tudo pode ser explorado e depois limpo em **Mais**. O caminho normal — **Começar a organizar** — continua disponível, assim como a restauração de backups.

Os screenshots acima foram capturados de verdade com Edge headless (CDP) clicando nesse botão; o roteiro reproduzível está em `scripts/screenshot-demo.mjs`.

## Implementado

- Modos simplificado e detalhado sobre os mesmos dados locais; vendas, compras, contas, retiradas e contas recorrentes.
- Produtos podem ser vendidos por unidade ou por quilo, com quantidades em kg de até três casas decimais; o preço, o custo e o consumo estimado de ingredientes acompanham a quantidade.
- Uma venda pode reunir vários produtos; recebimentos e pagamentos parciais, taxas informadas e saldo pendente são registrados separadamente. Datas futuras são tratadas como previsão, e não como pagamentos já realizados.
- Encomendas com data, horário, cliente e produto opcionais; o agendamento não gera venda. Um botão registra a venda e o sinal parcial, e a entrega marca a data de consumo estimado dos ingredientes.
- A venda aceita abatimentos em reais e cancelamento integral. O faturamento da data original é recalculado. O caixa preserva o que entrou e só registra a devolução no dia da saída efetiva. Correções de valor ou data pedem um motivo e guardam o histórico. Encomendas mantêm a quantidade quando o abatimento é em reais e o cancelamento integral encerra o pedido. O consumo já registrado permanece no estoque.
- Pedidos cancelados em versões anteriores cuja venda continuou ativa são identificados para revisão manual; não se presume que um valor tenha sido devolvido nem se recupera a baixa de estoque antes removida.
- Calendário interativo com eventos, acesso aos resumos, dias de funcionamento e previsão de caixa baseada nas pendências com data conhecida.
- Cadastro de produtos, ingredientes e embalagens; receitas em lote, rendimento, quantidades e perda informada. O custo guardado na venda não é alterado por compras posteriores.
- Compras em pacotes ou caixas podem informar o conteúdo explícito; a quantidade convertida atualiza receitas e estoque, inclusive para itens de notas.
- Estoque mínimo opcional por ingrediente, com avisos no painel quando existe contagem e indicação de saldos parciais.
- Estoque estimado com contagens, compras detalhadas, vendas com receitas e perdas informadas. O painel mostra aumentos entre as duas últimas compras do mesmo ingrediente quando houver quantidade e valores. Dados insuficientes são identificados. O custo médio ponderado usa uma base de estoque conhecida; caso contrário, usa-se o preço da última compra e avisa-se a pessoa.
- Metas para operação, retirada e lucro desejado, a partir de custo informado, receitas ou uma estimativa aproximada das compras e vendas. Contas fixas já registradas para datas futuras do mês entram na estimativa quando não há valor mensal manual. Dias abertos e vendas acumuladas são considerados na meta restante; um preço médio informado também permite estimar quantas unidades vender. O painel permite escolher a meta de operação, retirada ou lucro.
- Conferência diária opcional: distingue dia sem vendas confirmado de dia sem registros e informa quando os movimentos do dia mudam depois da conferência.
- Resumos por dia, semana, mês e ano; vendas, resultado estimado, recebimentos, pagamentos e pendências separados. Comparação de períodos com duração equivalente e exportação de registros e caixa em CSV.
- Contas podem receber uma categoria sugerida pelo nome e revisada pela pessoa; os resumos agrupam contas por data de lançamento e permitem abrir os registros filtrados.
- Busca e filtros nos movimentos, repetição de lançamentos e cálculo aproximado de preço por unidade da compra. Aviso quando um total de vendas do dia pode sobrepor vendas individuais já registradas.
- Simulação de preço por produto com custo conhecido, taxas e sobra desejada informados pela pessoa; a sobra é anterior às despesas fixas e não é lucro líquido. O preço só muda por ação explícita.
- Alterações em compras, vendas ou contagens que possam afetar custos guardados em vendas posteriores geram aviso; o histórico não é recalculado automaticamente.
- A revisão de itens da nota compara a soma com o total e lembra vínculos entre nomes da nota e ingredientes após a confirmação da compra.
- Leitura experimental local de foto de nota/conta com modelo português oficial do Tesseract, que sugere data, total e alguns itens para revisão. A primeira preparação requer conexão; depois, o modelo preparado pode ser usado offline — na web o service worker também serve os arquivos desse cache sem conexão.
- Backup simples ou protegido por senha. Cópias pequenas mantêm o formato JSON. Em navegadores com compactação, históricos maiores usam o formato CED com leitura por registros e até 192 MiB de dados antes da compactação. O formato JSON anterior continua limitado a 64 MiB. A senha protege a cópia com AES-GCM e PBKDF2. A tela inicial permite restaurar um backup antes de cadastrar o negócio, e a tela de erro da abertura também oferece restauração ou limpeza segura dos dados.
- Em Resumos, abra a planilha do dia, semana, mês ou ano. Compare os totais, os lançamentos e as entradas e saídas. Exporte em XLSX ou CSV, use o menu de compartilhamento do dispositivo ou copie o resumo. Na web, a impressão também permite salvar PDF. A lista só inclui as descrições quando a pessoa marca essa opção.
- Guia rápido de uso. O site funciona sem conexão depois do primeiro carregamento e preparo dos recursos necessários.
- CSP declarada no `index.html`, compatível com módulos locais, Service Worker, worker/WASM do OCR e downloads em `blob:`, sem `unsafe-eval` nem scripts inline.

## Limitações

A leitura de fotos pode errar e foi exercitada com notas fictícias; é necessário conferir os dados e validar notas reais em diferentes aparelhos. A estimativa por compras não é lucro e pode incluir itens ainda em estoque. Despesas mensais são atribuídas na data do lançamento, sem rateio automático. Os cálculos dependem dos dados informados e não incluem automaticamente todos os impostos, taxas ou encargos. Não é um sistema fiscal ou contábil.

Abatimentos mudam o faturamento da data original. Taxas e perdas físicas devem ser conferidas separadamente. Os testes cobrem recebimentos, ajustes, correções, dados de versões anteriores e restauração de históricos com mais de 64 MiB. Em aparelhos com pouca memória o tamanho que o navegador consegue abrir pode ser menor. O aplicativo funciona como site instalável. A transferência entre aparelhos é manual por backup. Permanecem pendentes testes com empreendedores, celulares físicos e fotos reais de documentos. O leitor foi exercitado com notas fictícias e também pode ser preparado em Mais antes de sair da internet.

## v1.0 — o que mudou em relação ao beta 0.13

- **Demonstração em um clique**: novo módulo puro `dist/demo-seed.mjs` (negócio fictício validado pelo validador estrito do aplicativo) com botão na tela inicial e em Mais.
- **OCR offline na web**: o `sw.js` passou a servir também os arquivos do cache de leitura (`cozinha-em-dia-ocr-*`) quando não há conexão.
- **Abertura sem beco sem saída**: quando os dados gravados não puderam ser lidos, a tela de erro oferece “Tentar novamente”, “Restaurar backup” e “Limpar dados locais e recomeçar” (com confirmação), em vez de apenas texto.
- **Segurança**: CSP declarada no `index.html`; removido o rótulo “BETA · 0.13” (agora “v1.0 · Controle financeiro local”); no modo estático (sem servidor de cobrança) a tela de Planos não anuncia mais “Compra em preparação”.
- **Testes**: `tests/db-storage.test.mjs` (IndexedDB em memória, zero dependências: `readState`, `writeState`, conflito de revisão entre abas, `resetLocalData`, `localTeams`, `teamDraft`), `tests/demo-seed.test.mjs` e novos casos de auditoria (OCR offline, CSP, scripts de release). Suíte completa: **1.178 testes, 0 falhas**, sem nenhuma dependência npm.
- **Scripts**: `version-assets.mjs` não fixa mais o prefixo `v13` do cache do service worker; `build-hosted.mjs` corrigido para caminhos do Windows; novo `screenshot-demo.mjs` para capturar os screenshots da demonstração.
- **Higiene**: removido o resíduo `dist/supplier-engine.mjs` (módulo de comparação de fornecedores sem uso na interface) junto com seu teste órfão; adicionado `dist/.nojekyll` para publicação estática.

## Desenvolvimento

Os arquivos da interface ficam em `dist/`. Usar HTTPS ou localhost. O service worker armazena os recursos principais; o OCR possui cache separado. Ao preparar uma nova versão, rode `node scripts/version-assets.mjs NOVA-VERSAO` para atualizar o cache e as versões dos módulos (o prefixo do cache é preservado; a versão atual é `20261221a`). Bibliotecas e modelo de OCR têm licenças em `dist/ocr/`.

### Segurança da prévia local (`npm run dev`)

Por padrão o servidor de prévia (`scripts/preview.mjs`) escuta apenas em `127.0.0.1` (localhost), não expondo o aplicativo na rede local (LAN). Para expor intencionalmente em todas as interfaces, use `node scripts/preview.mjs --public` (ou `--host`).

A troca automática de pessoa via `?previewPerson=` está **desativada por padrão**. Ative apenas em desenvolvimento local com `node scripts/preview.mjs --allow-personas`. Quando ativada, o cookie `ced_preview` usa `SameSite=Strict` mas não `Secure` (não há TLS no preview local).

Executar `node --test tests/*.test.mjs` (ou `npm test`) para os testes automatizados. A restauração substitui os registros atuais após confirmação. A revisão otimista evita sobrescrever silenciosamente alterações feitas por outra aba. `npm run build` prepara o Worker do modo hospedado em `dist/server/index.js`; `node scripts/screenshot-demo.mjs` regenera os screenshots em `docs/screenshots/` usando Edge/Chrome headless.

## Publicar no GitHub Pages

A pasta `dist/` é o aplicativo completo e usa apenas caminhos relativos: funciona na raiz do domínio e em subcaminho como `https://usuario.github.io/cozinha-em-dia/` (manifest, service worker e registro de SW resolvem contra a própria URL). Para publicar:

1. No repositório, acesse **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch** e selecione a branch `gh-pages` (ou a branch/Action de sua preferência), pasta `/(root)`.
3. Publique o conteúdo de `dist/` nessa branch — por exemplo, com `git subtree push --prefix dist gh-pages` ou copiando os arquivos. O arquivo `dist/.nojekyll` já evita processamento pelo Jekyll.

No modo estático o aplicativo funciona por completo offline; somente os recursos de equipe online e a compra do Pro dependem do Worker hospedado (seção seguinte) e ficam indicados como “versão hospedada” na tela de Planos.

## Site instalável e Android

No navegador, escolha **Instalar app**. Faça a primeira abertura com internet e aguarde **Offline pronto**. No iPhone, a instalação usa o menu Compartilhar do Safari.

O projeto Android em `android` inclui os arquivos de `dist` no aplicativo e reutiliza o mesmo código de cálculos e armazenamento da edição web. Use Gradle 8.13, Java 17, Android SDK 36 e Build Tools 35.0.0. O comando `gradle -p android :app:assembleDebug` produz um APK de teste. O fluxo **Compilar Android de teste** executa os testes, verifica a assinatura de depuração e disponibiliza o APK e o hash no GitHub Actions, quando o código estiver conectado a um repositório do GitHub. A compilação e o teste em aparelho Android ainda precisam ser executados. A conta do Play Console, a assinatura de produção e o teste fechado ficam para a distribuição pela loja.

A instalação pelo navegador usa o armazenamento daquele endereço. O APK usa armazenamento próprio. Para transferir registros, exporte e restaure um backup. A foto da nota, o arquivo de backup e a exportação usam o seletor de arquivos do Android no projeto nativo.

## Equipes e margens

Em **Mais → Equipe**, crie uma cópia compartilhada dos dados e gere um convite para a conta do sócio. Escolha leitura ou edição e revogue o acesso quando precisar. Quem pode editar consegue trabalhar na cópia local depois de abri-la pelo menos uma vez e envia as alterações pelo botão **Sincronizar**. Se duas versões divergem, o app preserva a versão local antes de abrir a versão online. A edição compartilhada é web e aceita uma cópia de até 1,5 MB.

No Pro, guarde as margens de referência no cardápio e informe uma taxa para cada canal. As compras registradas recalculam o custo. O painel mostra quando a sobra cai ou fica abaixo da meta. O preço sugerido considera a taxa de cada canal.

## Modo hospedado e cobrança (opcional)

A edição principal (web/PWA no GitHub Pages e Android) é **100% gratuita e local/offline**.

O diretório `billing/` traz, de forma opcional, a estrutura de um modo hospedado para recursos de equipe online e assinatura **Pro** (desligada na publicação estática):
- Backend em `billing/worker.mjs` com **Cloudflare D1** e migrações em **Drizzle**.
- Integração **Mercado Pago Checkout Pro** preparada para validação server-side via webhook (`/api/pro/webhook`, conferindo referência, valor, moeda e recebedor).
- Preços, janela de oferta e chaves ficam em variáveis de ambiente (`billing/.env.example`), com `CED_PAYMENT_MODE=test` para ensaios.
- Build do Worker via `npm run build` (`dist/server/index.js`) e prévia local com SQLite em memória via `npm run dev`.

### Identidade no modo hospedado (`billing/http.mjs`)

A função `siteIdentity` confia nos headers `oai-authenticated-user-id` e `oai-authenticated-user-email` enviados pelo host/reverse-proxy. O deployment de produção **deve** garantir que um reverse proxy confiável sanitize esses headers (remova ou valide) antes de chegar ao Worker. Ative somente com reverse proxy confiável na borda; não exponha diretamente sem essa sanitização.

As variáveis de configuração estão em `billing/.env.example`. O token do vendedor, o segredo da notificação e a chave de assinatura ficam em variáveis secretas. Para cadastrar o recebimento, crie uma integração Checkout Pro no Mercado Pago em nome do vendedor e use `CED_PAYMENT_MODE=test` no primeiro ensaio. Configure as notificações de pagamento para `/api/pro/webhook`. À confirmação, o servidor consulta o pagamento, verifica a referência, o valor, a moeda e o recebedor e vincula o período pago à conta. A pessoa recupera o Pro em qualquer navegador após entrar com a mesma conta. Em caso de estorno, a confirmação online reflete a revogação e uma concessão já baixada pode continuar disponível offline até vencer ou até nova verificação.

O modo real exige os dados comerciais públicos do fornecedor, o contato de atendimento e o segredo de notificações, além do preço e a conta recebedora. O ensaio com o Mercado Pago usa os ambientes e as contas de teste oficiais antes da abertura. O APK preparado inclui o aplicativo offline, enquanto a edição de equipe e a compra do Pro ficam na web.
