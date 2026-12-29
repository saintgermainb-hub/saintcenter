/* Agenda Coordenação · Radar de concorrentes
Saint Germain x concorrentes: nota do Reclame Aqui, atendimento, trocas e devoluções, redes e marketplaces, jornada do cliente.
A tela fica em radar.html (aberta dentro da aba); os dados ficam no DB da Agenda (DB.radar) e sincronizam como o resto.
A atualização diária grava aqui com SG_radar.importar({ empresas:{id:{...}}, snapshots:{id:{...}} }). */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

const SEED = {"em":"2026-11-22","empresas":{"saint-germain":{"canais":{"chat":{"det":"Chat no site","tem":"sim"},"email":{"det":"sac@saintgermainbrand.com.br","tem":"sim"},"telefone":{"det":"Não informado no site","tem":"nao"},"whatsapp":{"det":"Só para vendas (\"Comprar pelo WhatsApp\") e grupo VIP","tem":"parcial"}},"contatoFacil":"Em parte","contatoObs":"O Fale Conosco só mostra e-mail; não há telefone, e o WhatsApp do topo é de compras.","devolucao":"7 dias","devolucaoDias":7,"faturamento":"R$ 40 mi","faturamentoAno":"2024","faturamentoFonte":"BP Money (out/2025): R$ 40 mi em 2024; R$ 150 mi acumulados desde a fundação até set/2025","faturamentoValor":40,"freteTroca":"Grátis (código de postagem)","fundacao":2019,"fundacaoFonte":"Nuvemshop (blog de fornecedores): começou as atividades em 2019","historico":[{"mes":"Mai 2026","status":"Regular"},{"mes":"Jun 2026","status":"Regular"},{"mes":"Jul 2026","status":"Boa"},{"mes":"Ago 2026","status":"Boa"},{"mes":"Set 2026","status":"Boa"},{"mes":"Out 2026","status":"Regular"}],"igSeg":1597945,"igUser":"saintgermain","levantadoEm":"2026-11-22","linkContato":"https://www.saintgermainbrand.com.br/fale-conosco/","linkTrocas":"https://www.saintgermainbrand.com.br/troca-devolucao-e-garantia/","mlLink":"https://www.mercadolivre.com.br/loja/stgb","mlObs":"Loja oficial com o nome STGb","mlSeg":50900,"mlVende":"Loja oficial","nome":"Saint Germain","nossa":true,"ordem":0,"raSlug":"saint-germain","shopeeLink":"https://shopee.com.br/search?keyword=saint%20germain","shopeeVende":"Não verificado","site":"https://www.saintgermainbrand.com.br/","trocaArrep":"7 dias","trocaArrepDias":7,"trocaDefeito":"30 dias (+ 6 meses no mecanismo do relógio)","trocaDefeitoDias":30,"trocaFacil":"Sim","trocaObs":"\"Troca Fácil\" no topo, \"Trocas e Devoluções\" no rodapé e portal próprio de trocas. Estorno em até 7 dias úteis após o produto chegar; em promoções a troca pode levar até 30 dias úteis.","ttSeg":177000,"ttShop":true,"ttUser":"saintgermainbrand"},"growth-supplementos":{"canais":{"chat":{"det":"Não encontrado","tem":"nao"},"email":{"det":"sac@growthsupplements.com.br (canal principal)","tem":"sim"},"telefone":{"det":"(11) 3003-3994, no rodapé","tem":"sim"},"whatsapp":{"det":"Não oferece","tem":"nao"}},"contatoFacil":"Sim","contatoObs":"Fale Conosco no topo e no rodapé; telefone e e-mail aparecem no rodapé. A própria Growth diz que o e-mail é o canal principal.","devolucao":"7 dias corridos","devolucaoDias":7,"faturamento":"R$ 2 bi","faturamentoAno":"2025","faturamentoFonte":"NSC Total / Times Brasil (jan/2026)","faturamentoValor":2000,"freteTroca":"Autorização de postagem pelos Correios","fundacao":2009,"historico":[{"mes":"Mai 2026","status":"RA1000"},{"mes":"Jun 2026","status":"RA1000"},{"mes":"Jul 2026","status":"RA1000"},{"mes":"Ago 2026","status":"RA1000"},{"mes":"Set 2026","status":"RA1000"},{"mes":"Out 2026","status":"Ótima"}],"igSeg":6359331,"igUser":"growthsupplements","levantadoEm":"2026-11-22","linkContato":"https://www.gsuplementos.com.br/fale-conosco/","linkTrocas":"https://www.gsuplementos.com.br/politica-de-troca-e-devolucao/","mlLink":"https://www.mercadolivre.com.br/loja/growth-supplements","mlObs":"No Reclame Aqui a Growth afirma que não vende em marketplaces, mas a loja aparece como oficial no Mercado Livre.","mlSeg":610800,"mlVende":"Loja oficial","nome":"Growth","nossa":false,"ordem":1,"raSlug":"growth-supplementos","shopeeLink":"https://shopee.com.br/search?keyword=growth%20supplements","shopeeVende":"Não verificado","site":"https://www.gsuplementos.com.br/","trocaArrep":"7 dias corridos","trocaArrepDias":7,"trocaDefeito":"90 dias","trocaDefeitoDias":90,"trocaFacil":"Sim","trocaObs":"Política de Troca e Devolução no rodapé. Na devolução, gera voucher ou estorno.","ttSeg":477700,"ttShop":false,"ttUser":"growth.supplements"},"insider-store":{"canais":{"chat":{"det":"Não encontrado","tem":"nao"},"email":{"det":"Só para acompanhar trocas","tem":"nao"},"telefone":{"det":"Não oferece","tem":"nao"},"whatsapp":{"det":"Canal único de atendimento, seg. a sex. 9h–18h","tem":"sim"}},"contatoFacil":"Não","contatoObs":"O WhatsApp não aparece no site; só dentro de um artigo da Central de Ajuda.","devolucao":"7 dias úteis (21 por insatisfação)","devolucaoDias":7,"faturamento":"R$ 500 mi","faturamentoAno":"2025","faturamentoFonte":"Mercado&Consumo (mai/2026); 2024: R$ 400 mi (InfoMoney)","faturamentoValor":500,"freteTroca":"Postagem informada por e-mail","fundacao":2017,"historico":[{"mes":"Mai 2026","status":"RA1000"},{"mes":"Jun 2026","status":"RA1000"},{"mes":"Jul 2026","status":"RA1000"},{"mes":"Ago 2026","status":"RA1000"},{"mes":"Set 2026","status":"RA1000"},{"mes":"Out 2026","status":"RA1000"}],"igSeg":1696247,"igUser":"insiderstore","levantadoEm":"2026-11-22","linkContato":"https://suporte.insiderstore.com.br/hc/pt-br","linkTrocas":"https://www.insiderstore.com.br/policies/refund-policy","mlLink":"https://www.mercadolivre.com.br/loja/insider","mlSeg":379700,"mlVende":"Loja oficial","nome":"Insider","nossa":false,"ordem":2,"raSlug":"insider-store","shopeeLink":"https://shopee.com.br/search?keyword=insider%20store","shopeeVende":"Não verificado","site":"https://www.insiderstore.com.br/","trocaArrep":"7 dias úteis (21 dias por insatisfação)","trocaArrepDias":7,"trocaDefeito":"180 dias","trocaDefeitoDias":180,"trocaFacil":"Sim","trocaObs":"Política no rodapé e categoria \"Troca & Devolução\" na Central de Ajuda. Underwear e beachwear só por defeito.","ttSeg":65400,"ttShop":false,"ttUser":"insiderstoreoficial"},"minimal-club":{"canais":{"chat":{"det":"Não encontrado","tem":"nao"},"email":{"det":"Não informado no site","tem":"nao"},"telefone":{"det":"Não informado no site","tem":"nao"},"whatsapp":{"det":"Botões \"Atendimento\" e \"Quero Comprar\"","tem":"sim"}},"contatoFacil":"Sim","contatoObs":"Botões de atendimento por WhatsApp e \"Quero Trocar ou Devolver\" ficam visíveis no site.","devolucao":"30 dias corridos","devolucaoDias":30,"faturamento":"R$ 90 mi","faturamentoAno":"2025","faturamentoFonte":"Startups (jul/2026); grupo (com Hoomy) projeta R$ 240 mi em 2026. Fundação: CB Insights","faturamentoValor":90,"freteTroca":"Grátis na devolução e na 1ª troca","fundacao":2021,"historico":[{"mes":"Mai 2026","status":"Ótima"},{"mes":"Jun 2026","status":"RA1000"},{"mes":"Jul 2026","status":"RA1000"},{"mes":"Ago 2026","status":"RA1000"},{"mes":"Set 2026","status":"RA1000"},{"mes":"Out 2026","status":"RA1000"}],"igSeg":778053,"igUser":"minimalclub.br","levantadoEm":"2026-11-22","linkContato":"https://centraltrocas.minimalclub.com.br/","linkTrocas":"https://minimalclub.com.br/policies/refund-policy","mlLink":"https://www.mercadolivre.com.br/loja/minimal-club","mlSeg":12900,"mlVende":"Loja oficial","nome":"Minimal","nossa":false,"ordem":3,"raSlug":"minimal-club","shopeeLink":"https://shopee.com.br/search?keyword=minimal%20club","shopeeVende":"Não verificado","site":"https://minimalclub.com.br/","trocaArrep":"30 dias corridos","trocaArrepDias":30,"trocaDefeito":"90 dias","trocaDefeitoDias":90,"trocaFacil":"Sim","trocaObs":"Central de trocas própria, linkada no site e no rodapé. 7 dias para embalagem avariada.","ttSeg":45900,"ttShop":false,"ttUser":"minimalclub.br"},"wepink":{"canais":{"chat":{"det":"Não encontrado","tem":"nao"},"email":{"det":"E-mail de atendimento","tem":"sim"},"telefone":{"det":"0800-1000-146, todos os dias 8h–20h","tem":"sim"},"whatsapp":{"det":"(11) 99556-4258, todos os dias 8h–20h","tem":"sim"}},"contatoFacil":"Sim","contatoObs":"A Central de Ajuda lista WhatsApp, 0800 e e-mail com horário; WhatsApp também no rodapé.","devolucao":"7 dias (arrependimento), 30 (defeito)","devolucaoDias":7,"faturamento":"R$ 1,3 bi","faturamentoAno":"2025","faturamentoFonte":"Declarado pela empresa (Caras, CNN Brasil, 2026)","faturamentoValor":1300,"freteTroca":"Não informado","fundacao":2021,"historico":[{"mes":"Mai 2026","status":"RA1000"},{"mes":"Jun 2026","status":"RA1000"},{"mes":"Jul 2026","status":"RA1000"},{"mes":"Ago 2026","status":"RA1000"},{"mes":"Set 2026","status":"RA1000"},{"mes":"Out 2026","status":"RA1000"}],"igSeg":6780547,"igUser":"wepink.br","levantadoEm":"2026-11-22","linkContato":"https://www.wepink.com.br/central-de-ajuda","linkTrocas":"https://www.wepink.com.br/solicitaco-de-troca","mlLink":"https://lista.mercadolivre.com.br/wepink","mlObs":"Produtos aparecem vendidos por revendedores","mlVende":"Sem loja oficial","nome":"Wepink","nossa":false,"ordem":4,"raSlug":"wepink","shopeeLink":"https://shopee.com.br/search?keyword=wepink","shopeeVende":"Não verificado","site":"https://www.wepink.com.br/","trocaArrep":"Só devolução, 7 dias corridos","trocaArrepDias":7,"trocaDefeito":"30 dias corridos","trocaDefeitoDias":30,"trocaFacil":"Sim","trocaObs":"\"Trocar e Devolver\" no topo do site, com portal automatizado. Não troca por arrependimento nem por outro produto: só repõe o mesmo item com defeito ou avaria.","ttSeg":428200,"ttShop":false,"ttUser":"wepink_"},"vivara-joias-loja-virtual":{"canais":{"chat":{"det":"Só WhatsApp (botão flutuante)","tem":"nao"},"email":{"det":"sac.ecommerce@vivara.com.br e formulário","tem":"sim"},"telefone":{"det":"Não informado no site","tem":"nao"},"whatsapp":{"det":"(11) 98099-0314, seg–sex 8h–18h, sáb 9h–17h, dom 10h–16h","tem":"sim"}},"contatoFacil":"Sim","contatoObs":"Botão flutuante de WhatsApp em todas as páginas e e-mail no rodapé. Também atende nas lojas físicas.","devolucao":"30 dias corridos","devolucaoDias":30,"faturamento":"R$ 3,8 bi","faturamentoAno":"2025","faturamentoFonte":"Receita bruta consolidada, balanço Vivara 2025 (mar/2026). Reclame Aqui: perfil Loja Virtual","faturamentoValor":3800,"freteTroca":"Código de postagem dos Correios","fundacao":1962,"historico":[{"mes":"Mai 2026","status":"Boa"},{"mes":"Jun 2026","status":"Boa"},{"mes":"Jul 2026","status":"Boa"},{"mes":"Ago 2026","status":"Ótima"},{"mes":"Set 2026","status":"Ótima"},{"mes":"Out 2026","status":"Ótima"}],"igSeg":3558330,"igUser":"vivaraonline","levantadoEm":"2026-11-22","linkContato":"https://www.vivara.com.br/institucional/atendimento","linkTrocas":"https://www.vivara.com.br/institucional/politica-garantia","mlLink":"https://www.mercadolivre.com.br/loja/vivara","mlSeg":49700,"mlVende":"Loja oficial","nome":"Vivara","nossa":false,"ordem":5,"raSlug":"vivara-joias-loja-virtual","shopeeLink":"https://shopee.com.br/search?keyword=vivara","shopeeVende":"Não verificado","site":"https://www.vivara.com.br/","trocaArrep":"30 dias corridos","trocaArrepDias":30,"trocaDefeito":"30 dias (depois, conserto pela garantia)","trocaDefeitoDias":30,"trocaFacil":"Em parte","trocaObs":"Não há link de trocas no rodapé; as regras ficam dentro da Central de Ajuda e da Política de garantia. Troca pelo site vira crédito, uma única vez.","ttSeg":186800,"ttShop":false,"ttUser":"vivara"},"chilli-beans-loja-fisica":{"canais":{"chat":{"det":"Não encontrado","tem":"nao"},"email":{"det":"Não informado no site","tem":"nao"},"telefone":{"det":"0300-555-0300","tem":"sim"},"whatsapp":{"det":"(11) 3173-2050","tem":"sim"}},"contatoFacil":"Sim","contatoObs":"Menu \"atendimento\" no topo e Fale Conosco no rodapé, com WhatsApp e telefone. Também atende nas lojas físicas.","devolucao":"7 dias corridos","devolucaoDias":7,"faturamento":"R$ 1 bi","faturamentoAno":"2025","faturamentoFonte":"Exame via Central do Varejo (2026). Outra reportagem da Exame cita R$ 1,2 bi em 2025.","faturamentoValor":1000,"freteTroca":"Não informado","fundacao":1997,"historico":[{"mes":"Mai 2026","status":"Boa"},{"mes":"Jun 2026","status":"Boa"},{"mes":"Jul 2026","status":"Regular"},{"mes":"Ago 2026","status":"Regular"},{"mes":"Set 2026","status":"Regular"},{"mes":"Out 2026","status":"Regular"}],"igSeg":1544826,"igUser":"chillibeansoficial","levantadoEm":"2026-11-22","linkContato":"https://loja.chillibeans.com.br/central-de-atendimento","linkTrocas":"https://loja.chillibeans.com.br/central-de-atendimento/devolucoes","mlLink":"https://lista.mercadolivre.com.br/oculos-chilli-beans","mlObs":"Produtos da marca vendidos pela MELI Store Brasil e por revendedores","mlVende":"Sem loja oficial","nome":"Chilli Beans","nossa":false,"ordem":6,"raSlug":"chilli-beans-loja-fisica","shopeeLink":"https://shopee.com.br/search?keyword=chilli%20beans","shopeeVende":"Não verificado","site":"https://loja.chillibeans.com.br/","trocaArrep":"7 dias corridos","trocaArrepDias":7,"trocaDefeito":"180 dias (garantia dos óculos)","trocaDefeitoDias":180,"trocaFacil":"Sim","trocaObs":"\"Trocas e devoluções\" no menu de atendimento e no rodapé; as regras ficam em perguntas que abrem e fecham.","ttSeg":281400,"ttShop":false,"ttUser":"chillibeansoficial"}},"snapshots":{"saint-germain__2026-11-22":{"aguardando":0,"anosRA":"6 anos","atualizadoEm":"2026-11-23T00:45:00.000Z","avaliadas":1158,"data":"2026-11-22","empresa":"saint-germain","fonte":"reclameaqui","nota":6.2,"notaConsumidor":4.68,"periodo":"01/05/2026 a 31/10/2026","problema":"Produto não recebido (24,36%)","recebidas":2867,"reputacao":"Regular","resolvidas":62.3,"respondidas":100,"tempoHoras":32,"tempoResposta":"1 dia e 8 horas","totalReclamacoes":10104,"voltariam":45},"growth-supplementos__2026-11-22":{"aguardando":163,"anosRA":"15 anos","atualizadoEm":"2026-11-23T00:46:00.000Z","avaliadas":1878,"data":"2026-11-22","empresa":"growth-supplementos","fonte":"reclameaqui","nota":8.4,"notaConsumidor":6.99,"periodo":"01/05/2026 a 31/10/2026","problema":"Produto não recebido (33,3%)","recebidas":3738,"reputacao":"Ótima","resolvidas":92.9,"respondidas":95.2,"tempoHoras":237,"tempoResposta":"9 dias e 21 horas","totalReclamacoes":26576,"voltariam":79},"insider-store__2026-11-22":{"aguardando":0,"anosRA":"9 anos","atualizadoEm":"2026-11-23T02:00:00.000Z","avaliadas":955,"data":"2026-11-22","empresa":"insider-store","fonte":"reclameaqui","nota":8.9,"notaConsumidor":8.14,"periodo":"01/05/2026 a 31/10/2026","problema":"Produto não recebido (20,36%)","recebidas":1492,"reputacao":"RA1000","resolvidas":90.4,"respondidas":100,"tempoHoras":53,"tempoResposta":"2 dias e 5 horas","totalReclamacoes":18714,"voltariam":85.1},"minimal-club__2026-11-22":{"aguardando":5,"anosRA":"6 anos","atualizadoEm":"2026-11-23T02:00:00.000Z","avaliadas":265,"data":"2026-11-22","empresa":"minimal-club","fonte":"reclameaqui","nota":8.7,"notaConsumidor":7.65,"periodo":"01/05/2026 a 31/10/2026","problema":"Produto não recebido (24,68%)","recebidas":401,"reputacao":"RA1000","resolvidas":91.3,"respondidas":98,"tempoHoras":191,"tempoResposta":"7 dias e 23 horas","totalReclamacoes":4102,"voltariam":82.9},"wepink__2026-11-22":{"aguardando":2276,"anosRA":"5 anos","atualizadoEm":"2026-11-23T02:00:00.000Z","avaliadas":24825,"data":"2026-11-22","empresa":"wepink","fonte":"reclameaqui","nota":8.5,"notaConsumidor":7.12,"periodo":"01/05/2026 a 31/10/2026","problema":"Atraso na entrega (34,86%)","recebidas":84570,"reputacao":"RA1000","resolvidas":90.8,"respondidas":97.3,"tempoHoras":247,"tempoResposta":"10 dias e 7 horas","totalReclamacoes":280137,"voltariam":82.6},"vivara-joias-loja-virtual__2026-11-22":{"aguardando":2,"anosRA":"25 anos","atualizadoEm":"2026-11-23T02:00:00.000Z","avaliadas":1108,"data":"2026-11-22","empresa":"vivara-joias-loja-virtual","fonte":"reclameaqui","nota":8.3,"notaConsumidor":7.17,"periodo":"01/05/2026 a 31/10/2026","problema":"Atraso na entrega (19,61%)","recebidas":2304,"reputacao":"Ótima","resolvidas":88,"respondidas":99.9,"tempoHoras":66,"tempoResposta":"2 dias e 18 horas","totalReclamacoes":44196,"voltariam":75.8},"chilli-beans-loja-fisica__2026-11-22":{"aguardando":3,"anosRA":"22 anos","atualizadoEm":"2026-11-23T02:55:00.000Z","avaliadas":1673,"data":"2026-11-22","empresa":"chilli-beans-loja-fisica","fonte":"reclameaqui","nota":6,"notaConsumidor":4.64,"periodo":"01/05/2026 a 31/10/2026","problema":"Produto com defeito (22,78%)","recebidas":3729,"reputacao":"Regular","resolvidas":56.8,"respondidas":99.8,"tempoHoras":204,"tempoResposta":"8 dias e 12 horas","totalReclamacoes":27774,"voltariam":44.1}}};
const COLS = ['empresas','snapshots','jornada'];
/* formas de pagamento (levantado em 12/12/2026): entra nas empresas que ainda não têm */
const PAG = {"saint-germain": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "Selo no rodapé; sem desconto anunciado"}, "boleto": {"tem": "sim", "det": "Selo no rodapé"}, "cartao": {"tem": "sim", "det": "Visa, Mastercard, Amex, Diners, Elo, Hipercard, Aura, Discover"}, "parcelas": 6, "parcelasTxt": "Ex.: relógio de R$ 149,90 em 6x sem juros; máximo não informado", "descontoPct": null, "descontoTxt": "", "bnpl": {"tem": "nao", "det": "Não oferece"}, "outros": "—"}, "growth-supplementos": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "10% de desconto à vista"}, "boleto": {"tem": "sim", "det": "10% de desconto à vista"}, "cartao": {"tem": "sim", "det": "Visa, Mastercard, Amex, Diners, Elo, Hipercard, Aura"}, "parcelas": 6, "parcelasTxt": "“Compras em até 6x sem juros”", "descontoPct": 10, "descontoTxt": "No Pix ou no boleto", "bnpl": {"tem": "nao", "det": "Não oferece"}, "outros": "PayPal"}, "insider-store": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "Banner “+12% OFF no Pix”"}, "boleto": {"tem": "nd", "det": "Não aparece no site"}, "cartao": {"tem": "sim", "det": "Visa, Mastercard, Amex, Elo, Hipercard"}, "parcelas": null, "parcelasTxt": "Não aparece na página inicial", "descontoPct": 12, "descontoTxt": "No Pix", "bnpl": {"tem": "nao", "det": "Não aparece no site"}, "outros": "—"}, "minimal-club": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "+3% de desconto no Pix"}, "boleto": {"tem": "nd", "det": "Não aparece no site"}, "cartao": {"tem": "sim", "det": "Bandeiras não exibidas"}, "parcelas": 4, "parcelasTxt": "Até 4x sem juros (assinatura: até 12x no cartão)", "descontoPct": 3, "descontoTxt": "No Pix", "bnpl": {"tem": "nao", "det": "Não aparece no site"}, "outros": "—"}, "wepink": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "Desconto no Pix citado por site de cupons; % não confirmado"}, "boleto": {"tem": "nd", "det": "Não aparece no site"}, "cartao": {"tem": "sim", "det": "Produtos em 6x"}, "parcelas": 6, "parcelasTxt": "Ex.: R$ 35,90 em 6x de R$ 5,98", "descontoPct": null, "descontoTxt": "No Pix (% não confirmado)", "bnpl": {"tem": "nd", "det": "Não aparece no site"}, "outros": "—"}, "vivara-joias-loja-virtual": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "Pix no e-commerce desde 2021 (Adyen)"}, "boleto": {"tem": "nd", "det": "Citado por site de cupons; não confirmado no site"}, "cartao": {"tem": "sim", "det": "Bandeiras não exibidas na página inicial"}, "parcelas": null, "parcelasTxt": "Não aparece na página inicial", "descontoPct": null, "descontoTxt": "", "bnpl": {"tem": "nd", "det": "Pix parcelado citado por site de cupons; não confirmado"}, "outros": "—"}, "chilli-beans-loja-fisica": {"em": "2026-12-12", "pix": {"tem": "sim", "det": "“Desconto no Pix”; % não informado"}, "boleto": {"tem": "nd", "det": "Não aparece no site"}, "cartao": {"tem": "sim", "det": "Visa, Mastercard, Amex, Diners, Elo, Hipercard"}, "parcelas": 5, "parcelasTxt": "Banner: até 5x sem juros (alguns produtos 4x a 9x)", "descontoPct": null, "descontoTxt": "No Pix (% não informado)", "bnpl": {"tem": "sim", "det": "Pagaleve no site; Pix parcelado (DM) nas lojas físicas"}, "outros": "—"}};
const copia = o => JSON.parse(JSON.stringify(o));

