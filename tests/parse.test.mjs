// Testes do leitor de texto e das contas. Rodar com: node tests/parse.test.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.split('/*<pure>*/')[1].split('/*</pure>*/')[0];
const P=new Function(code+';return {parseText,parseSplits,build,checks,parseTime,fP,fT,splitText,kindOf,fromStrava,decodePoly,exParse,exT,exLine,exD,exR,repSum,fDist,exVal,MURPH,ytId,songOf,parseDate,sameWeek,nearMonth};')();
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

/* ---------- treino vindo da API do Strava ---------- */
const {fromStrava,decodePoly}=P;
t('polyline do Strava/Google',()=>{const p=decodePoly('_p~iF~ps|U_ulLnnqC_mqNvxq`@');assert.deepEqual(p.map(x=>x.map(v=>+v.toFixed(3))),[[38.5,-120.2],[40.7,-120.95],[43.252,-126.453]])});
const RUN={name:'Corrida da manhã',sport_type:'Run',workout_type:0,start_date_local:'2026-12-14T07:12:00Z',distance:10020,moving_time:3133,elapsed_time:3301,total_elevation_gain:85.4,average_heartrate:152.3,max_heartrate:178,calories:640,average_cadence:86,gear:{name:'Tênis azul'},
  splits_metric:[...Array.from({length:10},(_,i)=>({distance:1000+i,moving_time:310+i,elapsed_time:320})),{distance:20,moving_time:6,elapsed_time:6}],map:{polyline:'_p~iF~ps|U_ulLnnqC_mqNvxq`@'}};
t('Strava: corrida com todos os dados',()=>{const g=fromStrava(RUN,{distance:[0,5000,10020],altitude:[700,720,705]});
  has(g.o,{sport:'run',titulo:'Corrida da manhã',tempo:'52:13',data:'14 dez 2026',km:10.02,ritmo:'5:13',elev:85,fc:152,fcmax:178,cal:640,cad:172,equip:'Tênis azul'});
  assert.equal(g.o.parciais.split('\n').length,10,'parcial de 20 m é ignorada');assert.equal(g.route.length,3);assert.deepEqual(g.prof[0],[0,700]);
  const d=build(g.o,'run',g);assert.equal(d.km,10.02);assert.equal(Math.round(d.sec),3133);assert.equal(d.splits.length,10)});
t('Strava: prova usa o tempo total',()=>has(fromStrava({...RUN,workout_type:1}).o,{tempo:'55:01',ritmo:'5:29'}));
t('Strava: última parcial incompleta',()=>{const g=fromStrava({...RUN,splits_metric:[{distance:1000,moving_time:300},{distance:1000,moving_time:310},{distance:420,moving_time:126}]});assert.match(g.o.parciais,/0,4/)});
t('Strava: pedal com velocidade e potência',()=>has(fromStrava({name:'Pedal',sport_type:'GravelRide',distance:84200,moving_time:10720,average_watts:182.4,average_cadence:86}).o,{sport:'ride',km:84.2,vel:'28,3',watts:182,cad:86,tempo:'2:58:40'}));
t('Strava: trail e crossfit',()=>{has(fromStrava({sport_type:'TrailRun',distance:18600,moving_time:9670}).o,{sport:'trail'});
  const c=fromStrava({name:'Fran',sport_type:'Crossfit',distance:0,moving_time:400,elapsed_time:462,calories:210}).o;has(c,{sport:'cross',tempo:'7:42',cal:210});assert.equal(c.km,undefined)});
t('Strava: hyrox pelo nome',()=>has(fromStrava({name:'HYROX São Paulo',sport_type:'Workout',distance:8000,moving_time:5000,elapsed_time:5050}).o,{sport:'hybrid',tempo:'1:24:10',km:8}));
t('Strava: sem mapa e sem dados opcionais',()=>{const g=fromStrava({name:'Esteira',sport_type:'Run',distance:5000,moving_time:1500,map:{polyline:null,summary_polyline:''}});assert.equal(g.route,null);assert.equal(g.prof,null);has(g.o,{ritmo:'5:00'})});

