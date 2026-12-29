"use strict";
const $ = selector => document.querySelector(selector);
const heroCircuit=document.querySelector(".hero-circuit");
if(heroCircuit){
  const heroEditor=document.querySelector(".hero-editor");
  const stateLabel=document.querySelector(".editor-online span");
  const inputValue=heroCircuit.querySelector(".input-value-label");
  const outputValues=heroCircuit.querySelectorAll(".output-value-label");
  const particles=[...heroCircuit.querySelectorAll(".hero-particle animateMotion")];
  const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const active=true;
  let phase=true;
  const setSignal=()=>{
    heroCircuit.classList.toggle("input-on",active);
    heroCircuit.classList.toggle("output-on",phase);
    heroCircuit.classList.toggle("running",active);
    heroEditor.classList.toggle("running",active);
    inputValue.textContent=active?"1":"0";
    outputValues.forEach(value=>value.textContent=phase?"1":"0");
    stateLabel.textContent=reduceMotion?"Сигнал активен":"Схема работает";
    if(reduceMotion){ phase=active; heroCircuit.classList.toggle("output-on",phase); outputValues.forEach(value=>value.textContent=phase?"1":"0"); }
  };
  setSignal();
  if(!reduceMotion){
    particles.forEach((animation,index)=>{try{
      if(typeof animation.beginElementAt==="function") animation.beginElementAt(index%2 ? 0.52 : 0);
      else animation.beginElement();
    }catch{}});
    window.setInterval(()=>{phase=!phase;setSignal()},500);
  }
}
const all = selector => [...document.querySelectorAll(selector)];
const settings = window.freeDC || {};
function menu(open) {
  $(".menu").setAttribute("aria-expanded", String(open));
  $("#links").classList.toggle("open", open);
}
$(".menu").onclick = () => menu(!$("#links").classList.contains("open"));
document.addEventListener("click", e => { if (!e.target.closest(".menu")) menu(false); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#links").classList.contains("open")) {
    menu(false);
    $(".menu").focus();
  }
});

function choices(selector, choose) {
  const buttons = all(selector + " button");
  const select = i => {
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    choose(i);
  };
  buttons.forEach((b,i) => b.onclick = () => select(i));
  select(0);
  return select;
}

const examples = [
  ["blink-led", "Запустить", "Запустите схему. Сигнал TRUE включает Blink_1, и светодиод на выводе 2 меняет состояние каждые полсекунды."],
  ["ton-delay", "Включить", "Включите вход на две секунды. Если отключить его раньше, таймер сбросится и светодиод останется выключенным."],
  ["counter-threshold", "Дать импульс", "Импульсы на входе 18 увеличивают счётчик CTU. Блок GT включает выход после четвёртого импульса, когда счётчик превысит 3. Вход 19 сбрасывает счётчик."]
];
const run = $("#run");
const circuit = $(".circuit");
const narrow = matchMedia("(max-width: 700px)");
const reduceCircuitMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceCircuitMotion) circuit.classList.add("electrons-enabled");
let timer, resetTimer, active, mode, count, lit, high, started, remaining;