function base(){
if(!DB.radar || typeof DB.radar !== 'object') DB.radar = {};
const b = DB.radar;
COLS.forEach(k => { if(!b[k] || typeof b[k] !== 'object' || Array.isArray(b[k])) b[k] = {}; });
if(!b.semeado){
Object.entries(SEED.empresas).forEach(([id, e]) => { if(!b.empresas[id]) b.empresas[id] = copia(e); });
Object.entries(SEED.snapshots).forEach(([id, s]) => { if(!b.snapshots[id]) b.snapshots[id] = copia(s); });
b.semeado = SEED.em;
}
Object.entries(PAG).forEach(([id, pg]) => { const e = b.empresas[id]; if(e && !e.pagamento){ e.pagamento = copia(pg); b.pagSemeado = pg.em; } });
return b;
}

/* ---------- ponte com a tela (radar.html) ---------- */
let OUV = {};
const docs = col => Object.entries(base()[col]).map(([id, d]) => ({ id, data: () => copia(d) }));
function avisar(){
Object.keys(OUV).forEach(col => OUV[col].forEach(cb => { try{ cb({ metadata:{ fromCache:false }, docs:docs(col) }); }catch(_){} }));
}
function gravar(){ base().alteradoEm = new Date().toISOString(); salvar(); avisar(); agendarEnvio(3000); }
const partes = p => { const i = String(p).indexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
function db(){
OUV = {};
return {
collection: col => ({
onSnapshot(cb){ (OUV[col] = OUV[col] || []).push(cb); setTimeout(() => { try{ cb({ metadata:{ fromCache:false }, docs:docs(col) }); }catch(_){} }, 0); return () => { OUV[col] = (OUV[col] || []).filter(x => x !== cb); }; },
async add(d){ if(!COLS.includes(col)) throw new Error('coleção'); const id = uid(); base()[col][id] = copia(d); gravar(); return { id }; }
}),
doc: path => { const [col, id] = partes(path); if(!COLS.includes(col) || !id) throw new Error('caminho');
return {
async set(d){ base()[col][id] = copia(d); gravar(); },
async update(d){ const at = base()[col][id]; if(!at) throw new Error('não existe'); Object.assign(at, copia(d)); gravar(); },
async delete(){ delete base()[col][id]; gravar(); enviar('radarGravar', col, id, null).catch(() => {}); }
}; }
};
}

/* ---------- cópia para o time ----------
O sistema "Radar de Concorrentes" (e a aba Jornada do cliente do Customer SG) mostra uma cópia do radar.
Só o radar sai daqui: nada mais da Agenda é enviado. */
const API_TIME = 'https://script.google.com/macros/s/AKfycby1MH_GPTRzOXmp_rRJpBmbHa8pUiwwb50QOITbOxN8Gmt4bBe-kJmkijujkw7UAXKm/exec';
const KENV = 'sg-radar-enviado';
async function enviar(fn, ...args){
const t = localStorage.getItem('sc-token'); if(!t) throw new Error('sem login');
const r = await fetch(API_TIME, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ fn, args:[t].concat(args) }) });
const j = await r.json(); if(!j.ok) throw new Error(j.erro || 'Erro'); return j.resultado;
}
let tEnv = 0, enviando = null, trouxeEm = 0;
function agendarEnvio(ms){ clearTimeout(tEnv); tEnv = setTimeout(enviarRadar, ms); }
/* quem tem o nível de edição no Radar de Concorrentes também altera: traz para a Agenda o que mudou lá */
async function trazerDoTime(){
const t = await enviar('radarLer'); trouxeEm = Date.now();
const b = base(), visto = b.vistoEm || '';
const novas = Object.entries(t.edicoes || {}).filter(([, em]) => em > visto);
if(!novas.length) return;
let mudou = false;
novas.forEach(([cam, em]) => {
const [col, id] = partes(cam); if(!COLS.includes(col) || !id) return;
const la = t[col][id], aqui = b[col][id], antes = JSON.stringify(aqui);
if(!la) delete b[col][id];
else if(col === 'empresas' && aqui) b[col][id] = Object.assign({}, aqui, copia(la), aqui.historico ? { historico:aqui.historico } : {}); // o histórico mensal vem da atualização diária
else if(col === 'snapshots' && aqui && String(aqui.atualizadoEm || '') > String(la.atualizadoEm || '')) return; // a nota mais nova vale
else b[col][id] = copia(la);
if(JSON.stringify(b[col][id]) !== antes) mudou = true;
});
b.vistoEm = novas.map(x => x[1]).sort().pop();
b.alteradoEm = new Date().toISOString(); salvar(); if(mudou) avisar();
}
function enviarRadar(){ return enviando || (enviando = enviarAgora().finally(() => { enviando = null; })); }
async function enviarAgora(){
if(!DB.radar || !localStorage.getItem('sc-token')) return;
const pendente = () => DB.radar.alteradoEm && localStorage.getItem(KENV) !== DB.radar.alteradoEm;
if(!pendente() && Date.now() - trouxeEm < 300000) return;
try{
await trazerDoTime();
if(!pendente()) return;
const b = base(), em = b.alteradoEm;
await enviar('radarImportar', { empresas:b.empresas, snapshots:b.snapshots, jornada:b.jornada, alteradoEm:em, vistoEm:b.vistoEm || '' });
localStorage.setItem(KENV, em);
if(DB.radar.alteradoEm !== em) agendarEnvio(3000);
}catch(e){ console.warn('Radar: cópia do time não atualizada agora.', e.message); }
}
window.addEventListener('sg-agenda-sync', e => { if(e.detail && e.detail.cls === 'ok') agendarEnvio(4000); });
agendarEnvio(12000);

