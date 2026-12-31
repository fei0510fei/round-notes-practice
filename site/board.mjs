import { maps, lanes, sides } from './analysis.mjs';

const ink = '#1b3039';
const rust = '#ab3c25';
const blue = '#124fce';
const paper = '#faf9f6';

const plans = {
  salt: {
    points: { A: [122, 274], B: [335, 306], C: [548, 255] },
    north: {
      A: 'M332 59H230V110H122V233',
      B: 'M332 59V125H375V211H335V265',
      C: 'M332 59H451V115H548V214'
    },
    south: {
      A: 'M342 554H250V484H194V416H122V315',
      B: 'M342 554V446H293V380H335V347',
      C: 'M342 554H442V496H505V403H548V296'
    },
    shoreline: 'M0 453H63V531H183V588H213V612H0Z M637 0H680V612H583V591H454V565H604V516H552V481H614V372H627V304H605V207H633V156H603V83H637Z',
    buildings: [
      'M73 31H194V80H73Z', 'M263 87H300V145H316V186H278V209H190V145H263Z',
      'M491 37H583V82H491Z', 'M401 150H507V211H470V242H401Z',
      'M40 125H77V212H37V151H40Z', 'M30 326H82V380H53V411H30Z',
      'M181 246H247V287H260V381H224V345H181Z',
      'M391 272H461V309H492V366H391Z', 'M73 447H155V504H73Z',
      'M219 405H257V451H219Z', 'M319 403H407V421H319Z',
      'M428 387H474V462H447V431H428Z', 'M578 322H602V451H578Z',
      'M378 474H413V521H378Z', 'M269 493H304V515H269Z',
      'M470 523H522V555H470Z'
    ],
    cover: [[148,147,15,43],[253,235,39,12],[342,158,11,30],[490,262,17,24],
      [157,342,13,41],[73,286,12,21],[290,246,13,25],
      [471,84,13,12],[566,169,22,16],[144,207,30,12],[301,473,21,13],
      [530,447,24,14],[360,518,12,16],[292,573,69,9],[517,344,10,19]]
  },
  kiln: {
    points: { A: [547, 341], B: [337, 256], C: [113, 301] },
    north: {
      A: 'M402 56H532V139L581 188V260H547V300',
      B: 'M402 56V140H337V215',
      C: 'M402 56H271L200 127V177H113V260'
    },
    south: {
      A: 'M264 544H410V491H478V427H547V382',
      B: 'M264 544V462H329V374H337V297',
      C: 'M264 544H154V433H113V342'
    },
    buildings: [
      'M76 61H161V141H47V97H76Z', 'M224 45H178V88Z',
      'M252 126H309V193H282V300H227V231H252Z',
      'M297 85H363V109H297Z', 'M440 85H496V143H440Z',
      'M568 57H642V202H610V169L568 127Z',
      'M374 178H504V213H542V237H489V266H374Z',
      'M396 302H483V383H454V407H396Z',
      'M600 277H647V421H598V383H614V324H600Z',
      'M165 342H271V418H211V394H165Z', 'M31 361H72V478H94V520H31Z',
      'M199 471H234V514H199Z', 'M300 492H382V516H300Z',
      'M368 427H441V459H368Z', 'M516 470H633V558H581V536H516Z'
    ],
    cover: [[72,185,14,69],[172,208,23,13],[191,254,13,63],[135,354,11,22],
      [52,271,20,12],[195,430,34,14],[285,359,16,52],[361,335,13,21],
      [359,93,14,14],[479,277,15,24],[516,160,16,20],[612,222,12,31],
      [507,388,15,16],[526,443,42,10],[457,522,37,15],[309,565,73,9]]
  }
};

