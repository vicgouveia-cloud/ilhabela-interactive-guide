// 2026-12-28: explicitly approved editorial access text changes only.
// All previous provenance, routes, coordinates and non-access HTML must remain intact.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const BASE='39d83ba1a0a1a59491846cd255c48e2a125b03bd';
const approved={
  "praia-do-bonete": "Não há acesso de carro à praia. Vá até a Ponta da Sepituba e continue pela Trilha do Bonete. Também é possível chegar de barco; combine o ponto de embarque com o operador antes de sair.",
  "baia-de-castelhanos": "De carro comum, vá até a entrada do Parque Estadual. Para seguir até Castelhanos pela estrada, é necessário um veículo 4x4 autorizado. Se preferir ir de barco, confirme o ponto de embarque com o operador.",
  "praia-do-juliao": "Chegue pela Av. José Pacheco do Nascimento, no sul da ilha. A partir da avenida, siga a pé pela trilha calçada e sombreada até a praia.",
  "cachoeira-da-laje": "Vá até a Ponta da Sepituba e siga a pé pela Trilha do Bonete. Segundo o Parque Estadual, são 4,6 km de ida e volta até a Laje. Confira o agendamento e as condições das travessias antes de sair.",
  "cachoeira-do-veloso": "Chegue ao bairro do Veloso, no sul da ilha. O último trecho até a cachoeira é feito a pé por uma trilha sombreada.",
  "cachoeira-do-paqueta": "A cachoeira fica na região do Bexiga, em área particular. O ponto indicado no mapa não é necessariamente a entrada da trilha. A Prefeitura alertou para o risco de acidentes graves e até fatais. Respeite os avisos e interdições e não avance por trechos expostos.",
  "cachoeira-dos-tres-tombos": "A entrada oficial da trilha fica no final da Alameda dos Guapuruvus, na Feiticeira. Confirme o trecho final do acesso ao chegar. O Parque Estadual exige monitoria e agendamento online.",
  "trilha-da-agua-branca": "Chegue à entrada do Parque Estadual pela Estrada de Castelhanos e continue a pé pela trilha destinada aos visitantes. São cerca de 3,6 km de ida e volta, segundo a Prefeitura. Confirme o agendamento e as regras do Parque antes de ir.",
  "pico-do-baepi": "A entrada oficial da trilha fica no final da Rua Morro da Cruz, em Itaguaçu. O ponto de chegada de carro no mapa não substitui a entrada oficial. A subida ao pico exige monitoria, agendamento online e respeito aos horários do Parque. O mirante a 400 m é um passeio diferente.",
  "praia-da-feiticeira": "Chegue pela avenida e siga a pé por uma pequena trilha até a praia.",
  "praia-do-barreiros": "É possível chegar de carro até perto da praia. O último trecho é feito a pé.",
  "praia-de-santa-tereza": "É possível chegar de carro até perto da praia. O último trecho é feito a pé.",
  "praia-do-pinto": "É possível chegar de carro até perto da praia. O último trecho é feito a pé.",
  "praia-da-ponta-azeda": "É possível chegar de carro até perto da praia e seguir a pé no trecho final. Outra opção é o Aquabus.",
  "praia-da-pacuiba": "Chegue ao estacionamento no extremo norte da ilha. A partir dele, o acesso à praia é exclusivamente a pé.",
  "poco-do-furado": "Vá até o Parque Municipal das Cachoeiras, na Água Branca, e continue a pé. Após a primeira piscina, que possui rampa, o caminho até o Poço do Furado segue por trilha natural, sem continuidade da rampa. São cerca de 570 metros de ida e volta."
};
const prior=JSON.parse(execFileSync('git',['show',BASE+':scripts/attraction-access-copy.json'],{cwd:ROOT,encoding:'utf8'}));
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function normalizeAccessRecord(record,id){
 return approved[id]&&record?.copy===approved[id]?{...record,copy:prior[id].copy}:record;
}
function normalizeAccessHtml(html,id){
 if(!approved[id])return html;
 return html.replace('<h2>Como chegar</h2><p>'+esc(approved[id])+'</p>','<h2>Como chegar</h2><p>'+esc(prior[id].copy)+'</p>').replace(/>[ \t]*\r?\n[ \t]*</g,'><').trim();
}
module.exports={BASE,approved,prior,normalizeAccessHtml,normalizeAccessRecord};
