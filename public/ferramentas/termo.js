/* Emite o Termo de Confissão e Renegociação de Dívida (.docx) a partir do acordo aberto na tela e salva na pasta Renegociações */
(function(){
const carrega=src=>new Promise((ok,er)=>{if(window.docx)return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=er;document.head.appendChild(s)});
const BRL=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const DBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
function ext(n){const u=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],d=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],c=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
  const ate999=x=>{if(x===100)return'cem';const p=[];if(x>=100){p.push(c[Math.floor(x/100)]);x%=100}if(x>=20){p.push(d[Math.floor(x/10)]);x%=10;if(x)p.push(u[x])}else if(x)p.push(u[x]);return p.join(' e ')};
  const int=x=>{if(!x)return'zero';const p=[];const mi=Math.floor(x/1e6),mil=Math.floor(x%1e6/1000),r=x%1000;if(mi)p.push(mi===1?'um milhão':ate999(mi)+' milhões');if(mil)p.push(mil===1?'mil':ate999(mil)+' mil');if(r)p.push(ate999(r));return p.length>1&&(r<100||r%100===0)&&r?p.slice(0,-1).join(' ')+' e '+p[p.length-1]:p.join(' ')};
  const v=Math.round(n*100),re=Math.floor(v/100),ce=v%100;let s='';if(re)s=int(re)+(re===1?' real':(re%1e6===0?' de reais':' reais'));if(ce)s+=(s?' e ':'')+int(ce)+(ce===1?' centavo':' centavos');return s||'zero real'}

async function pasta(trocar=false){if(!window.showDirectoryPicker)return null;
  const db=await new Promise(r=>{const o=indexedDB.open('cbr-termos',1);o.onupgradeneeded=()=>o.result.createObjectStore('h');o.onsuccess=()=>r(o.result);o.onerror=()=>r(null)});
  const get=()=>db?new Promise(r=>{const q=db.transaction('h').objectStore('h').get('pasta');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}):null;
  let h=await get();if(trocar||h?.name!=='Negociações')h=null;
  if(h){const p=await h.requestPermission({mode:'readwrite'}).catch(()=>'denied');if(p!=='granted')h=null}
  if(!h){alert('Escolha a pasta "Negociações" (OneDrive > Beira Rio > Beira Rio ADM > Documentos > Contratos > Negociações). Só precisa fazer isso uma vez.');
    h=await window.showDirectoryPicker({mode:'readwrite',id:'negociacoes'}).catch(()=>null);
    if(h&&h.name!=='Negociações'){alert('Selecione a pasta Negociações dentro de Documentos > Contratos.');return null}
    if(h&&db)db.transaction('h','readwrite').objectStore('h').put(h,'pasta')}
  return h}

const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function dadosTermo(A0){
  const A=A0||window._salvaAcordoDados(),c=C.contrato;
  if(!A.parcelas||!A.parcelas.length)throw new Error('Defina as parcelas do acordo antes de emitir o termo.');
  let num=(A.termo||'').trim();if(!num){num=window.proxTermo();A.termo=num;const it=document.querySelector('#a_termo');if(it)it.value=num}
  const ces=(C.eventos||[]).filter(e=>e.tipo==='cessao'&&e.dados?.subtipo!=='credito'&&e.dados?.novos_titulares&&!/não informado/.test(e.dados.novos_titulares)).sort((a,b)=>String(b.data).localeCompare(String(a.data)))[0];
  const devT=ces?ces.dados.novos_titulares.split(/\s+e\s+/).map(n=>({nome:n.trim().toUpperCase(),cpf:''})):(c.compradores||[]).map(x=>({nome:x.nome,cpf:x.cpf||''}));
  const nn=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim(),sg=Array.isArray(A.signatarios)?A.signatarios:[];
  const sel=sg.length?devT.filter(d=>sg.some(n=>nn(n)===nn(d.nome))):devT;
  const dev=sel.length?sel:devT,outros=sel.length&&sel.length<devT.length?devT.filter(d=>!sel.includes(d)):[];
  const nome1=(dev[0]?.nome||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase()).replace(/\s(De|Da|Do|Dos|Das|E)\s/g,m=>m.toLowerCase());
  return {A,c,num,dev,outros,nome1}}
