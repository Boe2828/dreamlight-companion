const CATEGORIES = [
{id:'characters',name:'Personnages',icon:'👑',file:'characters.json',page:'personnages.html',description:'Tes personnages, leur amitié et leur rôle.'},
{id:'recipes',name:'Recettes',icon:'🍲',file:'recipes.json',page:'recettes.html',description:'Toutes les recettes du jeu, leurs ingrédients et leurs valeurs.'},
{id:'resources',name:'Ressources & cultures',icon:'💎',file:'resources.json',page:'ressources.html',description:'Toutes les ressources, les récoltes et les cultures.'},
{id:'crafting',name:'Artisanat',icon:'🛠️',file:'artisanat_base_game.json',page:'artisanat.html',description:'Les objets à fabriquer et les matériaux nécessaires.'},
{id:'exploration',name:'Exploration',icon:'🌳',file:'biomes.json',page:'exploration.html',description:'Les biomes, le château et les royaumes.'},
{id:'creatures',name:'Créatures',icon:'🐿️',file:'creatures.json',page:'creatures.html',description:'Les animaux, leur nourriture et les compagnons.'},
{id:'chests',name:'Mes coffres',icon:'📦',file:'chests.json',page:'coffres.html',description:'Organise tes coffres et suis tes réserves.'},
{id:'favorites',name:'Favoris',icon:'⭐',file:null,page:'favoris.html',description:'Retrouve tes éléments favoris.'}
];

const STORAGE_KEY='dreamlight-companion-v1';

const DETAIL_CATALOG_FILES={
crafting_base_game:'artisanat_base_game.json',
creatures_base_game:'creatures_base_game.json',
crops_base_game:'crops_base_game.json',fruits_base_game:'fruits_base_game.json',
flowers_base_game:'flowers_base_game.json',herbs_spices_base_game:'herbs_spices_base_game.json',
 pantry_base_game:'pantry_base_game.json',
fish_seafood_base_game:'fish_seafood_base_game.json',gems_minerals_base_game:'gems_minerals_base_game.json',
materials_base_game:'materials_base_game.json',special_items_base_game:'special_items_base_game.json'
};
const EXPLORATION_CATALOG_FILES={
biomes_base_game:'biomes_vallee_base_game.json',
royaumes_chateau_base_game:'royaumes_chateau_base_game.json',
guide_jeu_base_game:'guide_jeu_base_game.json'
};
const EXPLORATION_RESOURCE_SOURCES=[
'fruits_base_game','flowers_base_game','herbs_spices_base_game','pantry_base_game','fish_seafood_base_game',
'gems_minerals_base_game','materials_base_game','special_items_base_game'
];
const CRAFTING_RESOURCE_SOURCES=['crops_base_game',...EXPLORATION_RESOURCE_SOURCES];
const CHEST_CATALOG_SOURCES=['crops_base_game','fruits_base_game','flowers_base_game','herbs_spices_base_game','pantry_base_game','fish_seafood_base_game','gems_minerals_base_game','materials_base_game','special_items_base_game','recipes','crafting_base_game'];

const ROLES=[
{id:'jardinage',label:'Jardinage',image:'assets/roles/jardinage.png'},
{id:'minage',label:'Extraction',image:'assets/roles/extraction.png'},
{id:'peche',label:'Pêche',image:'assets/roles/peche.png'},
{id:'recolte',label:'Cueillette',image:'assets/roles/cueillette.png'},
{id:'creusage',label:'Excavation',image:'assets/roles/excavation.png'}
];

function roleIcon(r){
  return `<img src="${r.image}" alt="${r.label}" style="display:block;width:46px;height:46px;max-width:46px;max-height:46px;object-fit:contain;">`;
}

const defaultState={
checks:{},
favorites:[],
currencies:{starCoins:'',dreamlight:''},
sessions:[],
activeSession:null,
notes:'',
tasks:[
{id:'discussions',label:'Faire les discussions quotidiennes avec les personnages'},
{id:'gift',label:'Offrir les cadeaux préférés du jour'},
{id:'harvest',label:'Récolter les cultures'},
{id:'resources',label:'Ramasser les ressources'},
{id:'animals',label:'Nourrir les animaux'},
{id:'dreamlight',label:'Faire les tâches Dreamlight'},
{id:'shop',label:'Visiter la boutique de Picsou'},
{id:'remy',label:'Vérifier les commandes de Chez Rémy'},
{id:'vaiana-boat',label:'Récupérer les poissons et objets du bateau de Vaiana'}
],
tasksVersion:2,
taskChecks:{},
taskDate:new Date().toLocaleDateString('fr-CA'),
characterProgress:{},
creatureProgress:{},
craftStock:{},
craftTargets:{},
chests:[],
chestPreferences:{defaultFilter:'tous',sortChests:'manual'},
goals:[]
};

let state=loadState(),
catalogData={},
catalogMetadata={},
catalogDetailReturnHandler=null,
catalogDetailNavigation=null,
filters={
search:'',
friendship:'all',
role:'all',
biome:'all',
show:false
};

let recipeFilters={
search:'',
category:'all',
stars:'all',
ingredient:'all',
status:'all',
show:false
};

let catalogPageFilters={search:'',type:'all',status:'all',biome:'all',day:'all',time:'',ingredient:'all',craftableOnly:false,show:false};
let favoritesFilters={search:'',category:'all',show:false};
let creatureMidnightTimer=null;
let chestView={currentId:null,createOpen:false,catalogOpen:false,search:'',family:'tous',catalogSearch:'',catalogFamily:'tous',catalogFavorites:false,selectedCatalogItems:[],catalogQuantities:{},catalogTrackingModes:{},searchInitialized:false};

let characterListScrollY=0;
let chestListScrollY=0;
let detailHistoryActive=false;
let detailBackPending=false;
let detailPagerNavigation=false;

function pushDetailHistoryEntry(){
if(detailPagerNavigation)return;
const current=window.history.state&&typeof window.history.state==='object'?window.history.state:{};
const depth=detailHistoryActive?Math.max(0,Number(current.dreamlightCompanionDetailDepth)||0):0;
try{
window.history.pushState({...current,dreamlightCompanionDetailDepth:depth+1},'',window.location.href);
detailHistoryActive=true;
detailBackPending=false;
}catch{detailHistoryActive=false;}
}

function getPageScrollY(){
return Math.max(
window.pageYOffset || 0,
document.documentElement.scrollTop || 0,
document.body.scrollTop || 0
);
}

function restorePageScrollY(scrollY=characterListScrollY){
const html=document.documentElement;
const previousBehavior=html.style.scrollBehavior;

html.style.scrollBehavior='auto';

requestAnimationFrame(()=>{
window.scrollTo(0,scrollY);

requestAnimationFrame(()=>{
window.scrollTo(0,scrollY);
html.style.scrollBehavior=previousBehavior;
});
});
}

let currentCharacterId=null;

function loadState(){
try{
const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
const loaded={...defaultState,...saved};

if((saved.tasksVersion||0)<2){
const previousDefaultIds=['gift','shop','harvest','valley'];
const previousTasks=Array.isArray(saved.tasks)?saved.tasks:[];
const previousById=Object.fromEntries(previousTasks.map(t=>[t.id,t]));

const migratedDefaults=defaultState.tasks.map(task=>({
...task,
label:previousById[task.id]?.label||task.label
}));

const customTasks=previousTasks.filter(task=>
!previousDefaultIds.includes(task.id)&&
!migratedDefaults.some(defaultTask=>defaultTask.id===task.id)
);

loaded.tasks=[...migratedDefaults,...customTasks];
loaded.tasksVersion=2;
}

if(!Array.isArray(loaded.tasks))loaded.tasks=structuredClone(defaultState.tasks);
if(!loaded.taskChecks||typeof loaded.taskChecks!=='object')loaded.taskChecks={};
if(!Array.isArray(loaded.favorites))loaded.favorites=[];
if(!loaded.checks||typeof loaded.checks!=='object')loaded.checks={};
if(!loaded.creatureProgress||typeof loaded.creatureProgress!=='object')loaded.creatureProgress={};
if(!loaded.craftStock||typeof loaded.craftStock!=='object')loaded.craftStock={};
if(!loaded.craftTargets||typeof loaded.craftTargets!=='object')loaded.craftTargets={};
if(!Array.isArray(loaded.chests))loaded.chests=[];
loaded.chests=loaded.chests.map(chest=>({...chest,icon:chest.icon||'📦',managementMode:['presence','quantity','both'].includes(chest.managementMode)?chest.managementMode:'quantity',items:Array.isArray(chest.items)?chest.items.map(item=>({...item,trackingMode:item.trackingMode||'quantity'})):[]}));
if(!loaded.chestPreferences||typeof loaded.chestPreferences!=='object')loaded.chestPreferences={defaultFilter:'tous',sortChests:'manual'};

return loaded;
}catch{
return structuredClone(defaultState);
}
}

function saveState(){
localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
updateProgress();
}

function formatSessionDate(date){
return new Date(date).toLocaleDateString('fr-FR',{
day:'2-digit',
month:'2-digit',
year:'numeric'
});
}

function formatSessionTime(date){
return new Date(date).toLocaleTimeString('fr-FR',{
hour:'2-digit',
minute:'2-digit'
});
}

function formatSessionDuration(start,end){
const minutes=Math.max(0,Math.floor((new Date(end)-new Date(start))/60000));
const hours=Math.floor(minutes/60);
const remaining=minutes%60;

return hours>0
?`${hours} h ${remaining.toString().padStart(2,'0')} min`
:`${remaining} min`;
}

function formatSessionGain(value){
const sign=value>0?'+':'';
return sign+value.toLocaleString('fr-FR');
}

function renderSessions(){
const startArea=document.getElementById('session-start-area');
const activeArea=document.getElementById('session-active-area');
const historyArea=document.getElementById('session-history');

if(!startArea||!activeArea||!historyArea)return;

if(state.activeSession){
const session=state.activeSession;

startArea.classList.add('hidden');
activeArea.classList.remove('hidden');

activeArea.innerHTML=`
<div class="session-active">
<strong>Session en cours</strong>
<p>Commencée le ${formatSessionDate(session.startedAt)}
à ${formatSessionTime(session.startedAt)}</p>

<p>Pièces étoiles au départ :
<strong>${session.startCoins.toLocaleString('fr-FR')}</strong></p>

<p>Dreamlight au départ :
<strong>${session.startDreamlight.toLocaleString('fr-FR')}</strong></p>

<form id="session-end-form" class="session-form">
<label for="session-end-coins">Pièces étoiles à la fin</label>
<input id="session-end-coins" type="number" min="0"
inputmode="numeric" placeholder="Quantité" required>

<label for="session-end-dreamlight">Dreamlight à la fin</label>
<input id="session-end-dreamlight" type="number" min="0"
inputmode="numeric" placeholder="Quantité" required>

<button class="small-button" type="submit">
Terminer la session
</button>
</form>
</div>
`;
}else{
startArea.classList.remove('hidden');
activeArea.classList.add('hidden');
activeArea.innerHTML='';
}

if(!state.sessions.length){
historyArea.innerHTML=`
<p class="muted">Aucune session enregistrée pour le moment.</p>
`;
return;
}

historyArea.innerHTML=`
<div class="session-history">
<h3>Historique des sessions</h3>

${state.sessions.map(session=>`
<div class="session-history-item">
<strong>${formatSessionDate(session.startedAt)}</strong>

<p>${formatSessionTime(session.startedAt)}
– ${formatSessionTime(session.endedAt)}</p>

<p>Durée : <strong>${formatSessionDuration(session.startedAt,session.endedAt)}</strong></p>

<p>Pièces étoiles :
<strong>${formatSessionGain(session.endCoins-session.startCoins)}</strong></p>

<p>Dreamlight :
<strong>${formatSessionGain(session.endDreamlight-session.startDreamlight)}</strong></p>
</div>
`).join('')}
</div>
`;
}

function startSession(coins,dreamlight){
state.activeSession={
id:Date.now(),
startedAt:new Date().toISOString(),
startCoins:coins,
startDreamlight:dreamlight
};

saveState();
renderSessions();
}

function endSession(coins,dreamlight){
if(!state.activeSession)return;

const session={
...state.activeSession,
endedAt:new Date().toISOString(),
endCoins:coins,
endDreamlight:dreamlight
};

state.sessions.unshift(session);
state.activeSession=null;

saveState();
renderSessions();
}

function escapeHTML(v=''){
return String(v).replace(/[&<>"']/g,c=>({
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[c]));
}

function progress(ch){
return state.characterProgress[ch.id]||{
unlocked:false,
friendship_level:0,
assigned_role:null,
current_home_biome:''
};
}

function sourceForCategory(category){
return ({
characters:'characters',recipes:'recipes',resources:'resources',
crafting:'crafting_base_game',exploration:'biomes',creatures:'creatures'
})[category]||category;
}

function entityKey(source,item){
return `${source}:${item.category||''}:${item.id}`;
}

function isEntityChecked(source,item){
const key=entityKey(source,item);
return Object.prototype.hasOwnProperty.call(state.checks,key)
?!!state.checks[key]:!!state.checks[item.id];
}

function isFavorite(source,item){
return state.favorites.includes(entityKey(source,item));
}

function toggleFavorite(source,item){
const key=entityKey(source,item);
state.favorites=isFavorite(source,item)
?state.favorites.filter(favorite=>favorite!==key)
:[...state.favorites,key];
saveState();
}

function toggleEntityCheck(source,item,checked){
state.checks[entityKey(source,item)]=checked;
saveState();
}

function isComplete(item,cat){
return cat==='characters'
?progress(item).unlocked
:isEntityChecked(sourceForCategory(cat),item);
}

function categoryStats(c){
const a=catalogData[c.id]||[];
const done=a.filter(x=>isComplete(x,c.id)).length;
return {
done,
total:a.length,
pct:a.length?Math.round(done/a.length*100):0
};
}

function renderCategories(q=''){
const grid=document.getElementById('category-grid');
const s=(q||'').trim().toLocaleLowerCase('fr');

if(grid){
grid.innerHTML=CATEGORIES
.filter(c=>
!s||
c.name.toLocaleLowerCase('fr').includes(s)||
(catalogData[c.id]||[]).some(x=>
(x.name||'').toLocaleLowerCase('fr').includes(s)
 )||c.id==='resources'&&['crops_base_game','fruits_base_game','flowers_base_game','herbs_spices_base_game','pantry_base_game'].some(source=>sourceItems(source).some(item=>String(item.name||'').toLocaleLowerCase('fr').includes(s)))
)
.map(c=>{
const z=categoryStats(c);
const chestInfo=c.id==='chests';
return `
<a class="category-card" href="pages/${c.page}">
<span class="category-top">
<span class="category-icon">${c.icon}</span>
<span class="category-progress">${chestInfo?state.chests.length+' coffre(s)':z.total?z.pct+' %':'À compléter'}</span>
</span>
<strong>${c.name}</strong>
<span class="category-progress">
${chestInfo?(state.chests.length?'Gérer mes stocks':'Créer un premier coffre'):z.total?z.done+' / '+z.total+' découverts':'Catalogue en préparation'}
</span>
</a>`;
})
.join('');
}
renderGlobalChestSearch(q);

}

function updateProgress(){
const all=CATEGORIES.flatMap(c=>
(catalogData[c.id]||[]).map(item=>({item,cat:c.id}))
);

const done=all.filter(x=>isComplete(x.item,x.cat)).length;
const p=all.length?Math.round(done/all.length*100):0;

const percent=document.getElementById('overall-percent');
const bar=document.getElementById('overall-bar');

if(percent)percent.textContent=p+' %';
if(bar)bar.style.width=p+'%';
const search=document.getElementById('global-search');
if(search)renderCategories(search.value);
}