/* ---------- exercícios (crossfit e hybrid) ---------- */
const {exParse,exT,exLine}=P;
t('exercícios: nome e tempo opcional',()=>assert.deepEqual(exParse('Thruster 43 kg  3:05\nPull-up\n21-15-9 · 4:10\nRun 1 - 1:02:10'),[{name:'Thruster 43 kg',t:185},{name:'Pull-up',t:0},{name:'21-15-9 ·',t:250},{name:'Run 1',t:3730}]));
t('exercícios: tempo digitado no campo',()=>{assert.equal(exT('4:40'),280);assert.equal(exT('440'),280);assert.equal(exT('1240'),760);assert.equal(exT('5'),300);assert.equal(exT("4'40"),280);assert.equal(exT(''),0)});
t('exercícios: linha volta igual',()=>{for(const e of [{name:'SkiErg 1000 m',t:265},{name:'Burpee',t:0}])assert.deepEqual(exParse(exLine(e))[0],e)});
t('build: lista do crossfit e do hybrid',()=>{assert.equal(build({wod:'A  1:00\nB'},'cross',{}).ex.length,2);assert.equal(build({est:'Run 1  4:40',wod:'X'},'hybrid',{}).ex[0].t,280)});
t('Strava: descrição do crossfit vira exercícios',()=>{const o=fromStrava({name:'WOD',sport_type:'Crossfit',elapsed_time:900,description:'Thruster 3:05\n\nPull-up 2:40'}).o;assert.equal(o.wod,'Thruster 3:05\nPull-up 2:40');assert.equal(fromStrava({name:'Corrida',sport_type:'Run',distance:5000,moving_time:1500,description:'x'}).o.wod,undefined)});

/* ---------- repetições, distância e Murph ---------- */
const {exD,exR,repSum,fDist,MURPH}=P;
t('distância digitada',()=>{const c={'1,6 km':1600,'1.6km':1600,'1,6':1600,'5':5000,'400':400,'400 m':400,'1.600 m':1600,'1 milha':1609,'1 mi':1609,'42,195':42195,'':0,'abc':0};for(const k in c)assert.equal(exD(k),c[k],k)});
t('repetições digitadas',()=>{const c={'100':'100','100 reps':'100','21-15-9':'21-15-9','5 x 10':'5x10','30x':'30','':'','abc':''};for(const k in c)assert.equal(exR(k),c[k],k);assert.equal(repSum('21-15-9'),45);assert.equal(repSum('5x10'),50)});
t('distância formatada',()=>{const c={1600:'1,6 km',1000:'1 km',10000:'10 km',400:'400 m',1609:'1,61 km',100000:'100 km'};for(const k in c)assert.equal(fDist(+k),c[k])});
t('linhas com repetições e distância voltam iguais',()=>{for(const e of [{name:'Pull-up',t:0,reps:'100'},{name:'Thruster 43 kg',t:0,reps:'21-15-9'},{name:'Corrida',t:0,dist:1600},{name:'Remo',t:0,dist:500}])assert.deepEqual(exParse(exLine(e)),[e])});
t('nome com distância antiga continua no nome',()=>assert.deepEqual(exParse('SkiErg 1000 m\nSled push 50 m  3:10'),[{name:'SkiErg 1000 m',t:0},{name:'Sled push 50 m',t:190}]));
t('Murph: totais e tipo',()=>{const d=build({titulo:'Desafio Murph',wod:MURPH.full,tempo:'48:12'},'cross',{});assert.equal(d.reps,600);assert.equal(d.dist,3200);assert.equal(d.murph,true);assert.equal(d.kind.word,'HERO WOD');assert.equal(build({titulo:'Fran'},'cross',{}).murph,false)});
t('soma dos tempos só vira total se todos tiverem tempo',()=>{assert.equal(build({wod:'A  1:00\nB  2:00'},'cross',{}).exTot,180);assert.equal(build({wod:'A  1:00\nB  10 reps'},'cross',{}).exTot,0)});
t('Strava: Murph é crossfit',()=>has(fromStrava({name:'Murph 2026',sport_type:'Workout',elapsed_time:2892}).o,{sport:'cross',tempo:'48:12'}));