/* texto do termo em HTML (é o que aparece no editor) */
window.htmlTermo=function(A0){
  const {A,c,num,dev,outros}=dadosTermo(A0);
  const fcpf=s=>{const d=String(s||'').replace(/\D/g,'');return d.length===11?d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):'___.___.___-__'};
  const orig=A.titulos_origem.map(id=>C.titulos.find(t=>t.id==id)).filter(Boolean).sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento)));
  const L=orig.map(t=>{const k={...atrasoDe(t,A.data_acordo)};if(k.dias>0&&!k.isenta&&!(k.ho>0.004)&&typeof custoCobrancaAtual==='function'){k.ho=custoCobrancaAtual(k)}/* cobrança: 10% em toda parcela vencida do acordo (Luis, 16/12/2026), igual ao cálculo do acordo */const r=x=>Math.round(x*100)/100;const o={rot:t.rotulo,venc:DBR(t.vencimento),dias:k.dias,v:r(k.v),co:r(k.co),mu:r(k.mu),ju:r(k.ju),ho:r(k.ho)};o.tot=r(o.v+o.co+o.mu+o.ju+o.ho);return o});
  {/* arredondamento: diferença de poucos centavos entre a tabela e o valor confessado vai para o custo de cobrança da última parcela que tem custo */
    const t0=Math.round(L.reduce((s,x)=>s+x.tot,0)*100)/100,d0=Math.round((t0-Number(A.valor_acordado))*100)/100;const u=[...L].reverse().find(x=>x.ho>0);
    if(u&&d0&&Math.abs(d0)<=0.05){u.ho=Math.round((u.ho-d0)*100)/100;u.tot=Math.round((u.tot-d0)*100)/100}}
  const S=['v','co','mu','ju','ho','tot'].reduce((a,k)=>(a[k]=Math.round(L.reduce((s,x)=>s+x[k],0)*100)/100,a),{});
  const tot=Number(A.valor_acordado),dif=Math.round((S.tot-tot)*100)/100;
  const P=(x,al)=>`<p${al?` style="text-align:${al}"`:''}>${x}</p>`,T=x=>`<p style="text-align:left"><b>${x}</b></p>`,V='<p><br></p>';
  const tab=(W,H,rows,foot)=>`<table><tr>${H.map((h,i)=>`<th data-w="${W[i]}">${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map((x,i)=>`<td style="text-align:${i<2?'left':'right'}">${x}</td>`).join('')}</tr>`).join('')}${foot?`<tr class="tot">${foot.map((x,i)=>`<td style="text-align:${i<2?'left':'right'}"><b>${x}</b></td>`).join('')}</tr>`:''}</table>`;
  const tab1=tab([1500,1150,600,1200,1000,900,1000,1100,1250],['Parcela','Vencimento','Dias','Valor','Correção','Multa 2%','Juros 1% a.m.','Custo cobr. 10%','Total'],L.map(x=>[x.rot,x.venc,x.dias,BRL(x.v),x.co?BRL(x.co):'—',BRL(x.mu),BRL(x.ju),x.ho?BRL(x.ho):'—',BRL(x.tot)]),['Total','','',BRL(S.v),BRL(S.co),BRL(S.mu),BRL(S.ju),BRL(S.ho),BRL(S.tot)]);
  const tab2=tab([1500,3000,3000],['Parcela','Vencimento','Valor (R$)'],A.parcelas.map((x,i)=>[(i+1)+'/'+A.parcelas.length,DBR(x.vencimento),BRL(x.valor)]),['Total','',BRL(A.parcelas.reduce((s,x)=>s+Number(x.valor||0),0))]);
  const hoje=new Date(),dAss=`${hoje.getDate()} de ${MES[hoje.getMonth()]} de ${hoje.getFullYear()}`;
  /* singular quando só uma pessoa assina o termo */
  /* gênero de cada pessoa: o sexo do cadastro do cliente; sem cadastro, pelo primeiro nome */
  const dg=x=>String(x||'').replace(/\D/g,'');const NM=['LUCA','JOSHUA','NIKITA','JOSUÁ','BATISTA','JUCA','ÉDIPO'];
  const fem=x=>{const k=((typeof C!=='undefined'&&C&&C.clientes)||[]).find(c=>dg(c.cpf)&&dg(c.cpf)===dg(x.cpf)||String(c.nome||'').toUpperCase()===String(x.nome||'').toUpperCase());
    const sx=k&&typeof cliDados==='function'?String(cliDados(k).P?.sexo||''):'';if(/^f/i.test(sx))return true;if(/^m/i.test(sx))return false;
    const pn=String(x.nome||'').trim().split(/\s+/)[0].toUpperCase();return /A$/.test(pn)&&!NM.includes(pn)};
  const um=dev.length<2,F1=um&&fem(dev[0]),Fall=dev.length&&dev.every(fem);
  const DV=um?(F1?'DEVEDORA':'DEVEDOR'):(Fall?'DEVEDORAS':'DEVEDORES'),oDV=um?(F1?'a DEVEDORA':'o DEVEDOR'):(Fall?'as DEVEDORAS':'os DEVEDORES'),OD=um?(F1?'A DEVEDORA':'O DEVEDOR'):(Fall?'As DEVEDORAS':'Os DEVEDORES'),doDV=um?(F1?'da DEVEDORA':'do DEVEDOR'):(Fall?'das DEVEDORAS':'dos DEVEDORES'),vm=(s1,s2)=>um?s1:s2;
  const assin=(n,d)=>V+V+P('_____________________________________________','center')+P(`<b>${esc(n)}</b>`,'center')+P(esc(d),'center');
  return [
    `<h1 style="text-align:center">TERMO DE CONFISSÃO E RENEGOCIAÇÃO DE DÍVIDA</h1>`,P(`<b>Nº ${esc(num)}</b>`,'center'),
    P(`Referente ao Contrato nº ${c.numero} – Condomínio de Chácaras Beira Rio – Quadra ${c.quadra}, Lote ${c.lote}`,'center'),V,
    P('<b>CREDORA: </b>FCA CONSTRUTORA E INCORPORADORA LTDA, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº 46.228.347/0001-97, com sede na Via Gustavo Corção, nº 281, Q26, L01, Condomínio Amin Camargo, Goiânia/GO, neste ato por sua administradora de carteira, INERENTE GESTÃO IMOBILIÁRIA, autorizada à cobrança nos termos do contrato.'),
    P(`<b>${DV}: </b>`+esc(dev.map(x=>`${x.nome}, ${fem(x)?'inscrita':'inscrito'} no CPF sob o nº ${fcpf(x.cpf)}`).join('; '))+(um?`, já ${F1?'qualificada':'qualificado'} no Contrato de Origem.`:`, já ${Fall?'qualificadas':'qualificados'} no Contrato de Origem.`)),
    P(`As partes acima qualificadas, doravante denominadas CREDORA e ${DV}, celebram o presente Termo de Confissão e Renegociação de Dívida, que se regerá pelas cláusulas seguintes.`),
    T('CLÁUSULA PRIMEIRA – DO CONTRATO DE ORIGEM'),
    P(`${OD} ${um?(outros.length?'é cotitular':'é titular'):'são titulares'} dos direitos do Instrumento Particular de Contrato de Venda e Compra de Unidade de Lote de Terreno nº ${c.numero}, firmado em ${DBR(c.data_assinatura)}, referente à chácara situada na Rua ${esc(String(c.rua||'').replace(/^Rua\s+/i,''))}, Quadra ${c.quadra}, Lote ${c.lote}, do Condomínio de Chácaras Beira Rio, município de Varjão/GO, doravante "Contrato de Origem".`),
    T('CLÁUSULA SEGUNDA – DA CONFISSÃO DA DÍVIDA'),
    P(`${OD} ${vm('reconhece e confessa','reconhecem e confessam')}, de forma irrevogável e irretratável, dever à CREDORA a quantia líquida, certa e exigível de <b>R$ ${BRL(tot)} (${ext(tot)})</b>, apurada em ${DBR(A.data_acordo)}, correspondente às parcelas vencidas e não pagas do Contrato de Origem abaixo relacionadas, acrescidas dos encargos previstos nas cláusulas 10.2 (multa de 2%), 10.3 (juros de mora de 1% ao mês) e 10.4 (custo de cobrança de 10%) do Quadro Resumo do Contrato de Origem, e da correção anual pactuada:`),
    tab1,
    ...(Math.abs(dif)>=0.01?[P((dif>0?`Sobre o total apurado de R$ ${BRL(S.tot)} a CREDORA concede, por liberalidade, desconto de R$ ${BRL(dif)} nos encargos, resultando no valor confessado de `:`Ao total apurado de R$ ${BRL(S.tot)} foram acrescidos R$ ${BRL(-dif)} de encargos até a data do acordo, resultando no valor confessado de `)+`<b>R$ ${BRL(tot)}</b>.`)]:[]),
    P((()=>{/* o termo mostra a dívida como o cliente a vê: parcela de acordo antigo entra pela face; a cobrança de acordos anteriores é divisão interna e não aparece (R44) */const r=x=>Math.round(x*100)/100,sL=k=>r(L.reduce((s,x)=>s+(k==='v'?x.v+x.co:x[k]),0)),bate=Math.abs(r(L.reduce((s,x)=>s+x.tot,0))-Number(A.valor_acordado))<=0.05,h=r((A.cobranca_origens||[]).reduce((s,x)=>s+Number(x.centavos||0),0)/100);const pr=bate?sL('v'):r(A.principal+h),mu=bate?sL('mu'):A.multa,ju=bate?sL('ju'):A.juros,ho=bate?sL('ho'):r(A.honorarios-h);return `Composição do valor confessado: principal <b>R$ ${BRL(pr)}</b>; multa <b>R$ ${BRL(mu)}</b>; juros <b>R$ ${BRL(ju)}</b>; custo de cobrança <b>R$ ${BRL(ho)}</b>.`})()),
    T('CLÁUSULA TERCEIRA – DA FORMA DE PAGAMENTO'),
    P(`O valor confessado será pago em ${A.parcelas.length} parcela(s), por boleto bancário emitido pela administradora da CREDORA, nos valores e vencimentos abaixo:`),
    ...(()=>{const sp=Math.round(A.parcelas.reduce((s,x)=>s+Number(x.valor||0),0)*100)/100,jm=String(A.obs||'').match(/Juros de financiamento: ([\d.,]+)% a\.m\./);if(!(sp-tot>=0.01)||A.parcelas.length<2)return [];const s0=A.entrada_dividida&&A.parcelas.length>=3?2:1,e=A.parcelas.slice(0,s0).reduce((s,x)=>s+Number(x.valor||0),0);return [P(`${s0===2?`A entrada, de R$ ${BRL(e)}, paga nas parcelas 1 e 2,`:`A 1ª parcela, de R$ ${BRL(e)},`} é paga sem acréscimo. Sobre o saldo de R$ ${BRL(tot-e)} incidem juros de financiamento${jm?` de ${jm[1]}% ao mês`:''}, calculados pela Tabela Price, distribuídos nas ${A.parcelas.length-s0} parcelas seguintes, totalizando R$ ${BRL(sp-tot)} de juros e R$ ${BRL(sp)} a pagar.`)]})(),
    tab2,
    ...(A.reajuste_anual!==false&&A.parcelas.some(p=>p.vencimento>=(()=>{const d=String(A.data_acordo).slice(0,10),y=+d.slice(0,4);return (d.slice(5)==='01-01'?y+1:y+2)+'-01-01'})())?[P('Os valores da tabela são os valores iniciais. Completados 12 (doze) meses da data deste acordo, as parcelas que vencerem a partir do dia 1º de janeiro seguinte serão corrigidas na correção anual de janeiro, pelos critérios do Contrato de Origem, e assim a cada ano. Os boletos dessas parcelas serão emitidos com o valor atualizado.')]:[]),
    P('Parágrafo único. Nenhum valor é devido até o vencimento de cada parcela deste acordo; os encargos da Cláusula Quinta só incidem a partir do vencimento não pago.'),
    ...(outros.length?[
    T('CLÁUSULA QUARTA – DA AUSÊNCIA DE NOVAÇÃO E DA SOLIDARIEDADE'),
    P('O presente Termo não importa novação (art. 361 do Código Civil). Trata-se de confissão e parcelamento das parcelas relacionadas na Cláusula Segunda, que continuam regidas pelo Contrato de Origem até o pagamento integral deste acordo, quando então serão consideradas quitadas. Os encargos já vencidos (multa, juros, correção e custo de cobrança) integram o valor confessado.'),
    P(`Parágrafo primeiro. Permanece íntegra a responsabilidade solidária ${outros.length>1?'dos demais compradores':(fem(outros[0])?'da outra compradora':'do outro comprador')}, ${esc(outros.map(x=>x.nome+(x.cpf?', CPF '+fcpf(x.cpf):'')).join('; '))}, que não ${outros.length>1?'participam':'participa'} deste Termo e ${outros.length>1?'continuam obrigados':(fem(outros[0])?'continua obrigada':'continua obrigado')} pela dívida nos termos do Contrato de Origem. O parcelamento aqui concedido não ${outros.length>1?'os':(fem(outros[0])?'a':'o')} exonera nem agrava a sua situação (art. 278 do Código Civil), podendo a CREDORA, em caso de inadimplemento, exigir o saldo de qualquer dos devedores (art. 275 do Código Civil).`),
    P('Parágrafo segundo. Permanecem em pleno vigor todas as cláusulas do Contrato de Origem, inclusive as parcelas a vencer, a correção anual, a alienação fiduciária em garantia, que continua recaindo sobre a totalidade do imóvel, e as hipóteses de rescisão.')
    ]:[
    T('CLÁUSULA QUARTA – DA NOVAÇÃO'),
    P('As partes declaram, com ânimo de novar (arts. 360, I, e 361 do Código Civil), que a presente renegociação substitui as parcelas relacionadas na Cláusula Segunda, que se extinguem e dão lugar à obrigação ora assumida. Os encargos já vencidos (multa, juros, correção e custo de cobrança) passam a integrar o valor desta nova obrigação.'),
    P('Parágrafo único. A novação alcança somente as parcelas relacionadas na Cláusula Segunda. Permanecem em pleno vigor todas as demais cláusulas do Contrato de Origem, inclusive as parcelas a vencer, a correção anual, a alienação fiduciária em garantia e as hipóteses de rescisão.')]),
    T('CLÁUSULA QUINTA – DO ATRASO NO PAGAMENTO DESTE ACORDO'),
    P(`O atraso no pagamento de qualquer parcela deste acordo sujeitará ${oDV}, sobre o valor da parcela em atraso, a: (i) multa moratória de 2% (dois por cento); (ii) juros de mora de 1% (um por cento) ao mês, desde o vencimento até o efetivo pagamento; e (iii) após 30 (trinta) dias de atraso, custo de cobrança de 10% (dez por cento) sobre o débito, ou de 20% (vinte por cento) se houver cobrança judicial, nos termos da cláusula 10.4 do Contrato de Origem.`),
    P('Parágrafo primeiro. O atraso superior a 30 (trinta) dias de qualquer parcela deste acordo, ou de qualquer parcela a vencer do Contrato de Origem, acarretará o vencimento antecipado de todo o saldo deste acordo, independentemente de notificação, que poderá ser exigido de uma só vez, com os encargos acima.'),
    P(`Parágrafo segundo. O inadimplemento autoriza ainda a CREDORA, a seu critério e sem prejuízo da execução deste Termo, a adotar as medidas previstas no Contrato de Origem, inclusive a intimação para purgação da mora e a consolidação da propriedade na forma da Lei nº 9.514/1997, bem como a inclusão do nome ${doDV} nos órgãos de proteção ao crédito.`),
    T('CLÁUSULA SEXTA – DO TÍTULO EXECUTIVO'),
    P(`${OD} ${vm('reconhece','reconhecem')} o presente Termo como título executivo extrajudicial, nos termos do art. 784, III, do Código de Processo Civil, admitida a assinatura eletrônica, que dispensa testemunhas (art. 784, § 4º, do CPC, e Lei nº 14.063/2020). Este Termo constitui ato inequívoco de reconhecimento do débito para os fins do art. 202, VI, do Código Civil.`),
    T('CLÁUSULA SÉTIMA – DISPOSIÇÕES GERAIS'),
    P('a) A quitação do valor confessado somente se dará com a compensação de todas as parcelas deste acordo.'),
    P('b) A tolerância da CREDORA quanto a atrasos ou ao recebimento de valores fora do prazo é mera liberalidade e não implica renúncia, novação ou alteração deste Termo.'),
    P('c) Fica eleito o mesmo foro previsto no Contrato de Origem para dirimir qualquer questão oriunda deste Termo.'),
    P('E, por estarem justas e acordadas, as partes assinam o presente Termo, física ou eletronicamente, para que produza seus efeitos legais.'),V,
    P(`Goiânia/GO, ${dAss}.`,'right'),
    assin('FCA CONSTRUTORA E INCORPORADORA LTDA','CNPJ 46.228.347/0001-97 – por sua administradora Inerente Gestão Imobiliária'),
    ...dev.map(x=>assin(x.nome,'CPF '+fcpf(x.cpf))),V,
    P('<b>TESTEMUNHAS</b>','left'),P('1. ________________________  Nome: ______________________  CPF: ______________','left'),V,P('2. ________________________  Nome: ______________________  CPF: ______________','left')
  ].join('\n')};