async function loadCatalogs(){
await Promise.all(CATEGORIES.filter(c=>c.file).map(async c=>{
try{
const r=await fetch('data/'+c.file+'?v=20261127-2',{cache:'no-store'});
if(!r.ok)throw Error();
const d=await r.json();
if(c.id==='crafting'&&Array.isArray(d.objets)){
const labels=Object.fromEntries((d.sous_categories||[]).map(category=>[category.id,category.nom]));
catalogData[c.id]=d.objets.map(item=>({...item,name:item.nom,category:labels[item.categorie]||item.categorie}));
}else catalogData[c.id]=Array.isArray(d)?d:(Array.isArray(d.items)?d.items:[]);
}catch{
catalogData[c.id]=[];
}
}));

if(document.body.dataset.catalogPage==='true'||document.body.dataset.initialCategory==='favorites'||document.body.dataset.initialCategory==='creatures'||document.body.dataset.initialCategory==='chests'||!!document.getElementById('global-search')){
const extendedFiles=[
['crops','crops.json'],
['realms','realms.json']
];
const requestedSource=new URLSearchParams(window.location.search).get('source');
const isFavoritesPage=document.body.dataset.initialCategory==='favorites';
const isChestPage=document.body.dataset.initialCategory==='chests';
const hasGlobalSearch=!!document.getElementById('global-search');
let requestedSources=[];
if(isFavoritesPage)requestedSources=[...Object.keys(DETAIL_CATALOG_FILES),...Object.keys(EXPLORATION_CATALOG_FILES)];
else if(isChestPage||hasGlobalSearch)requestedSources=[...CHEST_CATALOG_SOURCES];
else if(document.body.dataset.initialCategory==='creatures')requestedSources=['creatures_base_game'];
else if(DETAIL_CATALOG_FILES[requestedSource]||EXPLORATION_CATALOG_FILES[requestedSource])requestedSources=[requestedSource];
if(!isFavoritesPage&&!isChestPage&&(requestedSource==='fruits_base_game'||requestedSource==='herbs_spices_base_game'))requestedSources.push('pantry_base_game');
if(!isFavoritesPage&&requestedSource==='biomes_base_game')requestedSources.push(...EXPLORATION_RESOURCE_SOURCES);
if(!isFavoritesPage&&requestedSource==='crafting_base_game')requestedSources.push(...CRAFTING_RESOURCE_SOURCES);
requestedSources=[...new Set(requestedSources)];
requestedSources.forEach(id=>extendedFiles.push([id,DETAIL_CATALOG_FILES[id]||EXPLORATION_CATALOG_FILES[id]]));
await Promise.all(extendedFiles.map(async([id,file])=>{
try{
const response=await fetch('data/'+file+'?v=20261128-1',{cache:'no-store'});
if(!response.ok)throw Error();
const data=await response.json();
catalogData[id]=id==='crafting_base_game'?(Array.isArray(data.objets)?data.objets:[]):Array.isArray(data)?data:(Array.isArray(data.items)?data.items:[]);
if(DETAIL_CATALOG_FILES[id])catalogMetadata[id]={currency:data.currency||null,scope:data.scope||null,category:data.category||null};
if(id==='crafting_base_game')catalogMetadata[id]={scope:data.perimetre||'',subcategories:data.sous_categories||[],rules:data.regles||[],partial:true};
if(id==='creatures_base_game'){
const families=Array.isArray(data.familles)?data.familles:[];
catalogMetadata.creatures={scope:data.perimetre||'',days:Array.isArray(data.jours_ordre)?data.jours_ordre:[],families:families.map(family=>({id:family.id,name:family.nom,biome:family.biome})),rules:data.regles_generales||{}};
catalogData.creatures=families.flatMap(family=>(Array.isArray(family.items)?family.items:[]).map(item=>({...item,name:item.nom,familyId:family.id,family:family.nom,biome:family.biome,favoriteFood:item.aliment_favori||family.aliment_favori,appreciatedFoods:family.aliments_apprecies,approachMethod:family.methode,companionActivity:family.activite_compagnon})));
}
if(id==='biomes_base_game')catalogMetadata[id]={scope:data.scope||null,resourceListsAreExhaustive:data.resourceListsAreExhaustive};
if(id==='royaumes_chateau_base_game'){
catalogMetadata[id]={scope:data.scope||null,dreamCastle:data.dreamCastle||null,realmDoorCosts:data.realmDoorCosts||[],costNote:data.costNote||null};
catalogData.dream_castle=data.dreamCastle?[{...data.dreamCastle,id:'dream_castle'}]:[];
}
if(id==='guide_jeu_base_game'){
catalogData[id]=Array.isArray(data.sections)?data.sections:[];
catalogMetadata[id]={scope:data.scope||null,image:data.image||null,game:data.game||null,language:data.language||null};
}
}catch{catalogData[id]=[];}
}));
if(catalogData.crafting_base_game?.length)prepareCraftingCatalog();
}

renderCategories();
updateProgress();
}

function normalizeCraftingName(value){
return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]/g,'');
}

const CRAFTING_INGREDIENT_ALIASES={
fleurclochetteblanche:'Campanule blanche',
clochetterouge:'Campanule rouge',
lysdepassionnoir:'Lys de la passion noir'
};

function prepareCraftingCatalog(){
const sourceItemsRaw=sourceItems('crafting_base_game');
const labels=Object.fromEntries((catalogMetadata.crafting_base_game?.subcategories||[]).map(category=>[category.id,category.nom]));
const index=new Map();
for(const source of CRAFTING_RESOURCE_SOURCES){
for(const resource of sourceItems(source)){
if(resource.name&&!index.has(normalizeCraftingName(resource.name)))index.set(normalizeCraftingName(resource.name),{source,id:resource.id,name:resource.name});
}
}
for(const recipe of sourceItemsRaw){
if(recipe.nom&&!index.has(normalizeCraftingName(recipe.nom)))index.set(normalizeCraftingName(recipe.nom),{source:'crafting_base_game',id:recipe.id,name:recipe.nom});
}
catalogData.crafting_base_game=sourceItemsRaw.map(recipe=>{
const ingredients=(Array.isArray(recipe.ingredients)?recipe.ingredients:[]).map(ingredient=>{
const sourceName=ingredient.nom;
const canonicalName=CRAFTING_INGREDIENT_ALIASES[normalizeCraftingName(sourceName)]||sourceName;
const material=index.get(normalizeCraftingName(canonicalName));
const stockKey=material?`${material.source}:${material.id}`:`unmatched:${normalizeCraftingName(ingredient.nom)}`;
return {...ingredient,sourceName,name:material?.name||sourceName,quantity:ingredient.quantite,materialRef:material?{source:material.source,id:material.id,name:material.name}:null,stockKey};
});
const description=`Produit ${recipe.quantite_produite} par fabrication · ${ingredients.map(ingredient=>`${ingredient.quantity} × ${ingredient.name}`).join(' · ')}`;
return {...recipe,name:recipe.nom,category:labels[recipe.categorie]||recipe.categorie,craftCategoryId:recipe.categorie,producedQuantity:recipe.quantite_produite,ingredients,description};
});
}

function openCategory(id){
const c=CATEGORIES.find(x=>x.id===id);
if(!c)return;

currentCharacterId=null;
characterListScrollY=getPageScrollY();

const title=document.getElementById('catalog-title');
const description=document.getElementById('catalog-description');
const view=document.getElementById('catalog-view');
if(title)title.textContent=c.name;
if(description)description.textContent=c.description;
if(view)view.classList.remove('hidden');

if(id==='characters')renderCharacters();
else if(id==='recipes')renderRecipes();
else if(id==='creatures')renderCreatureCatalog();
else if(id==='favorites')renderFavoritesCatalog();
else if(id==='chests')renderChests();
else renderGeneric(id);

if(view)view.scrollIntoView({
behavior:'smooth',
block:'start'
});
}

function renderGeneric(id){
const c=CATEGORIES.find(x=>x.id===id);
const a=catalogData[id]||[];
const host=document.getElementById('catalog-items');
if(!host||!c)return;
const source=sourceForCategory(id);
host.innerHTML=renderEntityCards(a,source,'Aucune donnée de catalogue disponible pour le moment.');
wireEntityCards(host,a.map(item=>({source,item})));
}

const SOURCE_LABELS={
characters:'Personnages',recipes:'Recettes',resources:'Ressources & cultures',
 crops:'Ressources & cultures',crops_base_game:'Ressources & cultures',fruits_base_game:'Ressources & cultures',flowers_base_game:'Ressources & cultures',herbs_spices_base_game:'Ressources & cultures',pantry_base_game:'Ressources & cultures',
 fish_seafood_base_game:'Ressources & cultures',gems_minerals_base_game:'Ressources & cultures',materials_base_game:'Ressources & cultures',special_items_base_game:'Ressources & cultures',
crafting:'Artisanat',crafting_base_game:'Artisanat',biomes:'Exploration',realms:'Exploration',
biomes_base_game:'Exploration',royaumes_chateau_base_game:'Exploration',dream_castle:'Exploration',guide_jeu_base_game:'Exploration',
creatures:'Créatures'
};

const DETAIL_CATALOG_SOURCES=new Set([
'crafting_base_game',
'creatures',
'recipes',
'crops_base_game','fruits_base_game','flowers_base_game','herbs_spices_base_game','pantry_base_game',
'fish_seafood_base_game','gems_minerals_base_game','materials_base_game','special_items_base_game',
'biomes_base_game','royaumes_chateau_base_game'
]);
const PROGRESS_CATALOG_SOURCES=new Set([...DETAIL_CATALOG_SOURCES,'biomes','realms']);
const OPENABLE_CATALOG_SOURCES=new Set([...DETAIL_CATALOG_SOURCES,'dream_castle','guide_jeu_base_game']);

function sourceItems(source){
return Array.isArray(catalogData[source])?catalogData[source]:[];
}

function catalogPageRecords(source){
const records=sourceItems(source).map(item=>({source,item}));
if(source==='fruits_base_game')records.push(...sourceItems('pantry_base_game').filter(item=>item.id==='cocoa-bean').map(item=>({source:'pantry_base_game',item})));
if(source==='herbs_spices_base_game')records.push(...sourceItems('pantry_base_game').filter(item=>['chrysanthemum-tea-leaves','jasmine-tea-leaves','oolong-tea-leaves'].includes(item.id)).map(item=>({source:'pantry_base_game',item})));
if(source==='pantry_base_game')return records.filter(({item})=>!['cocoa-bean','chrysanthemum-tea-leaves','jasmine-tea-leaves','oolong-tea-leaves'].includes(item.id));
return records;
}

function returnFromCatalogDetail(){
if(creatureMidnightTimer){clearTimeout(creatureMidnightTimer);creatureMidnightTimer=null;}
const returnHandler=catalogDetailReturnHandler;
const listScrollY=catalogDetailNavigation?.scrollY;
catalogDetailReturnHandler=null;
catalogDetailNavigation=null;
if(returnHandler)returnHandler();
else if(document.body.dataset.initialCategory==='favorites')renderFavoritesCatalog();
else renderDataCatalog();
if(Number.isFinite(listScrollY))restorePageScrollY(listScrollY);
}

function setCatalogListReturn(items,current,returnHandler){
const entries=(items||[]).map(entry=>entry?.item?entry:{source:current?.source||'',item:entry}).filter(entry=>entry.item);
const index=current?entries.findIndex(entry=>entityKey(entry.source,entry.item)===entityKey(current.source,current.item)):0;
catalogDetailNavigation=entries.length?{entries,index:Math.max(0,index),scrollY:getPageScrollY()}:null;
catalogDetailReturnHandler=returnHandler||(()=>document.body.dataset.initialCategory==='favorites'?renderFavoritesCatalog():renderDataCatalog());
pushDetailHistoryEntry();
}

function renderDetailPager(){
const navigation=catalogDetailNavigation;
if(!navigation||navigation.entries.length<2)return '';
return `<nav class="detail-pager" aria-label="Navigation entre les fiches"><button type="button" data-detail-move="-1" ${navigation.index<=0?'disabled':''}>‹ Précédente</button><span>${navigation.index+1} / ${navigation.entries.length}</span><button type="button" data-detail-move="1" ${navigation.index>=navigation.entries.length-1?'disabled':''}>Suivante ›</button></nav>`;
}

function wireDetailPager(host){
host.querySelectorAll('[data-detail-move]').forEach(button=>button.onclick=()=>navigateCatalogDetail(Number(button.dataset.detailMove)));
}

function collapseDetailSections(host,collapsedTitles,collapseAll=false){
const article=host.querySelector('.crop-detail, .catalog-detail, .exploration-detail, .creature-detail');
if(!article)return;
const titles=new Set(collapsedTitles||[]);
article.querySelectorAll('.catalog-detail-section').forEach(section=>{
const heading=section.querySelector('h4');
if(!heading||(!collapseAll&&!titles.has(heading.textContent.trim())))return;
const disclosure=document.createElement('details');
disclosure.className='detail-section-collapse';
const summary=document.createElement('summary');
summary.textContent=heading.textContent.trim();
disclosure.append(summary);
Array.from(section.childNodes).forEach(node=>{if(node!==heading)disclosure.append(node);});
section.replaceWith(disclosure);
});
}

function navigateCatalogDetail(direction){
const navigation=catalogDetailNavigation;
if(!navigation||navigation.index<0)return false;
const nextIndex=navigation.index+direction;
if(nextIndex<0||nextIndex>=navigation.entries.length)return false;
const record=navigation.entries[nextIndex];
if(!record?.item)return false;
navigation.index=nextIndex;
if(record.source==='characters'){
const savedNavigation=catalogDetailNavigation,savedReturnHandler=catalogDetailReturnHandler;
detailPagerNavigation=true;
try{openCharacter(record.item.id);}finally{detailPagerNavigation=false;}
catalogDetailNavigation=savedNavigation;catalogDetailReturnHandler=savedReturnHandler;
}else renderCatalogDetail(record.source,record.item);
restorePageScrollY(0);
return true;
}

function returnToChestList(){
chestView.currentId=null;chestView.catalogOpen=false;chestView.selectedCatalogItems=[];renderChestsHome();restorePageScrollY(chestListScrollY);
}

function returnFromActiveDetail(){
if(currentCharacterId){returnToCharacterList();return true;}
if(chestView.currentId){returnToChestList();return true;}
if(catalogDetailNavigation){returnFromCatalogDetail();return true;}
return false;
}

function requestDetailBack(){
if(detailHistoryActive&&!detailBackPending){detailBackPending=true;window.history.back();return true;}
return returnFromActiveDetail();
}

function openNestedCatalogDetail(source,item,returnToParent){
const parentNavigation=catalogDetailNavigation;
const parentReturnHandler=catalogDetailReturnHandler;
const entries=sourceItems(source).map(entry=>({source,item:entry}));
setCatalogListReturn(entries,{source,item},()=>{
catalogDetailNavigation=parentNavigation;
catalogDetailReturnHandler=parentReturnHandler;
returnToParent();
});
renderCatalogDetail(source,item);
}

function checkedLabel(source){
if(source==='crafting'||source==='crafting_base_game')return 'Plan de fabrication obtenu';
if(source==='recipes')return 'Recette connue';
if(source==='creatures')return 'Compagnon débloqué';
if(source==='biomes_base_game')return 'Biome débloqué';
if(source==='royaumes_chateau_base_game')return 'Royaume débloqué';
if(DETAIL_CATALOG_SOURCES.has(source))return 'Découvert';
if(source==='biomes'||source==='realms')return 'Lieu débloqué';
return 'Élément découvert';
}

function renderEntityCards(items,source,emptyMessage='Aucun élément à afficher.'){
if(!items.length)return `<p class="muted catalog-empty">${escapeHTML(emptyMessage)}</p>`;
return `<div class="catalog-card-grid">${items.map(entry=>{
const item=entry.item||entry;
const itemSource=entry.source||source;
const favorite=isFavorite(itemSource,item);
const checked=isEntityChecked(itemSource,item);
const detailDescription=DETAIL_CATALOG_SOURCES.has(itemSource)
?(item.type||item.fruitType||item.biome||(Array.isArray(item.biomes)?item.biomes.join(' · '):'')||item.obtainingMethod||'')
:'';
const description=item.description||item.category||detailDescription||(itemSource==='guide_jeu_base_game'?item.summary:'')||item.location||item.method||'';
const title=item.name||item.title||'Élément sans nom';
const catalogImage=item.image&&(itemSource==='fruits_base_game'||(itemSource==='pantry_base_game'&&item.id==='cocoa-bean'));
return `<article class="catalog-card">
<div class="catalog-card-top">
${catalogImage?`<img class="catalog-card-image" src="${escapeHTML(item.image)}" alt="">`:`<span class="catalog-card-icon">${escapeHTML(item.icon||(itemSource==='dream_castle'?'🏰':'✦'))}</span>`}
<button class="favorite-toggle ${favorite?'is-favorite':''}" type="button"
data-favorite-source="${escapeHTML(itemSource)}" data-favorite-id="${escapeHTML(item.id)}"
data-favorite-key="${escapeHTML(entityKey(itemSource,item))}"
aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>
</div>
<small class="favorite-source-label">${escapeHTML(SOURCE_LABELS[itemSource]||itemSource)}</small>
${OPENABLE_CATALOG_SOURCES.has(itemSource)
?`<button type="button" class="catalog-detail-open" data-catalog-detail-source="${escapeHTML(itemSource)}" data-catalog-detail-id="${escapeHTML(item.id)}"><strong>${escapeHTML(title)}</strong></button>`
:`<strong>${escapeHTML(title)}</strong>`}
${description?`<small>${escapeHTML(description)}</small>`:''}
${PROGRESS_CATALOG_SOURCES.has(itemSource)?`<label class="catalog-progress-check"><input type="checkbox"
data-entity-check-source="${escapeHTML(itemSource)}" data-entity-check-id="${escapeHTML(item.id)}"
data-entity-check-key="${escapeHTML(entityKey(itemSource,item))}"
${checked?'checked':''}><span>${escapeHTML(checkedLabel(itemSource))}</span></label>`:''}
</article>`;
}).join('')}</div>`;
}

function wireEntityCards(host,items){
host.querySelectorAll('[data-catalog-detail-source]').forEach(button=>{
button.onclick=()=>{
const record=items.find(entry=>entry.source===button.dataset.catalogDetailSource&&entry.item.id===button.dataset.catalogDetailId);
if(record){
const detailEntries=items.filter(entry=>OPENABLE_CATALOG_SOURCES.has(entry.source));
setCatalogListReturn(detailEntries,record);
renderCatalogDetail(record.source,record.item);
}
};
});
host.querySelectorAll('[data-favorite-source]').forEach(button=>{
button.onclick=()=>{
const record=items.find(entry=>entityKey(entry.source,entry.item)===button.dataset.favoriteKey);
if(!record)return;
toggleFavorite(record.source,record.item);
renderActiveDataPage();
};
});
host.querySelectorAll('[data-entity-check-source]').forEach(input=>{
input.onchange=()=>{
const record=items.find(entry=>entityKey(entry.source,entry.item)===input.dataset.entityCheckKey);
if(!record)return;
toggleEntityCheck(record.source,record.item,input.checked);
renderActiveDataPage();
};
});
}

function renderCropCards(items){
if(!items.length)return '<p class="muted catalog-empty">Aucune culture ne correspond à cette recherche ou à ce filtre.</p>';
return `<div class="catalog-card-grid">${items.map(item=>{
const favorite=isFavorite('crops_base_game',item);
const checked=isEntityChecked('crops_base_game',item);
return `<article class="catalog-card crop-card">
<div class="catalog-card-top"><span class="catalog-card-icon">${escapeHTML(item.category||'Culture')}</span>
<button class="favorite-toggle ${favorite?'is-favorite':''}" type="button" data-crop-favorite="${escapeHTML(item.id)}" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button></div>
<button class="crop-card-open" type="button" data-crop-open="${escapeHTML(item.id)}">
<strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.nativeBiome||'')}</small>
</button>
<label class="catalog-progress-check"><input type="checkbox" data-crop-check="${escapeHTML(item.id)}" ${checked?'checked':''}><span>Découvert</span></label>
</article>`;
}).join('')}</div>`;
}

function cropFact(label,value,suffix=''){
if(value===null||value===undefined||value==='')return '';
const shown=typeof value==='number'?value.toLocaleString('fr-FR'):value;
return `<div class="crop-fact"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(shown)}${suffix?` ${escapeHTML(suffix)}`:''}</dd></div>`;
}