// Coordinates follow the three FreeDC WinUI example diagrams. On small screens
// shorten the wires so the input labels and pin numbers stay legible.
function drawDiagram() {
  const small = narrow.matches;
  const w = small ? (mode === 2 ? 540 : 460) : 850;
  const h = mode === 2 ? 288 : 226;
  const label = (x,y,text,size=18,weight=600,attr="") =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" ${attr}>${text}</text>`;
  function io(x,y,pin,name) {
    const input = pin !== 2;
    return `<g transform="translate(${x} ${y})">
      <rect width="76" height="76" rx="9" class="io ${input ? "input" : ""}"/>
      ${label(38,34,input ? "DI" : "DO",small ? 21 : 18,700)}
      ${label(38,56,"PIN "+pin,small ? 17 : 14,400,'class="reading"')}
      <g class="state" id="${name}-state"><rect x="10" y="84" width="56" height="25" rx="7"/>
      ${label(38,102,"OFF",16,700)}</g></g>`;
  }
  function wire(id,x,y,tx,ty,route="") {
    const leg = small ? 9 : 15;
    const mid = (x+tx)/2;
    const path = `M${x} ${y} H${x+leg} ${route || `C${mid} ${y} ${mid} ${ty} ${tx-leg} ${ty}`} H${tx}`;
    return `<g id="${id}-wire">
      <path class="route" d="${path}"/>
      <path class="pin" d="M${x} ${y}h${leg} M${tx} ${ty}h-${leg}"/>
      <circle class="electron" r="5"><animateMotion begin="indefinite" dur=".78s" repeatCount="indefinite" path="${path}"/></circle>
      <circle class="electron" r="5"><animateMotion begin="indefinite" dur=".78s" repeatCount="indefinite" path="${path}"/></circle>
      <circle class="electron" r="5"><animateMotion begin="indefinite" dur=".78s" repeatCount="indefinite" path="${path}"/></circle></g>`;
  }
  const out = w-(small ? 81 : 95);
  let svg;
  if (mode !== 2) {
    const blink = mode === 0;
    const x = small ? 174 : 339;
    const width = small ? 148 : 174;
    const top = blink ? 26 : 50;
    const height = blink ? 174 : 126;
    const divider = blink ? 50 : 41;
    const y = blink ? 64 : 111;
    const source = small ? 6 : (blink ? 19 : 95);
    const cw = small ? 108 : 172;
    const input = blink
      ? `<rect x="${source}" y="${y-24}" width="${cw}" height="48" rx="14" fill="#2f5a46"/>${label(source+cw/2,y+7,"TRUE",19)}`
      : io(source,y-38,18,"in");
    svg = wire("in",source+(blink ? cw : 76),y,x,113) +
          wire("out",x+width,113,out,y) + input + io(out,y-38,2,"out") +
      `<g transform="translate(${x} ${top})">
        <rect class="logic" width="${width}" height="${height}" rx="18"/>
        <path class="divider" d="M0 ${divider}h${width}"/>
        ${label(width/2,divider/2+9,blink ? "Blink_1" : "TON_1",25)}
        ${label(30,113-top+2,"IN",22)}${label(width-29,113-top+2,"Q",22)}
        ${label(width/2,height-19,blink ? "500/500 ms" : "2 s",20,400,'id="timing" class="reading"')}
      </g>`;
  } else {
    const start = small ? 5 : 17;
    const x = small ? 139 : 252;
    const gt = small ? 317 : 531;
    const k = gt - (small ? 27 : 74);
    const kw = small ? 104 : 154;
    // The constant feeds the lower left port on GT, independently of CTU.
    const tip = gt-(small ? 9 : 15);
    const bend = gt-(small ? 31 : 48);
    const right = k+kw+(small ? 17 : 28);
    svg = wire("in", start+76,66,x,54) + wire("reset",start+76,203,x,110)
      + wire("count",x+132,70,gt,49) + wire("out",gt+76,72,out,94)
      + wire("threshold",k+kw,213,gt,95,
        `H${right} Q${right+10} 213 ${right} 204 L${bend} 104 Q${bend-10} 95 ${bend} 95 H${tip}`)
      + io(start,28,18,"in") + io(start,165,19,"reset") + io(out,56,2,"out") +
      `<g transform="translate(${x} 5)">
        <rect class="logic" width="132" height="132" rx="17"/>
        <path class="divider" d="M0 43H132M66 43V132"/>
        ${label(66,33,"CTU_1",23)}${label(28,73,"CU",21,400)}
        ${label(28,114,"R",22,400)}${label(103,87,"CV",21,400)}
        <g class="state" id="count-state"><rect x="35" y="142" width="62" height="30" rx="8"/>
        ${label(66,164,"0",20)}</g>
      </g>
      <rect class="io" x="${gt}" y="34" width="76" height="76" rx="9"/>
      ${label(gt+38,79,"GT",20,700)}
      <rect x="${k}" y="192" width="${kw}" height="42" rx="12" fill="#37373c"/>
      ${label(k+kw/2,220,"3",20)}`;
  }
  circuit.setAttribute("viewBox", "0 0 "+w+" "+h);
  circuit.innerHTML = svg;
  updateDiagram();
}