/* ---------- aba ---------- */
const css = document.createElement('style');
css.textContent = `#aba-radar iframe{display:block;width:100%;min-height:600px;border:0;border-radius:18px;background:#fff}`;
document.head.appendChild(css);
const nav = document.querySelector('nav.abas');
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'radar'; bAba.setAttribute('aria-selected', 'false'); bAba.textContent = 'Radar de concorrentes';
const refA = nav && (nav.querySelector('[data-aba="pauta11"]') || nav.querySelector('[data-aba="datas"]') || nav.querySelector('[data-aba="projetos"]'));
if(refA) refA.after(bAba); else if(nav) nav.appendChild(bAba);
const sec = document.createElement('section'); sec.id = 'aba-radar'; sec.hidden = true;
(document.getElementById('aba-pauta11') || document.getElementById('aba-datas') || document.getElementById('aba-projetos') || document.getElementById('aba-objetivos')).after(sec);
let FR = null;
function abrirTela(){
if(FR) return;
FR = document.createElement('iframe');
FR.title = 'Radar de concorrentes'; FR.src = 'radar.html?v=3';
sec.appendChild(FR);
}
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'radar'; if(a === 'radar'){ base(); abrirTela(); } };
bAba.onclick = () => irAba('radar');

const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); try{ if(ABA === 'radar') avisar(); }catch(err){ console.error(err); } };

window.SG_radar = {
db,
altura(h){ if(FR && h) FR.style.height = Math.max(600, Math.ceil(h) + 4) + 'px'; },
async importar(d){
const b = base(); d = d || {};
Object.entries(d.empresas || {}).forEach(([id, e]) => { if(!b.empresas[id] && !e.nome) return; b.empresas[id] = Object.assign(b.empresas[id] || {}, copia(e)); });
Object.entries(d.snapshots || {}).forEach(([id, s]) => { b.snapshots[id] = copia(s); });
gravar(); await enviarRadar(); // espera a cópia do time: a tarefa diária fecha a aba logo depois
return { empresas:Object.keys(b.empresas).length, snapshots:Object.keys(b.snapshots).length, copiaDoTime:localStorage.getItem(KENV) === b.alteradoEm };
},
dados: () => copia(base()),
abrir: () => irAba('radar')
};
})();
