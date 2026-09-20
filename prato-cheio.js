/* ================= DATA / CONSTANTS ================= */
const MEAL_TYPES = [
  {id:'cafe', nome:'Café da Manhã', icon:'fa-sun', color:'mc-amber'},
  {id:'lanche_manha', nome:'Lanche / Pré-treino', icon:'fa-bolt', color:'mc-orange'},
  {id:'almoco', nome:'Almoço', icon:'fa-utensils', color:'mc-emerald'},
  {id:'lanche_tarde', nome:'Lanche da Tarde', icon:'fa-apple-whole', color:'mc-yellow'},
  {id:'jantar', nome:'Jantar', icon:'fa-moon', color:'mc-indigo'},
  {id:'ceia', nome:'Ceia', icon:'fa-cloud-moon', color:'mc-purple'}
];

const PRESET_FOODS = [
  {id:'p1', nome:'Arroz branco cozido', unidade:'g', baseQtd:100, kcal:130, prot:2.7, carb:28.2, fat:0.3, preset:true},
  {id:'p2', nome:'Feijão carioca cozido', unidade:'g', baseQtd:100, kcal:76, prot:4.8, carb:13.6, fat:0.5, preset:true},
  {id:'p3', nome:'Pão francês', unidade:'unidade', baseQtd:1, kcal:150, prot:5, carb:28, fat:1.5, preset:true},
  {id:'p4', nome:'Pão de forma (fatia)', unidade:'unidade', baseQtd:1, kcal:70, prot:2, carb:13, fat:1, preset:true},
  {id:'p5', nome:'Ovo de galinha', unidade:'unidade', baseQtd:1, kcal:70, prot:6, carb:0.6, fat:5, preset:true},
  {id:'p6', nome:'Peito de frango grelhado', unidade:'g', baseQtd:100, kcal:165, prot:31, carb:0, fat:3.6, preset:true},
  {id:'p7', nome:'Carne bovina moída cozida', unidade:'g', baseQtd:100, kcal:250, prot:26, carb:0, fat:17, preset:true},
  {id:'p8', nome:'Leite integral', unidade:'ml', baseQtd:100, kcal:61, prot:3.2, carb:4.8, fat:3.3, preset:true},
  {id:'p9', nome:'Banana', unidade:'unidade', baseQtd:1, kcal:89, prot:1.1, carb:23, fat:0.3, preset:true},
  {id:'p10', nome:'Batata doce cozida', unidade:'g', baseQtd:100, kcal:86, prot:1.6, carb:20, fat:0.1, preset:true},
  {id:'p11', nome:'Aveia em flocos', unidade:'g', baseQtd:100, kcal:389, prot:17, carb:66, fat:7, preset:true},
  {id:'p12', nome:'Queijo minas frescal', unidade:'g', baseQtd:100, kcal:264, prot:17, carb:3, fat:20, preset:true},
  {id:'p13', nome:'Tapioca (goma hidratada)', unidade:'g', baseQtd:100, kcal:240, prot:0.2, carb:59, fat:0, preset:true},
  {id:'p14', nome:'Mandioca cozida', unidade:'g', baseQtd:100, kcal:125, prot:0.6, carb:30, fat:0.3, preset:true}
];

const UNIT_LABEL = {g:'g', ml:'ml', unidade:'un'};

