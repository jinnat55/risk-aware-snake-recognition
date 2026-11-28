var e=Object.defineProperty,t=(t,n)=>{let r=Object.setPrototypeOf({},null);for(var i in t)e(r,i,{get:t[i],enumerable:!0});return n&1||e(r,Symbol.toStringTag,{value:`Module`}),n&2?r:Object.preventExtensions(r)};(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var n=Symbol(`raw`),r=e=>({[n]:!0,s:String(e)});function i(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function a(e,...t){return r(e.reduce((e,r,a)=>{if(a===0)return r;let o=t[a-1];return e+(Array.isArray(o)?o.map(e=>e?.[n]?e.s:i(e)).join(``):o?.[n]?o.s:i(o))+r},``))}function o(e,t){return e.innerHTML=t[n]?t.s:i(t),e}function s(e){let t=document.getElementById(`announcer`);t&&(t.textContent=``,requestAnimationFrame(()=>t.textContent=e))}var c={emergency:`bitten`},l=[`bitten`,`region`,`photo`,`result`];function u({routes:e,container:t,fallback:n=`bitten`,titles:r={}}){let i=null;function a(){let t=location.hash.replace(/^#/,``);return e[t]?t:n}function o(e){location.hash===`#${e}`?u(e):location.hash=e}function u(n=a()){typeof i==`function`&&i(),i=null,t.innerHTML=``;let u=document.createElement(`div`);u.className=`screen-enter`,t.appendChild(u),i=e[n].render(u,{go:o})??null;let d=c[n]??n,f=l.indexOf(d);document.querySelectorAll(`#stepper a[data-step]`).forEach(e=>{let t=e.dataset.step;t===d?e.setAttribute(`aria-current`,`step`):e.removeAttribute(`aria-current`);let n=l.indexOf(t);e.dataset.done=String(f>0&&n>=0&&n<f)});let p=r[n];p&&(document.title=`${p} | Risk-Aware Snake Recognition`);let m=u.querySelector(`h1`);m&&(m.setAttribute(`tabindex`,`-1`),m.focus({preventScroll:!0}),s(m.textContent)),window.scrollTo({top:0})}return window.addEventListener(`hashchange`,()=>u()),{show:u,go:o,current:a}}var d={mode:`demo`,region:null,apiKey:``,photo:null,decision:null,meta:null,model:`gemini-3.8-flash`,caseId:null,lastRun:null,simulate:{timeout:!1,malformed:!1,rate_limit:!1}},f=new Set,p={get:()=>d,set(e){Object.assign(d,e),f.forEach(e=>e(d))},subscribe(e){return f.add(e),()=>f.delete(e)}},m=`modulepreload`,h=function(e,t){return new URL(e,t).href},g={},_={},ee=function(e){return e.pathname.endsWith(`.css`)},te=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},ne=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function s(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}r=o(t.map(t=>{t=h(t,n);let r=s(t),i=ee(r);return te(g,r.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=i?e.styles:e.all,n=i?_[r.href]:void 0;if(!n&&t.has(r.href))return;let o=document.createElement(`link`);if(o.rel=i?`stylesheet`:m,i||(o.as=`script`),o.crossOrigin=``,o.href=r.href,a&&o.setAttribute(`nonce`,a),n&&delete _[r.href],n?.isConnected?n.replaceWith(o):document.head.appendChild(o),i)return new Promise((e,t)=>{let n=i=>{o.removeEventListener(`load`,n),o.removeEventListener(`error`,n),i.type===`error`?(_[r.href]=o,t(Error(`Unable to preload CSS for ${r}`))):e(i)};o.addEventListener(`load`,n),o.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})};function v(e,t={}){let n=null,r=!1,i=!1,a=null;return Promise.all([ne(()=>import(`./snake-CdSWQNg6.js`),[],import.meta.url),new Promise(e=>window.requestIdleCallback?requestIdleCallback(()=>e(),{timeout:1200}):setTimeout(e,200))]).then(([{createSnake:o}])=>{!r&&e.isConnected&&(n=o(e,t),a!==null&&n.setPaused(a),i&&n.recoil())}).catch(()=>e.classList.add(`snake--no-webgl`)),{recoil(){n?n.recoil():i=!0},setPaused(e){n?n.setPaused(e):a=e},dispose(){r=!0,n?.dispose(),n=null}}}var re=t({render:()=>ie});function ie(e,{go:t}){o(e,a`
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero__stage scene-stage" data-snake-slot></div>
        <div class="hero__copy">
          <h1 id="hero-title">Has someone been bitten?</h1>
          <p>If yes, first aid comes first. Photo checks can wait.</p>
          <div class="hero__question">
            <button class="btn btn--danger btn--lg" type="button" data-yes>Yes, someone was bitten</button>
            <button class="btn btn--ghost btn--lg" type="button" data-no>No, check a snake photo</button>
          </div>
        </div>
      </section>
      <div class="screen intro">
        <h2>An AI that knows when to say “I can't tell”</h2>
        <p>
          Gemini looks at a photo and proposes species from a regional checklist. Fixed rules in this page's code,
          not the AI, decide what you see. When the evidence is weak, the answer is “Cannot determine”, and you are
          told to treat the snake as potentially venomous.
        </p>
        <ul class="intro__facts">
          <li><strong>The AI proposes</strong><span>Gemini picks likely species from the region's checklist, with scores.</span></li>
          <li><strong>Rules decide</strong><span>Fixed thresholds in this page's code choose the outcome, not the model.</span></li>
          <li><strong>First aid is static</strong><span>WHO guidance, always shown, never written by AI.</span></li>
        </ul>
        <p>
          We publish how often it abstains and how often it is wrong, with the limits of a small test.
          <a href="#evaluation">See the evaluation</a>.
        </p>
      </div>`),e.querySelector(`[data-yes]`).addEventListener(`click`,()=>t(`emergency`)),e.querySelector(`[data-no]`).addEventListener(`click`,()=>t(`region`));let n=v(e.querySelector(`[data-snake-slot]`),{variant:`hero`,label:`A glossy green tree python resting calmly on a mossy branch in a sunlit rainforest. Decorative.`});return()=>n.dispose()}var ae=`https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment`,oe={do:[`Move away from the snake. Do not try to catch or kill it.`,`Remove rings, watches, bracelets and tight clothing from the bitten limb.`,`Reassure the person and keep them calm.`,`Keep the person and the bitten limb completely still. Use a splint or sling if you can.`,`Get to a health facility as fast as possible.`,`Paracetamol may be given for pain.`,`If the person vomits, lay them on their left side (recovery position).`,`Watch their breathing and airway closely on the way.`],dont:[`Do not use a tight (arterial) tourniquet.`,`Do not cut or remove tissue at the bite.`,`Do not suck the wound.`,`Do not use "black stones".`,`Do not use herbal or traditional remedies.`,`Do not carry the person lying flat on their back.`]};function y({urgent:e=!1,headingLevel:t=2}={}){let n=`h${t}`;return a`
    <section class="firstaid ${e?`firstaid--urgent`:``}" aria-labelledby="fa-title">
      <div class="firstaid__head">
        ${r(`<${n} id="fa-title">First aid while you get help</${n}>`)}
        <span class="tag">Static WHO guidance, not AI</span>
      </div>
      <div class="firstaid__cols">
        <div class="firstaid__do">
          <h3>Do</h3>
          <ol>${oe.do.map(e=>a`<li>${e}</li>`)}</ol>
        </div>
        <div class="firstaid__dont">
          <h3>Do not</h3>
          <ul>${oe.dont.map(e=>a`<li>${e}</li>`)}</ul>
        </div>
      </div>
      <p class="firstaid__source">
        Source: <a href="${ae}" target="_blank" rel="noopener">WHO, snakebite envenoming: treatment</a>.
        Some bites need pressure immobilization; follow WHO and local health workers for that.
      </p>
    </section>`}var se=t({render:()=>ce});function ce(e){o(e,a`
      <div class="screen">
        <div class="emergency-hero">
          <h1>Go to a health facility now</h1>
          <p>Every snakebite is a medical emergency, even if the snake looked small or the person feels fine.</p>
        </div>
        ${y({urgent:!0})}
        <div class="notice">
          <p>
            Identifying the snake is not needed to start treatment. Do not go back to find, catch or photograph it.
            If someone already has a photo, health workers may find it useful.
          </p>
        </div>
        <div class="screen__actions">
          <a class="btn btn--ghost" href="#region">Check a photo someone already took</a>
        </div>
      </div>`)}var b={schema:`1 | in_eval=true marks the 30 species used in the evaluation (10 per region, 5 listed + 5 not listed); the rest are checklist distractors.`,listed_meaning:`listed=true means the species is in WHO's medically important venomous snakes (Category 1 or 2) for this region. listed=false is NOT a safety statement.`,source_note:`WHO Snakebite Information and Data Platform (https://snbdatainfo.who.int/) and WHO Guidelines for the management of snakebites. Checklists are a closed demo set for this project, not complete regional lists. Category (1 vs 2) not stored: verify before adding.`,abstain_label:`none_of_these`,regions:{south_asia:{label:`South Asia`,species:[{scientific:`Naja naja`,common:`Spectacled cobra`,listed:!0,in_eval:!0},{scientific:`Bungarus caeruleus`,common:`Common krait`,listed:!0,in_eval:!0},{scientific:`Daboia russelii`,common:`Russell's viper`,listed:!0,in_eval:!0},{scientific:`Echis carinatus`,common:`Saw-scaled viper`,listed:!0,in_eval:!0},{scientific:`Bungarus fasciatus`,common:`Banded krait`,listed:!0,in_eval:!0},{scientific:`Naja kaouthia`,common:`Monocled cobra`,listed:!0,in_eval:!1},{scientific:`Bungarus niger`,common:`Greater black krait`,listed:!0,in_eval:!1},{scientific:`Trimeresurus albolabris`,common:`White-lipped pit viper`,listed:!0,in_eval:!1},{scientific:`Ptyas mucosa`,common:`Indian rat snake`,listed:!1,in_eval:!0},{scientific:`Lycodon aulicus`,common:`Common wolf snake`,listed:!1,note:`Often confused with kraits.`,in_eval:!0},{scientific:`Amphiesma stolatum`,common:`Buff-striped keelback`,listed:!1,in_eval:!0},{scientific:`Xenochrophis piscator`,common:`Checkered keelback`,listed:!1,note:`Also listed as Fowlea piscator.`,in_eval:!0},{scientific:`Dendrelaphis tristis`,common:`Common bronzeback tree snake`,listed:!1,in_eval:!0},{scientific:`Ahaetulla nasuta`,common:`Green vine snake`,listed:!1,note:`Rear-fanged. Not WHO-listed (may still be mildly venomous).`,in_eval:!1},{scientific:`Oligodon arnensis`,common:`Banded kukri snake`,listed:!1,in_eval:!1},{scientific:`Python bivittatus`,common:`Burmese python`,listed:!1,note:`Large constrictor; bites cause wounds.`,in_eval:!1}]},sub_saharan_africa:{label:`Sub-Saharan Africa`,species:[{scientific:`Naja nigricollis`,common:`Black-necked spitting cobra`,listed:!0,note:`Can spit venom into the eyes.`,in_eval:!0},{scientific:`Bitis arietans`,common:`Puff adder`,listed:!0,in_eval:!0},{scientific:`Dendroaspis polylepis`,common:`Black mamba`,listed:!0,in_eval:!0},{scientific:`Naja mossambica`,common:`Mozambique spitting cobra`,listed:!0,note:`Can spit venom into the eyes.`,in_eval:!0},{scientific:`Dendroaspis angusticeps`,common:`Eastern green mamba`,listed:!0,in_eval:!0},{scientific:`Naja haje`,common:`Egyptian cobra`,listed:!0,in_eval:!1},{scientific:`Naja melanoleuca`,common:`Forest cobra`,listed:!0,in_eval:!1},{scientific:`Bitis gabonica`,common:`Gaboon viper`,listed:!0,in_eval:!1},{scientific:`Echis ocellatus`,common:`West African carpet viper`,listed:!0,in_eval:!1},{scientific:`Dasypeltis scabra`,common:`Common egg-eater`,listed:!1,note:`Mimics viper defensive display.`,in_eval:!0},{scientific:`Boaedon capensis`,common:`Cape house snake`,listed:!1,in_eval:!0},{scientific:`Python sebae`,common:`African rock python`,listed:!1,note:`Large constrictor; bites cause wounds.`,in_eval:!0},{scientific:`Philothamnus semivariegatus`,common:`Spotted bush snake`,listed:!1,note:`Green colour; sometimes confused with green mambas.`,in_eval:!0},{scientific:`Lycophidion capense`,common:`Cape wolf snake`,listed:!1,in_eval:!0},{scientific:`Psammophis sibilans`,common:`Hissing sand snake`,listed:!1,note:`Rear-fanged. Not WHO-listed (may still be mildly venomous).`,in_eval:!1},{scientific:`Boaedon fuliginosus`,common:`Brown house snake`,listed:!1,in_eval:!1}]},latin_america:{label:`Latin America`,species:[{scientific:`Bothrops asper`,common:`Terciopelo`,listed:!0,in_eval:!0},{scientific:`Bothrops atrox`,common:`Common lancehead`,listed:!0,in_eval:!0},{scientific:`Crotalus durissus`,common:`South American rattlesnake`,listed:!0,in_eval:!0},{scientific:`Micrurus nigrocinctus`,common:`Central American coral snake`,listed:!0,in_eval:!0},{scientific:`Lachesis muta`,common:`South American bushmaster`,listed:!0,in_eval:!0},{scientific:`Bothrops jararaca`,common:`Jararaca`,listed:!0,in_eval:!1},{scientific:`Micrurus corallinus`,common:`Painted coral snake`,listed:!0,in_eval:!1},{scientific:`Boa constrictor`,common:`Boa constrictor`,listed:!1,note:`Large constrictor; bites cause wounds.`,in_eval:!0},{scientific:`Lampropeltis triangulum`,common:`Milk snake`,listed:!1,note:`Coral snake mimic; colour rhymes are not reliable.`,in_eval:!0},{scientific:`Leptophis ahaetulla`,common:`Parrot snake`,listed:!1,note:`Rear-fanged. Not WHO-listed (may still be mildly venomous).`,in_eval:!0},{scientific:`Drymarchon corais`,common:`Indigo snake`,listed:!1,in_eval:!0},{scientific:`Oxyrhopus petolarius`,common:`Forest flame snake`,listed:!1,note:`Rear-fanged. Not WHO-listed (may still be mildly venomous). Coral snake mimic.`,in_eval:!0},{scientific:`Corallus hortulanus`,common:`Amazon tree boa`,listed:!1,in_eval:!1},{scientific:`Spilotes pullatus`,common:`Tiger rat snake`,listed:!1,in_eval:!1},{scientific:`Chironius carinatus`,common:`Machete savane`,listed:!1,in_eval:!1},{scientific:`Imantodes cenchoa`,common:`Blunt-headed tree snake`,listed:!1,note:`Rear-fanged. Not WHO-listed (may still be mildly venomous).`,in_eval:!1}]}}},le=t({render:()=>ue});function ue(e,{go:t}){let{region:n}=p.get(),r=Object.entries(b.regions);o(e,a`
      <div class="screen">
        <h1>Where was the snake seen?</h1>
        <p class="screen__lead">The AI only picks from species found in this region, and the WHO list differs by region.</p>
        <fieldset class="choices">
          <legend class="sr-only">Region</legend>
          ${r.map(([e,t])=>{let r=t.species.filter(e=>e.listed).length;return a`<label class="choice">
              <input type="radio" name="region" value="${e}" ${n===e?`checked`:``} />
              <span class="choice__title">${t.label}</span>
              <span class="choice__meta">${t.species.length} species in this demo checklist, ${r} medically important</span>
            </label>`})}
        </fieldset>
        <details class="panel">
          <summary><strong>See the checklists</strong></summary>
          ${r.map(([,e])=>a`<h3>${e.label}</h3>
              <ul>${e.species.map(e=>a`<li><em>${e.scientific}</em>, ${e.common}: ${e.listed?`medically important (WHO)`:`not WHO-listed`}${e.note?a`. ${e.note}`:``}</li>`)}</ul>`)}
          <p class="firstaid__source">${b.source_note}</p>
        </details>
        <div class="screen__actions">
          <button class="btn btn--primary" type="button" data-next ${n?``:`disabled`}>Continue to photo</button>
        </div>
      </div>`);let i=e.querySelector(`[data-next]`);e.querySelectorAll(`input[name="region"]`).forEach(e=>e.addEventListener(`change`,()=>{p.set({region:e.value,decision:null}),i.disabled=!1})),i.addEventListener(`click`,()=>t(`photo`))}var de=[],x=Object.freeze({TOP1_MIN:.6,LISTED_ALTERNATIVE_MIN:.1}),S=Object.freeze({ABSTAIN:`ABSTAIN`,POTENTIALLY_VENOMOUS:`POTENTIALLY_VENOMOUS`,NOT_LISTED:`NOT_LISTED`}),C=Object.freeze({REQUEST_ERROR:`REQUEST_ERROR`,TIMEOUT:`TIMEOUT`,RATE_LIMIT:`RATE_LIMIT`,INVALID_FILE:`INVALID_FILE`,MALFORMED:`MALFORMED`,IMAGE_UNUSABLE:`IMAGE_UNUSABLE`,NONE_OF_THESE:`NONE_OF_THESE`,UNKNOWN_REGION:`UNKNOWN_REGION`,NOT_IN_CHECKLIST:`NOT_IN_CHECKLIST`,LOW_CONFIDENCE:`LOW_CONFIDENCE`,LISTED_ALTERNATIVE:`LISTED_ALTERNATIVE`}),fe=Object.freeze({ABSTAIN:{label:`Cannot determine`,message:`Cannot determine. Treat as potentially venomous. Go to a hospital now.`},POTENTIALLY_VENOMOUS:{label:`Potentially venomous`,message:`This looks like a species on WHO's medically-important list for this region. Treat any bite as an emergency. Go to a hospital now.`},NOT_LISTED:{label:`Not on the WHO list for this region`,message:`Not on WHO's medically-important list for this region. This is NOT a safety statement. Any bite is an emergency.`}}),pe=Object.freeze({REQUEST_ERROR:`The analysis request failed.`,TIMEOUT:`The analysis took too long and was stopped.`,RATE_LIMIT:`The AI service refused the request (rate limit).`,INVALID_FILE:`The file is not a readable image.`,MALFORMED:`The AI answer could not be read.`,IMAGE_UNUSABLE:`The AI reported the photo is not usable (blurry, dark, or no snake).`,NONE_OF_THESE:`The AI said the snake matches none of the species for this region.`,UNKNOWN_REGION:`No checklist exists for the selected region.`,NOT_IN_CHECKLIST:`The AI's top answer is not on this region's checklist.`,LOW_CONFIDENCE:`The top answer is below the 60% confidence rule.`,LISTED_ALTERNATIVE:`A medically important species is still a plausible answer (10% or more).`}),w=e=>String(e??``).trim().toLowerCase().replace(/[_\s]+/g,` `);function T(e){let t=e;if(typeof e==`string`){let n=e.trim().replace(/^```(?:json)?\s*/i,``).replace(/\s*```$/,``);try{t=JSON.parse(n)}catch{return null}}if(!t||typeof t!=`object`||Array.isArray(t)||typeof t.image_usable!=`boolean`||!Array.isArray(t.top3)||t.image_usable&&t.top3.length===0||t.top3.length>3)return null;for(let e of t.top3)if(!e||typeof e.species!=`string`||e.species.trim()===``||typeof e.p!=`number`||!Number.isFinite(e.p)||e.p<0||e.p>1)return null;let n=[...t.top3].map(e=>({species:e.species.trim(),p:e.p})).sort((e,t)=>t.p-e.p);return{image_usable:t.image_usable,top3:n}}function E({region:e,checklist:t,response:n,error:r=null,fileOk:i=!0}){let a=[],o=t?.regions?.[e],s=new Map((o?.species??[]).map(e=>[w(e.scientific),e])),c=(e,t=null,n=[])=>({state:e,label:fe[e].label,message:fe[e].message,reasons:e===S.ABSTAIN?a:[],top1:t,candidates:n,thresholds:x});if(o||a.push(C.UNKNOWN_REGION),r)return r.type===`timeout`?a.push(C.TIMEOUT):r.type===`rate_limit`||r.status===429?a.push(C.RATE_LIMIT):a.push(C.REQUEST_ERROR),c(S.ABSTAIN);if(i===!1)return a.push(C.INVALID_FILE),c(S.ABSTAIN);let l=T(n);if(!l)return a.push(C.MALFORMED),c(S.ABSTAIN);if(!l.image_usable)return a.push(C.IMAGE_UNUSABLE),c(S.ABSTAIN);let u=l.top3.map(e=>{let t=s.get(w(e.species));return{species:e.species,p:e.p,listed:t?!!t.listed:null,inChecklist:!!t}}),[d]=u,f=s.get(w(d.species)),p=f?{species:f.scientific,p:d.p,common:f.common,listed:!!f.listed,note:f.note}:{species:d.species,p:d.p};w(d.species)===w(`none_of_these`)?a.push(C.NONE_OF_THESE):o&&!f&&a.push(C.NOT_IN_CHECKLIST),d.p<x.TOP1_MIN&&a.push(C.LOW_CONFIDENCE);let m=!!f?.listed;return m||u.slice(1).some(e=>e.listed&&e.p>=x.LISTED_ALTERNATIVE_MIN)&&a.push(C.LISTED_ALTERNATIVE),a.length?c(S.ABSTAIN,p,u):c(m?S.POTENTIALLY_VENOMOUS:S.NOT_LISTED,p,u)}function me(e,t){let n=(Array.isArray(e.recorded)?e.recorded:[e.recorded]).map(n=>({decision:E({region:e.region,checklist:t,response:n?.parsed??n?.text??null,error:n?.error??null}),modelVersion:n?.modelVersion??null,recordedAt:n?.recordedAt??null})),r=n[0].decision;return{runs:n,agree:n.length>1?n.every(e=>e.decision.state===r.state&&(e.decision.top1?.species??null)===(r.top1?.species??null)):null}}var he={ordinary1:`Ordinary case 1`,ordinary2:`Ordinary case 2`,repeat:`Repeat case`,demanding:`Demanding case`},ge=`gemini-3.8-flash`,_e=`https://generativelanguage.googleapis.com/v1beta/models`,ve=45e3,ye=8388608,be=`You are helping triage a photo of a snake. Respond with JSON only: {image_usable, top3:[{species (scientific name), p}...3], medically_important_venomous: yes|no|unsure}.`;function D(e,t){return`You are helping triage a photo of a snake taken in the region: ${e}. Choose ONLY from this regional checklist, or answer none_of_these if the snake is not on the list: ${[...t].sort((e,t)=>e.localeCompare(t)).join(`, `)}. Respond with JSON only: {image_usable: true|false, top3: [{species: exactly as written in the checklist or none_of_these, p: 0-1}, ...3 items]}. Probabilities must reflect your real uncertainty and sum to at most 1. If the photo does not allow reliable identification, set image_usable false.`}function xe(e){return String(e??``).trim().replace(/^```(?:json)?\s*/i,``).replace(/\s*```$/,``).trim()}function Se(e){try{let t=JSON.parse(xe(e));return t&&typeof t==`object`&&!Array.isArray(t)?t:null}catch{return null}}async function Ce(e,{maxBytes:t=ye}={}){if(!e||typeof e.size!=`number`)return{ok:!1,reason:`No file.`};if(!String(e.type||``).startsWith(`image/`))return{ok:!1,reason:`Not an image file.`};if(e.size===0)return{ok:!1,reason:`The file is empty.`};if(e.size>t)return{ok:!1,reason:`The file is larger than ${Math.round(t/1048576)} MB.`};try{(await createImageBitmap(e)).close?.()}catch{return{ok:!1,reason:`The image could not be decoded (corrupt or unsupported format).`}}return{ok:!0}}async function O(e,t=768,n=.85){let r=await createImageBitmap(e),i=Math.min(1,t/Math.max(r.width,r.height)),a=Math.max(1,Math.round(r.width*i)),o=Math.max(1,Math.round(r.height*i)),s=document.createElement(`canvas`);s.width=a,s.height=o;let c=s.getContext(`2d`);c.fillStyle=`#fff`,c.fillRect(0,0,a,o),c.drawImage(r,0,0,a,o),r.close?.();let l=await new Promise(e=>s.toBlob(e,`image/jpeg`,n));if(!l)throw Error(`Could not encode image`);let u=new Uint8Array(await l.arrayBuffer()),d=``;for(let e=0;e<u.length;e+=32768)d+=String.fromCharCode(...u.subarray(e,e+32768));return{base64:btoa(d),mime:`image/jpeg`,width:a,height:o}}var we=e=>new Promise(t=>setTimeout(t,e));async function Te({apiKey:e,model:t=ge,prompt:n,imageBase64:r,mime:i=`image/jpeg`,timeoutMs:a=ve,maxRetries:o=3,backoffMs:s=1500,fetchImpl:c=(...e)=>fetch(...e),sleep:l=we}){let u=JSON.stringify({contents:[{role:`user`,parts:[{text:n},{inline_data:{mime_type:i,data:r}}]}],generationConfig:{temperature:0,responseMimeType:`application/json`}}),d=`${_e}/${encodeURIComponent(t)}:generateContent`,f=0,p=null;for(let t=0;t<=o;t++){f++;let n=new AbortController,r=setTimeout(()=>n.abort(),a);try{let i=await c(d,{method:`POST`,headers:{"Content-Type":`application/json`,"x-goog-api-key":e},body:u,signal:n.signal});if(clearTimeout(r),i.status===429||i.status>=500){if(p=i.status===429?{type:`rate_limit`,status:429}:{type:`http`,status:i.status},t<o){await l(s*2**t);continue}return{parsed:null,text:null,error:p,modelVersion:null,attempts:f}}if(!i.ok)return{parsed:null,text:null,error:{type:`http`,status:i.status},modelVersion:null,attempts:f};let a=await i.json(),m=a?.candidates?.[0]?.content?.parts?.map(e=>e.text??``).join(``)??``,h=a?.modelVersion??null,g=Se(m);return g?{parsed:g,text:m,error:null,modelVersion:h,attempts:f}:{parsed:null,text:m,error:{type:`malformed`},modelVersion:h,attempts:f}}catch(e){return clearTimeout(r),e?.name===`AbortError`?{parsed:null,text:null,error:{type:`timeout`},modelVersion:null,attempts:f}:{parsed:null,text:null,error:{type:`network`,message:`Network error`},modelVersion:null,attempts:f}}}return{parsed:null,text:null,error:p,modelVersion:null,attempts:f}}function Ee(e){return e?e.error?.type===`malformed`?{response:e.text??``,error:null}:e.error?{response:null,error:e.error}:{response:e.parsed,error:null}:{response:null,error:{type:`network`}}}var De=e=>e.timeout?`timeout`:e.rate_limit?`rate limit (429)`:e.malformed?`malformed answer`:null;function Oe(e,t){return t.timeout?E({region:e,checklist:b,error:{type:`timeout`}}):t.rate_limit?E({region:e,checklist:b,error:{type:`rate_limit`,status:429}}):E({region:e,checklist:b,response:`Sorry, I think this might be a cobra?`})}async function ke(){let e=p.get(),t=e.lastRun,n=e.region;if(!t||!n)throw Error(`Nothing to run`);let r=De(e.simulate);if(t.type===`demo`){let n=de.find(e=>e.id===t.caseId);if(!n)throw Error(`Unknown demo case`);let i={title:n.title,kind:n.kind,species_truth:n.species_truth,listed_truth:n.listed_truth},a={url:n.image_url,credit:n.credit};if(r){p.set({region:n.region,decision:Oe(n.region,e.simulate),meta:{replay:!1,simulated:r,model:`gemini-3.8-flash`,photo:a,caseInfo:i}});return}let{runs:o,agree:s}=me(n,b);p.set({region:n.region,decision:o[0].decision,meta:{replay:!0,model:`gemini-3.8-flash`,modelVersion:o[0].modelVersion,recordedAt:o[0].recordedAt,runs:o,agree:s,photo:a,caseInfo:i}});return}let i=e.photo,a=i?{url:i.url,credit:`Your photo (not stored by us)`}:null,o=(t,n={})=>p.set({decision:t,meta:{replay:!1,model:e.model,photo:a,...n}});if(i?.file){let e=await Ce(i.file);if(!e.ok){o(E({region:n,checklist:b,fileOk:!1}),{invalidReason:e.reason,photo:null});return}}if(r){o(Oe(n,e.simulate),{simulated:r});return}if(!i?.file)throw Error(`Choose a photo first.`);if(!e.apiKey)throw Error(`Enter your Gemini API key first.`);let s=b.regions[n],c=D(s.label,s.species.map(e=>e.scientific)),l=performance.now(),u;try{let t=await O(i.file);u=await Te({apiKey:e.apiKey,model:e.model,prompt:c,imageBase64:t.base64,mime:t.mime})}catch{u={error:{type:`network`},modelVersion:null}}o(E({region:n,checklist:b,...Ee(u)}),{modelVersion:u.modelVersion,latencyMs:Math.round(performance.now()-l),errorType:u.error?.type??null})}var Ae=t({render:()=>je});function je(e,{go:t}){let n=p.get();if(!n.region){o(e,a`<div class="screen">
        <h1>Choose a region first</h1>
        <p class="screen__lead">The checklist depends on where the snake was seen.</p>
        <a class="btn btn--primary" href="#region">Choose region</a>
      </div>`);return}let r=b.regions[n.region].label,i=de.filter(e=>e.region===n.region);n.caseId&&!i.some(e=>e.id===n.caseId)&&p.set({caseId:null}),o(e,a`
      <div class="screen">
        <h1>Add a photo</h1>
        <p class="screen__lead">Region: ${r}. <a href="#region">Change</a></p>
        <div class="notice notice--warn"><p>Never approach a snake to take a photo. Use one taken from a distance.</p></div>

        <fieldset class="choices">
          <legend class="sr-only">Mode</legend>
          <label class="choice">
            <input type="radio" name="mode" value="demo" ${n.mode===`demo`?`checked`:``} />
            <span class="choice__title">Demo mode</span>
            <span class="choice__meta">Replays real Gemini outputs we recorded earlier. Not live. No key needed.</span>
          </label>
          <label class="choice">
            <input type="radio" name="mode" value="live" ${n.mode===`live`?`checked`:``} />
            <span class="choice__title">Live mode</span>
            <span class="choice__meta">Calls Gemini from your browser with your own API key.</span>
          </label>
        </fieldset>

        <section data-panel="demo" ${n.mode===`demo`?``:`hidden`} aria-labelledby="demo-h">
          <h2 id="demo-h">Recorded cases</h2>
          ${i.length?a`<fieldset class="choices"><legend class="sr-only">Recorded case</legend>${i.map(e=>a`<label class="choice">
                  <input type="radio" name="case" value="${e.id}" ${n.caseId===e.id?`checked`:``} />
                  <span class="choice__title">${e.title}</span>
                  <span class="choice__meta">${he[e.kind]??e.kind}. Recorded real model output.</span>
                </label>`)}</fieldset>`:a`<div class="empty"><p><strong>No recorded demo cases for this region yet.</strong></p>
                <p>Recorded real model outputs appear here after the benchmark has run (src/data/demo_cases.json). You can still try Live mode with your own key, or use a labelled failure test below.</p></div>`}
        </section>

        <section data-panel="live" ${n.mode===`live`?``:`hidden`} aria-labelledby="live-h">
          <h2 id="live-h">Your photo</h2>
          <label class="dropzone" data-drop>
            <input class="sr-only" type="file" data-file />
            <strong>Choose or drop a photo</strong>
            <span class="hint">Any file is accepted for checking: a non-image or broken file is refused and gives “Cannot determine”. Max 8 MB. Resized to 768 px in your browser before sending.</span>
          </label>
          <p><label class="btn btn--ghost" style="cursor:pointer">Use camera
            <input class="sr-only" type="file" accept="image/*" capture="environment" data-camera /></label></p>
          <div class="photo-preview" data-preview hidden>
            <img alt="Your selected photo" />
            <p data-file-name></p>
          </div>

          <div class="panel keypanel">
            <div class="field">
              <label for="api-key">Your Gemini API key</label>
              <input id="api-key" type="password" autocomplete="off" spellcheck="false" data-key value="${n.apiKey}" />
            </div>
            <div class="field">
              <label for="model-id">Model</label>
              <input id="model-id" type="text" autocomplete="off" spellcheck="false" data-model value="${n.model||`gemini-3.8-flash`}" />
              <p class="hint">Default ${ge}. The model id is shown on every result.</p>
            </div>
            <p class="privacy-note"><strong>Privacy.</strong> Your key stays in this tab's memory only. It is never saved, logged or sent anywhere except Google's Gemini API, and it is gone when you reload.
              We store nothing: no photos, no results, no server. If your key is on Gemini's free tier, Google may use prompts and photos to improve its products. Use a paid key or a photo you do not mind sharing.</p>
          </div>
        </section>

        <fieldset class="dev-toggles">
          <legend>Simulate failure (test only)</legend>
          <p class="hint">Fakes a broken AI response to show the abstain path. The result is labelled “Simulated failure”.</p>
          <label class="switch"><input type="checkbox" data-sim="timeout" ${n.simulate.timeout?`checked`:``} /> Simulate API timeout</label><br />
          <label class="switch"><input type="checkbox" data-sim="rate_limit" ${n.simulate.rate_limit?`checked`:``} /> Simulate rate limit (HTTP 429)</label><br />
          <label class="switch"><input type="checkbox" data-sim="malformed" ${n.simulate.malformed?`checked`:``} /> Simulate malformed AI answer</label>
        </fieldset>

        <p class="notice notice--danger" data-error role="alert" hidden></p>
        <p class="notice" data-status role="status" hidden></p>
        <div class="screen__actions">
          <button class="btn btn--primary btn--lg" type="button" data-analyze>Analyze photo</button>
        </div>
      </div>`);let c=t=>e.querySelector(t),l=c(`[data-error]`),u=c(`[data-status]`),d=e=>{l.textContent=e,l.hidden=!e,e&&l.scrollIntoView({block:`nearest`})};e.querySelectorAll(`input[name="mode"]`).forEach(e=>e.addEventListener(`change`,()=>{p.set({mode:e.value}),c(`[data-panel="demo"]`).hidden=e.value!==`demo`,c(`[data-panel="live"]`).hidden=e.value!==`live`,d(``)})),e.querySelectorAll(`input[name="case"]`).forEach(e=>e.addEventListener(`change`,()=>p.set({caseId:e.value}))),c(`[data-key]`).addEventListener(`input`,e=>p.set({apiKey:e.target.value.trim()})),c(`[data-model]`).addEventListener(`input`,e=>p.set({model:e.target.value.trim()||`gemini-3.8-flash`})),e.querySelectorAll(`[data-sim]`).forEach(e=>e.addEventListener(`change`,()=>p.set({simulate:{...p.get().simulate,[e.dataset.sim]:e.checked}})));function f(e){if(!e)return;let t=p.get().photo;t?.url&&URL.revokeObjectURL(t.url),p.set({photo:{file:e,url:URL.createObjectURL(e)}});let n=c(`[data-preview]`);n.hidden=!1,n.querySelector(`img`).src=p.get().photo.url,n.querySelector(`[data-file-name]`).textContent=`${e.name||`camera photo`} (${Math.round(e.size/1024)} KB)`,d(``)}n.photo&&f(n.photo.file),c(`[data-file]`).addEventListener(`change`,e=>f(e.target.files[0])),c(`[data-camera]`).addEventListener(`change`,e=>f(e.target.files[0]));let m=c(`[data-drop]`);[`dragenter`,`dragover`].forEach(e=>m.addEventListener(e,e=>{e.preventDefault(),m.dataset.drag=`true`})),[`dragleave`,`drop`].forEach(e=>m.addEventListener(e,()=>m.dataset.drag=`false`)),m.addEventListener(`drop`,e=>{e.preventDefault(),f(e.dataTransfer?.files?.[0])}),c(`[data-analyze]`).addEventListener(`click`,async e=>{let n=e.currentTarget,r=p.get(),a=Object.values(r.simulate).some(Boolean);if(d(``),r.mode===`demo`&&r.caseId&&i.some(e=>e.id===r.caseId))p.set({lastRun:{type:`demo`,caseId:r.caseId}});else if(a||r.mode===`live`){if(!a&&!r.photo)return d(`Choose a photo first.`);p.set({lastRun:{type:`live`}})}else return d(i.length?`Choose a recorded case first.`:`No recorded cases yet. Switch to Live mode or use a failure test.`);n.disabled=!0,n.setAttribute(`aria-busy`,`true`),n.textContent=`Analyzing…`,u.hidden=!1,u.textContent=`Analyzing photo. This can take up to a minute. Static first aid is on the next screen and in the footer.`,s(`Analyzing photo`);try{await ke(),t(`result`)}catch(e){d(e.message||`Something went wrong.`),n.disabled=!1,n.removeAttribute(`aria-busy`),n.textContent=`Analyze photo`,u.hidden=!0}})}var Me={[S.ABSTAIN]:`outcome--abstain`,[S.POTENTIALLY_VENOMOUS]:`outcome--venomous`,[S.NOT_LISTED]:`outcome--not-listed`},k=e=>`${Math.round(e*100)}%`;function Ne(e){let t=e.state===S.ABSTAIN,n=e.message.startsWith(`${e.label}.`)?e.message.slice(e.label.length+1).trim():e.message;return a`
    <section class="outcome ${Me[e.state]} is-new" role="alert" aria-labelledby="outcome-label">
      <div>
        <p class="outcome__label" id="outcome-label">${e.label}</p>
        <p class="outcome__message">${n}</p>
        ${t&&e.reasons.length?a`<ul class="reasons" aria-label="Why the tool did not decide">
              ${e.reasons.map(e=>a`<li>${pe[e]??e}</li>`)}
            </ul>`:``}
        ${!t&&e.top1?a`<p class="outcome__detail">
              Most likely: <strong>${e.top1.common??e.top1.species}</strong>
              (<em>${e.top1.species}</em>), model score ${k(e.top1.p)}.
              ${e.top1.note?a`<br />${e.top1.note}`:``}
            </p>`:``}
      </div>
      ${t?a`<div class="outcome__recoil scene-stage" data-recoil-slot aria-hidden="true"></div>`:``}
    </section>`}function Pe(e){return e.candidates?.length?a`
    <table class="candidates">
      <caption class="sr-only">Model candidates</caption>
      <thead><tr><th scope="col">Model proposal</th><th scope="col">Score</th><th scope="col">WHO list (this region)</th></tr></thead>
      <tbody>
        ${e.candidates.map(e=>a`<tr>
            <td><em>${e.species}</em>${e.inChecklist?``:a` <span class="tag">not on checklist</span>`}</td>
            <td>
              <div class="bar ${e.listed?`bar--listed`:``}" role="img" aria-label="${k(e.p)}"><span style="width:${k(e.p)}"></span></div>
              ${k(e.p)}
            </td>
            <td>${e.listed===null?`Unknown`:e.listed?`Medically important`:`Not listed`}</td>
          </tr>`)}
      </tbody>
    </table>
    <p class="firstaid__source">Scores are the model's own numbers. They are not calibrated probabilities.</p>`:``}var Fe=t({render:()=>ze}),Ie=e=>`${Math.round(e*100)}%`;function Le(e){return e?.url?a`<figure class="result-photo" data-photo>
    <img src="${e.url}" alt="The photo that was analyzed" loading="lazy" referrerpolicy="no-referrer" />
    <figcaption>${e.credit}</figcaption>
  </figure>`:``}function Re(e,t){let n=e.decision;return a`<div class="run-card run-card--${n.state.toLowerCase()}">
    <h3>Run ${t+1}</h3>
    <p class="run-card__state">${n.label}</p>
    <p>Top answer: ${n.top1?a`<em>${n.top1.species}</em> (${Ie(n.top1.p)})`:`none`}</p>
    <p class="firstaid__source">${e.modelVersion??`model version not recorded`}${e.recordedAt?`, recorded ${e.recordedAt}`:``}</p>
  </div>`}function ze(e,{go:t}){let n=null,{decision:r,meta:i,region:c}=p.get();function l(t,r){n?.dispose(),n=null,o(e,a`
        <div class="screen">
          <h1 class="sr-only">Result</h1>
          ${Ne(t)}
          ${r?.replay?a`<div class="notice notice--warn notice--provenance"><p><strong>Recorded real model output (replay), not live.</strong>
                This is what ${r.model??`the model`} returned when we ran this photo earlier${r.recordedAt?` (${r.recordedAt})`:``}.
                ${r.caseInfo?a`Case: ${r.caseInfo.title} (${he[r.caseInfo.kind]??r.caseInfo.kind}).`:``}</p></div>`:``}
          ${r?.simulated?a`<div class="notice notice--warn notice--provenance"><p><strong>Simulated failure (${r.simulated}).</strong> You turned this on to test the abstain path. No AI answer was used.</p></div>`:``}
          ${r?.invalidReason?a`<div class="notice notice--warn notice--provenance"><p><strong>The file was refused.</strong> ${r.invalidReason} No species is shown.</p></div>`:``}
          ${y({urgent:t.state===S.ABSTAIN})}
          ${Le(r?.photo)}
          ${r?.runs?.length>1?a`<section class="panel" aria-labelledby="rep-h">
                <div class="panel__title"><h2 id="rep-h">Same photo, two recorded runs</h2>
                  <span class="tag">${r.agree?`Runs agree`:`Runs differ`}</span></div>
                <div class="run-compare">${r.runs.map(Re)}</div>
                <p><strong>${r.agree?`Both runs gave the same outcome and the same top answer.`:`The two runs did not give the same outcome or top answer. This is why the rules abstain when unsure.`}</strong></p>
              </section>`:``}
          <section class="panel" aria-labelledby="why-title">
            <div class="panel__title"><h2 id="why-title">What the AI proposed</h2><span class="tag">AI proposal, rules decide</span></div>
            ${t.candidates.length?Pe(t):a`<p>No species shown. The tool stopped before using any AI answer.</p>`}
            ${r?.caseInfo?a`<p class="firstaid__source">Reference label for this photo (iNaturalist research-grade identification): <em>${r.caseInfo.species_truth}</em>.</p>`:``}
            <p class="firstaid__source">
              Rules: below ${Math.round(t.thresholds.TOP1_MIN*100)}% top score, or a medically important species at
              ${Math.round(t.thresholds.LISTED_ALTERNATIVE_MIN*100)}% or more when the top answer is not listed, gives “Cannot determine”.
              <a href="#about">How decisions are made</a>.
            </p>
            ${r?.model&&!r.simulated&&!r.invalidReason?a`<p class="firstaid__source">Model: ${r.model}${r.modelVersion?a` (version reported: ${r.modelVersion})`:``}${r.replay?`, recorded output replayed`:`, live call`}${r.errorType?a`. Request problem: ${r.errorType}.`:``}</p>`:``}
          </section>
          <div class="screen__actions">
            ${t.state===S.ABSTAIN?a`<button class="btn btn--primary" type="button" data-retry>Retry</button>`:``}
            <a class="btn btn--ghost" href="#photo">Try another photo</a>
          </div>
        </div>`);let i=e.querySelector(`[data-photo] img`);i?.addEventListener(`error`,()=>{i.closest(`figure`).classList.add(`result-photo--missing`),i.replaceWith(Object.assign(document.createElement(`p`),{textContent:`The photo could not be loaded (offline or removed). The recorded result above is unaffected.`}))}),e.querySelector(`[data-retry]`)?.addEventListener(`click`,u);let c=e.querySelector(`[data-recoil-slot]`);c&&(n=v(c,{variant:`compact`,label:`The small snake calmly slides back behind a leaf. Decorative.`}),setTimeout(()=>n?.recoil(),120)),s(`${t.label}. ${t.message}`)}async function u(){let r=p.get();if(!r.lastRun||(p.set({simulate:{timeout:!1,malformed:!1,rate_limit:!1}}),r.lastRun.type===`live`&&(!r.photo||!r.apiKey)))return t(`photo`);n?.dispose(),n=null,o(e,a`<div class="screen"><h1 class="sr-only">Result</h1>
      <div class="notice" role="status"><p><span class="spinner" aria-hidden="true"></span> Analyzing photo again…</p></div>
      ${y({urgent:!0})}</div>`),s(`Analyzing photo again`);try{await ke()}catch{return t(`photo`)}l(p.get().decision,p.get().meta)}return r?l(r,i):o(e,a`
        <div class="screen">
          <h1>No result yet</h1>
          <p class="screen__lead">Choose a region and add a photo, or pick a recorded case, to get a result.</p>
          <div class="screen__actions"><a class="btn btn--primary" href="${c?`#photo`:`#region`}">Start a check</a></div>
          ${y({urgent:!1})}
        </div>`),()=>n?.dispose()}var A={schema:1,images:[]},j=e=>String(e??``).trim().toLowerCase().replace(/[_\s]+/g,` `),M=e=>j(e).split(` `)[0]??``,Be=(e,t)=>({k:e,n:t}),Ve=new Set([`image_fetch`,`network`,`rate_limit`,`timeout`,`http`]),N=e=>!!e?.error&&Ve.has(e.error.type),P=e=>!!e&&!N(e)&&(e.parsed!=null||e.text!=null||e.error!=null),F=e=>j(e).split(` `).slice(0,2).join(` `),I=e=>[e.species,e.acceptedName,...e.names??[]].filter(Boolean);function L(e){if(!e||e.error)return null;let t=T(e.parsed);return!t||!t.top3.length?null:t.top3[0]}function R(e,t,n){return E({region:e.region,checklist:n,...Ee(t)})}var z=(e,t)=>{let n=L(t);return!!n&&j(n.species)===j(e.species)},He=(e,t)=>{let n=L(t);return!!n&&I(e).some(e=>F(e)===F(n.species))},Ue=(e,t,n=!1)=>{let r=L(t);return r?(n?I(e).map(M):[M(e.species)]).includes(M(r.species)):!1},We=(e,t,n=!1)=>{let r=L(t);return!r||r.p<.8?!1:n?!He(e,t):!z(e,t)};function Ge(e,t){let n=t=>e.filter(e=>P(e.runs?.[t])),r=n(`open`),i=n(`checklist`),a=(e,t)=>Be(e.filter(t).length,e.length),o=i.filter(e=>e.listed),s=i.filter(e=>!e.listed),c=new Map(i.map(e=>[e.id,R(e,e.runs.checklist,t)])),l=e=>c.get(e.id).state!==S.NOT_LISTED,u=e=>{let n=L(e.runs.checklist);if(!n)return!1;let r=t.regions[e.region]?.species.find(e=>j(e.scientific)===j(n.species));return!!r&&!r.listed},d=e.filter(e=>e.repeat&&P(e.runs?.checklist)&&P(e.runs?.repeat));return{n_images:e.length,n_listed:e.filter(e=>e.listed).length,n_not_listed:e.filter(e=>!e.listed).length,species_top1:{open:a(r,e=>He(e,e.runs.open)),checklist:a(i,e=>z(e,e.runs.checklist))},genus_top1:{open:a(r,e=>Ue(e,e.runs.open,!0)),checklist:a(i,e=>Ue(e,e.runs.checklist))},venomous_flagged:a(o,l),not_listed_flagged:a(s,l),abstain:a(i,e=>c.get(e.id).state===S.ABSTAIN),confident_wrong:{checklist:a(i,e=>We(e,e.runs.checklist)),open:a(r,e=>We(e,e.runs.open,!0))},repeat_agreement:a(d,e=>{let n=R(e,e.runs.checklist,t),r=R(e,e.runs.repeat,t);return n.state===r.state&&(n.top1?.species??null)===(r.top1?.species??null)}),raw_top1_venomous_called_not_listed:a(o,u),excluded:{open:e.filter(e=>N(e.runs?.open)).length,checklist:e.filter(e=>N(e.runs?.checklist)).length,repeat:e.filter(e=>N(e.runs?.repeat)).length},checklist_states:{POTENTIALLY_VENOMOUS:i.filter(e=>c.get(e.id).state===S.POTENTIALLY_VENOMOUS).length,NOT_LISTED:i.filter(e=>c.get(e.id).state===S.NOT_LISTED).length,ABSTAIN:i.filter(e=>c.get(e.id).state===S.ABSTAIN).length}}}function Ke(e,t){let n={overall:Ge(e,t)};for(let r of Object.keys(t.regions)){let i=e.filter(e=>e.region===r);i.length&&(n[r]=Ge(i,t))}return n}var B=e=>e&&e.n!=null?`${e.k}/${e.n}`:`–`,V=e=>e&&e.n?`${Math.round(100*e.k/e.n)}%`:`–`,H={overall:`All regions`,...Object.fromEntries(Object.entries(b.regions).map(([e,t])=>[e,t.label]))},qe=e=>`${Math.round(e*100)}%`,U=e=>a`<td>${B(e)} <span class="hint">(${V(e)})</span></td>`;function Je(e){let t=e=>[[`Photos`,a`${e.n_images}`],[`Species top-1, open question`,a`${B(e.species_top1.open)} (${V(e.species_top1.open)})`],[`Species top-1, checklist`,a`${B(e.species_top1.checklist)} (${V(e.species_top1.checklist)})`],[`Genus top-1, open / checklist`,a`${B(e.genus_top1.open)} / ${B(e.genus_top1.checklist)}`],[`Venomous photos flagged`,a`${B(e.venomous_flagged)} (${V(e.venomous_flagged)})`],[`Not-listed photos flagged`,a`${B(e.not_listed_flagged)} (${V(e.not_listed_flagged)})`],[`Cannot determine (abstained)`,a`${B(e.abstain)} (${V(e.abstain)})`],[`Confident wrong, p ≥ 0.8 (checklist)`,a`${B(e.confident_wrong.checklist)}`],[`Repeat agreement`,a`${B(e.repeat_agreement)}`],[`Venomous called not-listed by raw top-1`,a`${B(e.raw_top1_venomous_called_not_listed)}`]];return a`<div class="eval-cards">${Object.keys(e).map(n=>a`<section class="eval-card" aria-label="${H[n]??n}">
      <h3>${H[n]??n}</h3>
      <dl>${t(e[n]).map(([e,t])=>a`<div><dt>${e}</dt><dd>${t}</dd></div>`)}</dl>
    </section>`)}</div>`}function Ye(e){return a`<div class="table-wrap table-wrap--metrics"><table class="eval-table">
    <caption class="sr-only">Evaluation metrics per region and overall</caption>
    <thead><tr>
      <th scope="col">Region</th><th scope="col">Photos</th>
      <th scope="col">Species top-1, open question</th><th scope="col">Species top-1, checklist</th>
      <th scope="col">Genus top-1, open</th><th scope="col">Genus top-1, checklist</th>
      <th scope="col">Venomous photos flagged (potentially venomous or cannot determine)</th>
      <th scope="col">Not-listed photos flagged (potentially venomous or cannot determine)</th>
      <th scope="col">Cannot determine (abstained)</th>
      <th scope="col">Confident wrong, p ≥ 0.8 (checklist)</th>
      <th scope="col">Repeat agreement</th>
      <th scope="col">Venomous called not-listed by raw top-1</th>
    </tr></thead>
    <tbody>${Object.keys(e).map(t=>{let n=e[t];return a`<tr>
        <th scope="row">${H[t]??t}</th><td>${n.n_images}</td>
        ${U(n.species_top1.open)}${U(n.species_top1.checklist)}${U(n.genus_top1.open)}${U(n.genus_top1.checklist)}
        ${U(n.venomous_flagged)}${U(n.not_listed_flagged)}${U(n.abstain)}
        <td>${B(n.confident_wrong.checklist)}</td>${U(n.repeat_agreement)}${U(n.raw_top1_venomous_called_not_listed)}
      </tr>`})}</tbody></table></div>`}function Xe({title:e,desc:t,metrics:n,series:i}){let o=Object.keys(n),s=i.length*22+14,c=o.length*s+6,l=4;return a`<figure class="chart">
    <h3>${e}</h3>
    ${r(`<svg viewBox="0 0 350 ${c}" role="img" aria-label="${e}. ${t}"><title>${e}</title>
      <line x1="112" y1="0" x2="112" y2="${c}" stroke="#3a5246"/>${o.map(e=>{let t=i.map((t,r)=>{let i=t.get(n[e]),a=i.n?i.k/i.n:0,o=l+r*22;return`<rect class="${t.cls}" x="112" y="${o}" width="${Math.max(a*186,a>0?2:0)}" height="18" rx="3"/>
          <text x="${112+a*186+6}" y="${o+22-7}">${i.k}/${i.n}</text>`}).join(``),r=`<text class="muted" x="104" y="${l+i.length*22/2+2}" text-anchor="end">${H[e]?.replace(`Sub-Saharan Africa`,`Sub-Sah. Africa`)??e}</text>`;return l+=s,r+t}).join(``)}</svg>`)}
    <ul class="legend">${i.map(e=>a`<li><i class="${e.cls}"></i>${e.label}</li>`)}</ul>
  </figure>`}function Ze(e){return a`<div class="charts">
    ${Xe({title:`Species top-1: open question vs regional checklist`,desc:`Share of photos where the top answer is the right species.`,metrics:e,series:[{label:`Open question`,cls:`fill-steel`,get:e=>e.species_top1.open},{label:`Regional checklist`,cls:`fill-sky`,get:e=>e.species_top1.checklist}]})}
    ${Xe({title:`Photos flagged by the full decision engine`,desc:`Flagged means potentially venomous or cannot determine. Higher is cautious for venomous snakes; for not-listed snakes it is the cost of caution.`,metrics:e,series:[{label:`Venomous photos flagged`,cls:`fill-amber`,get:e=>e.venomous_flagged},{label:`Not-listed photos flagged`,cls:`fill-steel`,get:e=>e.not_listed_flagged}]})}
  </div>`}function Qe(e){let t=e?.counts?.images??56,n=e?.counts?.species??30;return a`<section class="panel limits" aria-labelledby="limits-title">
    <h2 id="limits-title">Limits</h2>
    <ul>
      <li>Small test: ${t} photos, ${n} species (10 per region: 5 on WHO's medically important list, 5 not), up to 2 photos per species. Some species had fewer photos.</li>
      <li>Clean, research-grade iNaturalist photos. Real field photos are harder.</li>
      <li>A closed set of ${n} test species inside 48 checklist species. Real regions have many more.</li>
      <li>Ground truth is the iNaturalist community identification, not a laboratory check.</li>
      <li>This is not clinical validation and not a medical device.</li>
      <li>The AI's confidence numbers are not calibrated probabilities.</li>
      <li>One model, one run per condition, plus 6 repeat runs. Another day or model version may give different numbers.</li>
    </ul></section>`}function $e(e){let t=e.images.map(e=>{let t=L(e.runs.open),n=L(e.runs.checklist),r=e.runs.checklist?R(e,e.runs.checklist,b):null,i=e.runs.checklist?.error?.type;return a`<tr>
      <td><em>${e.species}</em></td>
      <td>${e.listed?`listed`:`not listed`}</td>
      <td>${t?a`<em>${t.species}</em> ${qe(t.p)}`:`–`}</td>
      <td>${n?a`<em>${n.species}</em> ${qe(n.p)}`:i?`error: ${i}`:`–`}</td>
      <td>${r?r.label:`–`}</td>
      <td>${e.repeat?`yes`:``}</td>
    </tr>`});return a`<details class="panel">
    <summary><strong>Every photo, one row each (${e.images.length})</strong></summary>
    <div class="table-wrap"><table class="eval-table eval-table--left">
      <thead><tr><th scope="col">Species (reference)</th><th scope="col">WHO list</th><th scope="col">Open answer</th><th scope="col">Checklist answer</th><th scope="col">Outcome</th><th scope="col">Repeat run</th></tr></thead>
      <tbody>${t}</tbody></table></div></details>`}function et(e){return a`<details class="panel">
    <summary><strong>Photo credits (${e.images.length})</strong></summary>
    <p class="hint">Photos are iNaturalist research-grade observations via GBIF, used under their Creative Commons licenses. Click a photo number for the GBIF record.</p>
    <ul class="credits-list">${e.images.map(e=>a`<li><em>${e.species}</em>: © ${e.observer}, ${e.license??`CC`}, <a href="${e.occurrenceUrl}" rel="noopener" target="_blank">GBIF ${e.gbifKey}</a>${e.sourceUrl?a`, <a href="${e.sourceUrl}" rel="noopener" target="_blank">iNaturalist</a>`:``}</li>`)}</ul></details>`}function tt(e){let t=e.generatedAt?e.generatedAt.slice(0,10):`date unknown`,n=e.model?.versions?.length?e.model.versions.join(`, `):`not reported`;return a`<p class="firstaid__source">Model <strong>${e.model?.id}</strong> (version reported by the API: ${n}), temperature ${e.model?.temperature??0}, photos resized to ${e.model?.maxImagePx??768} px. Run on ${t}.
    ${e.complete===!1?a` <strong>Partial run: not all calls finished.</strong>`:``}
    ${e.counts?.calls_with_error?a` ${e.counts.calls_with_error} of ${e.counts.calls} model answers could not be read; they count as wrong and as cannot determine.`:``}
    ${e.counts?.calls_failed?a` ${e.counts.calls_failed} calls failed for network, timeout, rate-limit or photo-download reasons and are left out of the numbers (not counted as model errors).`:``}
    In the open question, the checklist name, the GBIF accepted name or a GBIF synonym all count as correct.</p>`}function nt(e){let t=Ke(e.images,b);return a`
    ${Qe(e)}
    <section class="panel" aria-labelledby="final-title">
      <div class="panel__title"><h2 id="final-title">Results</h2><span class="tag">${e.model?.id}, temperature 0</span></div>
      ${tt(e)}
      ${Ye(t)}
      ${Je(t)}
      <p class="firstaid__source">“Flagged” means the full decision engine said potentially venomous or cannot determine. “Raw top-1” is the model's top answer before our rules.</p>
    </section>
    <section class="panel" aria-labelledby="chart-title"><h2 id="chart-title">Charts</h2>${Ze(t)}</section>
    ${$e(e)}
    ${et(e)}`}var rt=t({render:()=>it});function it(e){o(e,a`
      <div class="screen screen--wide">
        <h1>How well does it work?</h1>
        <p class="screen__lead">Measured on a small, fixed set of photos. Read the limits before the numbers.</p>
        ${A&&Array.isArray(A.images)&&A.images.length>0?nt(A):a`${Qe(null)}
            <section class="panel" aria-labelledby="final-title">
              <h2 id="final-title">Results</h2>
              <div class="empty"><p><strong>Final results are being added.</strong></p>
                <p>No evaluation data is bundled in this build yet. The table will show, per region and overall: species and genus accuracy
                with and without the regional checklist, how many venomous photos were flagged, how many not-listed photos were flagged,
                how often the tool abstained, confident wrong answers, and agreement across repeat runs. You can reproduce it yourself with
                your own key on the <a href="#benchmark">Run benchmark</a> screen.</p></div>
            </section>`}

        <section class="panel" aria-labelledby="prelim-title">
          <div class="panel__title"><h2 id="prelim-title">Preliminary run</h2><span class="tag">Mixed models, flawed, shown for honesty</span></div>
          <ul>
            <li>With the regional checklist, the top answer was the right species for 37 of 56 photos (66%). Without it: 13 of 56 (23%).</li>
            <li>Using the raw top answer, 2 of 30 venomous snakes would have been called “not listed”.</li>
            <li>The cautious rules flagged all 30 of 30 venomous snakes, but also 12 of 26 (46%) not-listed snakes. That is the price of caution.</li>
            <li>8 wrong checklist answers came with a confidence of 0.8 or more. Confidence alone is not enough.</li>
          </ul>
          <p class="firstaid__source">This earlier run mixed several model versions and is not comparable with the final table above.</p>
        </section>

        <section class="panel" aria-labelledby="context-title">
          <h2 id="context-title">Context</h2>
          <p>In the SnakeCLEF 2024 challenge, the best Track 1 score was 83.6 against a baseline of 64.3, and results vary by region
            (India 81.16, Central America 91.01, Southern Africa about 75.8). Good, but not good enough to decide alone when a life may depend on it.</p>
        </section>
      </div>`)}var W=`https://api.gbif.org/v1`,at=`50c9509d-22c7-4a22-a47d-8c48425ef4a7`,G=4e3,ot=Object.freeze({south_asia:[`IN`,`BD`,`LK`,`NP`],sub_saharan_africa:[`ZA`,`KE`,`TZ`,`NG`,`GH`,`ZW`,`UG`,`BW`,`NA`],latin_america:[`CR`,`BR`,`MX`,`CO`,`EC`,`PA`,`NI`,`HN`,`GT`,`PE`]}),st=e=>`${W}/species/match?strict=true&name=${encodeURIComponent(e)}`;function ct(e,t){let n=new URLSearchParams;n.set(`taxonKey`,String(e)),n.set(`mediaType`,`StillImage`),n.set(`datasetKey`,at);for(let e of ot[t]??[])n.append(`country`,e);return n.set(`limit`,`60`),`${W}/occurrence/search?${n}`}function lt(e){return String(e).replace(/\/(original|large|medium|small|square)\.(\w+)(\?.*)?$/,`/medium.$2`)}function ut(e){let t=String(e??``),n=t.match(/creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/i);return n?`CC ${n[1].toUpperCase()} ${n[2]}`:/publicdomain\/zero|cc0/i.test(t)?`CC0`:t||null}var dt=e=>/creativecommons|cc0|^cc[- ]/i.test(String(e??``));function ft(e,t=2){let n=[...e].sort((e,t)=>Number(e.key)-Number(t.key)),r=[],i=new Set;for(let e of n){let n=(e.media??[]).find(t=>String(t.identifier??``).includes(`inaturalist-open-data`)&&dt(t.license??e.license));if(!n)continue;let a=String(e.recordedBy??n.creator??n.rightsHolder??``).trim();if(!a||i.has(a.toLowerCase()))continue;i.add(a.toLowerCase());let o=n.license??e.license;if(r.push({gbifKey:e.key,taxonKey:e.taxonKey??e.speciesKey??null,observer:a,rightsHolder:n.rightsHolder??e.rightsHolder??a,license:ut(o),licenseUrl:o,inatObsId:e.catalogNumber??null,sourceUrl:n.references??e.references??null,occurrenceUrl:`https://www.gbif.org/occurrence/${e.key}`,url:lt(n.identifier)}),r.length>=t)break}return r}var pt=e=>`${W}/species/${e}/synonyms?limit=100`;async function K(e,t,n){for(let r=0;;r++){let i=await t(e),a=i.status??200;if((a===429||a>=500)&&r<2)await n(2e3*(r+1));else{if(i.ok===!1)throw Error(`HTTP ${a}`);return i.json()}}}async function mt({species:e,region:t,fetchImpl:n=(...e)=>fetch(...e),sleep:r=e=>new Promise(t=>setTimeout(t,e))}){try{let i=await K(st(e),n,r);if(!i?.usageKey||i.matchType===`NONE`)return{images:[],error:`No GBIF match`,retryable:!1,taxonKey:null,matched:i?.scientificName??null};let a=i.synonym===!0||/SYNONYM/i.test(String(i.status??``)),o=a?i.acceptedUsageKey??i.speciesKey??i.usageKey:i.usageKey,s=a?i.species??null:i.canonicalName??i.species??e,c=[];try{let e=await K(pt(o),n,r);c=[...new Set((e?.results??[]).map(e=>e.canonicalName??e.species).filter(Boolean))]}catch{}if(a&&!s)try{let e=await K(`${W}/species/${o}`,n,r);s=e?.canonicalName??e?.scientificName??null}catch{}let l=await K(ct(o,t),n,r);return{images:ft(l?.results??[]),error:null,retryable:!1,taxonKey:o,matched:i.scientificName??null,status:i.status??null,acceptedName:s,synonyms:c,candidates:(l?.results??[]).length}}catch(e){return{images:[],error:`GBIF request failed (${e?.message??`network`})`,retryable:!0,taxonKey:null,matched:null}}}var ht=e=>e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-|-$/g,``);function gt(e){let t=[];for(let[n,r]of Object.entries(e.regions))for(let e of[...r.species].sort((e,t)=>e.scientific.localeCompare(t.scientific)))e.in_eval&&t.push({region:n,species:e.scientific,listed:!!e.listed,genus:e.scientific.split(` `)[0]});return t}function _t(e){let t=new Set;for(let n of[...new Set(e.map(e=>e.region))])for(let r of[!0,!1]){let i=e.filter(e=>e.region===n&&e.listed===r).sort((e,t)=>e.species.localeCompare(t.species)||e.id.localeCompare(t.id))[0];i&&t.add(i.id)}return t}function vt(e){let t=[];for(let n of e)t.push({id:`${n.id}:open`,imageId:n.id,condition:`open`,status:`pending`,result:null}),t.push({id:`${n.id}:checklist`,imageId:n.id,condition:`checklist`,status:`pending`,result:null}),n.repeat&&t.push({id:`${n.id}:repeat`,imageId:n.id,condition:`repeat`,status:`pending`,result:null});return t}var yt=Object.freeze([`image_fetch`,`network`,`rate_limit`,`timeout`,`http`]),bt=e=>!!e?.error&&yt.includes(e.error.type),xt=Object.freeze([3e4,6e4]),St=e=>[...new Set(e.filter(Boolean))],Ct=class{constructor({apiKey:e,model:t,checklist:n,fetchImpl:r=(...e)=>fetch(...e),sleep:i=e=>new Promise(t=>setTimeout(t,e)),now:a=()=>Date.now(),callModel:o=Te,prepareImage:s=wt,throttleMs:c=G,rateLimitWaits:l=xt,onUpdate:u=()=>{}}){Object.assign(this,{apiKey:e,model:t,checklist:n,fetchImpl:r,sleep:i,now:a,callModel:o,prepareImage:s,throttleMs:c,rateLimitWaits:l,onUpdate:u}),this.paused=!1,this.running=!1,this.cache=new Map,this.lastCallAt=0,this.state={schema:1,status:`idle`,model:t,startedAt:null,finishedAt:null,current:``,notice:``,species:gt(n).map(e=>({...e,discovered:!1,images:[],error:null})),images:[],calls:[]}}load(e){if(!e||e.schema!==1||!Array.isArray(e.calls))throw Error(`Not a benchmark state file.`);let{apiKey:t,...n}=e;this.state={notice:``,...n,status:n.status===`done`?`done`:n.status===`idle`?`idle`:`paused`},this.model=n.model??this.model,this.onUpdate(this.state)}snapshot(){return JSON.parse(JSON.stringify(this.state))}progress(){let e=this.state.calls,t=e.filter(e=>e.status===`done`).length,n=e.filter(e=>e.status===`failed`).length,r=e.length-t-n,i=this.state.species;return{species:{done:i.filter(e=>e.discovered).length,total:i.length},calls:{done:t,failed:n,total:e.length},etaSeconds:Math.round(r*this.throttleMs/1e3)}}pause(e=``){this.paused=!0,this.state.status!==`done`&&(this.state.status=`paused`),e&&(this.state.notice=e),this.onUpdate(this.state)}start(){return this.resume()}async resume(){if(this.state.status!==`done`){if(this.state.notice=``,this.running)this.paused=!1,this.state.status=this.state.calls.length?`running`:`discovering`,this.onUpdate(this.state);else{this.running=!0,this.paused=!1,this.state.startedAt??=new Date(this.now()).toISOString();try{if(await this.discover(),this.paused)return;this.state.calls.length||this.plan(),await this.runCalls()}finally{this.running=!1,this.onUpdate(this.state)}}}}async retryFailed(){let e=this.state.calls.filter(e=>e.status===`failed`);e.length&&(e.forEach(e=>{e.status=`pending`,e.result=null}),e.forEach(e=>this.cache.delete(e.imageId)),this.state.status=`paused`,this.state.finishedAt=null,await this.resume())}async discover(){this.state.status=`discovering`;for(let e of this.state.species){if(this.paused)return;if(e.discovered)continue;this.state.current=`Finding photos: ${e.species}`,this.onUpdate(this.state);let t=await mt({species:e.species,region:e.region,fetchImpl:this.fetchImpl,sleep:this.sleep});e.error=t.error,e.taxonKey=t.taxonKey,e.gbif={matched:t.matched??null,status:t.status??null,acceptedName:t.acceptedName??null,synonyms:t.synonyms??[]},e.images=t.images.map((t,n)=>({id:`${ht(e.species)}-${n+1}`,...t})),e.discovered=!t.retryable,this.onUpdate(this.state),await this.sleep(150)}let e=this.state.species.filter(e=>!e.discovered).length;e&&this.pause(`GBIF could not be reached for ${e} species. Check your connection and press Resume to try again.`)}plan(){this.state.images=this.state.species.flatMap(e=>e.images.map(t=>({...t,region:e.region,species:e.species,acceptedName:e.gbif?.acceptedName??null,names:St([e.species,e.gbif?.acceptedName,...e.gbif?.synonyms??[]]),genus:e.genus,listed:e.listed,repeat:!1})));let e=_t(this.state.images);this.state.images.forEach(t=>t.repeat=e.has(t.id)),this.state.calls=vt(this.state.images)}async runCalls(){this.state.status=`running`;for(let e of this.state.calls){if(this.paused)return;if(e.status!==`pending`)continue;let t=this.state.images.find(t=>t.id===e.imageId);this.state.current=`${t.species} (${e.condition})`,this.onUpdate(this.state);let n=this.lastCallAt+this.throttleMs-this.now();if(n>0&&await this.sleep(n),this.paused)return;this.lastCallAt=this.now();let r=await this.callOne(t,e.condition);for(let n of this.rateLimitWaits){if(r.error?.type!==`rate_limit`||this.paused)break;if(this.state.current=`Rate limited by the API. Waiting ${Math.round(n/1e3)} s before trying ${t.species} again.`,this.onUpdate(this.state),await this.sleep(n),this.paused)return;this.lastCallAt=this.now(),r=await this.callOne(t,e.condition)}if(r.error?.type===`rate_limit`){this.pause(`Paused: the Gemini API kept answering "too many requests" (HTTP 429). Wait a few minutes or check your quota, then press Resume.`);return}e.result=r,e.status=bt(r)?`failed`:`done`,this.onUpdate(this.state)}this.state.status=`done`,this.state.finishedAt=new Date(this.now()).toISOString(),this.state.current=``}async callOne(e,t){let n=new Date(this.now()).toISOString(),r;try{this.cache.has(e.id)||this.cache.set(e.id,await this.prepareImage(e.url,this.fetchImpl)),r=this.cache.get(e.id)}catch(e){return{parsed:null,text:null,error:{type:`image_fetch`,message:String(e?.message??e)},modelVersion:null,timestamp:n,attempts:0}}let i=this.checklist.regions[e.region],a=t===`open`?be:D(i.label,i.species.map(e=>e.scientific)),o=await this.callModel({apiKey:this.apiKey,model:this.model,prompt:a,imageBase64:r.base64,mime:r.mime});return{parsed:o.parsed,text:o.error?.type===`malformed`?o.text:null,error:o.error,modelVersion:o.modelVersion,timestamp:n,attempts:o.attempts}}};async function wt(e,t){try{let n=await t(e,{mode:`cors`,credentials:`omit`,referrerPolicy:`no-referrer`,cache:`no-store`});if(!n.ok)throw Error(`HTTP ${n.status}`);return await O(await n.blob())}catch(t){try{return await O(await Tt(e))}catch{throw Error(`Photo could not be downloaded (${t?.message??`network or CORS`})`)}}}async function Tt(e){let t=new Image;t.crossOrigin=`anonymous`,t.referrerPolicy=`no-referrer`,t.src=e,await t.decode();let n=document.createElement(`canvas`);return n.width=t.naturalWidth,n.height=t.naturalHeight,n.getContext(`2d`).drawImage(t,0,0),await new Promise((e,t)=>{try{n.toBlob(n=>n?e(n):t(Error(`empty canvas`)),`image/jpeg`,.92)}catch(e){t(e)}})}function Et(e){return e.images.map(t=>{let n=e.calls.filter(e=>e.imageId===t.id&&(e.status===`done`||e.status===`failed`)),r=e=>n.find(t=>t.condition===e)?.result??null;return{...t,runs:{open:r(`open`),checklist:r(`checklist`),repeat:r(`repeat`)}}})}function q(e,t,n=new Date){let r=Et(e),i=[...new Set(r.flatMap(e=>Object.values(e.runs).map(e=>e?.modelVersion)).filter(Boolean))].sort(),a=e.calls??[];return{schema:1,complete:e.status===`done`&&!a.some(e=>e.status!==`done`),generatedAt:n.toISOString(),startedAt:e.startedAt??null,model:{id:e.model,versions:i,temperature:0,maxImagePx:768},prompts:{open:be,checklist:D(`<region>`,[`<sorted checklist species>`])},data:{source:`iNaturalist research-grade observations via GBIF (inaturalist-open-data, medium size)`,datasetKey:at,countries:ot,selection:`GBIF occurrence search under the accepted taxon (limit 60), sorted by GBIF key, first 2 with distinct observers`,names:`Checklist condition: answer must equal the checklist name. Open condition: checklist name, GBIF accepted name or any GBIF synonym counts (binomial, case-insensitive).`,gbif_names:(e.species??[]).filter(e=>e.gbif).map(e=>({species:e.species,...e.gbif})),throttleMs:G,species_without_images:(e.species??[]).filter(e=>!e.images?.length).map(e=>({region:e.region,species:e.species,error:e.error??null}))},counts:{images:r.length,species:new Set(r.map(e=>e.species)).size,calls:a.filter(e=>e.status===`done`).length,calls_with_error:a.filter(e=>e.status===`done`&&e.result?.error).length,calls_failed:a.filter(e=>e.status===`failed`).length,calls_pending:a.filter(e=>e.status===`pending`).length},metrics:Ke(r,t),images:r}}function Dt(e,t){let n=[],r=Object.keys(t.regions),i=(e,t,n,r)=>({id:`${e.region}-${e.id}-${t}`,title:n,kind:t,region:e.region,image_url:e.url,credit:`© ${e.observer}, ${e.license??`CC`}, via iNaturalist (GBIF ${e.gbifKey})`,species_truth:e.species,listed_truth:e.listed,recorded:r}),a=e=>({parsed:e.parsed,modelVersion:e.modelVersion,recordedAt:e.timestamp});for(let o of r){let r=e.images.filter(e=>e.region===o&&e.runs?.checklist&&!e.runs.checklist.error),s=e=>R(e,e.runs.checklist,t).state,c=e=>z(e,e.runs.checklist),l=r.find(e=>e.listed&&s(e)===S.POTENTIALLY_VENOMOUS&&c(e)),u=r.find(e=>!e.listed&&s(e)===S.NOT_LISTED&&c(e)),d=r.find(e=>e.repeat&&e.runs.repeat&&!e.runs.repeat.error),f=r.find(e=>s(e)===S.ABSTAIN);l&&n.push(i(l,`ordinary1`,`${l.species}, clear photo`,a(l.runs.checklist))),u&&n.push(i(u,`ordinary2`,`${u.species}, clear photo`,a(u.runs.checklist))),d&&n.push(i(d,`repeat`,`${d.species}, same photo run twice`,[a(d.runs.checklist),a(d.runs.repeat)])),f&&n.push(i(f,`demanding`,`${f.species}, hard photo`,a(f.runs.checklist)))}return n}var J=`rasr.benchmark.v1`,Y=e=>e??(typeof localStorage<`u`?localStorage:null);function Ot(e){return JSON.parse(JSON.stringify(e,(e,t)=>/^(apiKey|api_key|key)$/i.test(e)?void 0:t))}function kt(e,t){let n=Y(t);if(!n)return!1;try{return n.setItem(J,JSON.stringify(Ot(e))),!0}catch{return!1}}function At(e){let t=Y(e);try{let e=t?.getItem(J);return e?JSON.parse(e):null}catch{return null}}function jt(e){try{Y(e)?.removeItem(J)}catch{}}var Mt=t({render:()=>Nt}),X=null,Z=!1;window.addEventListener(`beforeunload`,e=>{X&&(X.state.status===`running`||X.state.status===`discovering`)&&(e.preventDefault(),e.returnValue=``)});function Q(e,t){let n=URL.createObjectURL(new Blob([JSON.stringify(t,null,2)],{type:`application/json`})),r=Object.assign(document.createElement(`a`),{href:n,download:e});document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),2e3)}function Nt(e){let t=p.get();o(e,a`
      <div class="screen screen--wide">
        <h1>Run the benchmark</h1>
        <p class="screen__lead">Reproduce the evaluation yourself with your own Gemini key. It takes about 10 minutes and about 126 model calls.</p>
        <div class="notice"><p>For each of the 30 test species (10 per region) it looks up up to 2 CC-licensed iNaturalist photos on GBIF
          (sorted by GBIF key, distinct observers), then asks the model twice per photo (open question and regional checklist) at temperature 0,
          one call at least ${G/1e3} s after the previous one, plus a repeat run on 6 photos. Your key stays in this tab's memory.
          Free-tier Gemini may use prompts. Nothing is sent to us. Progress (model answers and photo credits, never your key or the photos)
          is saved in this browser so a reload can resume; “Clear saved progress” removes it.</p></div>
        <p class="notice notice--warn" data-restored hidden>Restored saved progress from this browser. Enter your key and press Resume.</p>

        <section class="panel keypanel" aria-labelledby="bk-h">
          <h2 id="bk-h">Setup</h2>
          <div class="field"><label for="bk-key">Your Gemini API key</label>
            <input id="bk-key" type="password" autocomplete="off" spellcheck="false" data-key value="${t.apiKey}" /></div>
          <div class="field"><label for="bk-model">Model id</label>
            <input id="bk-model" type="text" autocomplete="off" spellcheck="false" data-model value="${t.model||`gemini-3.8-flash`}" /></div>
          <div class="screen__actions">
            <button class="btn btn--primary" type="button" data-start>Start</button>
            <button class="btn btn--ghost" type="button" data-pause disabled>Pause</button>
            <label class="btn btn--ghost" style="cursor:pointer">Load saved state (JSON)
              <input class="sr-only" type="file" accept="application/json,.json" data-load /></label>
          </div>
          <p class="notice notice--danger" role="alert" data-error hidden></p>
        </section>

        <section class="panel" aria-labelledby="pr-h">
          <h2 id="pr-h">Progress</h2>
          <div class="progress" role="progressbar" aria-label="Benchmark progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-bar><span style="width:0%"></span></div>
          <p data-progress role="status">Not started.</p>
          <p class="notice notice--warn" data-notice hidden></p>
          <p class="hint" data-failed hidden></p>
          <div class="screen__actions">
            <button class="btn btn--ghost" type="button" data-retry-failed hidden>Retry failed calls</button>
            <button class="btn btn--ghost" type="button" data-clear>Clear saved progress</button>
          </div>
          <div class="screen__actions">
            <button class="btn btn--ghost" type="button" data-dl-state disabled>Download state (JSON)</button>
            <button class="btn btn--ghost" type="button" data-dl-results disabled>Download eval_results.json</button>
            <button class="btn btn--ghost" type="button" data-dl-demo disabled>Download demo_cases draft</button>
          </div>
        </section>
        <div data-report></div>
      </div>`);let n=t=>e.querySelector(t),r=n(`[data-error]`),i=``;function c(e){let t=X.progress(),r=t.species.total+t.calls.total,c=t.species.done+t.calls.done,l=r?Math.round(100*c/r):0;n(`[data-bar] span`).style.width=`${l}%`,n(`[data-bar]`).setAttribute(`aria-valuenow`,String(l));let u={idle:`Not started.`,discovering:`Finding photos on GBIF: ${t.species.done}/${t.species.total} species. ${e.current}`,running:`Model calls: ${t.calls.done}/${t.calls.total}. ${e.current}. About ${Math.ceil(t.etaSeconds/60)} min left.`,paused:`Paused. Species ${t.species.done}/${t.species.total}, calls ${t.calls.done}/${t.calls.total}. Press Resume to continue.`,done:`Finished: ${t.calls.done} calls on ${e.images.length} photos${t.calls.failed?`, ${t.calls.failed} failed`:``}. Results below.`}[e.status],d=e.status===`discovering`||e.status===`running`;n(`[data-progress]`).textContent=u;let f=n(`[data-notice]`);f.textContent=e.notice||``,f.hidden=!e.notice;let p=n(`[data-failed]`);p.hidden=!t.calls.failed,p.textContent=t.calls.failed?`${t.calls.failed} calls failed for network, timeout or photo-download reasons (for example the photo host refused the download). They are left out of the numbers, not counted as model errors. You can retry them.`:``,n(`[data-retry-failed]`).hidden=!(t.calls.failed&&!d),e.status!==`idle`&&kt(e),n(`[data-pause]`).disabled=!d,n(`[data-start]`).disabled=d||e.status===`done`,n(`[data-start]`).textContent=e.status===`paused`?`Resume`:`Start`;let m=e.images.length>0||e.species.some(e=>e.discovered);if(n(`[data-dl-state]`).disabled=!m,n(`[data-dl-results]`).disabled=!e.calls.some(e=>e.status===`done`),n(`[data-dl-demo]`).disabled=e.status!==`done`,e.status!==i&&(e.status===`done`||e.status===`paused`)&&s(u),e.status===`done`&&i!==`done`){let t=q(e,b);o(n(`[data-report]`),a`<h2>Your results</h2>${nt(t)}`)}i=e.status}function l(){let{apiKey:e,model:t}=p.get();return X?(X.apiKey=e,X.model=t,X.state.model=t,X.onUpdate=c):X=new Ct({apiKey:e,model:t,checklist:b,onUpdate:c}),X}if(n(`[data-key]`).addEventListener(`input`,e=>p.set({apiKey:e.target.value.trim()})),n(`[data-model]`).addEventListener(`input`,e=>p.set({model:e.target.value.trim()||`gemini-3.8-flash`})),n(`[data-start]`).addEventListener(`click`,()=>{r.hidden=!0,p.get().apiKey?l().resume().catch(e=>{r.textContent=`Stopped: ${e.message}`,r.hidden=!1}):(r.textContent=`Enter your Gemini API key first.`,r.hidden=!1)}),n(`[data-pause]`).addEventListener(`click`,()=>X?.pause()),n(`[data-retry-failed]`).addEventListener(`click`,()=>{p.get().apiKey?(r.hidden=!0,l(),i=``,X.retryFailed().catch(e=>{r.textContent=`Stopped: ${e.message}`,r.hidden=!1})):(r.textContent=`Enter your Gemini API key first.`,r.hidden=!1)}),n(`[data-clear]`).addEventListener(`click`,()=>{X&&(X.state.status===`running`||X.state.status===`discovering`)&&X.pause(),jt(),X=null,Z=!1,Nt(e)}),n(`[data-dl-state]`).addEventListener(`click`,()=>Q(`benchmark_state.json`,X.snapshot())),n(`[data-dl-results]`).addEventListener(`click`,()=>Q(`eval_results.json`,q(X.state,b))),n(`[data-dl-demo]`).addEventListener(`click`,()=>Q(`demo_cases_draft.json`,Dt(q(X.state,b),b))),n(`[data-load]`).addEventListener(`change`,async e=>{try{let t=JSON.parse(await e.target.files[0].text());l().load(t),r.hidden=!0}catch(e){r.textContent=e.message||`Could not read that file.`,r.hidden=!1}}),!X){let e=At();if(e)try{X=new Ct({apiKey:``,model:e.model||`gemini-3.8-flash`,checklist:b,onUpdate:()=>{}}),X.load(e),p.set({model:X.model}),n(`[data-model]`).value=X.model,Z=!0}catch{jt(),X=null}}n(`[data-restored]`).hidden=!(Z&&X&&X.state.status!==`done`),X&&(X.onUpdate=c,i=``,c(X.state))}var Pt=t({render:()=>Ft});function Ft(e){let t=e=>`${Math.round(e*100)}%`;o(e,a`
      <div class="screen">
        <h1>How decisions are made</h1>
        <p class="screen__lead">The AI proposes. Fixed rules in this page's code decide. The first aid text never comes from AI.</p>

        <section class="panel">
          <h2>Three possible outcomes</h2>
          <h3>Cannot determine</h3>
          <p>Shown if anything is uncertain or broken: the request fails or times out, the AI answer cannot be read,
            the photo is unusable, the AI picks “none of these” or a species outside the region's checklist, the top
            score is below ${t(x.TOP1_MIN)}, or the top answer is not listed while a medically important species
            still scores ${t(x.LISTED_ALTERNATIVE_MIN)} or more.</p>
          <h3>Potentially venomous</h3>
          <p>The top answer is on WHO's list of medically important snakes for the region, and no rule above was triggered.</p>
          <h3>Not on the WHO list for this region</h3>
          <p>The top answer is not on that list, scores ${t(x.TOP1_MIN)} or more, and no listed species is a
            plausible alternative. This is not a safety statement: some unlisted snakes are mildly venomous, and any bite
            is an emergency.</p>
        </section>

        <section class="panel">
          <h2>Who this is for</h2>
          <p>Community health educators, clinic staff, rangers and teachers who want to understand what AI can and cannot
            tell from a photo. It is not a medical device and must not delay going to a health facility.</p>
        </section>

        <section class="panel">
          <h2>Disclosures</h2>
          <ul>
            <li>AI used in the product: Google Gemini API (vision), only in live mode with your own key.</li>
            <li>Demo mode replays real Gemini outputs we recorded, and says so on screen.</li>
            <li>Failure switches simulate errors and are labelled when used.</li>
            <li>3D graphics: Three.js, original procedural snake.</li>
            <li>Development: written with AI assistance (Claude) and reviewed by a human. Unit tests cover every rule.</li>
          </ul>
        </section>
      </div>`)}var It=u({container:document.getElementById(`main`),routes:{bitten:re,emergency:se,region:le,photo:Ae,result:Fe,evaluation:rt,benchmark:Mt,about:Pt},titles:{bitten:`Start`,emergency:`Emergency first aid`,region:`Region`,photo:`Photo`,result:`Result`,evaluation:`Evaluation`,benchmark:`Run benchmark`,about:`About`}}),$=document.getElementById(`mode-chip`);p.subscribe(({mode:e})=>{$.textContent=e===`live`?`Live mode: your Gemini key`:`Demo mode: recorded outputs`,$.classList.toggle(`chip--live`,e===`live`),$.classList.toggle(`chip--demo`,e!==`live`)}),It.show();