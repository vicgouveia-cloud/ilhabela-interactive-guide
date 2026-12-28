// CETESB Appendix C (Praias de Ilhabela), p.3, cross-checked 28 Dec 2026.
// Only these four reference pins changed. Road gateways remain separate.
const {normalizeAccessHtml}=require('./access-copy-reference.cjs');
const beachGps={
  "praia-da-armacao": {
    "old": [
      -23.7583,
      -45.3547
    ],
    "approved": [
      -23.73851666666667,
      -45.34516111111111
    ],
    "meters": 2405,
    "reference": "Ao lado da escola de iatismo"
  },
  "praia-da-siriuba": {
    "old": [
      -23.7481,
      -45.3486
    ],
    "approved": [
      -23.755233333333333,
      -45.34977222222223
    ],
    "meters": 802,
    "reference": "Meio da praia"
  },
  "praia-do-juliao": {
    "old": [
      -23.8522,
      -45.4181
    ],
    "approved": [
      -23.85429166666667,
      -45.414072222222224
    ],
    "meters": 471,
    "reference": "Meio da praia"
  },
  "praia-do-veloso": {
    "old": [
      -23.8741,
      -45.4372
    ],
    "approved": [
      -23.87048888888889,
      -45.435227777777776
    ],
    "meters": 449,
    "reference": "30 m à direita da entrada"
  }
};
const hasBeachGps=id=>Object.hasOwn(beachGps,id);
function normalizeBeachSpot(spot){
 return hasBeachGps(spot.id)?{...spot,coords:beachGps[spot.id].old}:spot;
}
function normalizeBeachHtml(html,id){
 html=normalizeAccessHtml(html,id);
 if(!hasBeachGps(id))return html;
 const r=beachGps[id];
 // The generator reformats a changed page. Normalize only line breaks between tags,
 // then compare all content, attributes and scripts after restoring the historical geo.
 return html.replace('"latitude":'+r.approved[0]+',"longitude":'+r.approved[1],
  '"latitude":'+r.old[0]+',"longitude":'+r.old[1]).replace(/>[ \t]*\r?\n[ \t]*</g,'><').trim();
}
module.exports={beachGps,hasBeachGps,normalizeBeachSpot,normalizeBeachHtml};