function renderDetailThumbnail(image,name=''){
return image
?`<img class="detail-thumbnail" src="${escapeHTML(image)}" alt="${escapeHTML(name)}">`
:'<span class="detail-thumbnail detail-thumbnail-placeholder" role="img" aria-label="Image en attente" title="Image à ajouter">✦</span>';
}

function renderDetailHeader(name,image,category='',action=''){
return `<header class="detail-header"><div class="detail-identity">${renderDetailThumbnail(image,name)}<div class="detail-title-group">${category?`<p class="crop-detail-category">${escapeHTML(category)}</p>`:''}<h3>${escapeHTML(name||'Élément sans nom')}</h3></div></div>${action}</header>`;
}

function formatDuration(minutes){
if(typeof minutes!=='number'||!Number.isFinite(minutes))return minutes;
const hours=Math.floor(minutes/60),remaining=minutes%60;
return [hours?`${hours} h`:null,remaining?`${remaining} min`:null].filter(Boolean).join(' ')||'0 min';
}

function renderCropDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const currency=catalogMetadata.crops_base_game?.currency;
const favorite=isFavorite('crops_base_game',item);
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="crop-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
const seedSource=String(item.seedSource||'').replace(/\s+—\s+.*$/,'');
const detailCategory=[item.category,item.nativeBiome].filter(Boolean).join(' · ');
host.innerHTML=`
<button class="character-back crop-detail-back" id="crop-detail-back" type="button">← Retour au catalogue des cultures</button>
<article class="crop-detail">
 ${renderDetailHeader(item.name,item.image,detailCategory,favoriteButton)}
<label class="detail-discovered"><input id="crop-detail-discovered" type="checkbox" ${isEntityChecked('crops_base_game',item)?'checked':''}><span>Découvert</span></label>
<dl class="crop-facts">
${cropFact('Prix des graines',item.seedPrice,currency)}
 ${cropFact('Prix de vente',item.sellPricePerUnit,currency)}
${cropFact('Temps de pousse',item.growTimeMinutes===null||item.growTimeMinutes===undefined?'':formatDuration(item.growTimeMinutes))}
${cropFact('Nombre d’arrosages',item.waterings)}
${cropFact('Rendement de base',item.baseYield)}
${cropFact('Énergie',item.energy)}
</dl>
 ${seedSource?`<p class="crop-detail-note"><strong>Lieu d’achat :</strong> ${escapeHTML(seedSource)}</p>`:''}
${item.notes?`<p class="crop-detail-note">${escapeHTML(item.notes)}</p>`:''}
</article>`;
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);
host.querySelector('#crop-detail-back').onclick=requestDetailBack;
host.querySelector('#crop-detail-discovered').onchange=event=>{
toggleEntityCheck('crops_base_game',item,event.target.checked);
renderCropDetail(item);
};
host.querySelector('#crop-detail-favorite').onclick=()=>{
toggleFavorite('crops_base_game',item);
renderCropDetail(item);
};
}

const DETAIL_SUBCATEGORY_LABELS={
fruits_base_game:'Fruits',flowers_base_game:'Fleurs',herbs_spices_base_game:'Herbes et épices',
pantry_base_game:'Récoltes alimentaires',
fish_seafood_base_game:'Poissons et fruits de mer',gems_minerals_base_game:'Gemmes et minéraux',
materials_base_game:'Matériaux',special_items_base_game:'Objets spéciaux'
};

function detailFact(label,value,suffix=''){
if(value===null||value===undefined||value===''||(Array.isArray(value)&&value.length===0))return '';
const shown=Array.isArray(value)?value.filter(entry=>entry!==null&&entry!==undefined&&entry!=='').join(' · ')
:typeof value==='number'?value.toLocaleString('fr-FR'):String(value);
if(!shown)return '';
return `<div class="crop-fact"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(shown)}${suffix?` ${escapeHTML(suffix)}`:''}</dd></div>`;
}

function detailSection(title,fields){
const facts=fields.map(field=>detailFact(...field)).join('');
return facts?`<section class="catalog-detail-section"><h4>${escapeHTML(title)}</h4><dl class="crop-facts">${facts}</dl></section>`:'';
}

function creatureLocalDate(){
const now=new Date();
return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

function renderCreatureDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const favorite=isFavorite('creatures',item),checked=isEntityChecked('creatures',item);
const progress=state.creatureProgress[item.id]||{successfulFeedCount:0,lastFedDate:'',level:''};
const days=catalogMetadata.creatures?.days||[];
const schedules=days.map(day=>detailFact(day[0].toLocaleUpperCase('fr')+day.slice(1),item.horaires?.[day]||'Indisponible')).join('');
const fedToday=progress.lastFedDate===creatureLocalDate();
const favoriteButton=`<button class="favorite-toggle character-detail-favorite ${favorite?'is-favorite':''}" type="button" id="creature-favorite" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'} ${favorite?'En favori':'Ajouter aux favoris'}</button>`;
host.innerHTML=`<button class="character-back" id="character-back" type="button">← Retour à la liste</button><article class="creature-detail">
${renderDetailHeader(item.nom||'Créature',item.image,item.family||'',favoriteButton)}
${checked?'<p class="character-status is-unlocked"><span aria-hidden="true">✓</span> Compagnon débloqué</p>':''}
<label class="catalog-progress-check creature-unlock"><input id="creature-unlocked" type="checkbox" ${checked?'checked':''}><span>Compagnon débloqué</span></label>
${detailSection('Lieu et nourriture',[['Biome',item.biome],['Nourriture favorite',item.favoriteFood],['Autres aliments appréciés',item.appreciatedFoods]])}
<section class="catalog-detail-section creature-schedule"><h4>Disponibilité</h4><dl class="crop-facts">${schedules}</dl></section>
${detailSection('Approche et compagnon',[['Méthode d’approche',item.approachMethod],['Activité du compagnon',item.companionActivity]])}
<section class="catalog-detail-section creature-personal-progress"><h4>Ma progression</h4><p>Nourritures réussies enregistrées : <strong>${Number(progress.successfulFeedCount)||0}</strong></p><p class="crop-detail-note">${escapeHTML(catalogMetadata.creatures?.rules?.nombre_repas_necessaires||'Le nombre de nourritures nécessaires varie selon la créature; aucun seuil fixe n’est renseigné.')}</p><button class="small-button" id="creature-feed" type="button" ${fedToday?'disabled':''}>${fedToday?'Nourrissage du jour déjà enregistré':'Enregistrer un nourrissage réussi du jour'}</button><label class="creature-level-label">Niveau du compagnon (facultatif)<input id="creature-level" type="number" min="1" step="1" inputmode="numeric" placeholder="Non renseigné" value="${escapeHTML(progress.level??'')}"></label></section>
</article>`;
collapseDetailSections(host,['Disponibilité','Approche et compagnon','Ma progression']);
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);
host.querySelector('#character-back').onclick=requestDetailBack;
host.querySelector('#creature-favorite').onclick=()=>{toggleFavorite('creatures',item);renderCreatureDetail(item);};
host.querySelector('#creature-unlocked').onchange=e=>{toggleEntityCheck('creatures',item,e.target.checked);renderCreatureDetail(item);};
host.querySelector('#creature-feed').onclick=()=>{
const current=state.creatureProgress[item.id]||{successfulFeedCount:0,lastFedDate:'',level:''};
const today=creatureLocalDate();
if(current.lastFedDate===today)return;
current.successfulFeedCount=(Number(current.successfulFeedCount)||0)+1;
current.lastFedDate=today;
state.creatureProgress[item.id]=current;
saveState();
renderCreatureDetail(item);
};
host.querySelector('#creature-level').onchange=e=>{
const current=state.creatureProgress[item.id]||{successfulFeedCount:0,lastFedDate:'',level:''};
current.level=e.target.value===''?'':Math.max(1,Number(e.target.value)||1);
state.creatureProgress[item.id]=current;
saveState();
};
if(creatureMidnightTimer)clearTimeout(creatureMidnightTimer);
const now=new Date(),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,0,100);
creatureMidnightTimer=setTimeout(()=>{creatureMidnightTimer=null;if(document.getElementById('character-back'))renderCreatureDetail(item);},midnight-now);
}

function craftingStockRows(){
const rows=new Map();
for(const recipe of sourceItems('crafting_base_game'))for(const ingredient of recipe.ingredients||[]){
if(!rows.has(ingredient.stockKey))rows.set(ingredient.stockKey,{key:ingredient.stockKey,name:ingredient.materialRef?.name||ingredient.name,reference:ingredient.materialRef});
}
return [...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}

function stockTotal(catalogItemId,catalogSource){
return (Array.isArray(state.chests)?state.chests:[]).reduce((total,chest)=>total+(Array.isArray(chest.items)?chest.items:[]).reduce((sum,item)=>sum+(item.catalogItemId===catalogItemId&&(!catalogSource||item.catalogSource===catalogSource)&&item.trackingMode!=='presence'?Math.max(0,Number(item.quantity)||0):0),0),0);
}

function stockDisplay(catalogItemId,catalogSource){
const total=stockTotal(catalogItemId,catalogSource);
const presenceOnly=(state.chests||[]).some(chest=>(chest.items||[]).some(item=>item.catalogItemId===catalogItemId&&(!catalogSource||item.catalogSource===catalogSource)&&item.trackingMode==='presence'));
return total>0?String(total):presenceOnly?'Présent, quantité inconnue':'0';
}

function isChestCatalogItem(catalogSource,catalogItemId){
return CHEST_CATALOG_SOURCES.includes(catalogSource)&&sourceItems(catalogSource).some(item=>item.id===catalogItemId);
}

function craftingIngredientStock(ingredient){
const reference=ingredient.materialRef;
if(!reference||!isChestCatalogItem(reference.source,reference.id))return {tracked:false,total:null};
return {tracked:true,total:stockTotal(reference.id,reference.source)};
}

window.DreamlightCompanionInventory={stockTotal,stock_total:stockTotal,isChestCatalogItem};

function craftingCanMakeBatch(item){
return (item.ingredients||[]).every(ingredient=>{const stock=craftingIngredientStock(ingredient);return stock.tracked&&stock.total>=Number(ingredient.quantity||0);});
}

function renderCraftingCalculator(item){
const target=Math.max(1,Math.floor(Number(state.craftTargets[item.id])||1));
const produced=Math.max(1,Number(item.producedQuantity)||1);
const batches=Math.ceil(target/produced);
const rows=(item.ingredients||[]).map(ingredient=>{
const needed=Number(ingredient.quantity||0)*batches;
const stock=craftingIngredientStock(ingredient);
return `<li><span>${escapeHTML(ingredient.name)}</span><strong>${needed}</strong><small>${stock.tracked?`Stock des coffres : ${stock.total} · ${stock.total>=needed?'suffisant':'manque '+(needed-stock.total)}`:'Non suivi dans le catalogue des coffres'}</small></li>`;
}).join('');
const output=document.getElementById('crafting-calculation');
if(output)output.innerHTML=`<p>${batches} fabrication(s) nécessaires · ${batches*produced} objet(s) produits</p><ul>${rows}</ul>`;
}

function renderCraftingDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const favorite=isFavorite('crafting_base_game',item);
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="crafting-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
const ingredients=(item.ingredients||[]).map(ingredient=>`<li><strong>${Number(ingredient.quantity)||0} ×</strong> ${escapeHTML(ingredient.name)}${ingredient.materialRef?'':` <small class="crafting-unresolved">Référence absente des catalogues actuels</small>`}</li>`).join('');
const verification=item.verification?.includes('a_confirmer_en_jeu')?'<p class="crop-detail-note"><strong>À confirmer en jeu.</strong> La recette est indiquée comme relevée sur un wiki communautaire.</p>':item.verification?`<p class="crop-detail-note"><strong>Vérification :</strong> ${escapeHTML(item.verification.replaceAll('_',' '))}</p>`:'<p class="crop-detail-note">Le fichier ne précise pas le statut de vérification de cette recette.</p>';
host.innerHTML=`<button class="character-back crop-detail-back" id="character-back" type="button">← Retour au catalogue</button><article class="crop-detail catalog-detail crafting-detail">
${renderDetailHeader(item.name,item.image,item.category||'Artisanat',favoriteButton)}
<label class="detail-discovered"><input id="crafting-detail-discovered" type="checkbox" ${isEntityChecked('crafting_base_game',item)?'checked':''}><span>Plan de fabrication obtenu</span></label>
${detailSection('Fabrication',[['Quantité produite par fabrication',item.producedQuantity]])}
<section class="catalog-detail-section"><h4>Ingrédients par fabrication</h4><ul class="crafting-ingredient-list">${ingredients}</ul></section>
${item.effet?`<p class="crop-detail-note"><strong>Effet :</strong> ${escapeHTML(item.effet)}</p>`:''}${item.note?`<p class="crop-detail-note">${escapeHTML(item.note)}</p>`:''}${verification}
<section class="catalog-detail-section crafting-calculator"><h4>Calculateur de fabrication</h4><label>Quantité souhaitée<input id="crafting-target" type="number" min="1" step="1" inputmode="numeric" value="${Math.max(1,Math.floor(Number(state.craftTargets[item.id])||1))}"></label><div id="crafting-calculation" aria-live="polite"></div></section>
</article>`;
collapseDetailSections(host,['Calculateur de fabrication']);
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);
host.querySelector('#character-back').onclick=requestDetailBack;
host.querySelector('#crafting-detail-favorite').onclick=()=>{toggleFavorite('crafting_base_game',item);renderCraftingDetail(item);};
host.querySelector('#crafting-detail-discovered').onchange=e=>{toggleEntityCheck('crafting_base_game',item,e.target.checked);renderCraftingDetail(item);};
host.querySelector('#crafting-target').oninput=e=>{state.craftTargets[item.id]=Math.max(1,Math.floor(Number(e.target.value)||1));saveState();renderCraftingCalculator(item);};
renderCraftingCalculator(item);
}

function renderCatalogDetail(source,item){
if(source==='crafting_base_game')return renderCraftingDetail(item);
if(source==='creatures')return renderCreatureDetail(item);
if(source==='crops_base_game')return renderCropDetail(item);
if(source==='recipes')return renderRecipeDetail(item);
if(['biomes_base_game','royaumes_chateau_base_game','dream_castle','guide_jeu_base_game'].includes(source))return renderExplorationDetail(source,item);
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const meta=catalogMetadata[source]||{};
const favorite=isFavorite(source,item);
const subcategory=DETAIL_SUBCATEGORY_LABELS[source]||meta.category||'';
const category=item.type||item.fruitType||item.category||item.itemType||meta.category||'';
let where=[],information=[],extra='';
const currency=meta.currency||'';

if(source==='pantry_base_game'){
where=[['Lieu d’obtention',item.location],['Condition de déblocage',item.unlockCondition]];
information=[['Catégorie de jeu',item.itemType],['Prix d’achat',item.buyPrice,'Pièces étoiles'],['Prix de vente',item.sellPrice,'Pièces étoiles'],['Énergie récupérée',item.energy]];
}else if(source==='fruits_base_game'){
where=[['Méthode d’obtention',item.obtainingMethod],['Biomes / lieux de récolte',item.biomes]];
information=[['Temps de repousse',typeof item.regrowTimeMinutes==='number'?formatDuration(item.regrowTimeMinutes):item.regrowTimeMinutes],['Quantité récoltée par arbre ou buisson',item.harvestQuantity],['Prix de vente par unité',item.sellPricePerUnit,currency],['Énergie récupérée',item.energy]];
}else if(source==='flowers_base_game'){
where=[['Méthode d’obtention',item.obtainingMethod],['Biome',item.biome]];
information=[['Prix de vente',item.sellPrice,currency],['Nombre maximal naturel',item.maxSpawnCount],['Intervalle de réapparition',typeof item.respawnIntervalMinutes==='number'?formatDuration(item.respawnIntervalMinutes):item.respawnIntervalMinutes]];
}else if(source==='herbs_spices_base_game'){
where=[['Méthode d’obtention',item.obtainingMethod],['Biomes',item.biomes],['Royaumes',item.realms]];
information=[['Prix de vente',item.sellPrice,currency],['Énergie récupérée',item.energy],['Nombre maximal naturel',item.maxSpawnCount],['Intervalle de réapparition',typeof item.respawnIntervalMinutes==='number'?formatDuration(item.respawnIntervalMinutes):item.respawnIntervalMinutes]];
}else if(source==='fish_seafood_base_game'){
where=[['Biomes / lieux de pêche',item.biomes]];
information=[['Couleur des cercles de pêche',item.rippleColor],['Conditions particulières',item.conditions],['Prix de vente',item.sellPrice,currency],['Énergie récupérée',item.energy]];
}else if(source==='gems_minerals_base_game'){
where=[['Biomes d’extraction',item.biomes]];
information=[['Prix de vente',item.sellPrice,currency]];
const variantName=item.shinyVariant||sourceItems(source).find(entry=>entry.shinyVariant===item.name)?.name||'';
if(variantName){
const variant=sourceItems(source).find(entry=>entry.name===variantName);
const variantControl=variant
?`<button class="catalog-variant-link" type="button" data-detail-variant="${escapeHTML(variant.id)}">${escapeHTML(variantName)}</button>`
:escapeHTML(variantName);
const relationLabel=item.type==='Gemme brillante'?'Gemme normale':'Gemme brillante';
extra=`<section class="catalog-detail-section"><h4>Variante</h4><p class="crop-detail-note">${relationLabel} : ${variantControl}</p>${item.shinySellPrice!==null&&item.shinySellPrice!==undefined?`<dl class="crop-facts">${detailFact('Prix de vente de la gemme brillante',item.shinySellPrice,currency)}</dl>`:''}</section>`;
}

}else if(source==='materials_base_game'){
where=[['Biomes / lieux d’obtention',item.biomes],['Méthode d’obtention',item.obtainingMethod]];
information=[['Prix de vente',item.sellPrice,currency]];
}else if(source==='special_items_base_game'){
where=[['Biomes / lieux d’obtention',item.biomes],['Méthode d’obtention',item.obtainingMethod]];
information=[['Prix de vente',item.sellPrice,currency]];
}

const detailCategory=[subcategory,category&&category!==subcategory?category:''].filter(Boolean).join(' · ');
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="catalog-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
host.innerHTML=`<button class="character-back crop-detail-back" id="catalog-detail-back" type="button">← Retour au catalogue</button>
<article class="crop-detail catalog-detail">
${renderDetailHeader(item.name||'Élément sans nom',item.image,detailCategory,favoriteButton)}
<label class="detail-discovered"><input id="catalog-detail-discovered" type="checkbox" ${isEntityChecked(source,item)?'checked':''}><span>Découvert</span></label>
${detailSection('Où le trouver ?',where)}${detailSection('Informations',information)}${extra}
${item.availabilityNote?`<p class="crop-detail-note"><strong>Disponibilité :</strong> ${escapeHTML(item.availabilityNote)}</p>`:''}
${item.notes?`<p class="crop-detail-note"><strong>${source==='special_items_base_game'?'Utilité / notes':'Notes'} :</strong> ${escapeHTML(item.notes)}</p>`:''}
</article>`;
collapseDetailSections(host,['Variante']);
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);