/* converte o HTML (gerado ou editado) em Word */
async function htmlParaDocx(html,num){
  await carrega('/ferramentas/docx.js');
  const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,BorderStyle,ShadingType,ImageRun,Header,Footer,PageNumber,HorizontalPositionRelativeFrom,VerticalPositionRelativeFrom,TextWrappingType,HorizontalPositionAlign,VerticalPositionAlign}=window.docx;
  const F='Arial';const AL={center:AlignmentType.CENTER,right:AlignmentType.RIGHT,left:AlignmentType.LEFT,justify:AlignmentType.JUSTIFIED};
  const alDe=(el,def)=>{const a=(el.style&&el.style.textAlign)||el.getAttribute?.('align')||'';return AL[a]||def};
  const runs=(node,st,size)=>{const out=[];const walk=(n,s)=>{if(n.nodeType===3){const t=n.textContent.replace(/\s+/g,' ');if(t)out.push(new TextRun({text:t,font:F,size,bold:s.b,italics:s.i,underline:s.u?{}:undefined}));return}
      if(n.nodeType!==1)return;const tg=n.tagName,ns={...s};if(tg==='BR'){out.push(new TextRun({break:1,font:F,size}));return}
      if(tg==='B'||tg==='STRONG'||+n.style.fontWeight>=600||n.style.fontWeight==='bold')ns.b=true;if(tg==='I'||tg==='EM'||n.style.fontStyle==='italic')ns.i=true;if(tg==='U'||/underline/.test(n.style.textDecoration||''))ns.u=true;
      for(const k of n.childNodes)walk(k,ns)};for(const k of node.childNodes)walk(k,st);return out};
  const bd={style:BorderStyle.SINGLE,size:4,color:'999999'},borders={top:bd,bottom:bd,left:bd,right:bd};
  const kids=[];
  const bloco=(el)=>{const tg=el.tagName;
    if(tg==='TABLE'){const trs=[...el.querySelectorAll('tr')];if(!trs.length)return;const n0=trs[0].children.length;
      let W=[...trs[0].children].map(c=>+c.dataset.w||0);if(W.some(x=>!x))W=Array(n0).fill(Math.floor(9600/n0));
      kids.push(new Table({width:{size:W.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:W,rows:trs.map((tr,ri)=>new TableRow({tableHeader:ri===0&&tr.children[0]?.tagName==='TH',children:[...tr.children].map((td,i)=>{const th=td.tagName==='TH',tt=tr.classList.contains('tot');
        return new TableCell({borders,width:{size:W[i]||W[0],type:WidthType.DXA},shading:th?{fill:'E8EEF4',type:ShadingType.CLEAR,color:'auto'}:tt?{fill:'F4F6F8',type:ShadingType.CLEAR,color:'auto'}:undefined,margins:{top:40,bottom:40,left:70,right:70},
          children:[new Paragraph({alignment:alDe(td,th?AlignmentType.CENTER:AlignmentType.RIGHT),children:runs(td,{b:th},17)})]})})}))}));
      kids.push(new Paragraph({spacing:{after:80},children:[]}));return}
    if(tg==='UL'||tg==='OL'){[...el.children].forEach((li,i)=>kids.push(new Paragraph({spacing:{after:80,line:276},alignment:AlignmentType.JUSTIFIED,children:[new TextRun({text:(tg==='OL'?(i+1)+'. ':'• '),font:F,size:20}),...runs(li,{},20)]})));return}
    if(tg==='DIV'&&[...el.children].some(x=>/^(P|TABLE|DIV|H\d|UL|OL)$/.test(x.tagName))){[...el.childNodes].forEach(x=>x.nodeType===1?bloco(x):x.textContent.trim()&&kids.push(new Paragraph({children:[new TextRun({text:x.textContent.trim(),font:F,size:20})]})));return}
    const h1=tg==='H1',h=/^H\d$/.test(tg);
    kids.push(new Paragraph({spacing:{after:h1?60:120,line:276},alignment:alDe(el,h1?AlignmentType.CENTER:AlignmentType.JUSTIFIED),children:runs(el,{b:h},h1?26:20)}))};
  const box=document.createElement('div');box.innerHTML=html;
  for(const x of box.childNodes){if(x.nodeType===1)bloco(x);else if(x.textContent.trim())kids.push(new Paragraph({children:[new TextRun({text:x.textContent.trim(),font:F,size:20})]}))}
  const wm=new Uint8Array(await (await fetch('/ferramentas/wm.png')).arrayBuffer());
  const doc=new Document({sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1134,right:1134}}},
    headers:{default:new Header({children:[new Paragraph({children:[new ImageRun({type:'png',data:wm,transformation:{width:330,height:463},floating:{horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,align:HorizontalPositionAlign.CENTER},verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,align:VerticalPositionAlign.CENTER},behindDocument:true,wrap:{type:TextWrappingType.NONE}}})]})]})},
    footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:'Termo de Confissão e Renegociação de Dívida nº '+num+'   ·   ',font:F,size:15,color:'888888'}),new TextRun({children:['Página ',PageNumber.CURRENT,' de ',PageNumber.TOTAL_PAGES],font:F,size:15,color:'888888'})]})]})},
    children:kids}]});
  return Packer.toBlob(doc)}