/* ---------- datas ---------- */
t('parseDate formatos',()=>{
  const now=new Date(2026,11,19),f=s=>{const d=P.parseDate(s,now);return d&&[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
  const c={'19 dez 2026':'2026-12-19','19 de dezembro de 2026':'2026-12-19','1º de março':'2026-3-1','19/12/2026':'2026-12-19','19/12/26':'2026-12-19','5/1':'2026-1-5','2026-02-03':'2026-2-3','Dec 19, 2026':'2026-12-19','sábado, 14 fev. 2026':'2026-2-14','31/02/2026':null,'ontem':null,'':null};
  for(const k in c)assert.equal(f(k),c[k],k);
});
t('dia na mesma semana, de segunda a domingo',()=>{
  const b=new Date(2026,11,19);assert.equal(P.sameWeek(b,0).getDate(),20);assert.equal(P.sameWeek(b,1).getDate(),14);assert.equal(P.sameWeek(new Date(2026,11,20),1).getDate(),14);
});
t('mês escolhido cai no ano mais perto',()=>{
  const y=(b,m)=>{const d=P.nearMonth(b,m);return d.getFullYear()+'-'+(d.getMonth()+1)};
  assert.equal(y(new Date(2026,11,31),0),'2027-1');assert.equal(y(new Date(2026,0,31),11),'2025-12');assert.equal(y(new Date(2026,11,31),1),'2027-2');assert.equal(y(new Date(2026,5,30),8),'2026-9');
});

/* ---------- música ---------- */
t('ytId: formatos de link',()=>{
  const c={'https://music.youtube.com/watch?v=J7p4bzqLvCw&si=abc':'J7p4bzqLvCw','https://music.youtube.com/watch?list=RDx&v=J7p4bzqLvCw':'J7p4bzqLvCw','https://youtu.be/4NRXx6U8ABQ?t=3':'4NRXx6U8ABQ','Ouça https://www.youtube.com/shorts/4NRXx6U8ABQ agora':'4NRXx6U8ABQ','https://music.youtube.com/playlist?list=OLAK5uy_abcdefghijk':'','https://open.spotify.com/track/123':'','':''};
  for(const k in c)assert.equal(P.ytId(k),c[k],k);
});
t('songOf: título e artista limpos',()=>{
  const c=[['Blinding Lights','The Weeknd - Topic','Blinding Lights','The Weeknd'],['The Weeknd - Blinding Lights (Official Video)','TheWeekndVEVO','Blinding Lights','The Weeknd'],["Bon Jovi - Livin' On A Prayer",'BonJoviVEVO',"Livin' On A Prayer",'Bon Jovi'],
    ['Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)','Rick Astley','Never Gonna Give You Up','Rick Astley'],['Evidências - Chitãozinho & Xororó','Chitãozinho & Xororó','Evidências','Chitãozinho & Xororó'],['The Weeknd - Blinding Lights (lyrics) #theweeknd #music','Canal','Blinding Lights','The Weeknd'],
    ['Tempo Perdido (Ao Vivo) | Clipe Oficial','Legião Urbana','Tempo Perdido (Ao Vivo)','Legião Urbana'],['Official Girl','Cassie - Topic','Official Girl','Cassie'],['Anti-Hero','Taylor Swift','Anti-Hero','Taylor Swift'],['Hello','AdeleVEVO','Hello','Adele']];
  for(const [a,b,tt,ar] of c)assert.deepEqual(P.songOf(a,b),{t:tt,a:ar},a);
});

console.log(`\n${ok} ok, ${fail} falharam`);
process.exit(fail?1:0);