host.querySelector('#catalog-detail-back').onclick=requestDetailBack;
host.querySelector('#catalog-detail-favorite').onclick=()=>{toggleFavorite(source,item);renderCatalogDetail(source,item);};
host.querySelector('#catalog-detail-discovered').onchange=event=>{toggleEntityCheck(source,item,event.target.checked);renderCatalogDetail(source,item);};
host.querySelectorAll('[data-detail-variant]').forEach(button=>{
button.onclick=()=>{
const variant=sourceItems(source).find(entry=>entry.id===button.dataset.detailVariant);
if(variant)openNestedCatalogDetail(source,variant,()=>renderCatalogDetail(source,item));
};
});
}

function renderRecipeDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const favorite=isFavorite('recipes',item),ingredients=Array.isArray(item.ingredients)?item.ingredients:[];
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="recipe-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
host.innerHTML=`<button class="character-back crop-detail-back" id="recipe-detail-back" type="button">← Retour aux recettes</button><article class="crop-detail catalog-detail recipe-detail">${renderDetailHeader(item.name||'Recette sans nom',item.image||null,item.category||'Recette',favoriteButton)}<label class="detail-discovered"><input id="recipe-detail-discovered" type="checkbox" ${isEntityChecked('recipes',item)?'checked':''}><span>Recette connue</span></label><dl class="crop-facts">${detailFact('Étoiles',item.stars===null||item.stars===undefined?'À compléter':`${item.stars} / 5`)}${detailFact('Prix de vente',item.price===null||item.price===undefined?'À compléter':item.price,'Pièces étoiles')}${detailFact('Énergie restaurée',item.energy===null||item.energy===undefined?'À compléter':item.energy)}</dl><section class="catalog-detail-section"><h4>Ingrédients</h4>${ingredients.length?`<ul class="exploration-detail-list">${ingredients.map(value=>`<li>${escapeHTML(Number(value.quantity)||1)} × ${escapeHTML(value.name||'Ingrédient à compléter')}</li>`).join('')}</ul>`:'<p class="muted">Ingrédients à compléter.</p>'}${item.dataStatus?`<p class="crop-detail-note">${escapeHTML(item.dataStatus)}</p>`:''}</section></article>`;
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);
host.querySelector('#recipe-detail-back').onclick=requestDetailBack;
host.querySelector('#recipe-detail-favorite').onclick=()=>{toggleFavorite('recipes',item);renderRecipeDetail(item);};
host.querySelector('#recipe-detail-discovered').onchange=event=>{toggleEntityCheck('recipes',item,event.target.checked);renderRecipeDetail(item);};
}

function explorationListSection(title,values){
const entries=(values||[]).filter(value=>value!==null&&value!==undefined&&value!=='');
return entries.length?`<section class="catalog-detail-section"><h4>${escapeHTML(title)}</h4><ul class="exploration-detail-list">${entries.map(value=>`<li>${escapeHTML(value)}</li>`).join('')}</ul></section>`:'';
}

function normalizeResourceReference(value){
return String(value||'').replace(/\s*\([^)]*\)\s*/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]/g,'');
}

function findBiomeResource(name,preferredSource){
const expected=normalizeResourceReference(name);
const sources=preferredSource
?[preferredSource,...EXPLORATION_RESOURCE_SOURCES.filter(source=>source!==preferredSource)]
:EXPLORATION_RESOURCE_SOURCES;
for(const source of sources){
const item=sourceItems(source).find(entry=>normalizeResourceReference(entry.name)===expected);
if(item)return {source,item};
}
return null;
}

function renderBiomeResourceGroup(title,values,preferredSource){
if(!Array.isArray(values)||!values.length)return '';
return `<div class="exploration-resource-group"><h5>${escapeHTML(title)}</h5><ul class="exploration-detail-list">${values.map(name=>{
const match=findBiomeResource(name,preferredSource);
return `<li>${match?`<button type="button" class="catalog-variant-link" data-exploration-resource-source="${escapeHTML(match.source)}" data-exploration-resource-id="${escapeHTML(match.item.id)}">${escapeHTML(name)}</button>`:escapeHTML(name)}</li>`;
}).join('')}</ul></div>`;
}

function renderBiomeResources(item){
const foraging=item.foraging||{},mining=item.mining||{};
const groups=[
renderBiomeResourceGroup('Herbes et épices',foraging.herbs,'herbs_spices_base_game'),
renderBiomeResourceGroup('Fruits',foraging.fruits,'fruits_base_game'),
renderBiomeResourceGroup('Fleurs',foraging.flowers,'flowers_base_game'),
renderBiomeResourceGroup('Gemmes et minéraux',mining.gems,'gems_minerals_base_game'),
renderBiomeResourceGroup('Autres ressources minières',mining.other,'materials_base_game'),
renderBiomeResourceGroup('Bois',item.wood,'materials_base_game'),
renderBiomeResourceGroup('Poissons et fruits de mer',item.fishing,'fish_seafood_base_game'),
renderBiomeResourceGroup('Matériaux principaux',item.keyMaterials,'materials_base_game')
].filter(Boolean).join('');
if(!groups)return '';
return `<section class="catalog-detail-section"><h4>Ressources principales</h4><p class="muted">Listes indicatives, non exhaustives.</p><div class="exploration-resource-groups">${groups}</div></section>`;
}

function bindExplorationDetail(host,source,item){
const secondarySections={
biomes_base_game:['Biomes voisins','Créatures présentes','Ressources principales','Lieux et points d’intérêt','Particularités'],
royaumes_chateau_base_game:['Quêtes principales','Particularité','Coût selon l’ordre d’ouverture','Barème selon l’ordre d’ouverture'],
dream_castle:['Royaumes accessibles']
};
collapseDetailSections(host,secondarySections[source]||[],source==='guide_jeu_base_game');
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);
host.querySelector('#exploration-detail-back').onclick=requestDetailBack;
host.querySelector('#exploration-detail-favorite').onclick=()=>{toggleFavorite(source,item);renderExplorationDetail(source,item);};
const discovered=host.querySelector('#exploration-detail-discovered');
if(discovered)discovered.onchange=event=>{toggleEntityCheck(source,item,event.target.checked);renderExplorationDetail(source,item);};
host.querySelectorAll('[data-exploration-resource-source]').forEach(button=>{
button.onclick=()=>{
const targetSource=button.dataset.explorationResourceSource;
const target=sourceItems(targetSource).find(entry=>entry.id===button.dataset.explorationResourceId);
if(!target)return;
openNestedCatalogDetail(targetSource,target,()=>renderExplorationDetail(source,item));
};
});
host.querySelectorAll('[data-exploration-biome-id]').forEach(button=>{
button.onclick=()=>{
const target=sourceItems('biomes_base_game').find(entry=>entry.id===button.dataset.explorationBiomeId);
if(!target)return;
openNestedCatalogDetail('biomes_base_game',target,()=>renderExplorationDetail(source,item));
};
});
host.querySelectorAll('[data-exploration-realm-id]').forEach(button=>{
button.onclick=()=>{
const target=sourceItems('royaumes_chateau_base_game').find(entry=>entry.id===button.dataset.explorationRealmId);
if(!target)return;
openNestedCatalogDetail('royaumes_chateau_base_game',target,()=>renderExplorationDetail(source,item));
};
});
}

function renderBiomeDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const favorite=isFavorite('biomes_base_game',item);
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="exploration-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
const neighbors=(item.connections||[]).filter(Boolean).map(name=>{
const target=sourceItems('biomes_base_game').find(entry=>normalizeResourceReference(entry.name)===normalizeResourceReference(name));
return `<li>${target?`<button type="button" class="catalog-variant-link" data-exploration-biome-id="${escapeHTML(target.id)}">${escapeHTML(name)}</button>`:escapeHTML(name)}</li>`;
}).join('');
host.innerHTML=`<button class="character-back crop-detail-back" id="exploration-detail-back" type="button">← Retour aux biomes</button>
<article class="crop-detail exploration-detail">
${renderDetailHeader(item.name,item.image,'Biomes',favoriteButton)}
<label class="detail-discovered"><input id="exploration-detail-discovered" type="checkbox" ${isEntityChecked('biomes_base_game',item)?'checked':''}><span>Biome débloqué</span></label>
<p class="exploration-detail-summary">${escapeHTML(item.description||'')}</p>
<section class="catalog-detail-section"><h4>Déblocage</h4><dl class="crop-facts">${detailFact('Coût actuel',item.unlockCostDreamlight,'Dreamlight')}${detailFact('Condition',item.unlockCondition)}</dl></section>
${neighbors?`<section class="catalog-detail-section"><h4>Biomes voisins</h4><ul class="exploration-detail-list">${neighbors}</ul></section>`:''}
${explorationListSection('Créatures présentes',item.critters)}
${renderBiomeResources(item)}
${explorationListSection('Lieux et points d’intérêt',item.pointsOfInterest)}
${explorationListSection('Particularités',item.notes)}
</article>`;
bindExplorationDetail(host,'biomes_base_game',item);
}

function renderDoorCostTable(costs){
if(!Array.isArray(costs)||!costs.length)return '';
return `<section class="catalog-detail-section"><h4>Barème selon l’ordre d’ouverture</h4><dl class="crop-facts">${costs.map(entry=>detailFact(`Porte ${entry.doorOrder}`,entry.dreamlight,'Dreamlight')).join('')}</dl></section>`;
}

function renderRealmDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const meta=catalogMetadata.royaumes_chateau_base_game||{},favorite=isFavorite('royaumes_chateau_base_game',item);
const costRule=item.unlockCost?.firstThreeRule||meta.costNote;
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="exploration-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
host.innerHTML=`<button class="character-back crop-detail-back" id="exploration-detail-back" type="button">← Retour aux royaumes</button>
<article class="crop-detail exploration-detail">
${renderDetailHeader(item.name,item.image,'Château des rêves & royaumes',favoriteButton)}
<label class="detail-discovered"><input id="exploration-detail-discovered" type="checkbox" ${isEntityChecked('royaumes_chateau_base_game',item)?'checked':''}><span>Royaume débloqué</span></label>
<p class="exploration-detail-summary">${escapeHTML(item.description||'')}</p>
${detailSection('Personnages associés',[['Personnages',item.characters]])}
${explorationListSection('Quêtes principales',item.mainQuests)}
${item.notableFeature?`<section class="catalog-detail-section"><h4>Particularité</h4><p class="exploration-detail-summary">${escapeHTML(item.notableFeature)}</p></section>`:''}
<section class="catalog-detail-section"><h4>Coût selon l’ordre d’ouverture</h4>${costRule?`<p class="exploration-detail-summary">${escapeHTML(costRule)}</p>`:''}</section>
${renderDoorCostTable(meta.realmDoorCosts)}
</article>`;
bindExplorationDetail(host,'royaumes_chateau_base_game',item);
}

function renderDreamCastleDetail(item){
const host=document.getElementById('catalog-items');
if(!host||!item)return;
const meta=catalogMetadata.royaumes_chateau_base_game||{},favorite=isFavorite('dream_castle',item);
const realms=sourceItems('royaumes_chateau_base_game');
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="exploration-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
host.innerHTML=`<button class="character-back crop-detail-back" id="exploration-detail-back" type="button">← Retour au Château des rêves & royaumes</button>
<article class="crop-detail exploration-detail">
${renderDetailHeader(item.name,item.image,'Château des rêves',favoriteButton)}
<p class="exploration-detail-summary">${escapeHTML(item.description||'')}</p>
${detailSection('Informations',[['Emplacement','Esplanade'],['Coût de déblocage',item.unlockCostDreamlight,'Dreamlight'],['Quête associée',item.unlockQuest]])}
<section class="catalog-detail-section"><h4>Royaumes accessibles</h4><ul class="exploration-detail-list">${realms.map(realm=>`<li><button type="button" class="catalog-variant-link" data-exploration-realm-id="${escapeHTML(realm.id)}">${escapeHTML(realm.name)}</button></li>`).join('')}</ul></section>
</article>`;
bindExplorationDetail(host,'dream_castle',item);
}

function renderGuideDetail(section){
const host=document.getElementById('catalog-items');
if(!host||!section)return;
const meta=catalogMetadata.guide_jeu_base_game||{},favorite=isFavorite('guide_jeu_base_game',section);
const entries=(section.entries||[]).map(entry=>`<section class="catalog-detail-section"><h4>${escapeHTML(entry.title||'')}</h4>${Array.isArray(entry.details)&&entry.details.length?`<ul class="exploration-detail-list">${entry.details.map(detail=>`<li>${escapeHTML(detail)}</li>`).join('')}</ul>`:''}</section>`).join('');
const favoriteButton=`<button class="favorite-toggle ${favorite?'is-favorite':''}" id="exploration-detail-favorite" type="button" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>`;
host.innerHTML=`<button class="character-back crop-detail-back" id="exploration-detail-back" type="button">← Retour au guide</button>
<article class="crop-detail exploration-detail">
${renderDetailHeader(section.name||'',meta.image,'Guide des règles générales',favoriteButton)}
<p class="exploration-detail-summary">${escapeHTML(section.summary||'')}</p>${entries}</article>`;
bindExplorationDetail(host,'guide_jeu_base_game',section);
}

function renderExplorationDetail(source,item){
if(source==='biomes_base_game')return renderBiomeDetail(item);
if(source==='royaumes_chateau_base_game')return renderRealmDetail(item);
if(source==='dream_castle')return renderDreamCastleDetail(item);
if(source==='guide_jeu_base_game')return renderGuideDetail(item);
}

function wireCropCards(host,items){
host.querySelectorAll('[data-crop-open]').forEach(button=>{
button.onclick=()=>{
const item=items.find(entry=>entry.id===button.dataset.cropOpen);
if(!item)return;
setCatalogListReturn(items.map(entry=>({source:'crops_base_game',item:entry})),{source:'crops_base_game',item});
renderCropDetail(item);
};
});
host.querySelectorAll('[data-crop-favorite]').forEach(button=>{
button.onclick=()=>{
const item=items.find(entry=>entry.id===button.dataset.cropFavorite);
if(!item)return;
toggleFavorite('crops_base_game',item);
renderDataCatalog();
};
});
host.querySelectorAll('[data-crop-check]').forEach(input=>{
input.onchange=()=>{
const item=items.find(entry=>entry.id===input.dataset.cropCheck);
if(!item)return;
toggleEntityCheck('crops_base_game',item,input.checked);
renderDataCatalog();
};
});
}

const SUBCATEGORY_MATCHERS={
cultures:item=>['Culture','Céréale','Céréale / huile','Légume','Légume / huile','Légume événementiel','Épice','Sucrerie'].includes(item.category),
fruits:item=>['Fruit','Arbre fruitier','Buisson fruitier'].includes(item.category),
fleurs:item=>item.category==='Fleurs',
herbes_epices:item=>item.category==='Épice',
poissons:item=>item.category==='Poissons et prises',
gemmes:item=>item.category==='Gemmes et minéraux',
materiaux:item=>item.category==='Matériaux et objets à récolter',
objets_speciaux:item=>false,
materiaux_rafines:item=>item.category==='Matériaux',
objets_fonctionnels:item=>item.category==='Objets fonctionnels',
enchantements:item=>item.category==='Potions et enchantements',
meubles:item=>item.category==='Meubles et décorations',
clotures_paves:item=>item.category==='Chemins et clôtures',
autres_creations:item=>false
};

const CRAFTING_FILTER_CATEGORIES={materiaux_rafines:'materiaux_raffines',objets_fonctionnels:'objets_fonctionnels',enchantements:'potions_enchantements',potions_enchantements:'potions_enchantements',meubles:'meubles_decorations',meubles_decorations:'meubles_decorations',clotures_paves:'clotures_paves',autres_creations:'autres_creations'};

function catalogFilterValue(source,item){
if(source==='crafting_base_game')return '';
if(source==='creatures')return item.family||'';
if(source==='guide_jeu_base_game')return item.name||item.title||'';
if(source==='biomes_base_game'||source==='royaumes_chateau_base_game')return '';
if(source==='pantry_base_game')return item.id==='cocoa-bean'?'Fruit':['chrysanthemum-tea-leaves','jasmine-tea-leaves','oolong-tea-leaves'].includes(item.id)?'Herbe':'Autre ingrédient';
if(source==='fruits_base_game')return item.fruitType||'';
if(source==='flowers_base_game')return item.biome||'';
if(source==='herbs_spices_base_game')return item.category||'';
if(['fish_seafood_base_game','gems_minerals_base_game','materials_base_game'].includes(source))return item.type||'';
if(source==='special_items_base_game')return catalogMetadata[source]?.category||'';
return item.category||'';
}

function catalogFilterLabel(source){
if(source==='creatures')return 'Famille';
if(source==='guide_jeu_base_game')return 'Section';
if(source==='flowers_base_game')return 'Biome';
if(source==='herbs_spices_base_game')return 'Catégorie';
return 'Type';
}

