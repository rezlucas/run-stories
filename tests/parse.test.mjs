// Testes do leitor de texto e das contas. Rodar com: node tests/parse.test.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.split('/*<pure>*/')[1].split('/*</pure>*/')[0];
const P=new Function(code+';return {parseText,parseSplits,build,checks,parseTime,fP,fT,splitText,kindOf};')();
const {parseText,parseSplits,build,checks,parseTime,fP,kindOf}=P;

let ok=0,fail=0;
const t=(name,fn)=>{try{fn();ok++;console.log('ok  ',name)}catch(e){fail++;console.log('FAIL',name,'\n     ',e.message.split('\n').join('\n      '))}};
const has=(o,exp)=>{for(const k in exp)assert.deepEqual(o[k],exp[k],`${k}: esperado ${JSON.stringify(exp[k])}, veio ${JSON.stringify(o[k])}\n      tudo: ${JSON.stringify(o)}`)};

/* ---------- tempo ---------- */
t('parseTime formatos',()=>{
  const c={'52:13':3133,'1:02:34':3754,"5'13":313,'52.13':3133,'1h 2m':3720,'1h02':3720,'52m 13s':3133,'52m13s':3133,'52min 13s':3133,'52min':3120,'45 min':2700,'1h 02min 34s':3754,'5:13 /km':313};
  for(const k in c)assert.equal(parseTime(k),c[k],k);
});

/* ---------- figurinha e prints do app ---------- */
t('figurinha Strava: rótulos em cima, valores embaixo numa linha',()=>has(parseText('Distância Ritmo Tempo\n10,02km 5:13/km 52m13s\nSTRAVA'),{km:10.02,tempo:'52:13',ritmo:'5:13'}));
t('figurinha sem /km (ritmo antes do tempo) não troca tempo por ritmo',()=>has(parseText('Distância Ritmo Tempo\n10,02 km 5:13 52:13'),{km:10.02,tempo:'52:13',ritmo:'5:13'}));
t('só números, ritmo primeiro e sem rótulos',()=>has(parseText('10,02 km\n5:13 /km\n52:13'),{km:10.02,tempo:'52:13',ritmo:'5:13'}));
t('só números, sem /km: maior tempo é o total',()=>{const o=parseText('10,02 km 5:13 52:13');has(o,{km:10.02,tempo:'52:13'})});
t('erro de leitura /krn e 5.13',()=>has(parseText('10,02 km\n5.13 /krn\n52:13'),{km:10.02,ritmo:'5:13',tempo:'52:13'}));
t('letra O no lugar de zero',()=>has(parseText('Distância\n1O,O2 km\nTempo\n52:13'),{km:10.02,tempo:'52:13'}));
t('figurinha em inglês com 1h 2m',()=>has(parseText('Distance Pace Time\n12.40 km 5:03 /km 1h 2m'),{km:12.4,ritmo:'5:03',tempo:'1:02:00'}));
t('app em 2 colunas',()=>has(parseText('Distância Ritmo médio\n10,02 km 5:13 /km\nTempo em movimento Ganho de elevação\n52:13 85 m\nCalorias Frequência cardíaca média\n640 Cal 152 bpm'),{km:10.02,ritmo:'5:13',tempo:'52:13',elev:85,cal:640,fc:152}));
t('app em 2 colunas, ordem trocada',()=>has(parseText('Ganho de elevação Tempo em movimento\n85 m 52:13\nRitmo médio Distância\n5:13 /km 10,02 km'),{km:10.02,ritmo:'5:13',tempo:'52:13',elev:85}));
t('app: rótulo em cima, valor embaixo',()=>has(parseText('Corrida da manhã\nHoje às 07:12\nDistância\n10,02 km\nRitmo médio\n5:13 /km\nTempo em movimento\n52:13\nGanho de elevação\n85 m\nTempo decorrido\n55:01\nCalorias\n640 Cal'),{km:10.02,ritmo:'5:13',tempo:'52:13',elev:85,cal:640,sport:'run'}));
t('horário do dia não vira tempo',()=>has(parseText('Hoje às 07:12\n5,00 km\n25:30'),{km:5,tempo:'25:30'}));
t('site strava.com pt: valor em cima, rótulo embaixo',()=>has(parseText('Corrida da manhã\n13 de dezembro de 2026 às 07:12\n10,02 km\nDistância\n52:13\nTempo em movimento\n5:13 /km\nRitmo\n85 m\nElevação\n640\nCalorias'),{km:10.02,tempo:'52:13',ritmo:'5:13',elev:85,cal:640,data:'13 dez 2026',sport:'run'}));
t('site strava.com en: valor e rótulo na mesma linha',()=>has(parseText('Morning Run\nDecember 13, 2026\n10.02 km Distance\n52:13 Moving Time\n5:13 /km Pace\n85 m Elevation\nAvg Heart Rate 152 bpm'),{km:10.02,tempo:'52:13',ritmo:'5:13',elev:85,fc:152,data:'13 dez 2026'}));
t('tempo decorrido não ganha do tempo em movimento',()=>has(parseText('Tempo decorrido 55:01\nTempo em movimento 52:13\nDistância 10,02 km'),{tempo:'52:13'}));
t('meia maratona numa linha',()=>has(parseText('21,1 km 1:49:30 5:11 /km'),{km:21.1,tempo:'1:49:30',ritmo:'5:11'}));
t('tempo lido errado é corrigido pelo ritmo × distância',()=>has(parseText('Distância 10,02 km\nRitmo 5:13 /km\nTempo 5:31\n52:13'),{tempo:'52:13'}));
t('milhas viram km',()=>{const o=parseText('6.22 mi\n8:24 /mi\n52:13');assert.ok(Math.abs(o.km-10.01)<.02,o.km);has(o,{ritmo:'5:13',tempo:'52:13'})});

