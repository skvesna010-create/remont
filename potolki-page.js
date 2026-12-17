/* Одностраничный сайт натяжных потолков potolki.domilia.ru — собирается командой: node potolki-page.js <папка> */
var fs = require('fs'), path = require('path'), T = require('./tpl.js'), C = JSON.parse(fs.readFileSync(__dirname + '/content.json', 'utf8'));
var out = path.resolve(process.argv[2] || __dirname + '/_potolki'), esc = T.esc;
var P = C.ceil || {}, s = C.settings || {}, telH = 'tel:' + String(s.phone || '').replace(/[^\d+]/g, '');
/* картинки потолков — рисунки комнаты (SVG): потолок сверху, стены по бокам */
function room(inner, ceil){
  return '<svg viewBox="0 0 320 190" role="img" aria-hidden="true"><defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E4DC"/><stop offset="1" stop-color="#D8D1C6"/></linearGradient><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B89A78"/><stop offset="1" stop-color="#9C7D5C"/></linearGradient></defs>' +
    '<polygon points="0,0 320,0 250,60 70,60" fill="' + (ceil || '#F7F7F5') + '"/><polygon points="0,0 70,60 70,150 0,190" fill="#DDD6CB"/><polygon points="320,0 250,60 250,150 320,190" fill="#D3CBBF"/><rect x="70" y="60" width="180" height="90" fill="url(#w)"/><polygon points="70,150 250,150 320,190 0,190" fill="url(#f)"/>' +
    '<rect x="128" y="80" width="64" height="52" rx="2" fill="#9FC3D9" opacity=".75"/><rect x="128" y="80" width="64" height="52" rx="2" fill="none" stroke="#fff" stroke-width="3"/>' + inner + '</svg>';
}
var spot = function(x, y){ return '<ellipse cx="' + x + '" cy="' + y + '" rx="5" ry="2.2" fill="#FFF7D6" stroke="#C9C3B8" stroke-width=".8"/>'; };
var ART = {
  std: room(spot(110, 22) + spot(210, 22) + spot(160, 42) + spot(95, 44) + spot(225, 44)),
  gloss: room('<polygon points="40,6 120,6 90,40 30,40" fill="#fff" opacity=".55"/><polygon points="200,8 260,8 235,34 185,34" fill="#fff" opacity=".35"/>' + spot(160, 30), '#ECEFF2'),
  float: room('<polyline points="0,0 70,60 250,60 320,0" fill="none" stroke="#FFE7A3" stroke-width="5" opacity=".95"/><polyline points="0,3 70,63 250,63 320,3" fill="none" stroke="#FFD66B" stroke-width="10" opacity=".25"/>'),
  shadow: room('<polyline points="0,0 70,60 250,60 320,0" fill="none" stroke="#3A3A3A" stroke-width="4"/>' + spot(130, 30) + spot(190, 30)),
  lines: room('<line x1="60" y1="18" x2="260" y2="18" stroke="#FFF3C4" stroke-width="5" stroke-linecap="round"/><line x1="60" y1="18" x2="60" y2="18" /><line x1="95" y1="40" x2="225" y2="40" stroke="#FFF3C4" stroke-width="5" stroke-linecap="round"/><line x1="160" y1="4" x2="160" y2="56" stroke="#FFF3C4" stroke-width="5" stroke-linecap="round"/><line x1="60" y1="18" x2="260" y2="18" stroke="#FFE08A" stroke-width="12" opacity=".25"/>'),
  multi: room('<path d="M40,8 Q160,70 280,8" fill="#E7E2DA" stroke="#FFE7A3" stroke-width="4"/>' + spot(160, 22) + spot(110, 14) + spot(210, 14)),
  photo: room('<circle cx="70" cy="12" r="1.6" fill="#fff"/><circle cx="120" cy="30" r="1.2" fill="#fff"/><circle cx="170" cy="14" r="1.8" fill="#fff"/><circle cx="220" cy="36" r="1.2" fill="#fff"/><circle cx="250" cy="10" r="1.5" fill="#fff"/><circle cx="150" cy="46" r="1.1" fill="#fff"/><circle cx="95" cy="48" r="1.3" fill="#fff"/><circle cx="200" cy="24" r="1" fill="#fff"/>', '#1E2A4A'),
  bath: room('<rect x="78" y="112" width="90" height="34" rx="10" fill="#fff" stroke="#CFCFCF"/>' + spot(120, 28) + spot(200, 28), '#F2F5F7')
};
var TYPES = [
  ['std', 'Матовый, сатин', 'Ровный потолок без блеска — выглядит как идеально окрашенный.', 'от 600 ₽/м²'],
  ['gloss', 'Глянцевый', 'Отражает свет — комната кажется выше и светлее.', 'от 600 ₽/м²'],
  ['float', 'Парящий', 'Подсветка по периметру — потолок будто висит в воздухе.', 'цена на замере'],
  ['shadow', 'Теневой профиль', 'Аккуратный зазор у стены вместо плинтуса — чистая современная линия.', 'цена на замере'],
  ['lines', 'Световые линии', 'Свет встроен прямо в потолок: ровный, без люстр.', 'цена на замере'],
  ['multi', 'Многоуровневый', 'Два уровня и изгибы — для зонирования и сложной подсветки.', 'цена на замере'],
  ['photo', 'С фотопечатью', 'Звёздное небо или любой рисунок — для детской и спальни.', 'цена на замере'],
  ['bath', 'Для ванной и кухни', 'Влагостойкое полотно: не боится пара и протечки сверху.', 'от 600 ₽/м²']
];
var STEPS = [['Заявка', 'Пройдите расчёт или позвоните — менеджер перезвонит в рабочее время и запишет на замер.'], ['Бесплатный замер', 'Приедем в удобное время с образцами полотен и профилей, всё измерим и подскажем.'], ['Договор', 'Цена фиксируется в договоре до начала работ и не меняется.'], ['Монтаж за 1 день', 'Ставим потолок, светильники и подсветку. Убираем за собой.']];
var WHY = [['Цена с монтажом', 'От 600 ₽/м² — уже с полотном, профилем и работой. Без «полотно отдельно, монтаж отдельно».'], ['Замер бесплатно', 'Замерщик приезжает с образцами: посмотрите цвет и фактуру у себя дома.'], ['1 день на монтаж', 'В обычной квартире управляемся за день: утром начали — вечером светло.'], ['Мы делаем ремонт под ключ', 'Домилия ремонтирует квартиры в Екатеринбурге. Сделаем потолок и, если нужно, всё остальное.']];
var FAQ = [
  ['Сколько стоит натяжной потолок?', 'Матовый, глянцевый или сатиновый потолок — от 600 ₽ за м², в цену входят полотно, профиль и монтаж. Парящие, теневые, световые линии и многоуровневые считаем на замере: цена зависит от длины профиля и количества света. Точную сумму зафиксируем в договоре.'],
  ['Сколько длится монтаж?', 'В обычной квартире — один день. Одна комната — обычно несколько часов.'],
  ['Нужно ли выносить мебель?', 'Нет. Мебель сдвигаем от стен и накрываем плёнкой, после работы убираем.'],
  ['Можно ли в ванную и на кухню?', 'Да. Ставим влагостойкое полотно — оно не боится пара. Если затопят соседи сверху, ПВХ-полотно удерживает воду: её сливают, и потолок возвращается в исходный вид.'],
  ['Будет ли запах?', 'Лёгкий запах у нового полотна бывает в первые дни и уходит при проветривании.'],
  ['Как заказать замер?', 'Пройдите расчёт на этой странице или позвоните ' + (s.phone || '') + '. Замер бесплатный и ни к чему не обязывает.']
];
var CSS = '<style>' +
  '.pt-s{padding:72px 0}.pt-s.alt{background:#F4F2EE}.pt-s h2{font-size:clamp(26px,3.4vw,38px);line-height:1.15;margin:0 0 10px;font-weight:800}.pt-s .lead{color:#5B6166;margin:0 0 30px;max-width:720px;font-size:17px}' +
  '.pt-g{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.pt-c{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 2px 14px rgba(20,25,30,.06);display:flex;flex-direction:column}.pt-c svg{display:block;width:100%;height:auto;background:#EFEAE2}' +
  '.pt-c div{padding:14px 16px 18px;display:flex;flex-direction:column;gap:6px;flex:1}.pt-c b{font-size:17px}.pt-c p{margin:0;color:#5B6166;font-size:14px;line-height:1.45;flex:1}.pt-c em{font-style:normal;font-weight:700;color:#007A55}' +
  '.pt-st{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;counter-reset:s}.pt-st div{background:#fff;border-radius:18px;padding:22px;position:relative}.pt-st div:before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#1FE6AA;color:#06261B;font-weight:800;margin-bottom:12px}.pt-st b{display:block;font-size:18px;margin-bottom:6px}.pt-st p{margin:0;color:#5B6166;font-size:15px;line-height:1.45}' +
  '.pt-w{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}.pt-w div{border:1px solid #E3DED6;border-radius:18px;padding:22px 22px 22px 60px;position:relative;background:#fff}.pt-w div:before{content:"✓";position:absolute;left:20px;top:20px;width:28px;height:28px;border-radius:50%;background:#E6F6F0;color:#007A55;display:grid;place-items:center;font-weight:800}.pt-w b{display:block;font-size:18px;margin-bottom:6px}.pt-w p{margin:0;color:#5B6166;line-height:1.45}' +
  '.pt-pr{background:#16191B;color:#fff;border-radius:22px;padding:30px;display:grid;grid-template-columns:1.2fr 1fr;gap:26px;align-items:center}.pt-pr h3{margin:0 0 8px;font-size:26px}.pt-pr .pt-big{font-size:clamp(40px,6vw,64px);font-weight:800;color:#1FE6AA;line-height:1}.pt-pr ul{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:8px}.pt-pr li:before{content:"✓ ";color:#1FE6AA;font-weight:800}' +
  '.pt-faq details{background:#fff;border-radius:14px;padding:18px 20px;margin-bottom:10px}.pt-faq summary{font-weight:700;font-size:17px;cursor:pointer;list-style:none}.pt-faq summary::-webkit-details-marker{display:none}.pt-faq summary:after{content:"+";float:right;color:#007A55;font-weight:800}.pt-faq details[open] summary:after{content:"–"}.pt-faq p{margin:10px 0 0;color:#5B6166;line-height:1.5}' +
  '.pt-fin{background:#16191B;color:#fff;text-align:center}.pt-fin h2{color:#fff}.pt-fin .lead{color:#C9CED2;margin-left:auto;margin-right:auto}.pt-fin .row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}.pt-fin .btn.ghost{background:transparent;border:2px solid #fff;color:#fff}' +
  '.pt-cta{text-align:center;margin-top:26px}' +
  '@media(max-width:980px){.pt-g{grid-template-columns:repeat(2,1fr)}.pt-st{grid-template-columns:repeat(2,1fr)}.pt-pr{grid-template-columns:1fr}}' +
  '@media(max-width:560px){.pt-s{padding:48px 0}.pt-g{gap:12px}.pt-c div{padding:10px 12px 14px}.pt-c b{font-size:15px}.pt-c p{font-size:13px}.pt-st,.pt-w{grid-template-columns:1fr}}' +
  '.ms-mcta{opacity:0;pointer-events:none;transition:opacity .2s}.ms-mcta.on{opacity:1;pointer-events:auto}@media(min-width:981px){.ms-mcta{display:none}}' +
  '</style>\n';
