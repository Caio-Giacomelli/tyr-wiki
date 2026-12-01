// ===== PROJETO: VIAGEM JAPÃO 2027 — DADOS INICIAIS =====
// Gravados no Firestore (colecao 'japan2027') na primeira vez que a pagina abre.
// Depois disso o Firestore e a fonte de verdade: editar aqui NAO muda o que ja foi gravado.
// Fontes: PDF "JAPAN 2027" (cronograma, roteiros por cidade, voos) + mapa "Japannnn <3" (KML).

window.JP27_SEED = (function() {
    'use strict';

    // ---------- Cidades (abas de desejos + mapa) ----------
    const cities = [
        { key: 'tokyo',    name: 'Tóquio',            jp: '東京',   center: [35.69, 139.76], zoom: 11 },
        { key: 'yokohama', name: 'Yokohama',          jp: '横浜',   center: [35.452, 139.640], zoom: 14 },
        { key: 'hakuba',   name: 'Hakuba & Nagano',   jp: '白馬・長野', center: [36.55, 138.15], zoom: 9 },
        { key: 'osaka',    name: 'Osaka',             jp: '大阪',   center: [34.70, 135.50], zoom: 11 },
        { key: 'nara',     name: 'Nara',              jp: '奈良',   center: [34.684, 135.836], zoom: 14 },
        { key: 'kyoto',    name: 'Kyoto',             jp: '京都',   center: [35.00, 135.74], zoom: 12 },
        { key: 'fuji',     name: 'Fuji & Hakone',     jp: '富士・箱根', center: [35.38, 138.88], zoom: 10 },
        { key: 'koyasan',  name: 'Koyasan (talvez)',  jp: '高野山', center: [34.214, 135.590], zoom: 14 }
    ];

    // ---------- Dias da viagem ----------
    // city: chave da cidade onde as atividades do dia acontecem (null = transito/Brasil)
    const days = [
        { date: '2027-01-15', label: 'Brasil',                 city: null },
        { date: '2027-01-16', label: 'Em trânsito',            city: null },
        { date: '2027-01-17', label: 'Chegada em Tóquio',      city: 'tokyo' },
        { date: '2027-01-18', label: 'Tóquio',                 city: 'tokyo' },
        { date: '2027-01-19', label: 'Tóquio',                 city: 'tokyo' },
        { date: '2027-01-20', label: 'Bate e volta Yokohama',  city: 'yokohama' },
        { date: '2027-01-21', label: 'Tóquio → Hakuba',        city: 'tokyo' },
        { date: '2027-01-22', label: 'Hakuba (snowboard)',     city: 'hakuba' },
        { date: '2027-01-23', label: 'Hakuba / Nagano',        city: 'hakuba' },
        { date: '2027-01-24', label: 'Hakuba → Osaka',         city: 'osaka' },
        { date: '2027-01-25', label: 'Osaka',                  city: 'osaka' },
        { date: '2027-01-26', label: 'Bate e volta Nara',      city: 'nara' },
        { date: '2027-01-27', label: 'Kyoto',                  city: 'kyoto' },
        { date: '2027-01-28', label: 'Kyoto',                  city: 'kyoto' },
        { date: '2027-01-29', label: 'Osaka → Fuji',           city: 'fuji' },
        { date: '2027-01-30', label: 'Kawaguchiko / Fuji-Q',   city: 'fuji' },
        { date: '2027-01-31', label: 'Hakone → Tóquio',        city: 'fuji' },
        { date: '2027-02-01', label: 'Tóquio',                 city: 'tokyo' },
        { date: '2027-02-02', label: 'Tóquio',                 city: 'tokyo' },
        { date: '2027-02-03', label: 'Tóquio → voo de volta',  city: 'tokyo' },
        { date: '2027-02-04', label: 'Em trânsito → Brasil',   city: null }
    ];

    // ---------- Hospedagens (do mapa) ----------
    const lodgings = [
        { id: 'l_tokyo1', name: 'Airbnb Tóquio', city: 'tokyo', from: '2027-01-17', to: '2027-01-21', lat: 35.7036867, lng: 139.8236936,
          info: 'R$ 4.568 · check-in após 15:00 · checkout até 10:00', url: 'https://www.airbnb.com.br/rooms/970530236751083780' },
        { id: 'l_hakuba', name: 'Airbnb Hakuba', city: 'hakuba', from: '2027-01-21', to: '2027-01-24', lat: 36.6879427, lng: 137.8323919,
          info: 'check-in após 15:00 · checkout até 10:00', url: 'https://www.airbnb.com.br/rooms/53036907' },
        { id: 'l_osaka', name: 'Airbnb Osaka', city: 'osaka', from: '2027-01-24', to: '2027-01-29', lat: 34.647506, lng: 135.5222741,
          info: 'R$ 3.468 · check-in após 16:00 · checkout até 10:00', url: 'https://www.airbnb.com.br/rooms/1599131510880682348' },
        { id: 'l_fuji', name: 'Airbnb "Hakone" (fica em Fujikawaguchiko)', city: 'fuji', from: '2027-01-29', to: '2027-01-31', lat: 35.4861708, lng: 138.7550235,
          info: 'R$ 5.205 · check-in após 15:00 · checkout até 10:00', url: 'https://www.airbnb.com.br/rooms/1643751316846284459' },
        { id: 'l_tokyo2', name: 'Hospedagem Tóquio (2ª parte)', city: 'tokyo', from: '2027-01-31', to: '2027-02-03', lat: null, lng: null,
          info: 'Ainda não está no mapa', url: '' }
    ];

    // ---------- Pré-viagem ----------
    // status: ok | falta | nahora
    const P = (id, group, title, status, notes, deadline) => ({ id, kind: 'prep', group, title, status, notes: notes || '', deadline: deadline || '' });
    const prep = [
        // Documentos e entrada
        P('p_passaporte', 'Documentos e entrada', 'Passaporte válido de todos', 'falta',
          'Conferir validade de cada um. O Japão pede passaporte válido durante toda a estadia (até 03/02/2027). Atenção: alguns cartões tax-free exigem o passaporte original na loja.'),
        P('p_visto', 'Documentos e entrada', 'Visto do Japão (isenção para brasileiros)', 'falta',
          'Desde 30/09/2023 brasileiros com passaporte comum entram sem visto para turismo de até 90 dias — foi anunciado como medida de 3 anos. CONFIRMAR no site da Embaixada do Japão no Brasil se a isenção segue valendo em janeiro/2027 (e se já existe autorização eletrônica tipo JESTA).',
          '2026-12-15'),
        P('p_vjw', 'Documentos e entrada', 'Visit Japan Web (imigração + alfândega)', 'falta',
          'Cadastro online que gera os QR codes de imigração e alfândega. Precisa: dados do passaporte, voo de chegada (IST → HND, 17/01 19:45) e endereço do 1º Airbnb. Cada pessoa faz o seu (dá pra cadastrar acompanhantes).',
          '2027-01-10'),
        P('p_turquia', 'Documentos e entrada', 'Escala em Istambul (Turquia)', 'ok',
          'Brasileiros não precisam de visto na Turquia (até 90 dias). Se ficarem na área de trânsito, nada a fazer. Bode & Giu (saindo do Porto): conferir de acordo com o passaporte deles.'),
        P('p_seguro', 'Documentos e entrada', 'Seguro viagem', 'falta',
          'Não é obrigatório no Japão, mas saúde lá é cara. IMPORTANTE: escolher plano que cubra esportes de inverno (snowboard em Hakuba).',
          '2027-01-05'),
        P('p_copias', 'Documentos e entrada', 'Cópias digitais compartilhadas', 'falta',
          'Passaportes, passagens, reservas de Airbnb, seguro e ingressos numa pasta compartilhada com o grupo (offline no celular também).'),

        // Passagens e hospedagens
        P('p_voos', 'Passagens e hospedagens', 'Voos GRU ⇄ IST ⇄ HND', 'ok', 'Comprados (Turkish). Ida 16/01 04:10, volta 03/02 22:05.'),
        P('p_checkin', 'Passagens e hospedagens', 'Check-in online dos voos', 'falta', 'Abre 24h antes de cada voo no app/site da Turkish. Aproveitar para marcar assentos juntos.', '2027-01-15'),
        P('p_airbnb_tokyo1', 'Passagens e hospedagens', 'Airbnb Tóquio 17/01 → 21/01', 'ok', 'R$ 4.568.'),
        P('p_airbnb_hakuba', 'Passagens e hospedagens', 'Airbnb Hakuba 21/01 → 24/01', 'falta', 'Está no mapa mas sem valor — confirmar se já está reservado.'),
        P('p_airbnb_osaka', 'Passagens e hospedagens', 'Airbnb Osaka 24/01 → 29/01', 'ok', 'R$ 3.468.'),
        P('p_airbnb_fuji', 'Passagens e hospedagens', 'Airbnb Fuji/Hakone 29/01 → 31/01', 'ok', 'R$ 5.205. Atenção: fica em Fujikawaguchiko (ao lado do Fuji-Q), a ~1h30–2h de Hakone.'),
        P('p_airbnb_tokyo2', 'Passagens e hospedagens', 'Hospedagem Tóquio 31/01 → 03/02', 'falta', 'Não aparece no mapa. Já foi reservada?'),

        // Malas e bagagem
        P('p_franquia', 'Malas e bagagem', 'Confirmar franquia de bagagem da tarifa', 'falta',
          'Ver no bilhete/e-ticket da Turkish quantas malas despachadas (voos do Brasil costumam ter 2 × 23 kg na econômica, mas tarifas mais baratas podem ter só 1) + bagagem de mão (8 kg) + item pessoal. Preencher aqui o que cada um tem.'),
        P('p_plano_malas', 'Malas e bagagem', 'Plano: mala grande vai direto, a gente viaja leve', 'falta',
          'Sugestão: usar o takkyubin (Yamato / "TA-Q-BIN") — despacha a mala grande pela loja de conveniência/recepção e ela chega no dia seguinte. Ex.: 21/01 mandar as malas grandes de Tóquio direto para o Airbnb de Osaka e ir para Hakuba só de mochila (3 noites). 29/01 mandar de Osaka direto para a hospedagem final de Tóquio e fazer Fuji + Hakone leve. ~¥2.000–3.000 por mala.'),
        P('p_shinkansen_mala', 'Malas e bagagem', 'Malas grandes no Shinkansen Tokaido', 'falta',
          'Na linha Tokaido (Tóquio–Nagoya–Osaka) mala com soma altura+largura+profundidade entre 161 e 250 cm exige reservar assento com espaço para bagagem grande — senão paga taxa a bordo. Afeta 24/01 (Nagoya → Osaka) e 29/01 (Osaka → Mishima). Se mandar as malas por takkyubin, isso deixa de ser problema.'),
        P('p_roupa_neve', 'Malas e bagagem', 'Roupa de neve e frio', 'falta',
          'Janeiro: Tóquio ~2–10 °C, Hakuba abaixo de 0 °C. Segunda pele, fleece, meias de lã, luvas, gorro, bota impermeável (Jigokudani tem trilha com gelo). Roupa de snowboard dá pra alugar em Hakuba (Hakuba Lion Adventure).'),
        P('p_eletronicos', 'Malas e bagagem', 'Adaptador de tomada + power bank', 'falta', 'Tomada tipo A (dois pinos chatos), 100 V. Power bank só na bagagem de mão.'),
        P('p_remedios', 'Malas e bagagem', 'Remédios (conferir proibidos no Japão)', 'falta',
          'O Japão proíbe ou limita alguns remédios comuns no Brasil (estimulantes, alguns com pseudoefedrina ou codeína). Levar receita e conferir a lista antes.'),
        P('p_espaco_volta', 'Malas e bagagem', 'Espaço para compras na volta', 'falta', 'Mala dobrável ou mala meio vazia na ida. Lembrar o limite de peso na volta.'),

        // Dinheiro e celular
        P('p_cartao', 'Dinheiro e celular', 'Cartão internacional (Wise/Nomad etc.)', 'falta', 'Carregar ienes antes. Avisar o banco da viagem.'),
        P('p_iene', 'Dinheiro e celular', 'Iene em espécie', 'nahora', 'Muitos templos, barracas e restaurantes pequenos só aceitam dinheiro. Dá pra sacar nos caixas do 7-Eleven/Japan Post.'),
        P('p_suica', 'Dinheiro e celular', 'Suica / PASMO (transporte e lojas)', 'nahora', 'iPhone: Suica direto na Carteira (Apple Wallet). Android/sem celular: Welcome Suica no aeroporto de Haneda.'),
        P('p_esim', 'Dinheiro e celular', 'eSIM / internet', 'falta', 'Comprar eSIM antes (Airalo, Ubigi etc.) ou pocket wi-fi para o grupo.'),
        P('p_jrpass', 'Dinheiro e celular', 'JR Pass: vale a pena?', 'falta',
          'Com a rota Tóquio → Nagano → Osaka → Fuji → Tóquio e o aumento de preço de 2023, o JR Pass nacional de 7 dias provavelmente NÃO compensa: comprar os trechos separados. Decidir e marcar OK.'),
        P('p_apps', 'Dinheiro e celular', 'Apps baixados', 'falta', 'Google Maps (com mapas offline), Google Tradutor (japonês offline), app da Turkish, Airbnb, USJ, Eki-net/smartEX (trens).')
    ];

    // ---------- Transportes ----------
    // group: todos | portugal
    const T = (id, date, time, mode, from, to, status, notes, extra) => Object.assign(
        { id, kind: 'transport', date, time, mode, from, to, status, notes: notes || '', group: 'todos', price: '', deadline: '' }, extra || {});
    const transports = [
        T('t01', '2027-01-15', '', 'carro', 'Casa — Travessa Dona Eugênia, 135, São Dimas, Piracicaba', 'Casa da Docrina', 'falta',
          'Maiks & Pams vão para a casa da Docrina. Horário a definir. Completar: onde é a casa da Docrina e como vamos (carro próprio, carona, ônibus?).'),
        T('t02', '2027-01-16', '01:10', 'carro', 'Casa da Docrina', 'Aeroporto de Guarulhos (GRU)', 'falta', 'Chegada prevista 02:10. Uber grande/van para o grupo + malas? Ou carro deixado em estacionamento?'),
        T('t03', '2027-01-16', '04:10', 'aviao', 'Guarulhos (GRU)', 'Istambul (IST)', 'ok', 'Turkish Airlines. Chegada 22:35 (horário de Istambul).', { arrival: '22:35' }),
        T('p01', '2027-01-16', '06:45', 'carro', 'Casa (Porto)', 'Aeroporto do Porto (OPO)', 'falta', 'Bode & Giu. Chegada 07:00.', { group: 'portugal' }),
        T('p02', '2027-01-16', '10:55', 'aviao', 'Porto (OPO)', 'Istambul (IST)', 'ok', 'Bode & Giu. Chegada 18:40. Encontro com o grupo em IST.', { group: 'portugal', arrival: '18:40' }),
        T('t04', '2027-01-17', '02:30', 'aviao', 'Istambul (IST)', 'Tóquio Haneda (HND)', 'ok', 'Chegada 19:45 (horário do Japão). Escala de ~4h em IST.', { arrival: '19:45' }),
        T('t05', '2027-01-17', '20:45', 'taxi', 'Aeroporto de Haneda (HND)', 'Airbnb Tóquio', 'falta',
          'Opções: (1) Táxi — 6 pessoas com malas = 2 táxis grandes ou um "jumbo taxi" reservado antes (~¥10–15 mil por carro, ~40 min). (2) Trem Keikyu + linha Asakusa com baldeação (~1h, ~¥600 por pessoa, ruim com malas à noite). Decidir e, se for táxi grande, reservar.'),
        T('t06', '2027-01-20', '08:45', 'trem', 'Tóquio', 'Yokohama (ida e volta)', 'nahora',
          'Plano do PDF: Tokyu Toyoko Line de Shibuya → Minatomirai (Limited Express/F-Liner, ~35 min). Do Airbnb (leste de Tóquio) talvez seja melhor JR até Sakuragicho. Volta ~19:30 saindo de Motomachi-Chukagai. ~¥1.000 ida e volta. Paga com Suica.'),
        T('t07', '2027-01-21', '', 'shinkansen', 'Tóquio (estação Tokyo ou Ueno)', 'Nagano', 'falta',
          'Hokuriku Shinkansen (Kagayaki/Hakutaka), ~1h20, ~¥8.500. Vendas abrem 1 mês antes (Eki-net / JR East). Checkout do Airbnb até 10:00 — guardar malas ou mandar por takkyubin.', { deadline: '2026-12-21' }),
        T('t08', '2027-01-21', '', 'onibus', 'Nagano (saída leste)', 'Airbnb Hakuba', 'falta',
          'Ônibus expresso Alpico Nagano → Hakuba, ~1h10, ~¥2.500. Conferir horários de inverno (o último sai no começo da noite). Alguns horários aceitam reserva.'),
        T('t09', '2027-01-22', '08:00', 'ape', 'Airbnb Hakuba', 'Happo-One (pistas)', 'nahora', 'A pé ou shuttle das pistas.'),
        T('t10', '2027-01-23', '', 'onibus', 'Hakuba', 'Jigokudani (macacos da neve)', 'falta',
          'Longe de Hakuba: ônibus até Nagano + trem Nagaden até Yudanaka + ônibus (~2h30 cada sentido). Mais fácil: tour de van saindo de Hakuba (vários operadores vendem "Snow Monkey tour"). O PDF também encaixa Zenko-ji e o Castelo de Matsumoto nesse dia — muito corrido; decidir o que fica.'),
        T('t11', '2027-01-24', '', 'trem', 'Hakuba', 'Matsumoto', 'nahora', 'JR Oito Line ou ônibus Alpico, ~1h30–2h. Checkout até 10:00.'),
        T('t12', '2027-01-24', '', 'trem', 'Matsumoto', 'Nagoya', 'falta', 'Limited Express Shinano, ~2h, assento reservado (~¥6.000). Viagem bonita pelas montanhas.', { deadline: '2026-12-24' }),
        T('t13', '2027-01-24', '', 'shinkansen', 'Nagoya', 'Shin-Osaka', 'falta',
          'Tokaido Shinkansen (Nozomi), ~50 min, ~¥6.700. Vendas 1 mês antes (smartEX). Se levar mala grande: reservar assento com espaço para bagagem grande.', { deadline: '2026-12-24' }),
        T('t14', '2027-01-24', '', 'metro', 'Shin-Osaka', 'Airbnb Osaka', 'nahora', 'Metrô linha Midosuji. Check-in após 16:00.'),
        T('t15', '2027-01-25', '08:00', 'metro', 'Osaka', 'Katsuo-ji (Minoh)', 'nahora', 'Midosuji/Kita-Osaka Kyuko até Minoh-Kayano + ônibus ou táxi até o templo.'),
        T('t16', '2027-01-26', '06:30', 'trem', 'Osaka-Namba', 'Kintetsu-Nara (ida e volta)', 'nahora', 'Kintetsu Nara Line, Rapid Express/Express (~40 min, sem taxa extra). Volta ~17:30–18:00. ~¥1.360 ida e volta.'),
        T('t17', '2027-01-27', '', 'trem', 'Osaka', 'Kyoto (ida e volta)', 'nahora', 'JR Special Rapid Osaka → Kyoto, ~30 min, ¥580. Shinkansen é 15 min e ~¥1.450.'),
        T('t18', '2027-01-28', '', 'trem', 'Osaka', 'Kyoto (ida e volta)', 'nahora', 'Fushimi Inari cedo (antes das 09:00) e Arashiyama. JR Nara Line para Inari, JR Sagano Line para Arashiyama.'),
        T('t19', '2027-01-29', '', 'shinkansen', 'Shin-Osaka', 'Mishima', 'falta',
          'Tokaido Shinkansen Hikari/Kodama (o Nozomi não para em Mishima), ~2h, ~¥11–12 mil. Checkout de Osaka até 10:00. Mala grande: reservar assento com espaço ou mandar por takkyubin para Tóquio.', { deadline: '2026-12-29' }),
        T('t20', '2027-01-29', '', 'onibus', 'Mishima', 'Airbnb Fuji (Kawaguchiko)', 'falta', 'Ônibus Fujikyu Mishima → Kawaguchiko (~2h, ~¥2.400), dá pra reservar. Alternativa: Shinkansen até Shin-Fuji + ônibus.'),
        T('t21', '2027-01-30', '05:15', 'taxi', 'Airbnb Fuji', 'Oishi Park (nascer do sol)', 'nahora', 'Não tem ônibus tão cedo — táxi. Depois ônibus/retro bus até o Fuji-Q.'),
        T('t22', '2027-01-31', '', 'onibus', 'Kawaguchiko', 'Hakone', 'falta',
          'Ônibus até Gotemba + ônibus para Hakone (Togendai / Moto-Hakone), ~2h. O Hakone Freepass (~¥6.100) cobre teleférico, barco e ônibus dentro de Hakone. Checkout até 10:00 — malas: guardar ou mandar antes.'),
        T('t23', '2027-01-31', '', 'trem', 'Hakone-Yumoto', 'Shinjuku (Tóquio)', 'falta', 'Romancecar, ~1h25, assento reservado (~¥2.500). Vendas 1 mês antes.', { deadline: '2026-12-31' }),
        T('t24', '2027-01-31', '', 'metro', 'Shinjuku', 'Hospedagem Tóquio (2ª parte)', 'nahora', 'Depende de onde for a hospedagem.'),
        T('t25', '2027-02-03', '19:05', 'taxi', 'Hospedagem Tóquio', 'Aeroporto de Haneda (HND)', 'falta', 'Chegada 20:05. Táxi grande reservado ou trem.'),
        T('t26', '2027-02-03', '22:05', 'aviao', 'Tóquio Haneda (HND)', 'Istambul (IST)', 'ok', 'Chegada 04/02 05:40.', { arrival: '05:40 (+1)' }),
        T('t27', '2027-02-04', '10:00', 'aviao', 'Istambul (IST)', 'Guarulhos (GRU)', 'ok', 'Chegada 17:45.', { arrival: '17:45' }),
        T('p03', '2027-02-03', '', 'aviao', 'Tóquio Haneda (HND)', 'Porto via Istambul', 'ok', 'Bode & Giu. Horários a preencher.', { group: 'portugal' }),
        T('t28', '2027-02-04', '18:30', 'carro', 'Aeroporto de Guarulhos (GRU)', 'Casa — Piracicaba', 'falta', 'Como voltamos? Carro, ônibus (Guarulhos → Piracicaba), transfer?')
    ];

    // ---------- Desejos / atividades ----------
    const A = (id, city, title, status, extra) => Object.assign(
        { id, kind: 'activity', city, title, status, date: '', period: '', price: '', notes: '', lat: null, lng: null, url: '', deadline: '' }, extra || {});
    const activities = [
        // ===== Tóquio =====
        A('a_meiji', 'tokyo', 'Santuário Meiji (Meiji Jingu)', 'ok', { lat: 35.6763976, lng: 139.6993259, notes: 'Grátis. 06:40–16:20. Barris de saquê para a foto do grupo.' }),
        A('a_harajuku', 'tokyo', 'Harajuku: Takeshita + Omotesando (Fancypods, @cosme, YSL batom)', 'nahora', { lat: 35.6716, lng: 139.7031, notes: 'Fancypods 11–20h (capinhas, ~R$ 200). @cosme 11–21h. YSL batom personalizado em Omotesando Hills.' }),
        A('a_catstreet', 'tokyo', 'Cat Street até Shibuya + brechós QOO / Amore Vintage', 'ok', { lat: 35.6669, lng: 139.7058, notes: 'Caminhada de 15–20 min. QOO 11:30–20h, Amore 10–20h (bolsas de marca de segunda mão).' }),
        A('a_parco', 'tokyo', 'Shibuya Parco (Nintendo, Pokémon Center, Sega)', 'ok', { lat: 35.6622, lng: 139.6987, notes: '6º andar. 11–21h.' }),
        A('a_shibuya', 'tokyo', 'Shibuya Crossing + Hachiko', 'ok', { lat: 35.6619707, lng: 139.703795, notes: 'Vídeo do 2º andar do Starbucks (QFRONT).' }),
        A('a_shibuyasky', 'tokyo', 'Shibuya SKY (pôr do sol)', 'falta', { lat: 35.6585, lng: 139.7024, notes: 'Ingresso para 30 min antes do pôr do sol. Vendas abrem só 14 dias antes da data — escolher o dia e marcar o prazo.' }),
        A('a_donki', 'tokyo', 'MEGA Don Quijote Shibuya', 'nahora', { lat: 35.6603873, lng: 139.6978172, notes: 'Juntar compras acima de ¥5.000 para tax-free (passaporte original).' }),
        A('a_ichiran', 'tokyo', 'Ramen ICHIRAN', 'nahora', { lat: 35.6611185, lng: 139.7009846, notes: 'Unidades em Shibuya, Shinjuku e Akihabara.' }),
        A('a_gyukatsu', 'tokyo', 'Gyukatsu Motomura', 'nahora', { lat: 35.7104455, lng: 139.7744533, notes: 'Evitar 12–14h e 18–20h. Dividir o grupo em 3+3.' }),
        A('a_sensoji', 'tokyo', 'Templo Senso-ji + Nakamise (Asakusa)', 'ok', { lat: 35.7147651, lng: 139.7966553, notes: 'Grátis. Omikuji ¥100. Nihon Miyabi para sedas.' }),
        A('a_oshimaya', 'tokyo', 'Oshimaya — pintar lanterna tradicional', 'falta', { lat: 35.7128, lng: 139.7950, notes: 'Experiência perto do Senso-ji. Reservar pelo Instagram.' }),
        A('a_kappabashi', 'tokyo', 'Kappabashi (facas e utensílios)', 'nahora', { lat: 35.7139, lng: 139.7883, notes: '10–17h. Facas com nome gravado na hora.' }),
        A('a_sushizanmai', 'tokyo', 'Sushi Zanmai', 'nahora', { lat: 35.6655, lng: 139.7707, notes: 'Unidade Ginza ou Tsukiji/Asakusa. Pedir o Tuna Set. ~¥3.500.' }),
        A('a_akihabara', 'tokyo', 'Akihabara: Radio Kaikan + Taito Station', 'nahora', { lat: 35.7022589, lng: 139.7744733, notes: 'Radio Kaikan 10–20h (cartas Pokémon). ~¥1.500.' }),
        A('a_gotokuji', 'tokyo', 'Templo Gotokuji (gatos da sorte)', 'ok', { lat: 35.6488124, lng: 139.647481, notes: 'Grátis. 06–17h. Comprar um maneki-neko e deixar o desejo.' }),
        A('a_shimokita', 'tokyo', 'Shimokitazawa (brechós + soup curry)', 'ok', { lat: 35.665786, lng: 139.6698627, notes: 'Flamingo, New York Joe Exchange.' }),
        A('a_roastery', 'tokyo', 'Starbucks Reserve Roastery (Nakameguro)', 'nahora', { lat: 35.6491, lng: 139.6926, notes: '~¥1.500. Terraço do 3º andar.' }),
        A('a_shinjuku', 'tokyo', 'Shinjuku: Godzilla, Gato 3D, Omoide Yokocho', 'ok', { lat: 35.6938253, lng: 139.7033559, notes: 'Godzilla ruge às 18h/19h/20h no Hotel Gracery.' }),
        A('a_karaoke', 'tokyo', 'Karaokê em Shinjuku (nomihodai)', 'nahora', { lat: 35.6936, lng: 139.7020, notes: 'Pacote 2h com bebidas. ~¥3.500.' }),
        A('a_teamlab', 'tokyo', 'teamLab Planets (Toyosu)', 'falta', { lat: 35.6491207, lng: 139.7897739, notes: 'O museu mais disputado — comprar cedo, de preferência o 1º horário do dia. ~¥3.800.', deadline: '2026-12-15' }),
        A('a_toyosu', 'tokyo', 'Mercado de Toyosu (sushi de balcão)', 'nahora', { lat: 35.6436, lng: 139.7840, notes: 'Bloco 6, 3º andar. Ao lado do teamLab.' }),
        A('a_safety', 'tokyo', 'Life Safety Learning Center (simulador de terremoto)', 'falta', { lat: 35.7280647, lng: 139.7070079, notes: 'Grátis, mas precisa agendar no site (escolher tour em inglês). No mapa está a unidade de Ikebukuro; o PDF cita Honjo (perto do sumô).' }),
        A('a_sumo', 'tokyo', 'Luta de Sumô (Ryogoku Kokugikan)', 'falta', { lat: 35.6969, lng: 139.7934, notes: 'O torneio de janeiro (Hatsu Basho) acontece em Tóquio na 1ª metade do mês — só dá nos dias 17–21/01! Conferir as datas de 2027 e comprar logo, esgota. ~¥5.000+.', deadline: '2026-12-10' }),
        A('a_pokecafe', 'tokyo', 'Pokémon Café (Nihonbashi)', 'falta', { lat: 35.6806385, lng: 139.7744332, notes: 'Reserva abre exatamente 31 dias antes às 18h do Japão (06h de Brasília). Se não tiver mesa de 6, tentar duas de 3. ~¥3.000.' }),
        A('a_ginza', 'tokyo', 'Ginza: Uniqlo (12 andares), Madras, Sanrio', 'ok', { lat: 35.6702666, lng: 139.7634713, notes: 'Uniqlo 11–21h, Madras 11–20h.' }),
        A('a_eurosports', 'tokyo', 'Euro Sports (merch de F1)', 'nahora', { lat: 35.6735, lng: 139.7668, notes: 'Marronnier Gate Ginza. 11–21h.' }),
        A('a_picolabo', 'tokyo', 'Picolabo — joia com pérola da ostra', 'falta', { notes: 'Experiência: você abre a ostra e monta a joia. Reservar pelo link da Bokun. 09:30–18h.' }),
        A('a_headspa', 'tokyo', 'Head Spa japonês', 'falta', { notes: 'Reserva para 6 (ou 2 turnos). ~¥12.000.' }),
        A('a_yakiniku', 'tokyo', 'Yakiniku Ushigoro (Omotesando)', 'falta', { lat: 35.6654, lng: 139.7121, notes: 'Jantar de comemoração. Reservar mesa para 6.' }),
        A('a_kawagoe', 'tokyo', 'Kawagoe (Kurazukuri, Hikawa, hashis)', 'nahora', { lat: 35.9251335, lng: 139.4858042, notes: 'Bate e volta. Wood Works Kawagoe: fazer o próprio hashi (12:30–17h, conferir reserva).' }),

        // ===== Yokohama (20/01) =====
        A('a_cupnoodles', 'yokohama', 'Cup Noodles Museum (My Cup Noodles Factory)', 'nahora', { date: '2027-01-20', period: 'manha', lat: 35.4553, lng: 139.6388, notes: '10–18h. Chegar cedo para a oficina. ~¥1.000.' }),
        A('a_cosmo', 'yokohama', 'Cosmo World (Vanish, Cosmo Clock 21)', 'nahora', { date: '2027-01-20', period: 'tarde', lat: 35.4556, lng: 139.6370, notes: 'Entrada grátis, paga por brinquedo. Cartão de créditos de ¥3.000/¥5.000 compensa. ~¥4.000.' }),
        A('a_aircabin', 'yokohama', 'Yokohama Air Cabin (teleférico)', 'nahora', { date: '2027-01-20', period: 'tarde', lat: 35.4529, lng: 139.6327, notes: 'Combo Air Cabin + roda-gigante ~¥1.700.' }),
        A('a_chinatown', 'yokohama', 'Chinatown de Yokohama (jantar de street food)', 'ok', { date: '2027-01-20', period: 'noite', lat: 35.4430, lng: 139.6460, notes: 'Templo Kanteibyo iluminado. ~¥2.500.' }),

        // ===== Hakuba & Nagano =====
        A('a_happo', 'hakuba', 'Snowboard em Hakuba Happo-One (lift ticket)', 'falta', { date: '2027-01-22', period: 'manha', lat: 36.7019841, lng: 137.8369446,
            url: 'https://lift-ticket.wasabiya.co.jp/en/hakuba_happo/hp/new/order',
            notes: 'Ticket: ¥33.200 comprando até 30/11, depois ¥39.200 — o desconto já passou, conferir o preço atual. 08–16h.' }),
        A('a_rental', 'hakuba', 'Aluguel de equipamento + roupa (Hakuba Lion Adventure)', 'falta', { date: '2027-01-22', period: 'manha', lat: 36.6908976, lng: 137.8421051,
            url: 'https://rentalhakuba.com/price/', notes: 'Snowboard + botas: ¥10.800 por pessoa por 2 dias. Pedir "performance/powder".' }),
        A('a_uruoi', 'hakuba', 'Onsen Uruoi-no-Yu (banho privativo kashikiri)', 'nahora', { date: '2027-01-22', period: 'noite', notes: 'Pedir Kashikiri-buro na recepção (50–60 min para o grupo). ~¥3.000 o grupo.' }),
        A('a_enya', 'hakuba', 'Jantar Monzen Terrace Enya (Shinshu beef)', 'falta', { date: '2027-01-22', period: 'noite', notes: '~¥5.000. Reservar para 6.' }),
        A('a_jigokudani', 'hakuba', 'Jigokudani Monkey Park (macacos da neve)', 'nahora', { date: '2027-01-23', period: 'manha', lat: 36.7326856, lng: 138.4621364, notes: 'Abre 09:00 no inverno. Trilha de 1,6 km com gelo — bota impermeável. ~¥800 entrada (¥3.800 com transporte).' }),
        A('a_zenkoji', 'hakuba', 'Templo Zenko-ji + oyaki', 'ok', { date: '2027-01-23', period: 'tarde', lat: 36.6617, lng: 138.1875, notes: 'Túnel escuro Okaidan Meguri (taxa pequena). 06–16h.' }),
        A('a_matsumoto', 'hakuba', 'Castelo de Matsumoto', 'nahora', { lat: 36.2386, lng: 137.9689, notes: '08:30–16:30. ~¥700. Dá pra encaixar no dia 24 (Hakuba → Matsumoto → Nagoya) em vez do dia 23.' }),

        // ===== Osaka =====
        A('a_katsuoji', 'osaka', 'Katsuo-ji (templo dos Darumas)', 'nahora', { date: '2027-01-25', period: 'manha', lat: 34.8657752, lng: 135.491087, notes: '08–17h. ~¥2.200 com o Daruma.' }),
        A('a_osakajo', 'osaka', 'Castelo de Osaka', 'nahora', { date: '2027-01-25', period: 'manha', lat: 34.6872571, lng: 135.5258546, notes: '09–18h. ~¥600.' }),
        A('a_kuromon', 'osaka', 'Mercado Kuromon (almoço de petiscos)', 'nahora', { date: '2027-01-25', period: 'tarde', lat: 34.6653511, lng: 135.5062417, notes: '~¥3.500.' }),
        A('a_shinsekai', 'osaka', 'Shinsekai + Tsutenkaku (kushikatsu)', 'nahora', { date: '2027-01-25', period: 'tarde', lat: 34.6522143, lng: 135.5045781, notes: '~¥3.000. Não mergulhar o espetinho duas vezes!' }),
        A('a_dotonbori', 'osaka', 'Dotonbori (Glico, takoyaki, roda-gigante Don Quijote)', 'ok', { date: '2027-01-25', period: 'noite', lat: 34.6686471, lng: 135.5030983 }),
        A('a_namba_yasaka', 'osaka', 'Namba Yasaka Jinja (cabeça de leão)', 'ok', { lat: 34.6615592, lng: 135.4967039, notes: 'Grátis.' }),
        A('a_usj', 'osaka', 'Universal Studios Japan (Super Nintendo World)', 'falta', { lat: 34.6656768, lng: 135.4323185,
            notes: 'Ingresso ~¥8.900 (varia por data) + Power-Up Band ~¥4.200. Super Nintendo World exige Timed Entry (pelo app ao entrar) ou Express Pass. Ainda sem dia no cronograma — escolher!', deadline: '2026-12-20' }),
        A('a_shinsaibashi', 'osaka', 'Namba / Shinsaibashi (Daimaru — Jump Shop) + yakiniku', 'nahora', { lat: 34.6728, lng: 135.5013 }),
        A('a_doguyasuji', 'osaka', 'Doguyasuji (rua de utensílios)', 'nahora', { lat: 34.6644, lng: 135.5048, notes: '10–18h.' }),

        // ===== Nara (26/01) =====
        A('a_todaiji', 'nara', 'Tōdai-ji (Grande Buda)', 'nahora', { date: '2027-01-26', period: 'manha', lat: 34.6889851, lng: 135.8398158, notes: '07:30–17:30. ~¥800.' }),
        A('a_deer', 'nara', 'Parque de Nara (veados)', 'ok', { date: '2027-01-26', period: 'manha', lat: 34.6810292, lng: 135.8430668, notes: 'Shika-senbei ~¥200.' }),
        A('a_miyama', 'nara', 'Almoço Gyumabushi Miyama', 'nahora', { date: '2027-01-26', period: 'tarde', notes: 'Prato único. 11–15:30. ¥2.500–4.000.' }),
        A('a_isuien', 'nara', 'Jardim Isuien', 'nahora', { date: '2027-01-26', period: 'tarde', lat: 34.6858, lng: 135.8366, notes: '~¥1.200.' }),
        A('a_nakatanidou', 'nara', 'Nakatanidou (show do mochi)', 'nahora', { date: '2027-01-26', period: 'tarde', lat: 34.6815, lng: 135.8285, notes: '~¥200.' }),
        A('a_waplus', 'nara', 'Cerimônia do chá com kimono (Waplus Nara)', 'falta', { date: '2027-01-26', period: 'tarde', url: 'https://waplus-kimono.com/nara/en/plan/cat/culture/', notes: 'Reservar para 6. ¥3.500–5.500.' }),
        A('a_naramachi', 'nara', 'Naramachi (bairro antigo)', 'ok', { date: '2027-01-26', period: 'noite', lat: 34.6780, lng: 135.8300 }),

        // ===== Kyoto =====
        A('a_kiyomizu', 'kyoto', 'Kiyomizu-dera + Sannenzaka/Ninenzaka', 'nahora', { date: '2027-01-27', period: 'manha', lat: 34.994666, lng: 135.784661, notes: '06–18h. ~¥500. Cerâmica Kiyomizu-yaki nas ladeiras.' }),
        A('a_kozuki', 'kyoto', 'Almoço Sushi Kaiseki Kozuki', 'falta', { date: '2027-01-27', period: 'tarde', notes: 'Reserva obrigatória para 6. ¥6.000–8.000.' }),
        A('a_nishiki', 'kyoto', 'Mercado Nishiki + Teramachi (John\'s Blend)', 'nahora', { date: '2027-01-27', period: 'tarde', lat: 35.0050258, lng: 135.764723, notes: '~¥1.200.' }),
        A('a_manga', 'kyoto', 'Museu do Mangá', 'nahora', { lat: 35.0116, lng: 135.7594, notes: '10–17h.' }),
        A('a_macho', 'kyoto', 'Macho Bar + Shirakawa Curry', 'nahora', { date: '2027-01-27', period: 'noite', lat: 35.0074036, lng: 135.7697875, notes: '19h–00h. ¥4.000–5.000 + curry.' }),
        A('a_gion', 'kyoto', 'Gion (bairro das gueixas)', 'ok', { lat: 35.0037816, lng: 135.777245 }),
        A('a_inari', 'kyoto', 'Fushimi Inari-taisha', 'ok', { date: '2027-01-28', period: 'manha', lat: 34.9676945, lng: 135.7791876, notes: 'Grátis, 24h. Chegar antes das 09:00. Subir só até o Senbon Torii.' }),
        A('a_arashiyama', 'kyoto', 'Arashiyama: floresta de bambu + ponte Togetsukyo', 'ok', { date: '2027-01-28', period: 'tarde', lat: 35.0168187, lng: 135.6713013, notes: 'Almoço: Sushi Naritaya (fecha qua/qui), Itsukichaya, Kijurou.' }),
        A('a_samurai', 'kyoto', 'Aula Samurai (com hakama)', 'falta', { date: '2027-01-28', period: 'tarde', notes: 'Reservar para 6. ¥7.000–9.000.' }),
        A('a_kinkakuji', 'kyoto', 'Kinkaku-ji (Pavilhão Dourado)', 'nahora', { lat: 35.03937, lng: 135.7292431, notes: '~¥500.' }),

        // ===== Fuji & Hakone =====
        A('a_oishi', 'fuji', 'Nascer do sol no Oishi Park', 'ok', { date: '2027-01-30', period: 'manha', lat: 35.5236, lng: 138.7486, notes: 'Grátis. Chegar 15 min antes do sol (~06:30 em janeiro). Café quente da konbini.' }),
        A('a_pancake', 'fuji', 'Café da manhã Happy Pancake', 'nahora', { date: '2027-01-30', period: 'manha', notes: '~¥2.200.' }),
        A('a_fujiq', 'fuji', 'Fuji-Q Highland', 'falta', { date: '2027-01-30', period: 'tarde', lat: 35.4869467, lng: 138.7805511,
            notes: 'Fecha 17h no inverno. Passaporte ¥6.000–7.800, ou brinquedo avulso. Comprar antes o Zekkyo Priority Ticket (fura-fila) da Fujiyama.' }),
        A('a_houtou', 'fuji', 'Jantar Houtou Fudou (restaurante nuvem)', 'nahora', { date: '2027-01-30', period: 'noite', notes: 'Unidade Higashikoiji. Fecha às 20h. ¥1.800–5.000.' }),
        A('a_onsen_fuji', 'fuji', 'Onsen em Kawaguchiko', 'nahora', { date: '2027-01-30', period: 'noite', notes: '¥1.500–1.700.' }),
        A('a_hakoneshrine', 'fuji', 'Santuário de Hakone (torii no lago)', 'ok', { date: '2027-01-31', period: 'manha', lat: 35.2048263, lng: 139.0253782, notes: 'Grátis.' }),
        A('a_owakudani', 'fuji', 'Owakudani (vale vulcânico) + ovo preto', 'nahora', { date: '2027-01-31', period: 'tarde', lat: 35.2429781, lng: 139.0216292, notes: 'Teleférico ~¥2.500 (coberto pelo Hakone Freepass). Pack de 5 ovos ¥500.' }),
        A('a_bakery', 'fuji', 'Almoço Bakery & Table (banho de pés)', 'nahora', { date: '2027-01-31', period: 'tarde', lat: 35.2051, lng: 139.0237, notes: '09–17h. ¥2.500–3.500.' }),
        A('a_gotemba', 'fuji', 'Gotemba Premium Outlets', 'ok', { lat: 35.307271, lng: 138.9656467, notes: 'No caminho Kawaguchiko → Hakone (passa por Gotemba).' }),

        // ===== Koyasan (opcional) =====
        A('a_okunoin', 'koyasan', 'Okunoin (cemitério místico)', 'ok', { lat: 34.2196, lng: 135.6027, notes: 'O PDF tem roteiro de Koyasan pronto, mas ele não está no cronograma.' }),
        A('a_ekoin', 'koyasan', 'Dormir no templo Eko-in (shukubo) + ritual do fogo', 'falta', { lat: 34.2141, lng: 135.5928, notes: '~¥24.000 por pessoa com jantar shojin ryori.' }),
        A('a_garan', 'koyasan', 'Danjo Garan + Kongobu-ji', 'nahora', { lat: 34.2128, lng: 135.5815, notes: '08:30–17h.' })
    ];

    return { cities, days, lodgings, items: prep.concat(transports, activities) };
})();
