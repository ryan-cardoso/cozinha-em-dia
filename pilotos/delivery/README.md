# Delivery em Dia

Demonstração de planilha local de gestão para delivery, com dados fictícios. Abra **Delivery_em_Dia_Demonstracao.xlsx** e comece pela aba **Guia**. Não precisa instalar Python/Node, ativar macros ou conectar serviços para usar o arquivo no Excel.

## O que você consegue fazer

- Registrar compras em uma aba e atualizar saldo e custo médio de ingredientes no estoque.
- Cadastrar uma ficha por produto, montar combos com produtos existentes e baixar automaticamente a quantidade de cada ingrediente vendido.
- Calcular preço sugerido a partir do custo dos ingredientes/embalagem e de uma margem bruta desejada, se informada.
- Registrar vendas por linha e pagamentos separados, inclusive parciais. A aba Painel distingue o que foi vendido, o que já foi recebido e o que está a receber.
- Identificar estoque baixo, IDs duplicados, recebimento excedente e lançamento ligado a venda cancelada.

## Experimente

1. No Painel, o exemplo tem R$ 71,70 em vendas, R$ 49,90 em recebimentos e R$ 21,80 a receber.
2. Na aba Vendas, mude o status da linha V001 (dois combos) para Cancelada. Volte a Insumos: a saída de carne cai de 450 g para 150 g. Em Recebimentos, o pagamento ligado a essa venda fica sinalizado para conferir estorno.
3. Restaure o status para Confirmada. Em Recebimentos, altere de R$ 30,00 para R$ 51,80 o pagamento da V001. O saldo a receber zera e o estoque não muda.

## Limites antes de usar em produção

Demonstração sem carteira real, sem API de iFood, conciliação ou cobrança integrada. O preço não inclui taxas, tributos ou custos fixos. O custo é uma média ponderada do período inteiro do arquivo, baseada no saldo inicial e em todas as compras válidas, não uma apuração histórica por venda nem um método fiscal. A aba Vendas registra os preços efetivamente cobrados, não depende do preço sugerido. Cancelamento remove a venda/baixa e sinaliza pagamentos a conferir; não executa estorno. Perdas, transferências e inventário físico ainda exigem ajuste operacional fora do arquivo; ampliação além das 40 linhas de cada aba exige revisar intervalos e validações. São necessárias amostras do cliente para validar unidades, volume, cadastro, plataformas de venda e fluxo de recebimento antes de uma entrega final.

## Reprodução e testes

Autoria: JavaScript com `@oai/artifact-tool` do ambiente Codex, fórmulas nativas de Excel e Python/`openpyxl` apenas para verificar o arquivo salvo.

```bash
node gerar-delivery.mjs --preview
for teste in cancel purchase receipt bad-id combo-qty bad-combo; do
  node gerar-delivery.mjs --scenario=$teste
done
python verificar-xlsx.py --scenarios
```

O gerador verifica valores esperados com o motor de cálculo do ambiente. O verificador independente reabre os XLSX e verifica estrutura, fórmulas armazenadas, validações, conteúdo calculado e ausência de erros armazenados. Isso não substitui a abertura e o recálculo no Excel desktop da operação. Nenhuma execução no GitHub Actions foi feita nesta etapa.
