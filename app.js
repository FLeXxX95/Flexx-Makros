(()=>{
 'use strict';
 const KEY='flexx-fit-ernaehrung-v1', meals=['Frühstück','Mittagessen','Abendessen','Snacks'], mealIcons={'Frühstück':'☀','Mittagessen':'◉','Abendessen':'☾','Snacks':'✦'};
 const defaults={goals:{kcal:2000,carbsG:250,proteinG:140,fatG:70},foods:[],entries:[]};
 let state=load(), selectedDate=localDate(new Date()), activeProduct=null, editingId=null, scannerStream=null, scannerReader=null, scannerControls=null;
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return structuredClone(defaults)}} function save(){localStorage.setItem(KEY,JSON.stringify(state))}
 function localDate(d){return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)} function fmt(n,d=0){return new Intl.NumberFormat('de-DE',{maximumFractionDigits:d}).format(n)} function uid(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)}
 function totals(entries){const missing=new Set(),t=entries.reduce((sum,e)=>{for(const k of ['kcal','carbsG','proteinG','fatG']){const v=e.nutrients?.[k];if(v==null)missing.add(k);else sum[k]+=Number(v)}return sum},{kcal:0,carbsG:0,proteinG:0,fatG:0});for(const k of missing)t[k]=null;return t}
 function dayEntries(day=selectedDate){return state.entries.filter(e=>e.date===day)} function dateObj(day){return new Date(day+'T12:00:00')}
 function render(){renderToday();renderHistory();renderFoods();$('#goalsForm').elements.kcal.value=state.goals.kcal;$('#goalsForm').elements.carbsG.value=state.goals.carbsG;$('#goalsForm').elements.proteinG.value=state.goals.proteinG;$('#goalsForm').elements.fatG.value=state.goals.fatG}
 function renderToday(){const d=dateObj(selectedDate), today=localDate(new Date());$('#dateLabel').textContent=d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});$('#todayButton').style.visibility=selectedDate===today?'hidden':'visible';$('#calorieStatus').textContent=selectedDate===today?'Heute':d.toLocaleDateString('de-DE',{weekday:'short'});const t=totals(dayEntries()),g=state.goals, ratio=g.kcal&&t.kcal!=null?Math.min(t.kcal/g.kcal,1):0,deg=Math.round(ratio*360);$('#kcalTotal').textContent=t.kcal==null?'—':fmt(t.kcal);$('#kcalGoal').textContent=fmt(g.kcal);$('#kcalRemaining').textContent=t.kcal==null?'—':fmt(Math.max(g.kcal-t.kcal,0));$('#calorieRing').style.background=`conic-gradient(var(--lime) ${deg}deg,#c5f36a20 ${deg}deg)`;$('#kcalProgress').style.width=`${ratio*100}%`;
  $('#macroCards').innerHTML=[['Kohlenhydrate','carbsG','g'],['Eiweiß','proteinG','g'],['Fett','fatG','g']].map(([name,k,u])=>`<article class="macro-card"><div class="macro-top"><i class="macro-dot"></i>${name}</div><div class="macro-number">${t[k]==null?'—':fmt(t[k])}<small> ${u}</small></div><div class="macro-goal">von ${fmt(g[k])} ${u}</div><div class="mini-track"><i style="width:${g[k]&&t[k]!=null?Math.min(100,t[k]/g[k]*100):0}%"></i></div></article>`).join('');
  const entries=dayEntries();$('#meals').innerHTML=meals.map(meal=>{const rows=entries.filter(e=>e.meal===meal);const sum=totals(rows);return `<section class="meal-block"><div class="meal-head"><h3>${mealIcons[meal]} &nbsp;${meal}</h3><span>${rows.length?(sum.kcal==null?'—':fmt(sum.kcal))+' kcal':''}</span></div><div class="meal-card">${rows.length?rows.map(e=>`<div class="food-row" data-entry="${esc(e.id)}"><div class="food-icon">${mealIcons[meal]}</div><div class="food-info"><b>${esc(e.food.name)}</b><small>${fmt(e.amount,1)} ${e.unit} · ${e.nutrients.carbsG==null?'—':fmt(e.nutrients.carbsG,1)}g KH · ${e.nutrients.proteinG==null?'—':fmt(e.nutrients.proteinG,1)}g E · ${e.nutrients.fatG==null?'—':fmt(e.nutrients.fatG,1)}g F</small></div><div class="food-kcal">${e.nutrients.kcal==null?'—':fmt(e.nutrients.kcal)}<small>kcal</small></div><button class="row-menu" aria-label="Eintrag bearbeiten oder löschen">⋯</button></div>`).join(''):`<div class="meal-empty">Noch nichts erfasst</div>`}</div></section>`}).join('');
  $$('#meals .row-menu').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();entryMenu(b.closest('[data-entry]').dataset.entry)}));
 }
 function renderHistory(){const list=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return localDate(d)});$('#historyList').innerHTML=list.map(day=>{const t=totals(dayEntries(day)),entries=dayEntries(day),g=state.goals;return `<button class="history-card" data-day="${day}"><span><b>${dateObj(day).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</b><small>${entries.length} Einträge · ${t.proteinG==null?'Eiweiß unvollständig':fmt(t.proteinG)+' g Eiweiß'}</small></span><strong>${t.kcal==null?'—':fmt(t.kcal)} <small> / ${fmt(g.kcal)} kcal</small></strong></button>`}).join('');$$('[data-day]').forEach(el=>el.onclick=()=>{selectedDate=el.dataset.day;showTab('today')})}
 function renderFoods(){const foods=[...state.foods].sort((a,b)=>(b.usedAt||'').localeCompare(a.usedAt||''));$('#foodLibrary').innerHTML=foods.length?foods.map(f=>`<div class="library-card"><div class="food-icon">${f.favorite?'★':'◫'}</div><div class="food-info"><b>${esc(f.name)}</b><small>${f.brand?esc(f.brand)+' · ':''}${f.nutrients.kcal==null?'—':fmt(f.nutrients.kcal)} kcal / 100 ${f.unit}</small></div><button data-favorite="${f.id}" aria-label="Favorit umschalten">${f.favorite?'★':'☆'}</button><button data-use="${f.id}" aria-label="Erfassen">＋</button></div>`).join(''):'<div class="history-card muted">Hier erscheinen gespeicherte und zuletzt verwendete Lebensmittel.</div>';
  $$('[data-use]').forEach(b=>b.onclick=()=>{activeProduct=state.foods.find(f=>f.id===b.dataset.use);openEntry()});$$('[data-favorite]').forEach(b=>b.onclick=()=>{const f=state.foods.find(x=>x.id===b.dataset.favorite);f.favorite=!f.favorite;save();renderFoods()})}
 function showTab(tab){$$('.view').forEach(v=>v.classList.toggle('active',v.id===tab+'View'));$$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.tab===tab));if(tab==='today')renderToday();if(tab==='history')renderHistory();if(tab==='foods')renderFoods();if(tab==='settings')render();window.scrollTo(0,0)}
 function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400)}
 function openEntry(entry){editingId=entry?.id||null;activeProduct=entry?{...entry.food}:null;$('#entryTitle').textContent=entry?'Eintrag bearbeiten':'Lebensmittel hinzufügen';$('#entryStage').innerHTML='';$('#entryDialog').showModal();$$('.choice-card').forEach(b=>b.hidden=!!entry);if(entry)amountForm(entry)}
 function productForm(food){activeProduct=food;$('#entryStage').innerHTML=`<div class="field"><h3>${esc(food.name)}</h3><p>${food.brand?esc(food.brand)+' · ':''}Nährwerte pro 100 ${food.unit||'g'}</p><div class="nutrient-line"><span>Kalorien</span><b>${food.nutrients.kcal==null?'Nicht angegeben':fmt(food.nutrients.kcal)+' kcal'}</b></div><div class="nutrient-line"><span>Kohlenhydrate · Eiweiß · Fett</span><b>${['carbsG','proteinG','fatG'].map(k=>food.nutrients[k]==null?'—':fmt(food.nutrients[k],1)).join(' · ')} g</b></div><p class="source-note">${food.source==='open_food_facts'?'Quelle: Open Food Facts. Angaben können unvollständig sein.':'Eigenes Lebensmittel, lokal gespeichert.'}</p><button class="primary" id="useProduct">Menge und Mahlzeit wählen</button></div>`;$('#useProduct').onclick=()=>amountForm()}
 function amountForm(entry){const f=activeProduct;$('#entryStage').innerHTML=`<div class="field"><h3>${entry?'Eintrag anpassen':'Menge festlegen'}</h3><div class="field-row"><label>Menge (${f.unit||'g'})<input id="amountInput" type="number" min="0.1" step="any" value="${entry?entry.amount:100}" inputmode="decimal"></label><label>Mahlzeit<select id="mealInput">${meals.map(m=>`<option ${entry?.meal===m?'selected':''}>${m}</option>`).join('')}</select></label></div><div class="nutrient-line"><span>Geschätzte Energie</span><b id="amountKcal">—</b></div><p class="source-note">Die Nährwerte werden proportional zur Bezugsmenge berechnet. Fehlende Angaben bleiben leer.</p><button class="primary" id="saveEntry">${entry?'Änderungen speichern':'Zum Tagebuch hinzufügen'}</button>${entry?'<button class="danger" id="deleteEntry">Eintrag löschen</button>':''}</div>`;const update=()=>{const x=Number($('#amountInput').value)||0;$('#amountKcal').textContent=f.nutrients.kcal==null?'Nicht angegeben':fmt(f.nutrients.kcal*x/100)+' kcal'};$('#amountInput').oninput=update;update();$('#saveEntry').onclick=()=>saveEntry();if(entry)$('#deleteEntry').onclick=()=>deleteEntry(entry.id)}
 function entryMenu(id){const entry=state.entries.find(e=>e.id===id);if(!entry)return;$('#confirmContent').innerHTML=`<h2>${esc(entry.food.name)}</h2><p>${fmt(entry.amount)} ${entry.unit} · ${fmt(entry.nutrients.kcal||0)} kcal</p><div class="confirm-actions"><button class="secondary" id="editThis">Bearbeiten</button><button class="danger" id="removeThis">Löschen</button></div>`;$('#confirmDialog').showModal();$('#editThis').onclick=()=>{$('#confirmDialog').close();openEntry(entry)};$('#removeThis').onclick=()=>{state.entries=state.entries.filter(e=>e.id!==id);save();$('#confirmDialog').close();render();toast('Eintrag gelöscht')}}
 function makeEntry(food,amount,meal,existing){const nutrients={};for(const k of ['kcal','carbsG','proteinG','fatG'])nutrients[k]=food.nutrients[k]==null?null:Number(food.nutrients[k])*amount/100;return {id:existing?.id||uid(),date:existing?.date||selectedDate,meal,food:{...food,nutrients:{...food.nutrients}},amount,unit:food.unit||'g',nutrients,createdAt:existing?.createdAt||new Date().toISOString()}}
 function saveEntry(){const amount=Number($('#amountInput').value);if(!amount||amount<=0){toast('Bitte eine gültige Menge eingeben.');return}const food={...activeProduct,id:activeProduct.id||uid(),nutrients:{...activeProduct.nutrients}};if(!state.foods.some(f=>f.id===food.id))state.foods.push(food);const entry=makeEntry(food,amount,$('#mealInput').value,editingId?state.entries.find(e=>e.id===editingId):null);if(editingId)state.entries=state.entries.map(e=>e.id===editingId?entry:e);else state.entries.push(entry);const saved=state.foods.find(f=>f.id===food.id);saved.usedAt=new Date().toISOString();save();$('#entryDialog').close();stopScanner();render();toast(editingId?'Eintrag aktualisiert':'Lebensmittel erfasst');editingId=null}
 function deleteEntry(id){state.entries=state.entries.filter(e=>e.id!==id);save();$('#entryDialog').close();render();toast('Eintrag gelöscht')}
 function manualForm(){activeProduct={id:uid(),name:'',brand:'',source:'custom',unit:'g',nutrients:{}};$('#entryStage').innerHTML=`<div class="field"><h3>Eigenes Lebensmittel</h3><label>Name<input id="fName" required placeholder="z. B. Haferflocken"></label><div class="field-row"><label>Marke (optional)<input id="fBrand"></label><label>Bezugsmenge<input id="fBasis" type="number" min="1" value="100"></label></div><div class="field-row"><label>Einheit<select id="fUnit"><option value="g">g</option><option value="ml">ml</option></select></label><label>Kalorien (kcal)<input id="fKcal" type="number" min="0" step="any" placeholder="Pflicht"></label></div><div class="field-row"><label>Kohlenhydrate (g)<input id="fCarbs" type="number" min="0" step="any" placeholder="Pflicht"></label><label>Eiweiß (g)<input id="fProtein" type="number" min="0" step="any" placeholder="Pflicht"></label></div><label>Fett (g)<input id="fFat" type="number" min="0" step="any" placeholder="Pflicht"></label><button class="primary" id="manualContinue">Weiter zur Portion</button></div>`;$('#manualContinue').onclick=()=>{const name=$('#fName').value.trim(),basis=Number($('#fBasis').value),vals=['Kcal','Carbs','Protein','Fat'].map(k=>Number($('#f'+k).value));if(!name||!basis||vals.some((x,i)=>$('#f'+['Kcal','Carbs','Protein','Fat'][i]).value===''||!Number.isFinite(x)||x<0)){toast('Bitte alle Pflichtfelder mit gültigen Werten ausfüllen.');return}const [kcal,carbsG,proteinG,fatG]=vals,unit=$('#fUnit').value;activeProduct={id:uid(),name,brand:$('#fBrand').value.trim(),source:'custom',unit,nutrients:{kcal:kcal*100/basis,carbsG:carbsG*100/basis,proteinG:proteinG*100/basis,fatG:fatG*100/basis}};productForm(activeProduct)}}
 async function searchFoods(term,barcode=false){
  const stage=$('#entryStage');
  stage.innerHTML=`<div class="field"><p>${barcode?'Suche Barcode':'Suche Lebensmittel'} …</p></div>`;
  try{
   let products=[];
   if(barcode){
    const fields='code,product_name,product_name_de,brands,quantity,image_front_small_url,nutriments,product_type';
    const urls=[
     `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(term)}.json?fields=${fields}`,
     `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(term)}.json?fields=${fields}`
    ];
    let lastError=null;
    for(const url of urls){
     try{
      const response=await fetch(url,{headers:{'Accept':'application/json'}});
      if(!response.ok)throw Error(`HTTP ${response.status}`);
      const data=await response.json();
      products=data.status===1&&data.product?[data.product]:[];
      if(products.length)break;
     }catch(error){lastError=error}
    }
    if(!products.length&&lastError)throw lastError;
   }else{
    const fields=['code','product_name','product_name_de','generic_name','generic_name_de','brands','quantity','image_front_small_url','nutriments'];
    const requests=[
     async()=>{
      const params=new URLSearchParams({q:term,page:'1',page_size:'20'});\n      ['de','en'].forEach(lang=>params.append('langs',lang));\n      fields.forEach(field=>params.append('fields',field));
      const response=await fetch(`https://search.openfoodfacts.org/search?${params.toString()}`,{headers:{'Accept':'application/json'}});
      if(!response.ok)throw Error(`Search-a-licious HTTP ${response.status}`);
      const data=await response.json();
      const hits=Array.isArray(data.hits)?data.hits:
       Array.isArray(data.hits?.hits)?data.hits.hits:
       Array.isArray(data.products)?data.products:
       Array.isArray(data.results)?data.results:[];
      return hits.map(hit=>hit.document||hit._source||hit);
     },
     async()=>{
      const params=new URLSearchParams({search_terms:term,search_simple:'1',action:'process',json:'1',page_size:'12',fields:fields.join(',')});
      const response=await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`,{headers:{'Accept':'application/json'}});
      if(!response.ok)throw Error(`Legacy-Suche HTTP ${response.status}`);
      const data=await response.json();
      return Array.isArray(data.products)?data.products:[];
     }
    ];
    const errors=[];
    for(const request of requests){
     try{
      products=await request();
      if(products.length)break;
     }catch(error){errors.push(error)}
    }
    if(!products.length&&errors.length===requests.length)throw Error(errors.map(e=>e.message).join('; '));
   }
   products=products.filter(p=>p&&(p.product_name_de||p.product_name||p.generic_name_de||p.generic_name||p.brands||p.code)).map(normalizeOFF);
   if(!products.length){
    stage.innerHTML=`<div class="field"><p>Kein Produkt gefunden. Prüfe den Begriff oder Barcode oder lege das Lebensmittel manuell an.</p><div class="field-row"><button class="secondary" id="retrySearch">Erneut suchen</button><button class="secondary" id="manualFallback">Manuell eingeben</button></div></div>`;
    $('#retrySearch').onclick=()=>searchPrompt(barcode?term:'',barcode);
    $('#manualFallback').onclick=manualForm;
    return;
   }
   stage.innerHTML=`<div class="field"><h3>${barcode?'Produkt gefunden':'Suchergebnisse'}</h3><div class="results">${products.map((p,i)=>`<button class="result-card" data-result="${i}">${p.image?`<img class="result-thumb" src="${esc(p.image)}" alt="">`:'<span class="result-thumb food-icon">◫</span>'}<span><b>${esc(p.name)}</b><small>${esc(p.brand||'')}${p.nutrients.kcal==null?' · kcal nicht angegeben':` · ${fmt(p.nutrients.kcal)} kcal / 100 ${p.unit}`}</small></span></button>`).join('')}</div><p class="source-note">Produktdaten von Open Food Facts.</p></div>`;
   $$('[data-result]').forEach(b=>b.onclick=()=>productForm(products[Number(b.dataset.result)]));
  }catch(error){
   console.error('Open Food Facts Suche fehlgeschlagen:',error);
   stage.innerHTML=`<div class="field"><p>${barcode?'Der Barcode-Dienst':'Die Produktsuche'} ist gerade nicht erreichbar. Gespeicherte Lebensmittel bleiben verfügbar.</p><div class="field-row"><button class="secondary" id="retrySearch">Erneut versuchen</button><button class="secondary" id="manualFallback">Manuell eingeben</button></div></div>`;
   $('#retrySearch').onclick=()=>searchFoods(term,barcode);
   $('#manualFallback').onclick=manualForm;
  }
 }
 function normalizeOFF(p){const n=p.nutriments||{}, kcal=number(n['energy-kcal_100g']);return {id:uid(),name:p.product_name_de||p.product_name||p.generic_name_de||p.generic_name||p.brands||p.code||'Unbenanntes Produkt',brand:p.brands||'',barcode:p.code||'',source:'open_food_facts',unit:'g',image:p.image_front_small_url||'',nutrients:{kcal,carbsG:number(n.carbohydrates_100g),proteinG:number(n.proteins_100g),fatG:number(n.fat_100g)}}}
 function number(x){if(x===undefined||x===null||x==='')return null;const n=Number(x);return Number.isFinite(n)?n:null}
 function searchPrompt(initial='',barcode=false){$('#entryStage').innerHTML=`<div class="field"><h3>${barcode?'Barcode eingeben':'Lebensmittel suchen'}</h3><label>${barcode?'Barcode':'Suchbegriff'}<input id="searchTerm" value="${esc(initial)}" placeholder="${barcode?'z. B. 4001234567890':'z. B. Naturjoghurt'}"></label><button class="primary" id="doSearch">${barcode?'Produkt finden':'Suchen'}</button></div>`;$('#doSearch').onclick=()=>{const term=$('#searchTerm').value.trim();if(!term){toast('Bitte einen Suchbegriff eingeben.');return}searchFoods(term,barcode)}}
 async function scanView(){const stage=$('#entryStage');stage.innerHTML=`<div class="field"><h3>Barcode scannen</h3><p>Richte die Rückkamera auf den Barcode. Beim ersten Start fragt Safari nach Kamerazugriff.</p><div class="scanner-box" id="scannerBox">Kamera wird gestartet …</div><p class="source-note" id="scannerStatus" aria-live="polite">Bitte erlaube den Kamerazugriff.</p><div class="field-row"><button class="secondary" id="manualBarcode">Barcode eintippen</button><button class="secondary" id="stopScan">Kamera stoppen</button></div></div>`;$('#manualBarcode').onclick=()=>{stopScanner();searchPrompt('',true)};$('#stopScan').onclick=()=>{stopScanner();$('#scannerStatus').textContent='Kamera gestoppt.'};
  const box=$('#scannerBox'),status=$('#scannerStatus');
  if(!navigator.mediaDevices?.getUserMedia){box.textContent='Safari stellt keinen Kamerazugriff bereit. Öffne diese Seite direkt in Safari über HTTPS (nicht in einer eingebetteten Vorschau).';return}
  try{
    scannerStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});
    const video=document.createElement('video');video.autoplay=true;video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.srcObject=scannerStream;box.replaceChildren(video);
    await video.play();
    status.textContent='Kamera aktiv – halte den Barcode ruhig vor die Kamera.';
    if(window.ZXing?.BrowserMultiFormatReader){
      scannerReader=new ZXing.BrowserMultiFormatReader();
      scannerControls=await scannerReader.decodeFromStream(scannerStream,video,(result,error)=>{
        if(result){const code=result.getText();stopScanner();searchFoods(code,true)}
      });
    }else if('BarcodeDetector' in window){
      const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});
      const tick=async()=>{if(!scannerStream||!video.isConnected)return;try{const codes=await detector.detect(video);if(codes.length){const code=codes[0].rawValue;stopScanner();searchFoods(code,true);return}}catch{}requestAnimationFrame(tick)};
      requestAnimationFrame(tick);
    }else{
      status.textContent='Kamera läuft. Die Barcode-Erkennung konnte nicht geladen werden – bitte Barcode eintippen.';
    }
  }catch(error){
    stopScanner();
    const messages={NotAllowedError:'Kamerazugriff verweigert. iPhone: Einstellungen → Safari → Kamera → Erlauben.',NotFoundError:'Es wurde keine Kamera gefunden.',NotReadableError:'Die Kamera wird gerade von einer anderen App verwendet.',OverconstrainedError:'Die Rückkamera konnte nicht gestartet werden.'};
    box.textContent=messages[error?.name]||'Die Kamera konnte nicht gestartet werden. Bitte Safari den Kamerazugriff erlauben oder den Barcode manuell eingeben.';
    status.textContent='Fehler: '+(error?.name||'unbekannt');
  }}
 function stopScanner(){if(scannerControls){try{scannerControls.stop()}catch{}scannerControls=null}if(scannerReader){try{scannerReader.reset()}catch{}scannerReader=null}if(scannerStream){scannerStream.getTracks().forEach(t=>t.stop());scannerStream=null}}
 $('#navAdd').onclick=()=>openEntry();$('#addFoodTop').onclick=()=>openEntry();$('#createFoodFromLibrary').onclick=()=>{openEntry();manualForm()};$('#settingsShortcut').onclick=()=>showTab('settings');$$('.nav-item').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));$$('[data-go="settings"]').forEach(b=>b.onclick=()=>showTab('settings'));$('#prevDay').onclick=()=>{const d=dateObj(selectedDate);d.setDate(d.getDate()-1);selectedDate=localDate(d);renderToday()};$('#nextDay').onclick=()=>{const d=dateObj(selectedDate);d.setDate(d.getDate()+1);selectedDate=localDate(d);renderToday()};$('#todayButton').onclick=()=>{selectedDate=localDate(new Date());renderToday()};
 $('#scanChoice').onclick=scanView;$('#searchChoice').onclick=()=>searchPrompt();$('#manualChoice').onclick=manualForm;$('#entryDialog').addEventListener('close',stopScanner);$('#goalsForm').onsubmit=e=>{e.preventDefault();const d=new FormData(e.currentTarget);state.goals={kcal:Number(d.get('kcal')),carbsG:Number(d.get('carbsG')),proteinG:Number(d.get('proteinG')),fatG:Number(d.get('fatG'))};save();render();toast('Tagesziele gespeichert')};
 $('#exportButton').onclick=()=>{const blob=new Blob([JSON.stringify({format:'flexx-fit-ernaehrung',version:1,exportedAt:new Date().toISOString(),...state},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`flexx-fit-backup-${localDate(new Date())}.json`;a.click();URL.revokeObjectURL(a.href)};
 $('#importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data||!data.goals||!Array.isArray(data.foods)||!Array.isArray(data.entries))throw Error();$('#confirmContent').innerHTML=`<h2>Backup importieren?</h2><p>„Ersetzen“ tauscht die aktuellen Daten gegen das Backup aus. „Zusammenführen“ ergänzt Lebensmittel und Einträge.</p><div class="confirm-actions"><button class="secondary" id="mergeImport">Zusammenführen</button><button class="primary" id="replaceImport">Ersetzen</button></div>`;$('#confirmDialog').showModal();const apply=replace=>{if(replace)state={goals:data.goals,foods:data.foods,entries:data.entries};else{const ids=new Set(state.entries.map(x=>x.id));state.foods=[...state.foods,...data.foods.filter(f=>!state.foods.some(x=>x.id===f.id))];state.entries=[...state.entries,...data.entries.filter(x=>!ids.has(x.id))]}save();$('#confirmDialog').close();render();toast('Backup importiert')};$('#mergeImport').onclick=()=>apply(false);$('#replaceImport').onclick=()=>apply(true)}catch{toast('Diese JSON-Datei ist kein gültiges Flexx-Fit-Backup.')}e.target.value=''};
 $('#clearData').onclick=()=>{$('#confirmContent').innerHTML=`<h2>Alle App-Daten löschen?</h2><p>Lebensmittel, Tagesprotokolle und Ziele auf diesem Gerät werden dauerhaft entfernt.</p><div class="confirm-actions"><button class="secondary" id="cancelClear">Abbrechen</button><button class="danger" id="confirmClear">Daten löschen</button></div>`;$('#confirmDialog').showModal();$('#cancelClear').onclick=()=>$('#confirmDialog').close();$('#confirmClear').onclick=()=>{state=structuredClone(defaults);save();$('#confirmDialog').close();render();toast('Alle Daten gelöscht')}};
 if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));render();
})();