/* ================= STORAGE ================= */
const LS = { profile:'pc_profile', foods:'pc_foods', day:'pc_today', history:'pc_history' };
function loadJSON(key, fallback){ try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }catch(e){ return fallback; } }
function saveJSON(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

function todayStr(){ const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function emptyDay(dateStr){ const meals = {}; MEAL_TYPES.forEach(m=> meals[m.id] = {items:[], ingerido:false}); return {date:dateStr, meals, agua:0}; }

let profile = loadJSON(LS.profile, null);
let customFoods = loadJSON(LS.foods, []);
let today = loadJSON(LS.day, null);
let history = loadJSON(LS.history, []);

function allFoods(){ return [...PRESET_FOODS, ...customFoods]; }
function findFood(id){ return allFoods().find(f=>f.id===id); }

function ensureToday(){
  const t = todayStr();
  if(!today){ today = emptyDay(t); saveJSON(LS.day, today); return; }
  if(today.date !== t){
    history.unshift(snapshotOf(today));
    history = history.slice(0,7);
    saveJSON(LS.history, history);
    today = emptyDay(t);
    saveJSON(LS.day, today);
  }
}
function snapshotOf(dayObj){
  const totals = computeDayTotals(dayObj);
  const mealsIngeridos = {};
  MEAL_TYPES.forEach(m=> mealsIngeridos[m.id] = dayObj.meals[m.id].ingerido);
  return {date:dayObj.date, totals, agua:dayObj.agua, meals:mealsIngeridos};
}

/* ================= CALCULATIONS ================= */
function computeTMB(p){ const base = 10*p.peso + 6.25*p.altura - 5*p.idade; return p.sexo==='m' ? base+5 : base-161; }
function computeTMT(tmb, fator){ return tmb*fator; }
function computeGoals(p){
  const tmb = computeTMB(p);
  const tmt = computeTMT(tmb, p.atividade);
  let metaKcal;
  if(p.objetivo==='cut') metaKcal = tmt*0.8;
  else if(p.objetivo==='bulk') metaKcal = tmt*1.15;
  else metaKcal = tmt;
  const protPerKg = p.objetivo==='cut' ? 2.0 : 1.8;
  const fatPerKg = 0.8;
  const metaProt = protPerKg * p.peso;
  const metaFat = fatPerKg * p.peso;
  const kcalFromProtFat = metaProt*4 + metaFat*9;
  const metaCarb = Math.max(0, (metaKcal - kcalFromProtFat) / 4);
  const metaAgua = Math.round(35 * p.peso);
  return {
    tmb: Math.round(tmb), tmt: Math.round(tmt), metaKcal: Math.round(metaKcal),
    metaProt: Math.round(metaProt), metaCarb: Math.round(metaCarb), metaFat: Math.round(metaFat), metaAgua
  };
}
function itemMacros(item){
  const food = findFood(item.foodId);
  if(!food) return {kcal:0,prot:0,carb:0,fat:0};
  const factor = item.qty / food.baseQtd;
  return { kcal: food.kcal*factor, prot: food.prot*factor, carb: food.carb*factor, fat: food.fat*factor };
}
function mealMacros(meal){
  return meal.items.reduce((acc,it)=>{
    const m = itemMacros(it);
    acc.kcal+=m.kcal; acc.prot+=m.prot; acc.carb+=m.carb; acc.fat+=m.fat;
    return acc;
  },{kcal:0,prot:0,carb:0,fat:0});
}
function computeDayTotals(dayObj){
  const totals = {kcal:0,prot:0,carb:0,fat:0};
  MEAL_TYPES.forEach(mt=>{
    const meal = dayObj.meals[mt.id];
    if(meal.ingerido){
      const m = mealMacros(meal);
      totals.kcal+=m.kcal; totals.prot+=m.prot; totals.carb+=m.carb; totals.fat+=m.fat;
    }
  });
  return totals;
}

/* ================= TOAST ================= */
function showToast(msg){
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast-msg animate-pop';
  el.innerHTML = `<i class="fa-solid fa-circle-info"></i><span>${msg}</span>`;
  wrap.appendChild(el);
  setTimeout(()=>el.remove(), 2600);
}

/* ================= TABS ================= */
function switchTab(tab){
  document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
  document.getElementById('view-'+tab).classList.remove('hidden');
  document.querySelectorAll('.tabbtn').forEach(b=>{
    const active = b.dataset.tab===tab;
    // O JS toggle mantido idêntico ao original: CSS classes dão match nesses utilitários no topo da <style>.
    b.classList.toggle('bg-brand-50', active);
    b.classList.toggle('text-brand-700', active);
    b.classList.toggle('text-brand-600', active);
    b.classList.toggle('text-slate-600', !active);
    b.classList.toggle('text-slate-400', !active && b.classList.contains('flex-col'));
  });
  if(tab==='meals') renderMeals();
  if(tab==='foods') renderFoodCatalog();
  if(tab==='history') renderHistory();
  if(tab==='settings') renderSettings();
}

/* ================= ONBOARDING ================= */
let obSelAtividade = null, obSelObjetivo = null;
document.getElementById('obAtividadePills').addEventListener('click', e=>{
  const btn = e.target.closest('.pill'); if(!btn) return;
  document.querySelectorAll('#obAtividadePills .pill').forEach(p=>{p.classList.remove('border-brand-500','bg-brand-50','text-brand-700'); p.classList.add('border-slate-200','text-slate-600');});
  btn.classList.add('border-brand-500','bg-brand-50','text-brand-700'); btn.classList.remove('border-slate-200','text-slate-600');
  obSelAtividade = parseFloat(btn.dataset.v);
});
document.getElementById('obObjetivoPills').addEventListener('click', e=>{
  const btn = e.target.closest('.pill'); if(!btn) return;
  document.querySelectorAll('#obObjetivoPills .pill').forEach(p=>{p.classList.remove('border-brand-500','bg-brand-50','text-brand-700'); p.classList.add('border-slate-200','text-slate-600');});
  btn.classList.add('border-brand-500','bg-brand-50','text-brand-700'); btn.classList.remove('border-slate-200','text-slate-600');
  obSelObjetivo = btn.dataset.v;
});

function openOnboarding(isRedefine){
  document.getElementById('obTitle').textContent = isRedefine ? 'Redefinir metas' : 'Vamos te conhecer';
  if(profile){
    document.getElementById('obPeso').value = profile.peso;
    document.getElementById('obAltura').value = profile.altura;
    document.getElementById('obIdade').value = profile.idade;
    document.getElementById('obSexo').value = profile.sexo;
    obSelAtividade = profile.atividade; obSelObjetivo = profile.objetivo;
    document.querySelectorAll('#obAtividadePills .pill').forEach(p=>{
      const sel = parseFloat(p.dataset.v)===profile.atividade;
      p.classList.toggle('border-brand-500', sel); p.classList.toggle('bg-brand-50', sel); p.classList.toggle('text-brand-700', sel);
      p.classList.toggle('border-slate-200', !sel); p.classList.toggle('text-slate-600', !sel);
    });
    document.querySelectorAll('#obObjetivoPills .pill').forEach(p=>{
      const sel = p.dataset.v===profile.objetivo;
      p.classList.toggle('border-brand-500', sel); p.classList.toggle('bg-brand-50', sel); p.classList.toggle('text-brand-700', sel);
      p.classList.toggle('border-slate-200', !sel); p.classList.toggle('text-slate-600', !sel);
    });
  }
  const m = document.getElementById('onboardModal'); m.classList.remove('hidden'); m.classList.add('flex');
}
function saveOnboarding(){
  const peso = parseFloat(document.getElementById('obPeso').value);
  const altura = parseFloat(document.getElementById('obAltura').value);
  const idade = parseInt(document.getElementById('obIdade').value);
  const sexo = document.getElementById('obSexo').value;
  if(!peso || !altura || !idade || !obSelAtividade || !obSelObjetivo){
    showToast('Preencha todos os campos, incluindo atividade e objetivo.');
    return;
  }
  profile = {peso, altura, idade, sexo, atividade:obSelAtividade, objetivo:obSelObjetivo};
  saveJSON(LS.profile, profile);
  const m = document.getElementById('onboardModal'); m.classList.add('hidden'); m.classList.remove('flex');
  showToast('Metas calculadas com sucesso!');
  renderAll();
}
function logout(){
  if(!confirm('Isso vai apagar seu perfil e pedir os dados novamente. Seus alimentos e histórico serão mantidos. Continuar?')) return;
  profile = null;
  localStorage.removeItem(LS.profile);
  openOnboarding(false);
}

/* ================= DASHBOARD ================= */
function renderDashboard(){
  if(!profile) return;
  const goals = computeGoals(profile);
  const totals = computeDayTotals(today);

  const pct = Math.min(1, totals.kcal / goals.metaKcal || 0);
  document.getElementById('kcalRing').style.strokeDasharray = `${Math.round(pct*100)}, 100`;
  document.getElementById('kcalPct').textContent = Math.round(pct*100)+'% da meta';
  document.getElementById('kcalConsumed').textContent = Math.round(totals.kcal);
  document.getElementById('kcalGoal').textContent = goals.metaKcal;
  const remaining = goals.metaKcal - totals.kcal;
  const remBadge = document.getElementById('kcalRemaining');
  if(remaining>=0){
    remBadge.textContent = `${Math.round(remaining)} kcal restantes`;
    remBadge.className = 'badge badge-brand';
  } else {
    remBadge.textContent = `${Math.round(-remaining)} kcal acima da meta`;
    remBadge.className = 'badge badge-amber';
  }
  document.getElementById('kcalBadge').classList.toggle('hidden', totals.kcal < goals.metaKcal*0.98);
  document.getElementById('kcalBadge').classList.toggle('inline-flex', totals.kcal >= goals.metaKcal*0.98);

  setBar('prot', totals.prot, goals.metaProt);
  setBar('carb', totals.carb, goals.metaCarb);
  setBar('fat', totals.fat, goals.metaFat);

  document.getElementById('waterGoal').textContent = goals.metaAgua;
  document.getElementById('waterAmt').textContent = today.agua;
  document.getElementById('waterBar').style.width = Math.min(100, today.agua/goals.metaAgua*100)+'%';

  const now = new Date();
  const h = now.getHours();
  const saud = h<12?'Bom dia':(h<18?'Boa tarde':'Boa noite');
  document.getElementById('greeting').textContent = `${saud} 👋`;

  renderMealMiniGrid();
}
function setBar(prefix, consumed, goal){
  document.getElementById(prefix+'C').textContent = Math.round(consumed);
  document.getElementById(prefix+'G').textContent = Math.round(goal);
  const pct = Math.min(100, Math.round((consumed/goal||0)*100));
  document.getElementById(prefix+'Bar').style.width = pct+'%';
  document.getElementById(prefix+'Pct').textContent = pct+'%';
}

function addWater(ml){
  ensureToday();
  const goals = computeGoals(profile);
  today.agua += ml;
  saveJSON(LS.day, today);
  renderDashboard();
  if(today.agua >= goals.metaAgua){
    const t = document.getElementById('waterToast');
    t.classList.remove('hidden'); t.classList.add('flex');
    setTimeout(()=>{
      today.agua = 0;
      saveJSON(LS.day, today);
      t.classList.add('hidden'); t.classList.remove('flex');
      renderDashboard();
    }, 1600);
  }
}

function renderMealMiniGrid(){
  const grid = document.getElementById('mealMiniGrid');
  grid.innerHTML = MEAL_TYPES.map(mt=>{
    const meal = today.meals[mt.id];
    const n = meal.items.length;
    const done = meal.ingerido;
    return `<button onclick="switchTab('meals')" class="mini-meal ${done ? 'done' : ''}">
      <div class="meal-icon-wrap ${mt.color}"><i class="fa-solid ${mt.icon}"></i></div>
      <div class="meal-title">${mt.nome}</div>
      <div class="meal-sub ${done?'done':'empty'}">${done ? '✓ Ingerido' : (n? n+' item(ns)' : 'Nada registrado')}</div>
    </button>`;
  }).join('');
}

/* ================= MEALS TAB ================= */
function renderMeals(){
  const wrap = document.getElementById('mealsFullList');
  wrap.innerHTML = MEAL_TYPES.map(mt=>{
    const meal = today.meals[mt.id];
    const macros = mealMacros(meal);
    let itemsHtml = meal.items.length ? meal.items.map((it,idx)=>{
      const food = findFood(it.foodId);
      const m = itemMacros(it);
      return `<div class="meal-item">
        <div>
          <div class="mi-name">${food ? food.nome : '(removido)'}</div>
          <div class="mi-qty">${it.qty}${UNIT_LABEL[food?food.unidade:'g']}</div>
        </div>
        <div class="mi-right">
          <div class="mi-macros">${Math.round(m.kcal)}kcal · P${Math.round(m.prot)} C${Math.round(m.carb)} G${Math.round(m.fat)}</div>
          ${meal.ingerido ? '' : `<button onclick="removeMealItem('${mt.id}',${idx})" class="btn-del"><i class="fa-solid fa-xmark"></i></button>`}
        </div>
      </div>`;
    }).join('') : '<p class="empty-msg">Nenhum alimento adicionado ainda.</p>';

    return `<div class="meal-card">
      <div class="meal-card-header">
        <div class="meal-card-title-area">
          <div class="meal-icon-lg ${mt.color}"><i class="fa-solid ${mt.icon}"></i></div>
          <div>
            <h3 class="meal-name">${mt.nome}</h3>
            <p class="meal-macros">${Math.round(macros.kcal)} kcal · ${Math.round(macros.prot)}g proteína</p>
          </div>
        </div>
        <div class="meal-actions">
          ${meal.ingerido ? '' : `<button onclick="openPicker('${mt.id}')" class="btn-action btn-add"><i class="fa-solid fa-plus text-xs"></i><span>Adicionar</span></button>`}
          <button onclick="toggleIngerido('${mt.id}')" class="btn-action ${meal.ingerido? 'btn-undo':'btn-done'}">
            <i class="fa-solid ${meal.ingerido?'fa-rotate-left':'fa-check'} text-xs"></i><span>${meal.ingerido ? 'Desfazer' : 'Refeição Ingerida'}</span>
          </button>
        </div>
      </div>
      <div class="meal-items">${itemsHtml}</div>
    </div>`;
  }).join('');
}
function removeMealItem(mealId, idx){
  today.meals[mealId].items.splice(idx,1);
  saveJSON(LS.day, today);
  renderMeals(); renderDashboard();
}
function toggleIngerido(mealId){
  const meal = today.meals[mealId];
  if(!meal.ingerido && meal.items.length===0){ showToast('Adicione ao menos um alimento antes de marcar como ingerido.'); return; }
  meal.ingerido = !meal.ingerido;
  saveJSON(LS.day, today);
  renderMeals(); renderDashboard();
  if(meal.ingerido) showToast('Refeição registrada nas suas contas de hoje ✓');
}

/* ---- picker modal ---- */
let pickerMealId = null, pickerSelectedFood = null;
function openPicker(mealId){
  pickerMealId = mealId; pickerSelectedFood = null;
  document.getElementById('pickerTitle').textContent = 'Adicionar alimento';
  document.getElementById('pickerSearch').value='';
  document.getElementById('pickerQtyArea').classList.add('hidden');
  document.getElementById('pickerQtyArea').classList.remove('flex-col');
  renderPickerList();
  const m = document.getElementById('pickerModal'); m.classList.remove('hidden'); m.classList.add('flex');
}
function renderPickerList(){
  const q = document.getElementById('pickerSearch').value.toLowerCase();
  const list = document.getElementById('pickerList');
  const foods = allFoods().filter(f=>f.nome.toLowerCase().includes(q));
  list.innerHTML = foods.map(f=>`
    <div onclick="selectPickerFood('${f.id}')" class="picker-item">
      <div class="fi-name">${f.nome}${f.preset?'':' <span class="fi-badge">MEU</span>'}</div>
      <div class="fi-sub">${f.kcal}kcal / ${f.baseQtd}${UNIT_LABEL[f.unidade]}</div>
    </div>`).join('') || '<div class="empty-msg text-center" style="padding:1rem;">Nenhum alimento encontrado.</div>';
}
function selectPickerFood(foodId){
  pickerSelectedFood = findFood(foodId);
  document.getElementById('pickerQtyArea').classList.remove('hidden');
  document.getElementById('pickerQtyArea').classList.add('flex-col');
  document.getElementById('pickerQtyLabel').textContent = `Quantidade (${UNIT_LABEL[pickerSelectedFood.unidade]})`;
  document.getElementById('pickerQty').value = pickerSelectedFood.unidade==='unidade' ? 1 : pickerSelectedFood.baseQtd;
}
function confirmAddFoodToMeal(){
  const qty = parseFloat(document.getElementById('pickerQty').value);
  if(!pickerSelectedFood || !qty || qty<=0){ showToast('Informe uma quantidade válida.'); return; }
  today.meals[pickerMealId].items.push({foodId:pickerSelectedFood.id, qty});
  saveJSON(LS.day, today);
  closeModal('pickerModal');
  renderMeals(); renderDashboard();
}
function closeModal(id){ const m = document.getElementById(id); m.classList.add('hidden'); m.classList.remove('flex'); }

/* ================= FOODS TAB ================= */
function renderFoodCatalog(){
  const q = (document.getElementById('foodSearch').value||'').toLowerCase();
  const list = document.getElementById('foodCatalogList');
  const foods = allFoods().filter(f=>f.nome.toLowerCase().includes(q));
  list.innerHTML = foods.map(f=>`
    <div class="food-item">
      <div>
        <div class="fi-name">${f.nome}${f.preset?'':' <span class="fi-badge">MEU</span>'}</div>
        <div class="fi-sub">Base: ${f.baseQtd}${UNIT_LABEL[f.unidade]} · ${f.kcal}kcal · P${f.prot} C${f.carb} G${f.fat}</div>
      </div>
      ${f.preset ? '' : `<div class="fi-actions">
        <button onclick="editFood('${f.id}')" class="btn-icon btn-icon-edit"><i class="fa-solid fa-pen text-xs"></i></button>
        <button onclick="deleteFood('${f.id}')" class="btn-icon btn-icon-del"><i class="fa-solid fa-trash text-xs"></i></button>
      </div>`}
    </div>`).join('') || '<div class="empty-catalog">Nenhum alimento encontrado.</div>';
}
function openNewFoodModal(){
  ['nfNome','nfBaseQtd','nfKcal','nfProt','nfCarb','nfFat','nfEditId'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('nfUnidade').value='g';
  const m = document.getElementById('foodModal'); m.classList.remove('hidden'); m.classList.add('flex');
}
function editFood(id){
  const f = customFoods.find(x=>x.id===id);
  if(!f) return;
  document.getElementById('nfNome').value=f.nome;
  document.getElementById('nfBaseQtd').value=f.baseQtd;
  document.getElementById('nfUnidade').value=f.unidade;
  document.getElementById('nfKcal').value=f.kcal;
  document.getElementById('nfProt').value=f.prot;
  document.getElementById('nfCarb').value=f.carb;
  document.getElementById('nfFat').value=f.fat;
  document.getElementById('nfEditId').value=f.id;
  const m = document.getElementById('foodModal'); m.classList.remove('hidden'); m.classList.add('flex');
}
function deleteFood(id){
  if(!confirm('Excluir este alimento cadastrado?')) return;
  customFoods = customFoods.filter(f=>f.id!==id);
  saveJSON(LS.foods, customFoods);
  renderFoodCatalog();
}
function saveNewFood(){
  const nome = document.getElementById('nfNome').value.trim();
  const baseQtd = parseFloat(document.getElementById('nfBaseQtd').value);
  const unidade = document.getElementById('nfUnidade').value;
  const kcal = parseFloat(document.getElementById('nfKcal').value);
  const prot = parseFloat(document.getElementById('nfProt').value)||0;
  const carb = parseFloat(document.getElementById('nfCarb').value)||0;
  const fat = parseFloat(document.getElementById('nfFat').value)||0;
  const editId = document.getElementById('nfEditId').value;
  if(!nome || !baseQtd || isNaN(kcal)){ showToast('Preencha nome, quantidade base e kcal.'); return; }
  if(editId){
    const f = customFoods.find(x=>x.id===editId);
    Object.assign(f, {nome, baseQtd, unidade, kcal, prot, carb, fat});
  } else {
    customFoods.push({id:'c'+Date.now(), nome, baseQtd, unidade, kcal, prot, carb, fat, preset:false});
  }
  saveJSON(LS.foods, customFoods);
  closeModal('foodModal');
  renderFoodCatalog();
  showToast('Alimento salvo!');
}

/* ================= HISTORY TAB ================= */
const WEEKDAY = ['dom','seg','ter','qua','qui','sex','sáb'];
function formatHistDate(dateStr){
  const [y,m,d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  return `${WEEKDAY[dt.getDay()]}, ${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}`;
}
function renderHistory(){
  const wrap = document.getElementById('historyList');
  if(history.length===0){
    wrap.innerHTML = '<div class="empty-hist">Ainda não há dias no histórico.<br>Ele é preenchido automaticamente à meia-noite.</div>';
    return;
  }
  const goals = profile ? computeGoals(profile) : {metaKcal:1,metaProt:1,metaCarb:1,metaFat:1,metaAgua:1};
  wrap.innerHTML = history.map(day=>{
    const t = day.totals;
    const isMet = t.kcal <= goals.metaKcal && t.kcal>0;
    const meals = MEAL_TYPES.map(mt=>`<span class="hm-badge ${day.meals[mt.id]?'hm-badge-done':'hm-badge-miss'}">${mt.nome.split(' ')[0]}</span>`).join(' ');
    return `<div class="hist-card">
      <div class="hist-top">
        <div>
          <div class="hist-date-area">
            <span class="hist-date">${formatHistDate(day.date)}</span>
            <span class="badge ${isMet?'badge-emerald':'badge-amber-sm'}">${isMet?'🟢 Meta atingida':'🟡 Fora da meta'}</span>
          </div>
          <div class="hist-sub">${Math.round(t.kcal)} / ${goals.metaKcal} kcal · Água: ${(day.agua/1000).toFixed(1)}L</div>
        </div>
        <div class="hist-macros">
          <span class="hm-pill hm-p">P: ${Math.round(t.prot)}g</span>
          <span class="hm-pill hm-c">C: ${Math.round(t.carb)}g</span>
          <span class="hm-pill hm-g">G: ${Math.round(t.fat)}g</span>
        </div>
      </div>
      <div class="hist-meals">${meals}</div>
    </div>`;
  }).join('');
}

/* ================= SETTINGS TAB ================= */
const ATIV_LABEL = {1.2:'Sedentário',1.375:'Levemente ativo',1.55:'Moderadamente ativo',1.725:'Muito ativo',1.9:'Extremamente ativo'};
const OBJ_LABEL = {cut:'Emagrecimento',maint:'Manutenção',bulk:'Ganho de massa'};
function renderSettings(){
  if(!profile) return;
  const g = computeGoals(profile);
  document.getElementById('setPeso').textContent = profile.peso+' kg';
  document.getElementById('setAltura').textContent = profile.altura+' cm';
  document.getElementById('setIdade').textContent = profile.idade+' anos';
  document.getElementById('setSexo').textContent = profile.sexo==='m'?'Masculino':'Feminino';
  document.getElementById('setAtividade').textContent = ATIV_LABEL[profile.atividade];
  document.getElementById('setObjetivo').textContent = OBJ_LABEL[profile.objetivo];
  document.getElementById('setTMB').textContent = g.tmb+' kcal';
  document.getElementById('setTMT').textContent = g.tmt+' kcal';
  document.getElementById('setMetaKcal').textContent = g.metaKcal+' kcal';
  document.getElementById('setMetaProt').textContent = g.metaProt+' g';
  document.getElementById('setMetaCarb').textContent = g.metaCarb+' g';
  document.getElementById('setMetaFat').textContent = g.metaFat+' g';
  document.getElementById('setMetaAgua').textContent = g.metaAgua+' ml';
}

/* ================= INIT ================= */
function renderAll(){
  ensureToday();
  const now = new Date();
  document.getElementById('topDate').textContent = now.toLocaleDateString('pt-BR',{weekday:'long', day:'numeric', month:'long'});
  renderDashboard();
  switchTab('dashboard');
}
function boot(){
  ensureToday();
  if(!profile){ openOnboarding(false); }
  renderAll();
}
boot();