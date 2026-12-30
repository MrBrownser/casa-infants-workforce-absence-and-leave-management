// Sample data and permit types for absencies.html (permits and sick leave). Fictional, like data.js.
window.PROTO = window.PROTO || {};

// "Today" for this page: a Monday in April 2027, so the wedding is a few weeks away.
PROTO.ABS_TODAY = '2027-04-12';

// The only place with the types and their days: change a number here and the page follows.
// unit: 'natural' (every day), 'working' (Monday to Friday, no public holidays), 'week', or null (no limit).
// Sources: Estatut dels Treballadors arts. 37.3 and 48.4 (BOE, text of 25/11/2026) and art. 38 of the
// Catalan social action agreement (79002575012007). The better of the two applies.
PROTO.PERMIT_TYPES = [
  { key: 'marriage', label: 'Casament o parella registrada', days: 15, unit: 'natural',
    hint: "15 dies naturals seguits, dins de l'any des del registre. Es poden partir si ho acordeu." },
  { key: 'illness', label: "Malaltia greu, hospitalització o operació d'un familiar", days: 5, unit: 'working',
    hint: '5 dies laborables.' },
  { key: 'death-close', label: 'Mort de la parella, pare, mare, fill o filla', days: 10, unit: 'working',
    hint: '10 dies laborables. Poden començar fins a 4 setmanes després.' },
  { key: 'death-family', label: "Mort d'un altre familiar", days: 3, unit: 'working', max: 5,
    choices: [{ label: '3 dies', n: 3 }, { label: '5 dies, si ha de viatjar', n: 5 }],
    hint: 'Avis, germans, nets, sogres, cunyats: 3 dies laborables, o 5 si ha de viatjar.' },
  { key: 'move', label: 'Mudança', days: 2, unit: 'working', hint: '2 dies laborables.' },
  { key: 'prenatal', label: 'Exàmens prenatals', days: null, unit: null, hint: 'El temps que calgui, sense límit de dies.' },
  { key: 'duty', label: 'Deure públic (jurat, mesa electoral, citació)', days: null, unit: null, hint: 'El temps que calgui, sense límit de dies.' },
  { key: 'birth', label: 'Naixement, adopció o acolliment', days: 20, unit: 'week', max: 34,
    choices: [{ label: '6 setmanes', n: 6 }, { label: '20 setmanes', n: 20 }, { label: '34, si és monoparental', n: 34 }],
    hint: '20 setmanes, o 34 si és família monoparental. Les 6 primeres són seguides; la resta es pot partir.' },
];

// kind: 'permit' | 'sick'. to: null while nobody knows the last day. A sick leave never has a type or a reason.
// cover: who covers, by stretches: who = person id, or null with a name for someone outside the team.
PROTO.ABSENCES = {
  'paulo-freire': [
    { person: 'pf6', kind: 'permit', type: 'marriage', from: '2027-05-10', to: '2027-05-24',
      cover: [{ who: 'pf11', from: '2027-05-10', to: '2027-05-16' }] },
    { person: 'pf3', kind: 'permit', type: 'illness', from: '2027-04-12', to: '2027-04-16',
      cover: [{ who: 'pf11', from: '2027-04-12', to: '2027-04-16' }] },
    { person: 'pf8', kind: 'sick', from: '2027-04-05', to: null,
      cover: [{ who: null, name: 'Júlia R. (substituta)', from: '2027-04-05', to: null }] },
    { person: 'pf1', kind: 'permit', type: 'duty', from: '2027-04-28', to: '2027-04-28', noCover: true, cover: [] },
    { person: 'pf10', kind: 'permit', type: 'move', from: '2027-03-18', to: '2027-03-19', noCover: true, cover: [] },
  ],
  'carme-aymerich': [
    { person: 'ca2', kind: 'permit', type: 'birth', from: '2027-03-01', to: '2027-07-18',
      cover: [{ who: 'ca9', from: '2027-03-01', to: '2027-03-14' }, { who: null, name: 'Bernat T. (substitut)', from: '2027-03-15', to: '2027-07-18' }] },
    { person: 'ca5', kind: 'sick', from: '2027-04-08', to: null, cover: [] },
    { person: 'ca3', kind: 'permit', type: 'move', from: '2027-05-06', to: '2027-05-07', cover: [{ who: 'ca9', from: '2027-05-06', to: '2027-05-07' }] },
  ],
};

// Vacations come from PROTO.PLAN; this one is added so the wedding coincides with someone.
PROTO.ABS_EXTRA_VACATIONS = { pf10: [['2027-05-17', '2027-05-23', 'a']] };

PROTO.HOLIDAYS_2027 = [
  '2027-01-01', '2027-01-06', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-17', '2027-06-24',
  '2027-09-11', '2027-09-24', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25',
];
