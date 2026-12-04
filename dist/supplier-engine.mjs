"use strict";
const Conferencia = (() => {
  const string = v => String(v ?? "").trim();
  function numero(v, formato, precisao) {
    let s = string(v).replace(/^R\$[\s\u00a0]*/u, "");
    if (s.length > 30) return null;
    if (formato === "decimal") {
      if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
    } else if (formato === "br") {
      if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s)) return null;
      s = s.replaceAll(".", "").replace(",", ".");
    } else return null;
    const [i,f=""] = s.split(".");
    if (f.length > precisao || i.length > 12) return null;
    const n = BigInt(i + f.padEnd(precisao, "0"));
    return n > 0n ? n : null;
  }
  const base = new Map([
    ["UN", "un"],["UNID","un"],["UNIDADE","un"],["UNIDADES","un"],
    ["KG","kg"],["G","kg"],["GRAMA","kg"],["L","l"],["ML","l"]
  ]);
  const conta = new Set(["un"]);
  function linhaValida(row) {
    const id = string(row.id);
    const nome = string(row.nome);
    const unidade = string(row.unidade).toUpperCase();
    const moeda = string(row.moeda ?? "BRL").toUpperCase();
    const problemas = [];
    if (!id || id.length > 128 || /[\u0000-\u001f\u007f]/u.test(id)) problemas.push("Código ausente ou inválido");
    if (moeda !== "BRL" && moeda !== "R$") problemas.push("Moeda não confirmada em reais");
    if (row.formula) problemas.push("Campo de comparação calculado por fórmula; use valores confirmados");
    if (row.erro) problemas.push(string(row.erro));
    const preco = numero(row.preco, row.formato ?? "br", 4);
    if (!preco) problemas.push("Preço vazio, zero ou fora do formato selecionado");
    const unidadeBase = base.get(unidade);
    if (!unidadeBase) problemas.push("Unidade base não reconhecida; informe UN, KG, G, L ou ML");
    const qtdUsa = string(row.quantidade);
    let quantidade = qtdUsa ? numero(qtdUsa, row.formatoQtd ?? row.formato ?? "br", 3) : null;
    if (!qtdUsa && row.embalagemUnitária === true && unidadeBase) quantidade = 1000n;
    if (!quantidade) problemas.push("Quantidade por embalagem ausente ou inválida");
    if (quantidade && conta.has(unidadeBase) && quantidade % 1000n) problemas.push("Quantidade de unidades não inteira");
    // N/D em reais por unidade base: conversões exatas, sem arredondar na classificação.
    const mult = ["G","GRAMA","ML"].includes(unidade) ? 1000n : 1n;
    const custo = problemas.length ? null : {n: preco * mult, d: quantidade * 10n};
    return {id,nome,unidadeBase,custo,problemas,bruto:row};
  }
  function format(c) {
    if (!c) return null;
    const scaled = (c.n * 1000000n + c.d / 2n) / c.d;
    const value = scaled.toString().padStart(7,"0");
    return value.slice(0,-6) + "," + value.slice(-6).replace(/0{1,4}$/,"");
  }
  function variacao(antes,agora) {
    // (novo - anterior) / anterior. Evita arredondar o preço unitário antes da divisão.
    const dif=agora.n*antes.d-antes.n*agora.d;
    const div=antes.n*agora.d;
    const abs=dif<0n?-dif:dif;
    const cent=(abs*10000n+div/2n)/div;
    if(dif===0n)return {texto:"0,00%",pontos:0};
    const sinal=dif<0n?"−":"+";
    if(cent===0n)return {texto:sinal+"<0,01%",pontos:null};
    const value=cent.toString().padStart(3,"0");
    return {texto:sinal+value.slice(0,-2)+","+value.slice(-2)+"%",
      pontos:cent<=BigInt(Number.MAX_SAFE_INTEGER)?Number(cent)*(dif<0n?-1:1)/100:null};
  }
  function indexar(rows) {
    const idx = new Map();
    for (const r of rows) {
      if (!r.id) continue;
      const grupo = idx.get(r.id);
      if (grupo) grupo.push(r);
      else idx.set(r.id,[r]);
    }
    return idx;
  }
  const nomeComparavel = value => string(value).normalize('NFC').replace(/\s+/gu,' ').toLocaleLowerCase('pt-BR');
  // Só sugere troca de zero por letra O no meio de uma palavra. Nunca em códigos,
  // pesos ou tamanhos. A sugestão não vincula nem salva por conta própria.
  function pareceTrocaZeroO(a,b){
    if(a.length!==b.length)return false;
    const diffs=[];
    for(let i=0;i<a.length&&diffs.length<2;i++)if(a[i]!==b[i])diffs.push(i);
    if(diffs.length!==1)return false;
    const i=diffs[0];
    return ((a[i]==='0'&&b[i]==='o')||(a[i]==='o'&&b[i]==='0')) &&
      /\p{L}/u.test(a[i-1]||'') && /\p{L}/u.test(a[i+1]||'');
  }
  function conferir(antes,depois,{descricoesConfirmadas=new Set()}={}) {
    const a = antes.map(linhaValida), b = depois.map(linhaValida);
    const ai = indexar(a), bi = indexar(b);
    const results = [];
    function add(status, old, atual, motivos, direcao = "", sugestaoDescricao = false) {
      results.push({status, id:(atual ?? old).id, nome:atual?.nome || old?.nome || "", antes:old?.bruto ?? null, agora:atual?.bruto ?? null,
        anteriores:(ai.get((atual ?? old).id)||[]).map(x=>x.bruto), valorAntes:format(old?.custo), valorAgora:format(atual?.custo),
        unidade:atual?.unidadeBase ?? old?.unidadeBase ?? null, unidadeAntes:old?.unidadeBase ?? "", unidadeAgora:atual?.unidadeBase ?? "", direcao, motivos, sugestaoDescricao, variacao:(status==="Mudou"||status==="Igual")?variacao(old.custo,atual.custo):null});
    }
    for (const novo of b) {
      const oldRows = ai.get(novo.id) || [];
      const old = oldRows.length === 1 ? oldRows[0] : null;
      const erros=[...novo.problemas, ...(old?.problemas.map(a=>"Anterior: " + a) ?? [])];
      if (oldRows.length > 1) erros.push("Código duplicado na lista anterior");
      if ((bi.get(novo.id)||[]).length > 1) erros.push("Código duplicado na lista nova");
      if (old?.unidadeBase && novo.unidadeBase && old.unidadeBase !== novo.unidadeBase) erros.push("Unidades base incompatíveis");
      if (erros.length) { add("Revisar",old,novo,erros); continue; }
      if (!old) { add("Novo na lista",null,novo,["Código não encontrado na lista anterior"]); continue; }
      const diff = novo.custo.n * old.custo.d - old.custo.n * novo.custo.d;
      const anteriorNome=nomeComparavel(old.nome), novoNome=nomeComparavel(novo.nome);
      const mudouNome=anteriorNome&&novoNome&&anteriorNome!==novoNome;
      const sugestao=mudouNome&&pareceTrocaZeroO(anteriorNome,novoNome);
      const confirmada=sugestao&&descricoesConfirmadas.has(novo.id);
      if(mudouNome&&!confirmada){
        add("Revisar",old,novo,[sugestao?"Possível troca entre o número zero e a letra O; confirme as duas descrições":"Descrição mudou; confira se o código ainda identifica o mesmo produto"],"",!!sugestao); continue;
      }
      const motivos=["Comparação por unidade base, sem frete"];
      if(confirmada) motivos.push("Você confirmou as duas descrições nesta comparação");
      add(diff === 0n ? "Igual" : "Mudou",old,novo,motivos,diff > 0n ? "Subiu" : diff < 0n ? "Caiu" : "");
    }
    for (const old of a) {
      if (old.id && bi.has(old.id)) continue;
      const erros = [...old.problemas];
      if ((ai.get(old.id)||[]).length > 1) erros.push("Código duplicado na lista anterior");
      add(erros.length ? "Revisar" : "Ausente na nova",old,null,[...erros,"Não indica exclusão do catálogo"]);
    }
    const totais = {"Revisar":0,"Novo na lista":0,"Mudou":0,"Igual":0,"Ausente na nova":0};
    for (const r of results) totais[r.status]++;
    return {linhas:results, totais};
  }
  return {conferir};
})();
if (typeof module === "object") module.exports = Conferencia;

export {Conferencia};
