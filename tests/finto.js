// File Jeti INVENTATO (stessa struttura di quelli veri, nessun dato reale), in cp1252.
const NO = '0,0,0,1,1,4000,-1,0';
function modello(o = {}) {
  const spec = (fm, id, x = {}) => ({ 'Flight-Mode': fm, 'Function-Id': id, 'Ph-Trim': [0, 0, 0, 0], 'Expo-Pos': [0, 0, 0], 'Expo-Neg': [0, 0, 0], 'DR-Pos': [100, 100, 100], 'DR-Neg': [100, 100, 100], 'DR-Switch': NO, 'Curve-Type': 0, 'Points-Out': [0], ...x });
  const fase = (id, l, sw) => ({ ID: id, Label: l, Switch: sw, DigiTrim: [{ FuncID: 2, Value: 12 }], ADiffPos: [100, 100, 100, 100], ADiffNeg: [60, 60, 100, 100], BrakeMix: [10, 11, 0, 0, 20, 21, 0, 0, 30, 0, 0, 0], BrakeSw: '0,0,1,1,0,0,0,-1', BrakeAdjust: [0, 0, 0, 0], BrakeDiff: [0, 0, 0, 0] });
  const servo = (i, c, x = {}) => ({ Index: i, 'Servo-Code': c, Middle: 0, 'Max-Positive': 100, 'Max-Negative': -100, 'Max-Positive-Limit': 125, 'Max-Negative-Limit': -125, 'Servo-Reverse': 0, 'Delay-Positive': 0, 'Delay-Negative': 0, Curve: [0], ...x });
  return { Global: { Name: o.nome || 'PROVA 1', TxVers: '6.03', 'Receiver-ID1': 987654321, txID: -123454321 }, 'Type-Specific': { 'Wing-Type': 3, 'Tail-Type': 0 }, Common: { 'Throtle-Cut-Switch': '0,1,0,0,1,0,0,-1', 'Throtle-Cut-Value': -4000 },
    Servos: { Data: o.servi || [servo(0, 257, { Middle: o.centro ?? 7 }), servo(1, 258), servo(2, 261, { 'Max-Positive': 140 }), servo(3, 262), servo(4, 267, { 'Servo-Reverse': 1 }), servo(5, 256)] },
    Functions: { Data: [{ ID: 1, Label: 'Alettoni', Control: '1,0,1,1,1,0,-1,0' }, { ID: 2, Label: 'Elevatore', Control: '3,0,1,1,1,0,-1,0' }, { ID: 6, Label: 'Flap', Control: '0,0,1,1,1,0,-1,0' }] },
    'Flight-Modes': { Data: [fase(1, 'Normale', '0,0,0,0,1,4000,-1,0'), fase(2, 'Velocita', '9,0,0,0,1,4000,-1,0')] },
    'Function-Specs': [0, 1].flatMap(m => [spec(m, 1, m ? {} : { 'Expo-Pos': [35, 0, 0], 'Expo-Neg': [35, 0, 0] }), spec(m, 2), spec(m, 6)]),
    'Mixes-Main': { Data: [[1, 6, 0, 1]] }, 'Mixes-Values': [0, 1].map(m => ({ 'Flight-Mode': m, Intensity: m ? 0 : -45, Switch: NO, 'S-Output': [100, 100, 100, 100], 'S-OutputN': [100, 100, 100, 100], 'Curve-Type': 0, 'Points-Out': [0] })),
    LogSwitch: { Data: [{ Index: 0, Enabled: 1, Label: o.logico || 'Freno', Switch1: '10,0,0,1,1,-4000,-1,0', Switch2: '2,1,1,1,1,0,-1,0', Cond1: 1, Cond2: 2, Value2: 0, 'Log-Type': 1, 'Up-Time': 4, 'Dn-Time': 6 }] },
    'Telem-Detect': { Data: [{ ID: 5, Param: 0, Label: 'Sensore' }, { ID: 5, Param: 1, Label: 'Temp. à', Unit: '°C' }] },
    Alarms: { Data: [{ Active: 1, Switch: NO, 'Var-Greater': 1, Value: 605, Decimals: 1, File: 'A.WAV', 'Sensor-ID': 5, 'Sensor-Param': 1 }] } };
}
const file = (o, name = '0001Prov.jsn') => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(JSON.stringify(modello(o)), 'latin1') });
const modelli = { name: 'modelli.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'rz-dati', schema: 2, models: [{ id: 'mtest1', name: 'Prova 1' }, { id: 'mtest2', name: 'Altro' }, { id: 'mvia', deleted: true }] })) };
module.exports = { modello, file, modelli };
