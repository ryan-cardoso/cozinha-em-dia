# Cozinha em Dia · beta 0.13

Assistente web para pequenos negócios de alimentação. É um site funcional em desenvolvimento que precisa de validação em aparelhos e com empreendedores antes de ser utilizado como único controle financeiro.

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
- Leitura experimental local de foto de nota/conta com modelo português oficial do Tesseract, que sugere data, total e alguns itens para revisão. A primeira preparação requer conexão; depois, o modelo preparado pode ser usado offline.
- Backup simples ou protegido por senha. Cópias pequenas mantêm o formato JSON. Em navegadores com compactação, históricos maiores usam o formato CED com leitura por registros e até 192 MiB de dados antes da compactação. O formato JSON anterior continua limitado a 64 MiB. A senha protege a cópia com AES-GCM e PBKDF2. A tela inicial permite restaurar um backup antes de cadastrar o negócio.
- Em Resumos, abra a planilha do dia, semana, mês ou ano. Compare os totais, os lançamentos e as entradas e saídas. Exporte em XLSX ou CSV, use o menu de compartilhamento do dispositivo ou copie o resumo. Na web, a impressão também permite salvar PDF. A lista só inclui as descrições quando a pessoa marca essa opção.
- Guia rápido de uso. O site funciona sem conexão depois do primeiro carregamento e preparo dos recursos necessários.

## Limitações

A leitura de fotos pode errar e foi exercitada com notas fictícias; é necessário conferir os dados e validar notas reais em diferentes aparelhos. A estimativa por compras não é lucro e pode incluir itens ainda em estoque. Despesas mensais são atribuídas na data do lançamento, sem rateio automático. Os cálculos dependem dos dados informados e não incluem automaticamente todos os impostos, taxas ou encargos. Não é um sistema fiscal ou contábil.

Abatimentos mudam o faturamento da data original. Taxas e perdas físicas devem ser conferidas separadamente. Os testes cobrem recebimentos, ajustes, correções, dados de versões anteriores e restauração de históricos com mais de 64 MiB. Em aparelhos com pouca memória o tamanho que o navegador consegue abrir pode ser menor. O aplicativo funciona como site instalável. A transferência entre aparelhos é manual por backup. Permanecem pendentes testes com empreendedores, celulares físicos e fotos reais de documentos. O leitor foi exercitado com notas fictícias e também pode ser preparado em Mais antes de sair da internet.

## Desenvolvimento

Os arquivos da interface ficam em `dist/`. Usar HTTPS ou localhost. O service worker armazena os recursos principais; o OCR possui cache separado. Ao preparar uma nova versão, rode `node scripts/version-assets.mjs NOVA-VERSAO` para atualizar o cache e as versões dos módulos. Bibliotecas e modelo de OCR têm licenças em `dist/ocr/`.

Executar `node --test tests/*.test.mjs` para os testes automatizados. A restauração substitui os registros atuais após confirmação. A revisão otimista evita sobrescrever silenciosamente alterações feitas por outra aba.

## Site instalável e Android

No navegador, escolha **Instalar app**. Faça a primeira abertura com internet e aguarde **Offline pronto**. No iPhone, a instalação usa o menu Compartilhar do Safari.

O projeto Android em `android` inclui os arquivos de `dist` no aplicativo e reutiliza o mesmo código de cálculos e armazenamento da edição web. Use Gradle 8.13, Java 17, Android SDK 36 e Build Tools 35.0.0. O comando `gradle -p android :app:assembleDebug` produz um APK de teste. O fluxo **Compilar Android de teste** executa os testes, verifica a assinatura de depuração e disponibiliza o APK e o hash no GitHub Actions, quando o código estiver conectado a um repositório do GitHub. A compilação e o teste em aparelho Android ainda precisam ser executados. A conta do Play Console, a assinatura de produção e o teste fechado ficam para a distribuição pela loja.

A instalação pelo navegador usa o armazenamento daquele endereço. O APK usa armazenamento próprio. Para transferir registros, exporte e restaure um backup. A foto da nota, o arquivo de backup e a exportação usam o seletor de arquivos do Android no projeto nativo.

## Equipes e margens

Em **Mais → Equipe**, crie uma cópia compartilhada dos dados e gere um convite para a conta do sócio. Escolha leitura ou edição e revogue o acesso quando precisar. Quem pode editar consegue trabalhar na cópia local depois de abri-la pelo menos uma vez e envia as alterações pelo botão **Sincronizar**. Se duas versões divergem, o app preserva a versão local antes de abrir a versão online. A edição compartilhada é web e aceita uma cópia de até 1,5 MB nesta beta.

No Pro, guarde as margens de referência no cardápio e informe uma taxa para cada canal. As compras registradas recalculam o custo. O painel mostra quando a sobra cai ou fica abaixo da meta. O preço sugerido considera a taxa de cada canal.

## Cobrança e publicação

O Pro custa R$ 10 por 30 dias durante os primeiros seis meses de vendas, com renovação manual. Configure a data real de abertura das vendas em ${CED_PRO_LAUNCH} (AAAA-MM-DD). O preço após a promoção usa ${CED_PRO_REGULAR_CENTS} em centavos. Se estiver em branco, novas compras ficam pausadas quando a oferta termina. Valores apresentados no checkout são verificados no servidor.

O site hospedado executa ${billing/worker.mjs} com D1 e autenticação do ChatGPT. O build ${npm run build} prepara o Worker em ${dist/server/index.js}. A migração versionada em ${drizzle} cria as tabelas. ${npm run dev} serve uma prévia que usa SQLite em memória. A prévia usa contas de teste locais.

As variáveis de configuração estão em ${billing/.env.example}. O token do vendedor, o segredo da notificação e a chave de assinatura ficam em variáveis secretas. Para cadastrar o recebimento, crie uma integração Checkout Pro no Mercado Pago em nome do vendedor e use ${CED_PAYMENT_MODE=test} no primeiro ensaio. Configure as notificações de pagamento para ${/api/pro/webhook}. À confirmação, o servidor consulta o pagamento, verifica a referência, o valor, a moeda e o recebedor e vincula o período pago à conta. A pessoa recupera o Pro em qualquer navegador após entrar com a mesma conta. Em caso de estorno, a confirmação online reflete a revogação e uma concessão já baixada pode continuar disponível offline até vencer ou até nova verificação.

O modo real exige os dados comerciais públicos do fornecedor, o contato de atendimento e o segredo de notificações, além do preço e da conta recebedora. O ensaio com o Mercado Pago usa os ambientes e as contas de teste oficiais antes da abertura. O APK preparado inclui o aplicativo offline, enquanto a edição de equipe e a compra do Pro ficam na web.
