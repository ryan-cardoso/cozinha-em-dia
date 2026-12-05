# Gestão comercial: piloto local

O arquivo `Gestao_Comercial_Demonstracao.xlsx` contém dados fictícios. Não representa uma implantação ou homologação pela Elovinze.

## Teste pelo exemplo V001

1. **Produtos:** veja o Kit Essencial, SKU `001`. O SKU `1` é outro produto.
2. **Estoque:** há uma entrada inicial de dez kits.
3. **Vendas:** o item `V001` vende duas unidades por R$50 cada, com custo registrado de R$18 por unidade. O estoque fica em oito.
4. **Caixa:** apenas R$40 foram recebidos. A aba Vendas ainda mostra R$60 a receber. Para testar a quitação, faça uma cópia e lance um recebimento de R$60 com outro ID.
5. **Painel:** selecione o mês no campo amarelo. O faturamento de dezembro da base original é R$136; recebimentos de caixa são R$76, saídas R$12. A aba Guia tem instruções para os demais campos.

As células amarelas são editáveis. O bloqueio das fórmulas evita alterações acidentais, não serve como controle de acesso. Não use a cópia de demonstração como base única dos seus dados.

## O que já está contemplado

- Cadastro de produtos e clientes; entradas e ajustes com motivo; baixa por venda.
- Preço e custo da venda preenchidos na própria linha. Alterar o cadastro não muda a margem da venda.
- Contas a pagar e receber, pagamentos parciais, estorno registrado, saldo inicial opcional, painel mensal e ranking.
- Conferência visível de linhas inválidas e saldos negativos. O piloto alerta, mas não trava uma venda por falta de estoque.

## O que ainda precisa ser definido para uma entrega real

- Versão do Excel, volume (piloto: 80 registros por aba), formas de pagamento, política de custo, devoluções e migração.
- Uma linha por item. Pagamentos que cubram vários itens são distribuídos manualmente por ID de linha.
- Editar o status de uma venda antiga faz o cancelamento aparecer retroativamente. Não há trilha imutável nem fechamento bloqueado. Não apagar registros já pagos: a conferência rejeita movimentos de caixa órfãos.
- Sem integração ativa com cartão ou WhatsApp, sem serviços pagos e sem conciliação bancária.
- Analisar o cartão com autorização: identificar se há formulário, exportação ou API; confirmar titularidade e campos exigidos. Botão de WhatsApp sozinho não prova captura de lead nem acesso a histórico. Não usar contatos reais em CI.

## Reprodução e testes

O arquivo foi autorado por JavaScript com `@oai/artifact-tool` no ambiente de trabalho, com fórmulas Excel, sem macros. `proteger.py` só aplica bloqueio de edição acidental ao XML do arquivo exportado. `testar.py` usa Python/openpyxl para alterar uma cópia descartável, recalcula no LibreOffice Calc e confere os resultados. O workflow testa o XLSX entregue, não depende do ambiente de geração. Excel desktop do cliente ainda não validado.