var btn = function(t, g){ return '<a class="btn big" href="#calc" data-goal="' + g + '">' + esc(t) + '</a>'; };
var html = T.pagePot(C);
var extra = CSS.replace('</style>', '') + '</style>';
var sections =
  '<section class="pt-s alt" id="ceny"><div class="w"><div class="pt-pr"><div><h3>Натяжной потолок под ключ</h3><div class="pt-big">от 600 ₽/м²</div><ul><li>Полотно</li><li>Профиль</li><li>Монтаж</li><li>Замер бесплатно</li></ul></div>' +
  '<div><p style="margin:0 0 16px;color:#C9CED2;line-height:1.5">Комната 15 м² с матовым потолком — от 9 000 ₽ с монтажом. Узнайте цену своего потолка за минуту — пять коротких вопросов.</p>' + btn('Рассчитать мой потолок', 'pt_cta_price') + '</div></div></div></section>\n' +
  '<section class="pt-s" id="vidy"><div class="w"><h2>Какие потолки делаем</h2><p class="lead">Все виды — от классического матового до световых линий и парящих. Замерщик привезёт образцы.</p><div class="pt-g">' +
  TYPES.map(function(t){ return '<a class="pt-c" href="#calc" data-goal="pt_type" style="text-decoration:none;color:inherit">' + ART[t[0]] + '<div><b>' + esc(t[1]) + '</b><p>' + esc(t[2]) + '</p><em>' + esc(t[3]) + '</em></div></a>'; }).join('') +
  '</div><div class="pt-cta">' + btn('Узнать стоимость', 'pt_cta_types') + '</div></div></section>\n' +
  '<section class="pt-s alt" id="kak"><div class="w"><h2>Как всё проходит</h2><p class="lead">Замер — в удобный вам день, монтаж — за 1 день.</p><div class="pt-st">' + STEPS.map(function(x){ return '<div><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div></div></section>\n' +
  '<section class="pt-s" id="pochemu"><div class="w"><h2>Почему заказывают у нас</h2><p class="lead">Без мелкого шрифта и доплат после монтажа.</p><div class="pt-w">' + WHY.map(function(x){ return '<div><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div></div></section>\n' +
  '<section class="pt-s alt" id="faq"><div class="w pt-faq" style="max-width:860px"><h2>Частые вопросы</h2>' + FAQ.map(function(x){ return '<details><summary>' + esc(x[0]) + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div></section>\n' +
  '<section class="pt-s pt-fin"><div class="w"><h2>Узнайте цену своего потолка</h2><p class="lead">5 вопросов — меньше минуты. Замер бесплатно, монтаж за 1 день.</p><div class="row">' + btn('Рассчитать стоимость', 'pt_cta_final') + '<a class="btn big ghost" data-tel data-goal="lp_call" href="' + telH + '">Позвонить ' + esc(s.phone) + '</a></div></div></section>\n';
var bar = '<a class="mm-cta ms-mcta" id="msCta" href="#calc" data-goal="lp_cta_bar">Рассчитать стоимость</a><script>(function(){var b=document.getElementById("msCta"),c=document.getElementById("calc"),f=function(){var r=c?c.getBoundingClientRect():null;b.classList.toggle("on",!!r&&r.bottom<0)};addEventListener("scroll",f,{passive:true});f();document.querySelectorAll(\'a[href="#calc"]\').forEach(function(a){a.addEventListener("click",function(e){if(!c)return;e.preventDefault();c.scrollIntoView({behavior:"smooth",block:"start"})})})})()</script>\n';
html = html.replace('</head>', extra + '</head>').replace('</main>\n', '</main>\n' + sections).replace('<footer', bar + '<footer')
  .replace('<link rel="canonical" href="https://remont.domilia.ru/potolki/">', '<link rel="canonical" href="https://potolki.domilia.ru/">');
if (process.argv[2] === '--remont'){ fs.writeFileSync(__dirname + '/potolki/index.html', html); console.log('remont.domilia.ru/potolki/ обновлена'); process.exit(0); }
var cp = function(a, b){ fs.mkdirSync(path.dirname(b), { recursive:true }); fs.copyFileSync(a, b); };
fs.rmSync(out, { recursive:true, force:true }); fs.mkdirSync(out + '/spasibo', { recursive:true });
fs.writeFileSync(out + '/index.html', html);
var th = T.thanks(C); fs.writeFileSync(out + '/spasibo/index.html', th); fs.writeFileSync(out + '/404.html', T.notFound(C));
['app.js', 'rr.js', 'style.css', 'favicon.ico', 'favicon.svg', 'favicon-120x120.png', 'favicon-192.png', 'apple-touch-icon.png', 'robots.txt'].forEach(function(f){ if (fs.existsSync(__dirname + '/' + f)) cp(__dirname + '/' + f, out + '/' + f); });
fs.readdirSync(__dirname + '/fonts').forEach(function(f){ cp(__dirname + '/fonts/' + f, out + '/fonts/' + f); });
/* картинки, на которые ссылаются страницы */
var all = html + th; (all.match(/\/img\/[^"')?\s]+/g) || []).forEach(function(u){ var f = __dirname + u; if (fs.existsSync(f)) cp(f, out + u); });
(fs.readFileSync(__dirname + '/style.css', 'utf8').match(/\/img\/[^"')?\s]+/g) || []).forEach(function(u){ var f = __dirname + u; if (fs.existsSync(f)) cp(f, out + u); });
console.log('potolki →', out);