function hatch(d, color, width = 1.7) {
  return `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
}

function repeat(x, y, count, dx, dy, item) {
  return Array.from({ length: count }, (_, i) =>
    `<g transform="translate(${x + i * dx} ${y + i * dy})">${item}</g>`).join('');
}

function cistern(x, y, radius) {
  return `<g transform="translate(${x} ${y})" fill="none" stroke="#647779" stroke-width="1.5">
    <circle r="${radius}" fill="#c8d4d1"/>
    <circle r="${radius - 5}"/>
    <circle r="3" fill="#647779"/>
    <path d="M0 0L${radius * .55} ${-radius * .55} M-4 ${radius - 6}h8v5h-8z"/>
  </g>`;
}

function waterfront() {
  const steps = hatch('M0 0h17', '#829797', 1.6);
  return `
    <path d="${plans.salt.shoreline}" fill="#d2e5e6" stroke="#7299a0" stroke-width="3"/>
    <path d="${plans.salt.shoreline}" fill="url(#rn-water)"/>
    ${hatch('M7 445H69V525H189V582H213 M631 8V77H597V162H627V201H599 M599 312H621V368H608V472H543V522H596V558H452V584H431', '#829b9c', 2)}
    ${hatch('M29 421V90H63V21H204V33H381V23H596V63 M226 582H261V595H437 M593 185V153H561 M72 517H171V496 M467 503V483', '#637a80', 4)}
    <path d="M269 221H314V243H282V365H265V225 M366 221H385V391H348V379H371V236H366Z" fill="#d8e0df" stroke="#8a9a9c" stroke-width="2"/>
    ${repeat(270,253,9,0,12,steps)}
    ${repeat(367,247,11,0,12,steps)}
    ${hatch('M262 169H173V190H182 M486 195H525V135H571V184 M69 316V244H42V232 M101 468V434H177V477 M444 452V478H401', '#94aaa8', 3)}
    <path d="M573 214H640V296H573Z" fill="#e2e9e6" stroke="#6f888a" stroke-width="2"/>
    ${repeat(595,220,7,0,11,hatch('M0 0H41', '#8da5aa', 3))}
    ${hatch('M591 219L638 291 M591 291L638 219', '#779396', 2)}
    ${repeat(25,491,3,0,14,hatch('M0 0H38','#9ab9bd',4))}
  `;
}

function saltDetail() {
  return `
    ${cistern(220,175,23)}${cistern(265,175,17)}
    ${cistern(422,331,23)}${cistern(464,341,15)}
    ${repeat(89,41,5,19,0,hatch('M0 0v29h8V0Z','#8da09d',1.5))}
    ${repeat(499,48,4,19,0,hatch('M0 0v22h10V0Z','#7e8e8b',1.6))}
    ${repeat(411,161,4,22,0,hatch('M0 0v32h11V0Z','#7f928f',1.6))}
    ${hatch('M186 252L238 314 M238 252L186 314 M186 252H238V314H186Z M233 332H251V371H233Z M83 457H142V492H83Z M83 457L142 492 M142 457L83 492','#7d918e',1.8)}
    ${repeat(585,328,8,0,15,hatch('M0 0h11','#879896'))}
    ${repeat(35,446,7,0,-10,hatch('M0 0h12','#849692'))}
    ${hatch('M523 125V178H548 M396 105V81H424 M435 555H391 M241 370H219V385 M90 397H71V427H39','#7d989a',1.5)}
  `;
}

function brickyard() {
  return `
    <path d="M8 24H276L226 74H165V163H6Z M653 34V233L622 254V443L645 469V581H488V552H431V602H652V34Z M3 333H84V540H238V597H3Z" fill="#f1e9df"/>
    ${hatch('M33 245V89H66V37H244 M279 27H437V34H556V26H652V220 M653 263V435H637V446H647V578H504V550H447V573H414 M246 579H129V547H19V348H76','#796d62',4)}
    ${hatch('M5 312H142L206 376H462L528 310H675 M5 326H135L199 390H469L535 324H675','#a59583',2)}
    ${repeat(15,308,10,13,0,hatch('M0 0v22','#b7a793',3))}
    ${repeat(535,306,11,13,0,hatch('M0 0v22','#b7a793',3))}
    ${repeat(206,372,20,13,0,hatch('M0 0v22','#b7a793',3))}
    ${hatch('M71 483H109V509H144 M486 454H592V422 M242 348V318H257 M407 76V161H489 M55 184V169H93 M567 50H472 M38 570H116','#c3a78d',3)}
    ${repeat(142,546,6,18,0,hatch('M0 0l-9 22','#d7c0a6',6))}
    ${repeat(426,109,6,0,10,hatch('M0 0h10','#b8aba0'))}
  `;
}

function kilnDetail() {
  const oven = `<rect width="22" height="46" rx="8" fill="#e4d7c6" stroke="#776a5d" stroke-width="2"/>
    ${hatch('M5 13H17M5 23H17M5 33H17','#918279')}`;
  return `
    ${repeat(384,196,3,34,0,oven)}
    ${repeat(411,313,3,0,24,hatch('M0 0h60v14H0Z M0 0L60 14 M60 0L0 14','#928578',1.8))}
    ${repeat(263,137,5,0,10,hatch('M0 0h33','#86796c',2.5))}
    ${repeat(236,247,4,0,12,hatch('M0 0h35','#86796c',2.5))}
    ${repeat(174,351,4,23,0,hatch('M0 0v30h12V0Z','#998978',2))}
    ${repeat(528,482,3,33,0,hatch('M0 0h23v39H0Z M0 0L23 39 M23 0L0 39','#8e8278',1.6))}
    ${repeat(40,376,6,0,15,hatch('M0 0h25v6H0Z','#97887b'))}
    ${hatch('M599 75H627V136H599Z M599 75L627 136 M627 75L599 136 M386 437H429V447H386Z M241 49L229 61 M183 84L202 65','#897664',1.8)}
    ${cistern(105,101,28)}${cistern(141,117,12)}
  `;
}

function frames(plan, isSalt) {
  const edge = isSalt ? '#617478' : '#796e62';
  const mass = isSalt ? '#d4ddda' : '#dfd7cb';
  const solids = plan.buildings.map(d => `<path data-solid="" d="${d}" fill="${mass}" stroke="${edge}" stroke-width="3"/>`).join('');
  const cover = plan.cover.map(([x, y, w, h]) =>
    `<rect data-solid="" x="${x}" y="${y}" width="${w}" height="${h}" fill="${edge}"/>`).join('');
  return `<g stroke-linejoin="round">
    ${solids}
    ${plan.buildings.map(d => `<path d="${d}" fill="url(#rn-hatch)"/>`).join('')}
    ${isSalt ? saltDetail() : kilnDetail()}
    ${cover}
  </g>`;
}

function route(plan, side, via) {
  if (!via) return '';
  const south = side === 'Defense';
  const d = (south ? plan.south : plan.north)[via];
  const [x, y] = plan.points[via];
  return `<g stroke-linejoin="round" stroke-linecap="round" fill="none">
    <path d="${d}" stroke="#fff" stroke-width="16"/>
    <path data-route="${via}" d="${d}" stroke="${blue}" stroke-width="8"/>
    <path d="${d.split(/[HV]/)[0]}h.01" stroke="#fff" stroke-width="27"/>
    <path d="${d.split(/[HV]/)[0]}h.01" stroke="${blue}" stroke-width="20"/>
    <path transform="translate(${x} ${y + (south ? 41 : -41)}) scale(1 ${south ? 1 : -1})" d="M-13 14L0 -3L13 14" stroke="${blue}" stroke-width="8"/>
  </g>`;
}

function marker(zone, point, label, count, selected) {
  const n = Number.isInteger(count) && count >= 0 && count <= 99 ? count : 0;
  const color = selected ? rust : ink;
  const [x, y] = point;
  return `<g role="button" tabindex="0" data-zone="${zone}" aria-pressed="${selected}"
    aria-label="${zone}, ${label}, ${n} ${n === 1 ? 'round' : 'rounds'}"
    transform="translate(${x} ${y})" font-weight="700" text-anchor="middle">
    <rect x="-52" y="-52" width="104" height="104" fill="transparent" pointer-events="all"/>
    <circle class="cursor" r="36" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="4 5"/>
    <circle r="28" fill="${color}" stroke="${paper}" stroke-width="5"/>
    <text y="11" font-size="32" fill="white">${zone}</text>
    <text x="48" y="10" font-size="28" fill="${color}" stroke="${paper}" stroke-width="10" stroke-linejoin="round" paint-order="stroke">${n}</text>
    ${selected ? `<path d="M-42 0H-33" stroke="${rust}" stroke-width="5"/>` : ''}
  </g>`;
}

export function board({ map, side, counts, focus, via }) {
  if (typeof map !== 'string' || !Object.hasOwn(plans, map) || !sides.includes(side) || !lanes.includes(focus) ||
      (via !== null && !lanes.includes(via))) throw new Error('Unknown practice selection');
  const plan = plans[map];
  const label = maps[map];
  const isSalt = map === 'salt';
  return `<svg class="rn-plate" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 612" role="group" width="100%"
    aria-label="${label.name}. Earlier round counts. Select a lane to inspect it." font-family="Arial, sans-serif">
    <defs>
      <pattern id="rn-grid" width="22" height="22" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.1" fill="#ccd2ce"/>
      </pattern>
      <pattern id="rn-hatch" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M-2 2L2 -2 M0 8L8 0 M6 10L10 6" stroke="${isSalt ? '#becac7' : '#cdbfae'}" stroke-width="1"/>
      </pattern>
      <pattern id="rn-water" width="30" height="12" patternUnits="userSpaceOnUse">
        <path d="M1 6q7 -5 14 0t14 0" fill="none" stroke="#97bdc3" stroke-width="1.5"/>
      </pattern>
      <style>
        .rn-plate [data-zone] .cursor { opacity: 0 }
        .rn-plate [data-zone]:hover .cursor, .rn-plate [data-zone][aria-pressed="true"] .cursor { opacity: 1 }
        .rn-plate [data-zone]:focus-visible { outline: none }
        .rn-plate [data-zone]:focus-visible .cursor { opacity: 1; stroke: #124fce; stroke-width: 5; stroke-dasharray: none }
      </style>
    </defs>
    <g aria-hidden="true">
      <rect width="680" height="612" fill="${paper}"/>
      <rect width="680" height="612" fill="url(#rn-grid)"/>
      ${isSalt ? waterfront() : brickyard()}
      ${frames(plan, isSalt)}
      <path d="M36 47L24 78L36 71L48 78Z" fill="${ink}"/>
      <text x="36" y="39" text-anchor="middle" font-size="23" font-weight="700" fill="${ink}">N</text>
      ${route(plan, side, via)}
    </g>
    ${lanes.map(z => marker(z, plan.points[z], label[z], counts[z], focus === z)).join('')}
  </svg>`;
}