function updateDiagram() {
  circuit.classList.toggle("running", started);
  function paint(name, value) {
    const wire = $("#"+name+"-wire");
    const energized = Boolean(value);
    const wasEnergized = wire.classList.contains("on");
    wire.classList.toggle("on", energized);
    if (!reduceCircuitMotion && energized !== wasEnergized) {
      const electrons = [...wire.querySelectorAll(".electron")];
      if (energized) {
        wire._electronTimers = electrons.map((electron,index) => window.setTimeout(() => {
          if (!wire.classList.contains("on")) return;
          electron.classList.add("visible");
          try { electron.querySelector("animateMotion").beginElement(); } catch {}
        },index * 80));
      } else {
        (wire._electronTimers || []).forEach(window.clearTimeout);
        wire._electronTimers = [];
        electrons.forEach(electron => {
          try { electron.querySelector("animateMotion").endElement(); } catch {}
          electron.classList.remove("visible");
        });
      }
    }
    const badge = $("#"+name+"-state");
    if (!badge) return;
    badge.classList.toggle("on", energized);
    badge.querySelector("text").textContent = name === "count" ? value : value ? "ON" : "OFF";
  }
  paint("in", high);
  paint("out", lit);
  if (mode === 1) $("#timing").textContent = active ? (remaining/1000).toFixed(1)+" s" : "2 s";
  if (mode === 2) {
    paint("reset", Boolean(resetTimer));
    paint("count", count);
    paint("threshold", started);
  }
  circuit.setAttribute("aria-label", (mode === 2 ? "Счётчик: "+count+". " : "") +
    (lit ? "Диод включён" : "Диод выключен"));
}
function reset(pulse = false) {
  clearInterval(timer);
  clearTimeout(resetTimer);
  resetTimer = null;
  active = high = lit = false;
  started = pulse;
  count = 0;
  remaining = 2000;
  if (pulse) resetTimer = setTimeout(() => { resetTimer = null; updateDiagram(); }, 230);
  run.textContent = examples[mode][1];
  drawDiagram();
}
narrow.addEventListener("change",drawDiagram);
choices(".choices", i => {
  mode = i;
  $("#example").href = "examples/" + examples[i][0] + ".fbd";
  $("#description").textContent = examples[i][2];
  $("#reset").hidden = i !== 2;
  reset();
});
$("#reset").onclick = () => reset(true);
run.onclick = () => {
  if (active) return reset();
  started = high = true;
  if (mode === 2) {
    clearTimeout(resetTimer);
    resetTimer = null;
    clearTimeout(timer);
    timer = setTimeout(() => { high = false; updateDiagram(); }, 220);
    count++;
    lit = count > 3;
  } else if (mode === 0) {
    active = lit = true;
    run.textContent = "Остановить";
    timer = setInterval(() => { lit = !lit; updateDiagram(); }, 500);
  } else {
    active = true;
    run.textContent = "Выключить";
    const start = performance.now();
    timer = setInterval(() => {
      remaining = Math.max(0, 2000 - (performance.now() - start));
      if (!remaining) { clearInterval(timer); lit = true; }
      updateDiagram();
    }, 50);
  }
  updateDiagram();
};

const modal = $("dialog");
function updatePaymentLink() {
  const link = settings.oneTime;
  const pay = $("#pay");
  pay.hidden = true;
  pay.removeAttribute("href");
  $("#payment-note").textContent = "Ссылка на пожертвование пока не подключена. Спасибо за желание помочь!";
  if (!link || !URL.canParse(link) || new URL(link).protocol !== "https:") return;
  pay.href = link;
  pay.textContent = "Пожертвовать разово";
  pay.hidden = false;
  $("#payment-note").textContent = "Разовый перевод без подписки. Оплата пройдёт на странице сервиса.";
}
all("[data-support]").forEach(b => b.onclick = () => { updatePaymentLink(); modal.showModal(); });
$(".close").onclick = () => modal.close();
modal.onclick = e => {
  const r = modal.getBoundingClientRect();
  if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) modal.close();
};

const cookieBanner = $("#cookie-banner");
const cookieConsentKey = "freedc-cookie-consent";
let yandexServicesLoaded = false;
function loadYandexServices() {
  if (yandexServicesLoaded) return;
  yandexServicesLoaded = true;

  (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js?id=116232812","ym");
  window.ym(116232812,"init",{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});

  const adContext = document.createElement("script");
  adContext.src = "https://yandex.ru/ads/system/context.js";
  adContext.async = true;
  document.head.append(adContext);
  const adPlacement = document.createElement("script");
  adPlacement.dataset.pageId = "20763862";
  adPlacement.src = "https://yandex.ru/ads/system/ap-loader.js";
  adPlacement.async = true;
  document.head.append(adPlacement);
}
function storeCookieChoice(choice) {
  const yandexWasLoaded = yandexServicesLoaded;
  try { localStorage.setItem(cookieConsentKey, choice); } catch {}
  cookieBanner.hidden = true;
  if (choice === "all") loadYandexServices();
  else if (yandexWasLoaded) window.location.reload();
}
$("#cookie-accept").onclick = () => storeCookieChoice("all");
$("#cookie-necessary").onclick = () => storeCookieChoice("necessary");
$("#cookie-settings").onclick = () => {
  cookieBanner.hidden = false;
  $("#cookie-accept").focus();
};
let cookieChoice = null;
try { cookieChoice = localStorage.getItem(cookieConsentKey); } catch {}
if (cookieChoice === "all") loadYandexServices();
else if (cookieChoice !== "necessary") cookieBanner.hidden = false;