/* ---------- outras modalidades ---------- */
t('pedal',()=>has(parseText('Pedal de sábado\nDistância\n42,1 km\nTempo em movimento\n1:25:00\nVelocidade média\n29,7 km/h\nElevação\n320 m\nPotência média\n185 W'),{km:42.1,tempo:'1:25:00',vel:'29,7',elev:320,watts:185,sport:'ride'}));
t('pedal sem palavra-chave: km/h sem ritmo',()=>has(parseText('Distance 42.1 km\nMoving Time 1:25:00\nAvg Speed 29.7 km/h'),{sport:'ride',vel:'29,7'}));
t('crossfit rótulo em cima',()=>has(parseText('Crossfit\nTempo\n45:12\nCalorias\n520\nFC média\n152 bpm\nFC máx\n181 bpm'),{tempo:'45:12',cal:520,fc:152,fcmax:181,sport:'cross'}));
t('trilha detectada',()=>has(parseText('Corrida em trilha\n18,6 km\n2:41:10\n+1.240 m'),{sport:'trail',km:18.6,tempo:'2:41:10'}));
t('calorias com milhar',()=>has(parseText('Calorias\n1.520'),{cal:1520}));

/* ---------- parciais ---------- */
t('tela de parciais do app',()=>{
  const o=parseText('Parciais\nKm Ritmo Elev\n1 5:12 3\n2 5:05 -1\n3 5:01 0\n4 4:59 2\n0,4 4:48 1');
  assert.equal(o.ritmo,undefined,'ritmo não pode vir da tabela');assert.equal(o.tempo,undefined,'tempo não pode vir da tabela');
  assert.equal(o.parciais,'1  5:12\n2  5:05\n3  5:01\n4  4:59\n0,4  4:48');
});
t('parciais com barras e lixo da leitura',()=>assert.equal(parseSplits('Km | Ritmo | Elev\n1 | 5:12 ▬▬▬ | 3\n2 | 5:05 ▬▬▬▬ | -1\n3 | 5:01 | 0',{strict:true}).length,3));
t('parciais do site com /km',()=>assert.deepEqual(parseSplits('Km\tRitmo\tElev\n1\t5:12 /km\t3 m\n2\t5:05 /km\t-1 m').map(r=>fP(r.p)),['5:12','5:05']));
t('lista com vírgula',()=>assert.deepEqual(parseSplits('5:12, 5:05, 5:01').map(r=>fP(r.p)),['5:12','5:05','5:01']));
t('parciais com ponto (leitura)',()=>assert.deepEqual(parseSplits('1 5.12\n2 5.05').map(r=>fP(r.p)),['5:12','5:05']));
t('pedal: km/h por linha',()=>assert.deepEqual(parseSplits('1 32,5\n2 31,0\n3 30,2',{ride:true}).map(r=>Math.round(3600/r.p*10)/10),[32.5,31,30.2]));
t('pedal: lista simples',()=>assert.equal(parseSplits('32,5; 31,0; 30,2',{ride:true}).length,3));
t('melhores esforços não viram parciais',()=>assert.equal(parseSplits('1 km 4:48\n5 km 25:10',{strict:true}).length,0));
t('tempo h:mm:ss na linha não vira parcial',()=>assert.deepEqual(parseSplits('1 0:05:12 5:12\n2 0:10:17 5:05').map(r=>fP(r.p)),['5:12','5:05']));