window.htmlParaDocx=htmlParaDocx;

window.emitirTermo=async function(A0,modo,htmlPronto){
  let d;try{d=dadosTermo(A0)}catch(e){alert(e.message);return}
  const {c,num,nome1}=d;const html=htmlPronto||window.htmlTermo(d.A);
  const blob=await htmlParaDocx(html,num);
  const pastaNome=`${num} - Q${c.quadra} L${c.lote} - ${nome1}`.replace(/[\\/:*?"<>|]/g,''),arq=`${num} - Termo de Renegociação - ${nome1}.docx`.replace(/[\\/:*?"<>|]/g,'');
  const h=null;window._pastaTermo=null;
  if(h){try{const sub=await h.getDirectoryHandle(pastaNome,{create:true});const f=await sub.getFileHandle(arq,{create:true});const w=await f.createWritable();await w.write(blob);await w.close();
      alert(`Termo ${num} salvo em Renegociações\\${pastaNome}\\${arq}.`);return true}catch(e){console.error(e)}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=arq;a.click();
  return true};
window.escolhePastaTermo=async()=>{window._pastaTermo=await pasta(true);return !!window._pastaTermo};
/* ===== arquivos do termo: Word e PDF (o PDF é gerado aqui mesmo, com a marca d'água) ===== */
const carregaJS=src=>new Promise((ok,er)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=er;document.head.appendChild(s)});
const CSS_PDF=`*{box-sizing:border-box}body{margin:0;background:#fff}#t{width:643px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.45;text-align:justify;color:#000}p{margin:0 0 8px}h1{font-size:17px;text-align:center;margin:0 0 8px}table{display:table!important;table-layout:fixed;border-collapse:collapse;width:100%!important;margin:6px 0}thead{display:table-header-group!important}tbody{display:table-row-group!important}tr{display:table-row!important}td,th{display:table-cell!important;width:auto!important;border:1px solid #999;padding:3px 4px;font-size:9.5px;white-space:normal!important;overflow-wrap:break-word}th{background:#e8eef4;white-space:normal}tr.tot td{background:#f1f5f9}`;
async function pdfBlob(html){
  if(!window.html2canvas)await carregaJS('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  if(!window.jspdf)await carregaJS('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:1200px;border:0';document.body.appendChild(fr);
  try{
    const dc=fr.contentDocument;dc.open();dc.write(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS_PDF}</style></head><body><div id="t">${html}</div></body></html>`);dc.close();
    await new Promise(r=>setTimeout(r,150));try{await dc.fonts.ready}catch(e){}
    const t=dc.getElementById('t');const SC=2,PXMM=643/170,PAG=Math.floor(257*PXMM);
    const cv=await window.html2canvas(t,{scale:SC,backgroundColor:'#ffffff',windowWidth:800,useCORS:true});
    const tot=t.offsetHeight,base=t.getBoundingClientRect().top;
    const fins=[...t.querySelectorAll('p,h1,tr,br,table')].map(e=>{const r=e.getBoundingClientRect();return r.bottom-base}).filter(x=>x>0).sort((x,y)=>x-y);
    const cortes=[];let ini=0;
    while(ini<tot-1){const lim=ini+PAG;if(lim>=tot){cortes.push([ini,tot]);break}
      const c=fins.filter(x=>x>ini+PAG*0.5&&x<=lim).pop()||lim;cortes.push([ini,c]);ini=c}
    const wm=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='/ferramentas/wm.png'});
    const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
    /* marca d'água por BAIXO do texto: página branca -> logo bem clara -> texto por cima (multiplicar: o preto continua preto) */
    const K=SC*PXMM,HP=Math.ceil(257*K);
    cortes.forEach(([y0,y1],k)=>{if(k)pdf.addPage();
      const h=Math.ceil((y1-y0)*SC),pc=document.createElement('canvas');pc.width=cv.width;pc.height=HP;const g=pc.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,pc.width,HP);
      if(wm){g.globalAlpha=0.38;g.drawImage(wm,(61-20)*K,(62-20)*K,88*K,145*K);g.globalAlpha=1}
      g.globalCompositeOperation='multiply';g.drawImage(cv,0,Math.floor(y0*SC),cv.width,h,0,0,cv.width,h);g.globalCompositeOperation='source-over';
      pdf.addImage(pc.toDataURL('image/jpeg',0.82),'JPEG',20,20,170,257)});
    return pdf.output('blob')}
  finally{fr.remove()}
}
async function arquivosTermo(A0,htmlPronto){
  const d=dadosTermo(A0);const {c,num,nome1}=d;const html=htmlPronto||window.htmlTermo(d.A);
  const pastaNome=`${num} - Q${c.quadra} L${c.lote} - ${nome1}`.replace(/[\\/:*?"<>|]/g,''),base=`${num} - Termo de Renegociação - ${nome1}`.replace(/[\\/:*?"<>|]/g,'');
  return {num,pastaNome,base,html};
}
/* Word ou PDF: o usuário escolhe onde salvar */
window.salvaTermoComo=async function(A0,htmlPronto,tipo){
  let F;try{F=await arquivosTermo(A0,htmlPronto)}catch(e){alert(e.message);return}
  const nome=F.base+(tipo==='pdf'?'.pdf':'.docx');let fh=null;
  if(window.showSaveFilePicker){try{fh=await window.showSaveFilePicker({suggestedName:nome,types:[tipo==='pdf'?{description:'PDF',accept:{'application/pdf':['.pdf']}}:{description:'Word',accept:{'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx']}}]})}catch(e){if(e.name==='AbortError')return}}
  const blob=tipo==='pdf'?await pdfBlob(F.html):await htmlParaDocx(F.html,F.num);
  if(fh){const w=await fh.createWritable();await w.write(blob);await w.close();return true}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;a.click();return true};
/* registra o termo (Word + PDF) na pasta Renegociações do OneDrive: Renegociações\<nº - Qx Ly - Nome>\ */
window.gravaTermoNaPasta=async function(A0,htmlPronto,h){
  let F;try{F=await arquivosTermo(A0,htmlPronto)}catch(e){return {erro:e.message}}
  h=h||await pasta();if(!h)return {erro:'pasta Negociações não escolhida'};
  try{const p=await h.queryPermission({mode:'readwrite'});if(p!=='granted'){const p2=await h.requestPermission({mode:'readwrite'});if(p2!=='granted')return {erro:'sem permissão para gravar na pasta'}}}catch(e){}
  try{const sub=await h.getDirectoryHandle(F.pastaNome,{create:true});
    for(const [ext,blob] of [['.docx',await htmlParaDocx(F.html,F.num)],['.pdf',await pdfBlob(F.html)]]){const f=await sub.getFileHandle(F.base+ext,{create:true});const w=await f.createWritable();await w.write(blob);await w.close()}
    return {ok:true,caminho:h.name+'\\'+F.pastaNome}}
  catch(e){return {erro:(e.name||'')+': '+(e.message||e)}}};
window.pastaRenegociacoes=pasta;
window.pdfBlobInerente=pdfBlob;window.extensoReais=ext;
window.termoBlobs=async(A0,htmlPronto)=>{const F=arquivosTermo(A0,htmlPronto);const f=await F;return {pastaNome:f.pastaNome,base:f.base,docx:await htmlParaDocx(f.html,f.num),pdf:await pdfBlob(f.html)}};
/* PDF do termo: abre o termo numa janela já com a marca d'água e manda imprimir — escolher "Salvar como PDF" */
window.pdfDoTermo=async function(A0,htmlPronto,w){
  let d;try{d=dadosTermo(A0)}catch(e){if(w)w.close();alert(e.message);return}
  const {c,num,nome1}=d;const html=htmlPronto||window.htmlTermo(d.A);
  const titulo=`${num} - Termo de Renegociação - ${nome1}`.replace(/[\\/:*?"<>|]/g,'');
  w=w||window.open('','_blank');if(!w)return alert('Libere as janelas (pop-ups) para este site para gerar o PDF.');
  w.document.open();w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${titulo}</title><style>body{font-family:Arial;font-size:12.5px;line-height:1.45;text-align:justify;margin:0}p{margin:0 0 8px}table{display:table!important;table-layout:fixed;border-collapse:collapse;width:100%!important;margin:6px 0}thead{display:table-header-group!important}tbody{display:table-row-group!important}tr{display:table-row!important}td,th{border:1px solid #999;padding:3px 5px;font-size:11px}th{background:#e8eef4}.wm{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:330px;z-index:-1;opacity:.9}@page{size:A4;margin:20mm}</style></head><body><img class="wm" src="${location.origin}/ferramentas/wm.png">${html}<script>onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);w.document.close();return true};
})();