function matchesCatalogSubcategory(source,filter,item,matcher){
if(source==='crafting_base_game')return !filter||item.craftCategoryId===CRAFTING_FILTER_CATEGORIES[filter];
if(['biomes_base_game','royaumes_chateau_base_game','guide_jeu_base_game'].includes(source))return true;
if(source==='fruits_base_game'&&filter==='fruits')return true;
if(source==='pantry_base_game'&&filter==='recoltes_alimentaires')return true;
if(source==='flowers_base_game'&&filter==='fleurs')return true;
if(source==='herbs_spices_base_game'&&filter==='herbes_epices')return true;
if(source==='fish_seafood_base_game'&&filter==='poissons')return true;
if(source==='gems_minerals_base_game'&&filter==='gemmes')return true;
if(source==='materials_base_game'&&filter==='materiaux')return true;
if(source==='special_items_base_game'&&filter==='objets_speciaux')return true;
return matcher?matcher(item):true;
}

function catalogSearchText(source,item){
if(DETAIL_CATALOG_SOURCES.has(source)||source==='guide_jeu_base_game')return flattenSearchValues(item).filter(Boolean).join(' ').toLocaleLowerCase('fr');
const cropFields=source==='crops_base_game'
?[item.seedSource,item.nativeBiome,item.seedPrice,item.growTimeMinutes,item.waterings,item.baseYield,item.sellPricePerUnit,item.energy]
:[];
return [item.name,item.category,item.description,item.location,item.method,...cropFields]
.filter(Boolean).join(' ').toLocaleLowerCase('fr');
}

function matchesCreatureSchedule(item,day,time){
const schedules=item.horaires||{};
const entries=day==='all'?Object.entries(schedules):[[day,schedules[day]]];
if(!time)return entries.some(([,hours])=>!!hours);
const minute=value=>{const [hour,minutes]=value.split(':').map(Number);return hour*60+minutes;};
const target=minute(time);
return entries.some(([,hours])=>{
if(hours==='Toute la journée')return true;
const match=String(hours||'').match(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/);
return !!match&&target>=minute(match[1])&&target<minute(match[2]);
});
}

function renderCreatureCardsGrouped(items,emptyMessage){
if(!items.length)return `<p class="muted catalog-empty">${escapeHTML(emptyMessage)}</p>`;
const families=catalogMetadata.creatures?.families||[];
return families.map(family=>{
const members=items.filter(item=>item.familyId===family.id);
return members.length?`<section class="creature-family"><h3>${escapeHTML(family.name)} <small>${escapeHTML(family.biome||'')}</small></h3>${renderEntityCards(members,'creatures')}</section>`:'';
}).join('');
}

function flattenSearchValues(value){
if(value===null||value===undefined)return [];
if(Array.isArray(value))return value.flatMap(flattenSearchValues);
if(typeof value==='object')return Object.values(value).flatMap(flattenSearchValues);
return [String(value)];
}

function renderRealmCatalogCards(visibleRealms){
const castle=sourceItems('dream_castle')[0];
const records=[...(castle?[{source:'dream_castle',item:castle}]:[]),...visibleRealms.map(item=>({source:'royaumes_chateau_base_game',item}))];
return renderEntityCards(records,null)+(!visibleRealms.length?'<p class="muted catalog-empty">Aucun royaume ne correspond à cette recherche ou à ce filtre.</p>':'');
}

function renderCraftStockPanel(){
return `<details class="crafting-stock-panel"><summary>Stocks disponibles dans Mes coffres</summary><p class="muted">Lecture seule : modifie les quantités depuis Mes coffres. Les objets suivis par présence restent signalés sans être comptés comme une quantité connue.</p><ul class="crafting-stock-grid">${craftingStockRows().map(row=>{const tracked=row.reference&&isChestCatalogItem(row.reference.source,row.reference.id),stock=tracked?stockDisplay(row.reference.id,row.reference.source):null;return `<li>${escapeHTML(row.name)} <strong>${stock===null?'Non suivi':escapeHTML(stock)}</strong></li>`;}).join('')}</ul></details>`;
}

const CHEST_FAMILIES=[['tous','Tous'],['ressources_cultures','Récoltes alimentaires'],['poissons','Poissons'],['fleurs','Fleurs'],['gemmes','Gemmes'],['bois_minerais_materiaux','Bois, minerais & matériaux'],['recettes','Recettes'],['autres_objets','Autres objets'],['favoris','Favoris']];
const CHEST_ICONS=['📦','🧺','🪵','🌱','🍎','🌸','🐟','💎','🍲','✨'];

function chestReferenceKey(source,id){return `${source}:${id}`;}