/* ---------- contas do treino ---------- */
t('ritmo calculado e último km parcial',()=>{
  const d=build({km:'12,40',tempo:'1:02:34',parciais:'5:12, 5:05, 5:01, 4:59, 5:04, 5:07, 4:58, 4:56, 5:01, 5:03, 4:55, 4:48, 4:50'},'run');
  assert.equal(fP(d.pace),'5:03');assert.equal(d.splits.length,13);assert.equal(d.splits[12].n,'0,4');assert.equal(d.splits[12].len,.4);
});
t('parciais com número da linha mantêm o rótulo',()=>{const d=build({km:'5,4',tempo:'27:00',parciais:'1  5:00\n2  5:00\n3  5:00\n4  5:00\n5  5:00\n0,4  5:00'},'run');assert.deepEqual(d.splits.map(s=>s.n),['1','2','3','4','5','0,4'])});
t('ritmo digitado tem prioridade',()=>assert.equal(fP(build({km:'10',tempo:'52:13',ritmo:'5:13'},'run').pace),'5:13'));
t('hybrid não calcula ritmo pelo tempo total',()=>assert.equal(build({km:'8',tempo:'1:18:24'},'hybrid').pace,0));
t('velocidade do pedal',()=>assert.equal(build({km:'84,20',tempo:'2:58:40'},'ride').speed.toFixed(1),'28.3'));

/* ---------- avisos ---------- */
t('aviso: ritmo não bate',()=>assert.match(checks(build({km:'10',tempo:'52:13',ritmo:'5:40'},'run')).join(),/não bate/));
t('aviso: tempo trocado pelo ritmo',()=>assert.match(checks(build({km:'10,02',tempo:'5:13'},'run')).join(),/parece errado/));
t('aviso: parciais de outro treino',()=>assert.match(checks(build({km:'5',tempo:'25:00',parciais:'5:12, 5:05, 5:01, 4:59, 5:04, 5:07, 4:58, 4:56, 5:01, 5:03'},'run')).join(),/outro treino/));
t('sem aviso quando bate (1h 2m perde segundos)',()=>assert.deepEqual(checks(build({km:'12,40',tempo:'1:02:00',ritmo:'5:03'},'run')),[]));
t('sem aviso no exemplo',()=>assert.deepEqual(checks(build({km:'12,40',tempo:'1:02:34',parciais:'5:12, 5:05, 5:01, 4:59, 5:04, 5:07, 4:58, 4:56, 5:01, 5:03, 4:55, 4:48, 4:50'},'run')),[]));

/* ---------- nome do treino ---------- */
t('nome no app: atleta, data, nome',()=>has(parseText('Lucas Rezende\nHoje às 07:12 · São Paulo, SP\nMeia Maratona do Rio\nDistância\n21,10 km\nTempo em movimento\n1:49:30'),{titulo:'Meia Maratona do Rio',km:21.1,tempo:'1:49:30'}));
t('nome antes da data',()=>has(parseText('Corrida da manhã\nHoje às 07:12\nDistância\n10,02 km'),{titulo:'Corrida da manhã'}));
t('nome com números',()=>has(parseText('Lucas\n13 de dezembro de 2026\nTiros 8x400\nDistância 8,1 km\nTempo 42:10'),{titulo:'Tiros 8x400'}));
t('nome com rótulo dentro (Treino de ritmo)',()=>has(parseText('Treino de ritmo\n10,00 km\n48:00'),{titulo:'Treino de ritmo'}));
t('figurinha não inventa nome',()=>assert.equal(parseText('Distância Ritmo Tempo\n10,02km 5:13/km 52m13s\nSTRAVA').titulo,undefined));
t('tela de parciais não inventa nome',()=>assert.equal(parseText('Parciais\nKm Ritmo Elev\n1 5:12 3\n2 5:05 -1').titulo,undefined));
t('tipo pelo nome',()=>{
  const c=[['Meia Maratona do Rio',21.1,'half','MEIA MARATONA'],['Maratona de São Paulo',42.2,'marathon','MARATONA'],['10K Tribuna',10.05,'race','PROVA 10K'],['Corrida de rua do bairro',5.02,'race','PROVA 5K'],['Tiros 8x400',8,'int','TIROS'],['Longão de domingo',21,'long','LONGÃO'],['Treino regenerativo',6,'easy','REGENERATIVO'],['Corrida matinal',10,'',''],['Ultra Trail 50k',50,'ultra','ULTRA 50K'],['Treino de subida',8,'hill','SUBIDA']];
  for(const [n,km,k,w] of c){const r=kindOf(n,'run',km,'auto');assert.equal(r.k,k,n);assert.equal(r.word,w,n)}
  assert.equal(kindOf('Fran','cross',0,'auto').k,'bench');assert.equal(kindOf('HYROX São Paulo','hybrid',8,'auto').word,'PROVA HYROX');
  assert.equal(kindOf('Longão','run',20,'none').k,'');assert.equal(kindOf('Corrida matinal','run',10,'race').word,'PROVA 10K');
  assert.equal(kindOf('Tiros 10x1km','run',12,'auto').rep,'10X1KM');
});

console.log(`\n${ok} ok, ${fail} falharam`);
process.exit(fail?1:0);