function createChestRecord(name,location='',notes='',icon='📦',managementMode='quantity'){
const cleanName=String(name||'').trim();if(!cleanName)return null;
const now=new Date().toISOString(),chest={id:`chest-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:cleanName,icon:CHEST_ICONS.includes(icon)?icon:'📦',managementMode:['presence','quantity','both'].includes(managementMode)?managementMode:'quantity',location:String(location||'').trim(),notes:String(notes||'').trim(),createdAt:now,updatedAt:now,items:[]};
state.chests.push(chest);saveState();return chest;
}

function updateChestDetails(chest,name,location='',notes='',icon=chest.icon,managementMode=chest.managementMode){
const cleanName=String(name||'').trim();if(!cleanName)return false;
chest.name=cleanName;chest.icon=CHEST_ICONS.includes(icon)?icon:'📦';chest.managementMode=['presence','quantity','both'].includes(managementMode)?managementMode:'quantity';chest.location=String(location||'').trim();chest.notes=String(notes||'').trim();chest.updatedAt=new Date().toISOString();saveState();return true;
}

function setChestItemQuantity(chest,source,itemId,quantity){
const entry=(chest.items||[]).find(value=>value.catalogSource===source&&value.catalogItemId===itemId);if(!entry)return false;
entry.quantity=Math.max(0,Math.floor(Number(quantity)||0));entry.updatedAt=chest.updatedAt=new Date().toISOString();saveState();return true;
}

function addChestCatalogItem(chest,source,item,quantity){
const amount=Math.floor(Number(quantity));if(!item||!Number.isFinite(amount)||amount<1)return false;
const existing=chest.items.find(value=>value.catalogSource===source&&value.catalogItemId===item.id),now=new Date().toISOString();
const trackingMode=chest.managementMode==='presence'?'presence':'quantity';
if(existing){existing.quantity=trackingMode==='presence'?1:(Number(existing.quantity)||0)+amount;existing.trackingMode=trackingMode;existing.updatedAt=now;}else chest.items.push({catalogItemId:item.id,catalogSource:source,quantity:trackingMode==='presence'?1:amount,trackingMode,updatedAt:now});
chest.updatedAt=now;saveState();return true;
}

function saveChestCatalogSelection(chest,records){
const now=new Date().toISOString();
for(const record of records){
const {source,item}=record,key=chestReferenceKey(source,item.id),mode=chest.managementMode==='presence'?'presence':chest.managementMode==='both'?(chestView.catalogTrackingModes[key]||'quantity'):'quantity';
const amount=mode==='presence'?1:Math.floor(Number(chestView.catalogQuantities[key])||1);
let existing=chest.items.find(entry=>entry.catalogSource===source&&entry.catalogItemId===item.id);
if(existing){existing.trackingMode=mode;existing.quantity=amount;existing.updatedAt=now;}
else chest.items.push({catalogItemId:item.id,catalogSource:source,quantity:amount,trackingMode:mode,updatedAt:now});
}
if(records.length){chest.updatedAt=now;saveState();}
chestView.selectedCatalogItems=[];chestView.catalogQuantities={};chestView.catalogTrackingModes={};
}

function removeChestCatalogItem(chest,source,itemId){
const before=chest.items.length;chest.items=chest.items.filter(value=>value.catalogSource!==source||value.catalogItemId!==itemId);if(chest.items.length===before)return false;chest.updatedAt=new Date().toISOString();saveState();return true;
}

function transferChestCatalogItem(sourceChest,targetChest,source,itemId,quantity){
const entry=sourceChest.items.find(value=>value.catalogSource===source&&value.catalogItemId===itemId),amount=entry?.trackingMode==='presence'?1:Math.floor(Number(quantity));if(!entry||!targetChest||amount<1||amount>Number(entry.quantity))return false;
const existing=targetChest.items.find(value=>value.catalogSource===source&&value.catalogItemId===itemId),now=new Date().toISOString();
const targetTracking=targetChest.managementMode==='presence'?'presence':targetChest.managementMode==='both'?(entry.trackingMode||'quantity'):'quantity';
if(entry.trackingMode==='presence'&&targetTracking==='quantity')return false;
if(targetTracking==='presence'){
if(existing){existing.trackingMode='presence';existing.quantity=1;existing.updatedAt=now;}else targetChest.items.push({catalogItemId:itemId,catalogSource:source,quantity:1,trackingMode:'presence',updatedAt:now});
}else if(existing){existing.quantity=(existing.trackingMode==='presence'?0:Number(existing.quantity)||0)+amount;existing.trackingMode='quantity';existing.updatedAt=now;}else targetChest.items.push({catalogItemId:itemId,catalogSource:source,quantity:amount,trackingMode:'quantity',updatedAt:now});
if(entry.trackingMode==='presence'){sourceChest.items=sourceChest.items.filter(value=>value!==entry);sourceChest.updatedAt=targetChest.updatedAt=now;saveState();return true;}
entry.quantity-=amount;if(entry.quantity===0)sourceChest.items=sourceChest.items.filter(value=>value!==entry);
sourceChest.updatedAt=targetChest.updatedAt=now;saveState();return true;
}

function resolveChestCatalogItem(source,id){
return sourceItems(source).find(item=>item.id===id)||null;
}

function resolveStoredChestItem(stored){
if(stored.catalogSource==='custom')return stored.customItem||{id:stored.catalogItemId,name:'Objet personnalisé',image:null};
return resolveChestCatalogItem(stored.catalogSource,stored.catalogItemId);
}

function addCustomChestItem(chest,name,family,quantity){
const cleanName=String(name||'').trim(),amount=Math.floor(Number(quantity));if(!cleanName||!Number.isFinite(amount)||amount<1)return false;
const id=`custom-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,now=new Date().toISOString();
 const trackingMode=chest.managementMode==='presence'?'presence':'quantity';chest.items.push({catalogItemId:id,catalogSource:'custom',customItem:{id,name:cleanName,image:null,family:CHEST_FAMILIES.some(([value])=>value===family&&value!=='tous'&&value!=='favoris')?family:'autres_objets'},quantity:trackingMode==='presence'?1:amount,trackingMode,updatedAt:now});chest.updatedAt=now;saveState();return true;
}

function chestFamilyFor(source,item){
 if(['crops_base_game','fruits_base_game','herbs_spices_base_game','pantry_base_game'].includes(source))return 'ressources_cultures';
if(source==='fish_seafood_base_game')return 'poissons';
if(source==='flowers_base_game')return 'fleurs';
if(source==='gems_minerals_base_game')return 'gemmes';
if(source==='materials_base_game')return 'bois_minerais_materiaux';
if(source==='special_items_base_game')return 'autres_objets';
if(source==='recipes')return 'recettes';
if(source==='crafting_base_game')return item.craftCategoryId==='materiaux_raffines'?'bois_minerais_materiaux':'autres_objets';
return 'autres_objets';
}

function chestCatalogEntries(){
const entries=[],seenCatalogIds=new Set();
for(const source of CHEST_CATALOG_SOURCES){
for(const item of sourceItems(source)){
if(source==='crafting_base_game'&&item.id==='dreamlight')continue;
if(seenCatalogIds.has(item.id))continue;
if(source==='crafting_base_game'&&CHEST_CATALOG_SOURCES.filter(id=>id!=='crafting_base_game').some(id=>sourceItems(id).some(resource=>normalizeCraftingName(resource.name)===normalizeCraftingName(item.name))))continue;
seenCatalogIds.add(item.id);
entries.push({source,item,family:chestFamilyFor(source,item)});
}
}
return entries;
}

function chestItemRecords(query='',family='tous',favoritesOnly=false){
const normalizedQuery=query.trim().toLocaleLowerCase('fr'),records=new Map();
for(const chest of state.chests){
for(const stored of chest.items||[]){
const item=resolveStoredChestItem(stored);
if(!item)continue;
const itemFamily=stored.catalogSource==='custom'?(item.family||'autres_objets'):chestFamilyFor(stored.catalogSource,item),favorite=stored.catalogSource!=='custom'&&isFavorite(stored.catalogSource,item);
if(family!=='tous'&&family!=='favoris'&&itemFamily!==family)continue;
if((family==='favoris'||favoritesOnly)&&!favorite)continue;
if(normalizedQuery&&!`${item.name||''} ${itemFamily} ${chest.name||''} ${chest.location||''}`.toLocaleLowerCase('fr').includes(normalizedQuery))continue;
const key=chestReferenceKey(stored.catalogSource,stored.catalogItemId);
 if(!records.has(key))records.set(key,{source:stored.catalogSource,item,family:itemFamily,locations:[],total:0,trackedCount:0});
 const quantity=stored.trackingMode==='presence'?null:Math.max(0,Number(stored.quantity)||0);const record=records.get(key);record.locations.push({chest,quantity});if(quantity!==null){record.total+=quantity;record.trackedCount++;}
}
}
return [...records.values()].sort((a,b)=>(a.item.name||'').localeCompare(b.item.name||'','fr'));
}

function renderChestSearchResults(records,emptyText){
if(!records.length)return `<p class="muted chest-empty">${escapeHTML(emptyText)}</p>`;
 return `<div class="chest-results-list">${records.map(record=>`<article class="chest-search-result"><div>${record.item.image?`<img src="${escapeHTML(record.item.image)}" alt="">`:'<span class="chest-item-placeholder" aria-hidden="true">✦</span>'}</div><section><strong>${escapeHTML(record.item.name||'Objet sans nom')}</strong><small>${escapeHTML(CHEST_FAMILIES.find(([id])=>id===record.family)?.[1]||'Autres objets')}</small><ul>${record.locations.map(location=>`<li><button type="button" data-chest-open="${escapeHTML(location.chest.id)}">${escapeHTML(location.chest.name)}${location.chest.location?' · '+escapeHTML(location.chest.location):''}</button><strong>${location.quantity===null?'Présent':location.quantity}</strong></li>`).join('')}</ul></section><strong class="chest-total">${record.trackedCount?'Stock quantifié : '+record.total:'Stock quantifié non renseigné'}</strong></article>`).join('')}</div>`;
}

function renderGlobalChestSearch(query){
const host=document.getElementById('global-chest-search-results');
if(!host)return;
const value=(query||'').trim();
if(!value){host.innerHTML='';host.classList.add('hidden');return;}
const records=chestItemRecords(value);
host.innerHTML=`<section class="global-chest-results"><h3>Dans tes coffres</h3>${renderChestSearchResults(records,'Aucun objet correspondant dans tes coffres.')}</section>`;
host.classList.remove('hidden');
host.querySelectorAll('[data-chest-open]').forEach(button=>button.onclick=()=>{window.location.href=`pages/coffres.html?search=${encodeURIComponent(value)}&chest=${encodeURIComponent(button.dataset.chestOpen)}`;});
}

function chestCardHtml(chest){
const items=(chest.items||[]).map(stored=>({stored,item:resolveStoredChestItem(stored)}));
const preview=items.slice(0,3).map(({stored,item})=>`${escapeHTML(item?.name||'Objet indisponible')}${stored.trackingMode==='presence'?' · présent':` × ${Math.max(0,Number(stored.quantity)||0)}`}`).join(' · ');
return `<button class="chest-card" type="button" data-chest-open="${escapeHTML(chest.id)}"><span class="chest-card-icon" aria-hidden="true">${escapeHTML(chest.icon||'📦')}</span><span class="chest-card-content"><strong>${escapeHTML(chest.name)}</strong>${chest.location?`<small>${escapeHTML(chest.location)}</small>`:''}<small>${items.length} objet(s) référencé(s) · ${chest.managementMode==='presence'?'présence':chest.managementMode==='both'?'présence / quantités':'quantités'}</small>${preview?`<span class="chest-card-preview">${preview}${items.length>3?'…':''}</span>`:'<span class="chest-card-preview">Coffre vide</span>'}</span><span aria-hidden="true">›</span></button>`;
}

function renderChestCreateForm(){
return `<form class="chest-edit-form" id="chest-create-form"><label>Nom du coffre<input name="name" maxlength="60" required placeholder="Ex. : Réserve principale"></label><label>Icône<select name="icon">${CHEST_ICONS.map(icon=>`<option value="${icon}">${icon}</option>`).join('')}</select></label><label>Mode de gestion<select name="managementMode"><option value="quantity">Gestion des quantités</option><option value="presence">Présence uniquement</option><option value="both">Présence ou quantité par objet</option></select></label><label>Emplacement (facultatif)<input name="location" maxlength="100" placeholder="Ex. : Prairie tranquille"></label><label>Notes (facultatif)<textarea name="notes" rows="2"></textarea></label><div><button class="small-button" type="submit">Créer le coffre</button><button class="text-button" type="button" id="chest-create-cancel">Annuler</button></div></form>`;
}

function renderChests(){
const host=document.getElementById('chests-content');
if(!host)return;
const chest=chestView.currentId&&state.chests.find(entry=>entry.id===chestView.currentId);
if(chest)renderChestDetail(chest);else{chestView.currentId=null;renderChestsHome();}
}

function renderChestsHome(){
const host=document.getElementById('chests-content');
if(!host)return;
if(!chestView.searchInitialized){const params=new URLSearchParams(window.location.search);chestView.search=params.get('search')||'';chestView.family=state.chestPreferences.defaultFilter||'tous';chestView.currentId=params.get('chest')||null;chestView.searchInitialized=true;const selected=chestView.currentId&&state.chests.some(entry=>entry.id===chestView.currentId);if(!selected)chestView.currentId=null;}
const query=chestView.search;
const searchRecords=query||chestView.family!=='tous'?chestItemRecords(query,chestView.family,chestView.family==='favoris'):[];
host.innerHTML=`<div class="chest-actions"><button class="small-button" id="chest-add-toggle" type="button">＋ Ajouter un coffre</button></div>${chestView.createOpen?renderChestCreateForm():''}<section class="chest-search-panel"><h3>Rechercher dans tous les coffres</h3><div class="character-toolbar"><label class="character-search">⌕<input type="search" id="chest-search" placeholder="Nom d’un objet, d’un coffre ou d’un emplacement…" value="${escapeHTML(query)}"></label></div><div class="character-filters"><label>Famille<select id="chest-family-filter">${CHEST_FAMILIES.map(([id,label])=>`<option value="${id}">${escapeHTML(label)}</option>`).join('')}</select></label></div><div id="chest-search-results" aria-live="polite">${query||chestView.family!=='tous'?renderChestSearchResults(searchRecords,'Aucun objet ne correspond à la recherche ou au filtre.'):''}</div></section><section class="chest-list-section"><h3>Mes coffres <span>${state.chests.length}</span></h3>${state.chests.length?`<div class="chest-card-list">${state.chests.map(chestCardHtml).join('')}</div>`:'<p class="muted">Aucun coffre pour le moment. Crée ton premier coffre pour organiser tes réserves.</p>'}</section>`;
const search=host.querySelector('#chest-search');search.oninput=()=>{chestView.search=search.value;renderChestsHome();const next=host.querySelector('#chest-search');next.focus();next.setSelectionRange(search.selectionStart,search.selectionStart);};
const family=host.querySelector('#chest-family-filter');family.value=chestView.family;family.onchange=()=>{chestView.family=family.value;state.chestPreferences.defaultFilter=family.value;saveState();renderChestsHome();};
host.querySelector('#chest-add-toggle').onclick=()=>{chestView.createOpen=!chestView.createOpen;renderChestsHome();};
host.querySelectorAll('[data-chest-open]').forEach(button=>button.onclick=()=>{chestListScrollY=getPageScrollY();pushDetailHistoryEntry();chestView.selectedCatalogItems=[];chestView.currentId=button.dataset.chestOpen;renderChests();});
const createForm=host.querySelector('#chest-create-form');
if(createForm){createForm.onsubmit=event=>{event.preventDefault();const data=new FormData(createForm),chest=createChestRecord(data.get('name'),data.get('location'),data.get('notes'),data.get('icon'),data.get('managementMode'));if(!chest)return;chestListScrollY=getPageScrollY();pushDetailHistoryEntry();chestView.currentId=chest.id;chestView.createOpen=false;renderChests();};host.querySelector('#chest-create-cancel').onclick=()=>{chestView.createOpen=false;renderChestsHome();};}
}

function renderChestDetail(chest){
const host=document.getElementById('chests-content');
if(!host)return;
const contents=(chest.items||[]).map(stored=>({stored,item:resolveStoredChestItem(stored)}));
 host.innerHTML=`<button class="character-back" id="character-back" type="button">← Retour à mes coffres</button><section class="chest-detail"><header class="chest-detail-header"><div><p class="eyebrow">MON COFFRE</p><h3><span aria-hidden="true">${escapeHTML(chest.icon||'📦')}</span> ${escapeHTML(chest.name)}</h3></div><button class="small-button" id="chest-delete" type="button">Supprimer</button></header><form class="chest-edit-form" id="chest-edit-form"><label>Nom<input name="name" maxlength="60" required value="${escapeHTML(chest.name)}"></label><label>Icône<select name="icon">${CHEST_ICONS.map(icon=>`<option value="${icon}" ${icon===(chest.icon||'📦')?'selected':''}>${icon}</option>`).join('')}</select></label><label>Mode de gestion<select name="managementMode"><option value="quantity" ${chest.managementMode==='quantity'?'selected':''}>Gestion des quantités</option><option value="presence" ${chest.managementMode==='presence'?'selected':''}>Présence uniquement</option><option value="both" ${chest.managementMode==='both'?'selected':''}>Présence ou quantité par objet</option></select></label><label>Emplacement<input name="location" maxlength="100" value="${escapeHTML(chest.location||'')}"></label><label>Notes<textarea name="notes" rows="2">${escapeHTML(chest.notes||'')}</textarea></label><button class="small-button" type="submit">Enregistrer les détails</button></form><div class="chest-actions"><button class="small-button" type="button" id="chest-add-item">＋ Ajouter un objet</button></div>${chestView.catalogOpen?renderChestCatalogPicker(chest):''}<section class="chest-contents"><h4>Contenu <span>${contents.length} objet(s)</span></h4>${contents.length?`<div class="chest-item-list">${contents.map(({stored,item})=>renderChestItemRow(chest,stored,item)).join('')}</div>`:'<p class="muted">Ce coffre est vide.</p>'}</section></section>`;
host.querySelector('#character-back').onclick=requestDetailBack;
host.querySelector('#chest-delete').onclick=()=>{if(!confirm(`Supprimer le coffre « ${chest.name} » et son contenu ?`))return;state.chests=state.chests.filter(entry=>entry.id!==chest.id);saveState();requestDetailBack();};
host.querySelector('#chest-edit-form').onsubmit=event=>{event.preventDefault();const data=new FormData(event.currentTarget);if(!updateChestDetails(chest,data.get('name'),data.get('location'),data.get('notes'),data.get('icon'),data.get('managementMode')))return;renderChestDetail(chest);};
host.querySelector('#chest-add-item').onclick=()=>{chestView.catalogOpen=!chestView.catalogOpen;if(!chestView.catalogOpen)chestView.selectedCatalogItems=[];renderChestDetail(chest);};
host.querySelectorAll('[data-chest-quantity]').forEach(input=>input.onchange=()=>{if(setChestItemQuantity(chest,input.dataset.source,input.dataset.itemId,input.value))renderChestDetail(chest);});
host.querySelectorAll('[data-chest-tracking]').forEach(select=>select.onchange=()=>{const entry=chest.items.find(value=>value.catalogSource===select.dataset.source&&value.catalogItemId===select.dataset.itemId);if(!entry)return;entry.trackingMode=select.value;entry.quantity=select.value==='presence'?1:Math.max(1,Number(entry.quantity)||1);chest.updatedAt=new Date().toISOString();saveState();renderChestDetail(chest);});
host.querySelectorAll('[data-chest-remove]').forEach(button=>button.onclick=()=>{if(!chest.items.some(entry=>entry.catalogSource===button.dataset.source&&entry.catalogItemId===button.dataset.itemId)||!confirm('Retirer cet objet de ce coffre ?'))return;removeChestCatalogItem(chest,button.dataset.source,button.dataset.itemId);renderChestDetail(chest);});
host.querySelectorAll('[data-chest-move]').forEach(button=>button.onclick=()=>moveChestItem(chest,button.dataset.source,button.dataset.itemId,button));
wireChestCatalogPicker(host,chest);
}

function renderChestItemRow(chest,stored,item){
const name=item?.name||`Objet indisponible (${stored.catalogSource}/${stored.catalogItemId})`,itemFamily=stored.catalogSource==='custom'?(item?.family||'autres_objets'):chestFamilyFor(stored.catalogSource,item),family=item?CHEST_FAMILIES.find(([id])=>id===itemFamily)?.[1]||'Autres objets':'Référence absente';
const trackingMode=stored.trackingMode||'quantity',presence=trackingMode==='presence',canChoose=chest.managementMode==='both'||(chest.managementMode==='presence'&&!presence)||(chest.managementMode==='quantity'&&presence);
return `<article class="chest-item-row"><div class="chest-item-image">${item?.image?`<img src="${escapeHTML(item.image)}" alt="">`:'<span aria-hidden="true">✦</span>'}</div><div class="chest-item-name"><strong>${escapeHTML(name)}</strong><small>${escapeHTML(family)}</small></div>${canChoose?`<label>Suivi<select data-chest-tracking data-source="${escapeHTML(stored.catalogSource)}" data-item-id="${escapeHTML(stored.catalogItemId)}"><option value="presence" ${presence?'selected':''}>Présence</option><option value="quantity" ${!presence?'selected':''}>Quantité</option></select></label>`:''}${presence?'<span class="chest-presence-status">Présent</span>':`<label>Quantité<input type="number" min="0" step="1" inputmode="numeric" data-chest-quantity data-source="${escapeHTML(stored.catalogSource)}" data-item-id="${escapeHTML(stored.catalogItemId)}" value="${Math.max(0,Number(stored.quantity)||0)}"></label>`}<button type="button" class="text-button" data-chest-remove data-source="${escapeHTML(stored.catalogSource)}" data-item-id="${escapeHTML(stored.catalogItemId)}">Retirer</button><div class="chest-move-controls"><select data-move-target="${escapeHTML(stored.catalogSource)}:${escapeHTML(stored.catalogItemId)}"><option value="">Déplacer vers…</option>${state.chests.filter(other=>other.id!==chest.id).map(other=>`<option value="${escapeHTML(other.id)}">${escapeHTML(other.name)}</option>`).join('')}</select>${presence?'':`<input type="number" min="1" step="1" value="${Math.max(1,Number(stored.quantity)||1)}" aria-label="Quantité à déplacer" data-move-quantity="${escapeHTML(stored.catalogSource)}:${escapeHTML(stored.catalogItemId)}">`}<button type="button" class="text-button" data-chest-move data-source="${escapeHTML(stored.catalogSource)}" data-item-id="${escapeHTML(stored.catalogItemId)}">Déplacer</button></div></article>`;
}

function moveChestItem(chest,source,itemId,button){
const targetId=button.closest('.chest-item-row')?.querySelector(`[data-move-target="${source}:${itemId}"]`)?.value;
const quantityInput=button.closest('.chest-item-row')?.querySelector(`[data-move-quantity="${source}:${itemId}"]`);
const target=state.chests.find(value=>value.id===targetId);
if(!target){alert('Choisis un coffre de destination.');return;}
const entry=chest.items.find(value=>value.catalogSource===source&&value.catalogItemId===itemId);
if(!transferChestCatalogItem(chest,target,source,itemId,quantityInput?.value)){alert(entry?.trackingMode==='presence'&&target.managementMode==='quantity'?'La quantité de cet objet est inconnue; il ne peut être transféré qu’en suivi de présence.':'Saisis une quantité valide.');return;}
renderChestDetail(chest);
}

function renderChestCatalogPicker(chest){
const query=chestView.catalogSearch.trim().toLocaleLowerCase('fr');
const matches=chestCatalogEntries().filter(({source,item,family})=>(!query||`${item.name||''} ${item.category||''} ${item.type||''}`.toLocaleLowerCase('fr').includes(query))&&(chestView.catalogFamily==='tous'||chestView.catalogFamily==='favoris'?chestView.catalogFamily!=='favoris'||isFavorite(source,item):family===chestView.catalogFamily)&&(!chestView.catalogFavorites||isFavorite(source,item)));
const results=true;
return `<section class="chest-catalog-picker"><h4>Bibliothèque des objets</h4><p class="muted">${chest.managementMode==='presence'?'Sélectionne les objets présents dans ce coffre.':chest.managementMode==='both'?'Sélectionne plusieurs objets et choisis pour chacun un suivi de présence ou de quantité.':'Sélectionne plusieurs objets et renseigne les quantités.'}</p><div class="character-toolbar"><label class="character-search">⌕<input type="search" id="chest-catalog-search" placeholder="Rechercher un objet…" value="${escapeHTML(chestView.catalogSearch)}"></label></div><div class="character-filters"><label>Famille<select id="chest-catalog-family">${CHEST_FAMILIES.map(([id,label])=>`<option value="${id}">${escapeHTML(label)}</option>`).join('')}</select></label><label class="chest-favorites-filter"><input type="checkbox" id="chest-catalog-favorites" ${chestView.catalogFavorites?'checked':''}>Favoris uniquement</label></div>${results?`<p class="character-count">${matches.length} objet(s) trouvé(s)</p><div class="chest-picker-grid">${matches.map(({source,item,family})=>{const key=chestReferenceKey(source,item.id),selected=chestView.selectedCatalogItems.includes(key),stored=chest.items.find(entry=>entry.catalogSource===source&&entry.catalogItemId===item.id),mode=chestView.catalogTrackingModes[key]||stored?.trackingMode||'quantity';return `<article class="catalog-card chest-picker-card ${selected?'is-selected':''}"><div class="catalog-card-top">${item.image?`<img class="chest-picker-image" src="${escapeHTML(item.image)}" alt="">`:'<span class="catalog-card-icon">✦</span>'}<button class="favorite-toggle ${isFavorite(source,item)?'is-favorite':''}" type="button" data-chest-favorite-source="${escapeHTML(source)}" data-chest-favorite-id="${escapeHTML(item.id)}" aria-label="${isFavorite(source,item)?'Retirer des':'Ajouter aux'} favoris">${isFavorite(source,item)?'★':'☆'}</button></div><strong>${escapeHTML(item.name||'Objet sans nom')}</strong><small>${escapeHTML(CHEST_FAMILIES.find(([id])=>id===family)?.[1]||'Autres objets')}</small><label class="chest-picker-select"><input type="checkbox" data-chest-select-source="${escapeHTML(source)}" data-chest-select-id="${escapeHTML(item.id)}" ${selected?'checked':''}>${stored?'Déjà dans ce coffre':'Sélectionner'}</label>${selected&&chest.managementMode==='both'?`<label>Suivi<select data-chest-mode-source="${escapeHTML(source)}" data-chest-mode-id="${escapeHTML(item.id)}"><option value="presence" ${mode==='presence'?'selected':''}>Présence</option><option value="quantity" ${mode!=='presence'?'selected':''}>Quantité</option></select></label>`:''}${selected&&chest.managementMode!=='presence'&&!(chest.managementMode==='both'&&mode==='presence')?`<label>Quantité<input type="number" min="1" step="1" value="${escapeHTML(chestView.catalogQuantities[key]||stored?.quantity||1)}" data-chest-select-quantity-source="${escapeHTML(source)}" data-chest-select-quantity-id="${escapeHTML(item.id)}"></label>`:''}</article>`;}).join('')||'<p class="muted">Aucun objet ne correspond à la recherche ou au filtre.</p>'}</div><div class="chest-picker-submit"><button class="small-button" type="button" id="chest-add-selected" ${chestView.selectedCatalogItems.length?'':'disabled'}>Ajouter / mettre à jour (${chestView.selectedCatalogItems.length})</button></div>`:'<p class="muted">Saisis un nom ou choisis une famille pour parcourir le catalogue.</p>'}<details class="chest-custom-item"><summary>Objet absent des catalogues ? Ajouter manuellement</summary><form id="chest-custom-item-form" class="chest-edit-form"><label>Nom de l’objet<input name="name" maxlength="80" required></label><label>Famille<select name="family">${CHEST_FAMILIES.filter(([id])=>id!=='tous'&&id!=='favoris').map(([id,label])=>`<option value="${id}">${escapeHTML(label)}</option>`).join('')}</select></label><label>Quantité<input name="quantity" type="number" min="1" step="1" value="1" required></label><button type="submit" class="small-button">Ajouter l’objet personnalisé</button></form></details></section>`;
}

function wireChestCatalogPicker(host,chest){
const customForm=host.querySelector('#chest-custom-item-form');if(customForm)customForm.onsubmit=event=>{event.preventDefault();const data=new FormData(customForm);if(!addCustomChestItem(chest,data.get('name'),data.get('family'),data.get('quantity'))){alert('Vérifie le nom et la quantité.');return;}renderChestDetail(chest);};
const search=host.querySelector('#chest-catalog-search');if(search)search.oninput=()=>{const position=search.selectionStart,y=window.scrollY;chestView.catalogSearch=search.value;renderChestDetail(chest);const next=host.querySelector('#chest-catalog-search');next.focus();next.setSelectionRange(position,position);requestAnimationFrame(()=>window.scrollTo(0,y));};
const family=host.querySelector('#chest-catalog-family');if(family){family.value=chestView.catalogFamily;family.onchange=()=>{chestView.catalogFamily=family.value;const y=window.scrollY;renderChestDetail(chest);requestAnimationFrame(()=>window.scrollTo(0,y));};}
const favorites=host.querySelector('#chest-catalog-favorites');if(favorites)favorites.onchange=()=>{chestView.catalogFavorites=favorites.checked;const y=window.scrollY;renderChestDetail(chest);requestAnimationFrame(()=>window.scrollTo(0,y));};
host.querySelectorAll('[data-chest-favorite-source]').forEach(button=>button.onclick=()=>{const source=button.dataset.chestFavoriteSource,item=resolveChestCatalogItem(source,button.dataset.chestFavoriteId);if(item){toggleFavorite(source,item);const y=window.scrollY;renderChestDetail(chest);requestAnimationFrame(()=>window.scrollTo(0,y));}});
host.querySelectorAll('[data-chest-select-source]').forEach(input=>input.onchange=()=>{const source=input.dataset.chestSelectSource,id=input.dataset.chestSelectId,key=chestReferenceKey(source,id),y=window.scrollY;chestView.selectedCatalogItems=input.checked?[...new Set([...chestView.selectedCatalogItems,key])]:chestView.selectedCatalogItems.filter(value=>value!==key);renderChestDetail(chest);requestAnimationFrame(()=>{window.scrollTo(0,y);host.querySelector(`[data-chest-select-source="${source}"][data-chest-select-id="${id}"]`)?.focus();});});
host.querySelectorAll('[data-chest-mode-source]').forEach(input=>input.onchange=()=>{const key=chestReferenceKey(input.dataset.chestModeSource,input.dataset.chestModeId),y=window.scrollY;chestView.catalogTrackingModes[key]=input.value;renderChestDetail(chest);requestAnimationFrame(()=>window.scrollTo(0,y));});
host.querySelectorAll('[data-chest-select-quantity-source]').forEach(input=>input.oninput=()=>{const key=chestReferenceKey(input.dataset.chestSelectQuantitySource,input.dataset.chestSelectQuantityId);chestView.catalogQuantities[key]=input.value;});
const addSelected=host.querySelector('#chest-add-selected');if(addSelected)addSelected.onclick=()=>{const selected=chestView.selectedCatalogItems.map(key=>{const [source,...idParts]=key.split(':');const id=idParts.join(':');const item=resolveChestCatalogItem(source,id);return item?{source,item}:null;}).filter(Boolean);saveChestCatalogSelection(chest,selected);renderChestDetail(chest);};
}

function renderDataCatalog(){
if(creatureMidnightTimer){clearTimeout(creatureMidnightTimer);creatureMidnightTimer=null;}
catalogDetailReturnHandler=null;
catalogDetailNavigation=null;
const params=new URLSearchParams(window.location.search);
const source=params.get('source')||document.body.dataset.catalogSource||'';
const filter=params.get('filter')||'';
const title=params.get('title')||(source==='creatures'?'Créatures':'Catalogue');
const titleHost=document.getElementById('catalog-page-title');
const description=document.getElementById('catalog-page-description');
const host=document.getElementById('catalog-items');
if(!host)return;
if(titleHost)titleHost.textContent=title;
document.title=`${title} — Dreamlight Companion`;
if(description){
const notes={
herbes_epices:'Le catalogue local distingue les épices, mais pas encore un groupe séparé pour les herbes.',
objets_speciaux:'Aucune catégorie distincte « Objets spéciaux » n’existe dans les données locales.',
materiaux_rafines:'Le JSON classe ces entrées sous « Matériaux »; leur correspondance avec « Matériaux raffinés » reste à vérifier.',
autres_creations:'Aucune catégorie distincte « Autres créations » n’existe dans les données locales.'
};
description.textContent=(DETAIL_CATALOG_SOURCES.has(source)||source==='guide_jeu_base_game')
?(source==='crafting_base_game'?`${catalogMetadata[source]?.scope||''} Catalogue de travail non exhaustif. Les recettes dont le fichier demande une confirmation en jeu sont signalées sur leur fiche.`:(catalogMetadata[source]?.scope||''))
:(notes[filter]||'');
}
const back=document.querySelector('.page-back');
const parent=params.get('parent');
if(back&&parent)back.href=parent.startsWith('pages/')?parent:`pages/${parent}`;
if(back&&parent)back.textContent=`← Retour à ${params.get('parentTitle')||'la catégorie'}`;

const all=catalogPageRecords(source);
const matcher=SUBCATEGORY_MATCHERS[filter];
const base=all.filter(({source:itemSource,item})=>matchesCatalogSubcategory(source,filter,item,matcher));
const craftIngredients=source==='crafting_base_game'?[...new Map(base.flatMap(({item})=>item.ingredients||[]).map(ingredient=>[ingredient.stockKey,{key:ingredient.stockKey,name:ingredient.materialRef?.name||ingredient.name}])).values()].sort((a,b)=>a.name.localeCompare(b.name,'fr')):[];
const types=[...new Set(base.map(({source:itemSource,item})=>catalogFilterValue(itemSource,item)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
if(catalogPageFilters.type!=='all'&&!types.includes(catalogPageFilters.type))catalogPageFilters.type='all';
const hasProgressFilter=source==='biomes_base_game'||source==='royaumes_chateau_base_game'||source==='creatures'||source==='crafting_base_game';
if(!hasProgressFilter)catalogPageFilters.status='all';
const query=catalogPageFilters.search.trim().toLocaleLowerCase('fr');
const visible=base.filter(({source:itemSource,item})=>{
const text=catalogSearchText(itemSource,item);
return (!query||text.includes(query))&&
(catalogPageFilters.type==='all'||catalogFilterValue(itemSource,item)===catalogPageFilters.type)&&
(source!=='crafting_base_game'||catalogPageFilters.ingredient==='all'||(item.ingredients||[]).some(ingredient=>ingredient.stockKey===catalogPageFilters.ingredient))&&
(source!=='crafting_base_game'||!catalogPageFilters.craftableOnly||craftingCanMakeBatch(item))&&
(source!=='creatures'||(catalogPageFilters.biome==='all'||item.biome===catalogPageFilters.biome))&&
(source!=='creatures'||matchesCreatureSchedule(item,catalogPageFilters.day||'all',catalogPageFilters.time||''))&&
(!hasProgressFilter||catalogPageFilters.status==='all'||(catalogPageFilters.status==='unlocked'?isEntityChecked(source,item):!isEntityChecked(source,item)));
});
const emptyMessage=all.length===0
?'Aucune donnée de catalogue disponible pour le moment.'
:source==='crafting_base_game'&&base.length===0?'Aucune recette fournie dans cette sous-catégorie pour le moment; elle reste à compléter.':'Aucun élément ne correspond à la recherche ou aux filtres.';

host.innerHTML=`
<div class="character-toolbar">
<label class="character-search">⌕<input id="data-catalog-search" type="search" placeholder="Rechercher dans ce catalogue…" value="${escapeHTML(catalogPageFilters.search)}"></label>
<button class="character-filter-toggle" id="data-catalog-filter-toggle" type="button">⚙ Filtres</button>
</div>
<div class="character-filters ${catalogPageFilters.show?'':'is-collapsed'}" id="data-catalog-filters">
${types.length?`<label>${catalogFilterLabel(source)}<select id="data-catalog-type"><option value="all">Tous</option>${types.map(type=>`<option value="${escapeHTML(type)}">${escapeHTML(type)}</option>`).join('')}</select></label>`:''}
${source==='crafting_base_game'?`<label>Matériau utilisé<select id="crafting-ingredient-filter"><option value="all">Tous</option>${craftIngredients.map(ingredient=>`<option value="${escapeHTML(ingredient.key)}">${escapeHTML(ingredient.name)}</option>`).join('')}</select></label><label class="craftable-filter"><input id="crafting-craftable-filter" type="checkbox" ${catalogPageFilters.craftableOnly?'checked':''}>Réalisables avec le stock</label>`:''}
${source==='creatures'?`<label>Biome<select id="creature-biome"><option value="all">Tous</option>${[...new Set(base.map(item=>item.biome))].sort((a,b)=>a.localeCompare(b,'fr')).map(value=>`<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join('')}</select></label><label>Jour<select id="creature-day"><option value="all">Tous</option>${(catalogMetadata.creatures?.days||[]).map(day=>`<option value="${escapeHTML(day)}">${escapeHTML(day[0].toLocaleUpperCase('fr')+day.slice(1))}</option>`).join('')}</select></label><label>Heure<input id="creature-time" type="time" value="${escapeHTML(catalogPageFilters.time||'')}"></label>`:''}
${hasProgressFilter?`<label>${source==='creatures'?'Compagnon':'Progression'}<select id="data-catalog-status"><option value="all">Tous</option><option value="unlocked">Débloqué</option><option value="locked">Non débloqué</option></select></label>`:''}
</div>
${source==='crafting_base_game'?renderCraftStockPanel():''}
<p class="character-count">${visible.length} élément(s) affiché(s) sur ${base.length}</p>
${source==='crops_base_game'?renderCropCards(visible.map(record=>record.item)):source==='royaumes_chateau_base_game'?renderRealmCatalogCards(visible.map(record=>record.item)):source==='creatures'?renderCreatureCardsGrouped(visible.map(record=>record.item),emptyMessage):renderEntityCards(visible,null,emptyMessage)}`;

const search=host.querySelector('#data-catalog-search');
search.oninput=()=>{catalogPageFilters.search=search.value;renderDataCatalog();const next=host.querySelector('#data-catalog-search');next.focus();next.setSelectionRange(search.selectionStart,search.selectionStart);};
host.querySelector('#data-catalog-filter-toggle').onclick=()=>{catalogPageFilters.show=!catalogPageFilters.show;renderDataCatalog();};
const type=host.querySelector('#data-catalog-type');
if(type){type.value=catalogPageFilters.type;type.onchange=()=>{catalogPageFilters.type=type.value;renderDataCatalog();};}
const status=host.querySelector('#data-catalog-status');
if(status){status.value=catalogPageFilters.status;status.onchange=()=>{catalogPageFilters.status=status.value;renderDataCatalog();};}
const ingredientFilter=host.querySelector('#crafting-ingredient-filter');
if(ingredientFilter){ingredientFilter.value=catalogPageFilters.ingredient||'all';ingredientFilter.onchange=()=>{catalogPageFilters.ingredient=ingredientFilter.value;renderDataCatalog();};}
const craftableFilter=host.querySelector('#crafting-craftable-filter');
if(craftableFilter)craftableFilter.onchange=()=>{catalogPageFilters.craftableOnly=craftableFilter.checked;renderDataCatalog();};
for(const [id,key] of [['creature-biome','biome'],['creature-day','day'],['creature-time','time']]){
const control=host.querySelector('#'+id);
if(control){control.value=catalogPageFilters[key]||'all';control.onchange=()=>{catalogPageFilters[key]=control.value;renderDataCatalog();};}
}
if(source==='crops_base_game')wireCropCards(host,visible.map(record=>record.item));
else if(source==='royaumes_chateau_base_game')wireEntityCards(host,[...(sourceItems('dream_castle').map(item=>({source:'dream_castle',item}))),...visible]);
else wireEntityCards(host,visible);
}

function favoriteRecords(){
return Object.keys(SOURCE_LABELS).flatMap(source=>
sourceItems(source).filter(item=>isFavorite(source,item)).map(item=>({source,item}))
);
}

function renderFavoritesCatalog(){
catalogDetailReturnHandler=null;
catalogDetailNavigation=null;
const host=document.getElementById('catalog-items');
if(!host)return;
const records=favoriteRecords();
const categoryKeys=[...new Set(Object.values(SOURCE_LABELS))].sort((a,b)=>a.localeCompare(b,'fr'));
const query=favoritesFilters.search.trim().toLocaleLowerCase('fr');
const visible=records.filter(({source,item})=>{
const text=OPENABLE_CATALOG_SOURCES.has(source)
?catalogSearchText(source,item)
:[item.name,item.category,item.description,item.location,item.method].filter(Boolean).join(' ').toLocaleLowerCase('fr');
return (!query||text.includes(query))&&(favoritesFilters.category==='all'||SOURCE_LABELS[source]===favoritesFilters.category);
});
host.innerHTML=`<div class="character-toolbar">
<label class="character-search">⌕<input id="favorites-search" type="search" placeholder="Rechercher dans mes favoris…" value="${escapeHTML(favoritesFilters.search)}"></label>
<button class="character-filter-toggle" id="favorites-filter-toggle" type="button">⚙ Filtres</button>
</div>
<div class="character-filters ${favoritesFilters.show?'':'is-collapsed'}" id="favorites-filters">
<label>Catégorie<select id="favorites-category"><option value="all">Toutes</option>${categoryKeys.map(category=>`<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join('')}</select></label>
</div>
${renderEntityCards(visible,null,records.length?'Aucun favori ne correspond à cette recherche ou à ce filtre.':'Aucun favori pour le moment. Utilise l’étoile sur une carte pour en ajouter.')}`;
const search=host.querySelector('#favorites-search');
search.oninput=()=>{favoritesFilters.search=search.value;renderFavoritesCatalog();const next=host.querySelector('#favorites-search');next.focus();next.setSelectionRange(search.selectionStart,search.selectionStart);};
host.querySelector('#favorites-filter-toggle').onclick=()=>{favoritesFilters.show=!favoritesFilters.show;renderFavoritesCatalog();};
const category=host.querySelector('#favorites-category');
category.value=favoritesFilters.category;
category.onchange=()=>{favoritesFilters.category=category.value;renderFavoritesCatalog();};
wireEntityCards(host,visible);
}

function renderCreatureCatalog(){
const host=document.getElementById('catalog-items');
if(!host)return;
renderDataCatalog();
}

function renderActiveDataPage(){
if(document.body.dataset.initialCategory==='favorites')renderFavoritesCatalog();
else if(document.body.dataset.initialCategory==='chests')renderChests();
else if(document.body.dataset.initialCategory==='creatures')renderCreatureCatalog();
else if(document.body.dataset.catalogPage==='true')renderDataCatalog();
else if(document.body.dataset.initialCategory==='recipes')renderRecipes();
else if(document.body.dataset.initialCategory==='characters')renderCharacters();
}

function filteredRecipes(){
return (catalogData.recipes||[]).filter(recipe=>{
const q=recipeFilters.search.toLocaleLowerCase('fr');

if(q&&
!(recipe.name||'').toLocaleLowerCase('fr').includes(q)&&
!(recipe.ingredients||[]).some(i=>
(i.name||'').toLocaleLowerCase('fr').includes(q)
)
)return false;

if(recipeFilters.category!=='all'&&
recipe.category!==recipeFilters.category)return false;

if(recipeFilters.stars!=='all'&&
String(recipe.stars)!==recipeFilters.stars)return false;

if(recipeFilters.ingredient!=='all'&&
!(recipe.ingredients||[]).some(i=>
i.name===recipeFilters.ingredient
))return false;

if(recipeFilters.status==='discovered'&&!isEntityChecked('recipes',recipe))return false;
if(recipeFilters.status==='undiscovered'&&isEntityChecked('recipes',recipe))return false;

return true;
});
}

function renderRecipes(){
const host=document.getElementById('catalog-items');
catalogDetailNavigation=null;
catalogDetailReturnHandler=null;
const list=filteredRecipes();

const ingredients=[...new Set(
(catalogData.recipes||[]).flatMap(recipe=>
(recipe.ingredients||[]).map(i=>i.name)
)
)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr'));
host.innerHTML=`
<div class="character-toolbar">
<label class="character-search">
⌕
<input id="recipe-search" type="search"
placeholder="Rechercher une recette ou un ingrédient…"
value="${escapeHTML(recipeFilters.search)}">
</label>
<button class="character-filter-toggle" id="recipe-toggle-filters">
⚙ Filtres
</button>
</div>

<div class="character-filters ${recipeFilters.show?'':'is-collapsed'}"
id="recipe-filters">

<label>Catégorie
<select id="recipe-category">
<option value="all">Toutes les catégories</option>
<option value="Entrée">Entrées</option>
<option value="Plat principal">Plats principaux</option>
<option value="Dessert">Desserts</option>
<option value="Boisson">Boissons</option>
<option value="Potage">Potages</option>
</select>
</label>
<label>Nombre d'étoiles
<select id="recipe-stars">
<option value="all">Toutes les recettes</option>
<option value="1">1 étoile</option>
<option value="2">2 étoiles</option>
<option value="3">3 étoiles</option>
<option value="4">4 étoiles</option>
<option value="5">5 étoiles</option>
</select>
</label>
<label>Ingrédient
<select id="recipe-ingredient">
<option value="all">Tous les ingrédients</option>
${ingredients.map(ingredient=>`
<option value="${escapeHTML(ingredient)}">${escapeHTML(ingredient)}</option>
`).join('')}
</select>
</label>
<label>Découverte
<select id="recipe-status">
<option value="all">Toutes les recettes</option>
<option value="discovered">Découvertes</option>
<option value="undiscovered">Non découvertes</option>
</select>
</label>
</div>
<p class="character-count">
${list.length} recette(s) affichée(s) sur
${(catalogData.recipes||[]).length}
</p>

<div class="recipe-grid">
${list.length
?list.map(recipe=>`
<article class="recipe-card">
<div class="catalog-card-top">
<button class="recipe-open-button" type="button" data-recipe-open="${escapeHTML(recipe.id)}">${escapeHTML(recipe.name||'Recette sans nom')}</button>
<button class="favorite-toggle ${isFavorite('recipes',recipe)?'is-favorite':''}"
type="button" data-favorite="${escapeHTML(recipe.id)}"
aria-label="${isFavorite('recipes',recipe)?'Retirer des':'Ajouter aux'} favoris">${isFavorite('recipes',recipe)?'★':'☆'}</button>
</div>
<label class="catalog-progress-check"><input type="checkbox" data-check="${escapeHTML(recipe.id)}"
${isEntityChecked('recipes',recipe)?'checked':''}><span>Recette connue</span></label>
<div class="recipe-details">
<div class="recipe-details-stats"><span>${recipe.stars===null?'Étoiles à compléter':`${escapeHTML(recipe.stars)} / 5 étoiles`}</span><span>${recipe.price===null?'Prix de vente à compléter':`${escapeHTML(recipe.price)} pièces étoiles`}</span><span>${recipe.energy===null?'Énergie à compléter':`${escapeHTML(recipe.energy)} énergie`}</span></div>
<p class="recipe-details-ingredients">Ingrédients : ${(Array.isArray(recipe.ingredients)&&recipe.ingredients.length)?escapeHTML(recipe.ingredients.map(ingredient=>`${Number(ingredient.quantity)||1} × ${ingredient.name}`).join(' · ')):'À compléter'}</p>
</div>
</article>
`).join('')
:'<p class="muted">Aucune recette à afficher pour le moment.</p>'}
</div>
`;

const search=host.querySelector('#recipe-search');
search.oninput=()=>{
recipeFilters.search=search.value;
const position=search.selectionStart;
renderRecipes();
const next=host.querySelector('#recipe-search');
next.focus();
next.setSelectionRange(position,position);
};

host.querySelector('#recipe-toggle-filters').onclick=()=>{
recipeFilters.show=!recipeFilters.show;
renderRecipes();
};

const stars=host.querySelector('#recipe-stars');
stars.value=recipeFilters.stars;

stars.onchange=()=>{
recipeFilters.stars=stars.value;
renderRecipes();
};
  const status=host.querySelector('#recipe-status');
status.value=recipeFilters.status;

status.onchange=()=>{
recipeFilters.status=status.value;
renderRecipes();
};
 const ingredient=host.querySelector('#recipe-ingredient');
ingredient.value=recipeFilters.ingredient;

ingredient.onchange=()=>{
recipeFilters.ingredient=ingredient.value;
renderRecipes();
};
  const category=host.querySelector('#recipe-category');
category.value=recipeFilters.category;

category.onchange=()=>{
recipeFilters.category=category.value;
renderRecipes();
};
host.querySelectorAll('[data-check]').forEach(el=>{
el.onchange=()=>{
const recipe=(catalogData.recipes||[]).find(item=>item.id===el.dataset.check);
if(recipe)toggleEntityCheck('recipes',recipe,el.checked);
renderRecipes();
};
});
host.querySelectorAll('[data-favorite]').forEach(el=>{
el.onclick=()=>{
const recipe=(catalogData.recipes||[]).find(item=>item.id===el.dataset.favorite);
if(!recipe)return;
toggleFavorite('recipes',recipe);
renderRecipes();
};
});
host.querySelectorAll('[data-recipe-open]').forEach(button=>button.onclick=()=>{
const recipe=list.find(item=>item.id===button.dataset.recipeOpen);
if(!recipe)return;
setCatalogListReturn(list.map(item=>({source:'recipes',item})),{source:'recipes',item:recipe},()=>renderRecipes());
renderRecipeDetail(recipe);
});
}
function filteredCharacters(){
return (catalogData.characters||[]).filter(ch=>{
const p=progress(ch);
const q=filters.search.toLocaleLowerCase('fr');

if(q&&
!ch.name.toLocaleLowerCase('fr').includes(q)&&
!(ch.universe||'').toLocaleLowerCase('fr').includes(q)
)return false;

if(filters.friendship!=='all'&&
String(p.friendship_level)!==filters.friendship
)return false;

if(filters.role!=='all'&&p.assigned_role!==filters.role)
return false;

if(filters.biome!=='all'&&
(p.current_home_biome||'')!==filters.biome
)return false;

return true;
});
}

function renderCharacters(restoreScroll=false){
const host=document.getElementById('catalog-items');
const list=filteredCharacters();

const biomes=[
...new Set(
(catalogData.characters||[])
.map(x=>progress(x).current_home_biome)
.filter(Boolean)
)
].sort((a,b)=>a.localeCompare(b,'fr'));

host.innerHTML=`
<div class="character-toolbar">
<label class="character-search">
⌕
<input id="character-search" type="search"
placeholder="Rechercher un personnage…"
value="${escapeHTML(filters.search)}">
</label>
<button class="character-filter-toggle" id="toggle-filters">
⚙ Filtres
</button>
</div>

<div class="character-filters ${filters.show?'':'is-collapsed'}"
id="character-filters">

<label>Niveau d'amitié
<select id="f-friendship">
<option value="all">Tous les niveaux</option>
${Array.from({length:11},(_,i)=>
`<option value="${i}">${i}/10</option>`
).join('')}
</select>
</label>

<label>Rôle principal
<select id="f-role">
<option value="all">Tous les rôles</option>
${ROLES.map(r=>
`<option value="${r.id}">${r.label}</option>`
).join('')}
</select>
</label>

<label>Biome
<select id="f-biome">
<option value="all">Tous les biomes</option>
${biomes.map(b=>
`<option value="${escapeHTML(b)}">${escapeHTML(b)}</option>`
).join('')}
</select>
</label>

<button class="character-reset" id="reset-filters">
Réinitialiser les filtres
</button>
</div>

<p class="character-count">
${list.length} personnage(s) affiché(s) sur
${(catalogData.characters||[]).length}
</p>

<div class="character-grid">
${list.map(ch=>{
const p=progress(ch);
const r=ROLES.find(x=>x.id===p.assigned_role);
const favorite=isFavorite('characters',ch);

return `
<article class="character-card">
<button class="favorite-toggle character-favorite ${favorite?'is-favorite':''}" type="button"
data-character-favorite="${ch.id}" aria-label="${favorite?'Retirer des':'Ajouter aux'} favoris">${favorite?'★':'☆'}</button>
<label class="character-unlocked-check" title="Indiquer si le personnage est débloqué">
<input type="checkbox" data-character-unlocked="${ch.id}" ${p.unlocked?'checked':''}>
<span class="visually-hidden">Personnage débloqué</span>
</label>
<button class="character-card-open" data-character="${ch.id}" type="button">
<span class="character-avatar">
${ch.image
?`<img src="${escapeHTML(ch.image)}" alt="">`
:'✦'}
</span>

<strong>${escapeHTML(ch.name)}</strong>

<span class="character-status ${p.unlocked?'is-unlocked':'is-locked'}">
${p.unlocked?'Débloqué':'Non débloqué'}
</span>

<span class="character-level">
Amitié ${p.friendship_level}/10
</span>

<span class="character-role">
${r?`${roleIcon(r)}<small>${r.label}</small>`:'Rôle non attribué'}
</span>
</button>
</article>`;
}).join('')}
</div>

${list.length?'':'<p class="muted">Aucun personnage ne correspond à ces critères.</p>'}
`;

const search=host.querySelector('#character-search');

search.oninput=e=>{
filters.search=e.target.value;
const pos=e.target.selectionStart;

renderCharacters();

const n=host.querySelector('#character-search');
n.focus();
n.setSelectionRange(pos,pos);
};

host.querySelector('#toggle-filters').onclick=()=>{
filters.show=!filters.show;
renderCharacters();
};

[
['f-friendship','friendship'],
['f-role','role'],
['f-biome','biome']
].forEach(([id,k])=>{
const el=host.querySelector('#'+id);
el.value=filters[k];
el.onchange=e=>{
filters[k]=e.target.value;
renderCharacters();
};
});

host.querySelector('#reset-filters').onclick=()=>{
filters={
search:'',
friendship:'all',
role:'all',
biome:'all',
show:true
};
renderCharacters();
};

host.querySelectorAll('[data-character]').forEach(b=>{
b.onclick=()=>{
characterListScrollY=getPageScrollY();
openCharacter(b.dataset.character);
};
});

host.querySelectorAll('[data-character-unlocked]').forEach(input=>{
input.onchange=()=>{
const id=input.dataset.characterUnlocked;
const character=(catalogData.characters||[]).find(item=>item.id===id);
if(!character)return;
const value=progress(character);
value.unlocked=input.checked;
state.characterProgress[id]=value;
saveState();
renderCharacters();
};
});

host.querySelectorAll('[data-character-favorite]').forEach(button=>{
button.onclick=()=>{
const character=(catalogData.characters||[]).find(item=>item.id===button.dataset.characterFavorite);
if(!character)return;
toggleFavorite('characters',character);
renderCharacters();
};
});

if(restoreScroll){
restorePageScrollY();
}
}

function returnToCharacterList(){
catalogDetailReturnHandler=null;
catalogDetailNavigation=null;
currentCharacterId=null;
renderCharacters(true);
}

function openCharacter(id){
const ch=(catalogData.characters||[]).find(x=>x.id===id);
if(!ch)return;

const existingNavigation=currentCharacterId===id?catalogDetailNavigation:null;
const existingReturnHandler=currentCharacterId===id?catalogDetailReturnHandler:null;
currentCharacterId=id;
const characterEntries=filteredCharacters().map(item=>({source:'characters',item}));
if(existingNavigation){catalogDetailNavigation=existingNavigation;catalogDetailReturnHandler=existingReturnHandler;}
else setCatalogListReturn(characterEntries,{source:'characters',item:ch},returnToCharacterList);

const p=progress(ch);
const host=document.getElementById('catalog-items');

host.innerHTML=`
<button class="character-back" id="character-back">
← Retour à la liste
</button>

<div class="character-detail">

<button class="favorite-toggle character-detail-favorite ${isFavorite('characters',ch)?'is-favorite':''}"
type="button" id="character-detail-favorite" aria-label="${isFavorite('characters',ch)?'Retirer des':'Ajouter aux'} favoris">
${isFavorite('characters',ch)?'★':'☆'}<span class="visually-hidden">${isFavorite('characters',ch)?'En favori':'Ajouter aux favoris'}</span>
</button>

<div class="character-detail-avatar">
${ch.image
?`<img src="${escapeHTML(ch.image)}" alt="">`
:'✦'}
</div>

<p class="character-universe">
${escapeHTML(ch.universe||'Personnage')}
</p>

<h3>${escapeHTML(ch.name)}</h3>

${p.unlocked?'<p class="character-status is-unlocked"><span aria-hidden="true">✓</span> Débloqué</p>':''}

<section class="detail-field">
<h4>
Niveau d'amitié
<strong id="friendship-value">${p.friendship_level}/10</strong>
</h4>

<div class="friendship-scale">
${Array.from({length:11},(_,i)=>`
<button data-friendship="${i}"
class="${p.friendship_level===i?'selected':''}"
aria-label="Niveau ${i}">${i}</button>
`).join('')}
</div>
</section>

<section class="detail-field">
<h4>Rôle principal</h4>

<div class="role-choices">
${ROLES.map(r=>`
<button data-role="${r.id}"
class="${p.assigned_role===r.id?'selected':''}">
<span class="role-icon">${roleIcon(r)}</span>
<small>${r.label}</small>
</button>
`).join('')}

<button data-role=""
class="${!p.assigned_role?'selected':''}">
<span>—</span>
<small>Aucun</small>
</button>
</div>
</section>

</div>
`;
host.insertAdjacentHTML('beforeend',renderDetailPager());
wireDetailPager(host);

host.querySelector('#character-back').onclick=requestDetailBack;

host.querySelector('#character-detail-favorite').onclick=()=>{
toggleFavorite('characters',ch);
openCharacter(id);
};

host.querySelectorAll('[data-friendship]').forEach(b=>{
b.onclick=()=>{
const v=progress(ch);
v.friendship_level=Number(b.dataset.friendship);
state.characterProgress[id]=v;
saveState();
openCharacter(id);
};
});

host.querySelectorAll('[data-role]').forEach(b=>{
b.onclick=()=>{
const v=progress(ch);
v.assigned_role=b.dataset.role||null;
state.characterProgress[id]=v;
saveState();
openCharacter(id);
};
});
}

const backHome=document.getElementById('back-home');

if(backHome){
backHome.addEventListener('click',()=>{
if(window.location.pathname.endsWith('categories.html')){
window.location.href='index.html';
return;
}

currentCharacterId=null;
document.getElementById('catalog-view').classList.add('hidden');
});
}

const explore=document.getElementById('explore-categories');

if(explore){
explore.addEventListener('click',()=>{
window.location.href='categories.html';
});
}

const search=document.getElementById('global-search');

if(search){
search.addEventListener('input',e=>{
renderCategories(e.target.value);
});
}

// Le gestionnaire de gestes est centralisé dans pages/navigation.js.

function renderGoals(){
const host=document.getElementById('goals-list');

if(!state.goals)state.goals=[];

host.innerHTML=`
${state.goals.length
?state.goals.map(g=>`
<article class="goal-card ${g.done?'is-done':''}">
  <div class="goal-card-heading">
    <label class="goal-check">
      <input type="checkbox" data-goal-check="${escapeHTML(g.id)}"
        ${g.done?'checked':''}>
      <span>${escapeHTML(g.title)}</span>
    </label>
    <button type="button" class="goal-expand"
      data-goal-expand="${escapeHTML(g.id)}"
      aria-label="Afficher les détails">⌄</button>
  </div>

  <div class="goal-details hidden" id="goal-details-${escapeHTML(g.id)}">
    <p>${escapeHTML(g.details||'Aucun détail pour le moment.')}</p>
    <div class="goal-actions">
      <button type="button" data-goal-edit="${escapeHTML(g.id)}">Modifier</button>
      <button type="button" data-goal-delete="${escapeHTML(g.id)}">Supprimer</button>
    </div>
  </div>
</article>
`).join('')
:'<p class="muted">Aucun objectif pour le moment. Ajoute ton premier projet !</p>'}
`;

host.querySelectorAll('[data-goal-check]').forEach(el=>{
el.onchange=()=>{
const goal=state.goals.find(g=>g.id===el.dataset.goalCheck);
if(!goal)return;
goal.done=el.checked;
saveState();
renderGoals();
};
});

host.querySelectorAll('[data-goal-expand]').forEach(el=>{
el.onclick=()=>{
const details=document.getElementById('goal-details-'+el.dataset.goalExpand);
details.classList.toggle('hidden');
el.textContent=details.classList.contains('hidden')?'⌄':'⌃';
};
});

host.querySelectorAll('[data-goal-delete]').forEach(el=>{
el.onclick=()=>{
if(!confirm('Supprimer cet objectif ?'))return;
state.goals=state.goals.filter(g=>g.id!==el.dataset.goalDelete);
saveState();
renderGoals();
};
});

host.querySelectorAll('[data-goal-edit]').forEach(el=>{
el.onclick=()=>{
const goal=state.goals.find(g=>g.id===el.dataset.goalEdit);
if(!goal)return;
showGoalForm(goal);
};
});
}

function showGoalForm(goal=null){
const host=document.getElementById('goals-list');

const oldForm=document.getElementById('goal-form');
if(oldForm)oldForm.remove();

const form=document.createElement('form');
form.id='goal-form';
form.className='goal-form';

form.innerHTML=`
<label>
Titre de l'objectif
<input name="title" maxlength="70" required
placeholder="Ex. : Débloquer un nouveau biome">
</label>
<label>
Détails
<textarea name="details" rows="3"
placeholder="Les étapes, les idées ou les informations utiles…"></textarea>
</label>
<div class="goal-form-actions">
<button type="submit" class="small-button">
${goal?'Enregistrer':'Ajouter'}
</button>
<button type="button" class="goal-cancel">Annuler</button>
</div>
`;

host.prepend(form);

form.elements.title.value=goal?.title||'';
form.elements.details.value=goal?.details||'';

form.onsubmit=e=>{
e.preventDefault();

const title=form.elements.title.value.trim();
const details=form.elements.details.value.trim();

if(!title)return;

if(goal){
goal.title=title;
goal.details=details;
}else{
state.goals.push({
id:'goal-'+Date.now(),
title,
details,
done:false
});
}

saveState();
renderGoals();
};

form.querySelector('.goal-cancel').onclick=renderGoals;

form.scrollIntoView({behavior:'smooth',block:'nearest'});
}

if(document.getElementById('add-goal')){
document.getElementById('add-goal').addEventListener('click',()=>{
const form=document.getElementById('goal-form');
if(form){
form.remove();
return;
}
showGoalForm();
});

let tasksEditing=false;

function renderTasks(){
const host=document.getElementById('daily-tasks');

host.innerHTML=state.tasks.map(t=>`
<div class="task-row-wrap">
<label class="task-row ${state.taskChecks[t.id]?'done':''}">
<input class="round-check" type="checkbox"
data-task="${escapeHTML(t.id)}"
${state.taskChecks[t.id]?'checked':''}>
<span>${escapeHTML(t.label)}</span>
</label>
${tasksEditing?`
<div class="task-actions">
<button type="button" data-edit-task="${escapeHTML(t.id)}">Renommer</button>
<button type="button" data-delete-task="${escapeHTML(t.id)}">Supprimer</button>
</div>
`:''}
</div>
`).join('');

host.querySelectorAll('[data-task]').forEach(el=>{
el.onchange=()=>{
state.taskChecks[el.dataset.task]=el.checked;
saveState();
renderTasks();
};
});

host.querySelectorAll('[data-edit-task]').forEach(el=>{
el.onclick=()=>{
const task=state.tasks.find(t=>t.id===el.dataset.editTask);
if(!task)return;

const label=prompt('Nouveau nom de la mission :',task.label);
if(label===null)return;

const newLabel=label.trim();
if(!newLabel)return;

task.label=newLabel;
saveState();
renderTasks();
};
});

host.querySelectorAll('[data-delete-task]').forEach(el=>{
el.onclick=()=>{
const task=state.tasks.find(t=>t.id===el.dataset.deleteTask);
if(!task)return;

if(!confirm('Supprimer cette mission ?'))return;

state.tasks=state.tasks.filter(t=>t.id!==task.id);
delete state.taskChecks[task.id];
saveState();
renderTasks();
};
});
}

document.getElementById('edit-tasks').addEventListener('click',()=>{
tasksEditing=!tasksEditing;

document.getElementById('new-task-form').classList.toggle('hidden',!tasksEditing);
document.getElementById('edit-tasks').textContent=tasksEditing?'Terminer':'Modifier';

renderTasks();
});

document.getElementById('new-task-form').addEventListener('submit',e=>{
e.preventDefault();

const input=document.getElementById('new-task');
const label=input.value.trim();

if(!label)return;

state.tasks.push({
id:'task-'+Date.now(),
label
});

input.value='';
saveState();
renderTasks();
});

for(const [id,key] of [
['star-coins','starCoins'],
['dreamlight','dreamlight']
]){
const el=document.getElementById(id);
el.value=state.currencies[key]||'';

el.addEventListener('input',()=>{
state.currencies[key]=el.value;
saveState();
});
}

document.getElementById('session-start-form').addEventListener('submit',e=>{
e.preventDefault();

const coins=Number(document.getElementById('session-start-coins').value);
const dreamlight=Number(document.getElementById('session-start-dreamlight').value);

if(!Number.isFinite(coins)||!Number.isFinite(dreamlight))return;

startSession(coins,dreamlight);
});

document.getElementById('session-content').addEventListener('submit',e=>{
if(e.target.id!=='session-end-form')return;

e.preventDefault();

const coins=Number(document.getElementById('session-end-coins').value);
const dreamlight=Number(document.getElementById('session-end-dreamlight').value);

if(!Number.isFinite(coins)||!Number.isFinite(dreamlight))return;

endSession(coins,dreamlight);
});

const notes=document.getElementById('personal-notes');
notes.value=state.notes||'';

notes.addEventListener('input',()=>{
state.notes=notes.value;
saveState();
document.getElementById('notes-status').textContent='Enregistré automatiquement';
});

const today=new Date().toLocaleDateString('fr-CA');

if(state.taskDate!==today){
state.taskDate=today;
state.taskChecks={};
saveState();
}

renderTasks();
renderGoals();
renderSessions();
}
loadCatalogs().then(()=>{
const initialCategory=document.body.dataset.initialCategory;
if(document.body.dataset.catalogPage==='true')renderDataCatalog();
else if(initialCategory)openCategory(initialCategory);
});

window.DreamlightCompanionDetailNavigation={
isActive:()=>Boolean(catalogDetailNavigation||currentCharacterId||chestView.currentId),
move:direction=>navigateCatalogDetail(direction),
back:()=>requestDetailBack()
};

try{
const state=window.history.state&&typeof window.history.state==='object'?{...window.history.state}:{};
if(Number(state.dreamlightCompanionDetailDepth)>0){delete state.dreamlightCompanionDetailDepth;window.history.replaceState(state,'',window.location.href);}
}catch{}

window.addEventListener('popstate',event=>{
if(!detailHistoryActive)return;
detailHistoryActive=Number(event.state?.dreamlightCompanionDetailDepth)>0;
detailBackPending=false;
returnFromActiveDetail();
});
