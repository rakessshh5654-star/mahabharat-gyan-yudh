const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ok:true, game:"Mahabharat Gyan Yudh"}));
const server = http.createServer(app);
const wss = new WebSocket.Server({server});
const rooms = new Map();

const questions = [
 ["अर्जुन के सारथी कौन थे?",["भगवान श्रीकृष्ण","भीष्म पितामह","द्रोणाचार्य","विदुर"],0,"भगवान श्रीकृष्ण अर्जुन के सारथी बने थे।"],
 ["पांडवों की माता कौन थीं?",["गांधारी","कुंती","सत्यवती","माद्री"],1,"कुंती युधिष्ठिर, भीम और अर्जुन की माता थीं; नकुल-सहदेव की माता माद्री थीं।"],
 ["कौरवों के पिता कौन थे?",["पांडु","धृतराष्ट्र","शांतनु","विचित्रवीर्य"],1,"धृतराष्ट्र कौरवों के पिता थे।"],
 ["भीष्म पितामह का मूल नाम क्या था?",["देवव्रत","चित्रांगद","विचित्रवीर्य","शंतनु"],0,"भीष्म का जन्म नाम देवव्रत था।"],
 ["द्रौपदी के पिता कौन थे?",["द्रुपद","विराट","शल्य","जरासंध"],0,"द्रौपदी राजा द्रुपद की पुत्री थीं।"],
 ["अभिमन्यु के पिता कौन थे?",["भीम","युधिष्ठिर","अर्जुन","नकुल"],2,"अभिमन्यु अर्जुन और सुभद्रा के पुत्र थे।"],
 ["कर्ण की माता कौन थीं?",["गांधारी","कुंती","माद्री","देवकी"],1,"कर्ण कुंती के ज्येष्ठ पुत्र थे।"],
 ["द्रोणाचार्य के पुत्र का नाम क्या था?",["अश्वत्थामा","एकलव्य","कृपाचार्य","शिखंडी"],0,"अश्वत्थामा द्रोणाचार्य के पुत्र थे।"],
 ["पांडवों में सबसे बड़े कौन थे?",["अर्जुन","भीम","युधिष्ठिर","सहदेव"],2,"युधिष्ठिर पांडवों में सबसे बड़े थे।"],
 ["भगवद्गीता का उपदेश किसने दिया?",["भीष्म","श्रीकृष्ण","व्यास","नारद"],1,"कुरुक्षेत्र में श्रीकृष्ण ने अर्जुन को गीता का उपदेश दिया।"],
 ["महाभारत के रचयिता परंपरागत रूप से किसे माना जाता है?",["वाल्मीकि","वेदव्यास","कालिदास","भास"],1,"महाभारत के रचयिता महर्षि वेदव्यास माने जाते हैं।"],
 ["कुरुक्षेत्र युद्ध कितने दिनों तक चला?",["10","18","21","30"],1,"महाभारत के अनुसार युद्ध 18 दिनों तक चला।"],
 ["पांडव कुल कितने भाई थे?",["3","4","5","6"],2,"पांडव पांच भाई थे।"],
 ["दुर्योधन का मामा कौन था?",["शकुनि","शल्य","कृपाचार्य","कर्ण"],0,"गांधारी के भाई शकुनि दुर्योधन के मामा थे।"],
 ["एकलव्य ने किसे गुरु माना था?",["परशुराम","द्रोणाचार्य","कृपाचार्य","भीष्म"],1,"एकलव्य ने द्रोणाचार्य की प्रतिमा को गुरु मानकर अभ्यास किया।"],
 ["चक्रव्यूह में प्रवेश करने की विद्या किसे आती थी?",["अभिमन्यु","सहदेव","नकुल","विदुर"],0,"अभिमन्यु को चक्रव्यूह में प्रवेश का ज्ञान था; उससे निकलने की पूरी विधि नहीं।"],
 ["घटोत्कच किसके पुत्र थे?",["अर्जुन","भीम","कर्ण","युधिष्ठिर"],1,"घटोत्कच भीम और हिडिंबा के पुत्र थे।"],
 ["भीम ने किस राक्षस का वध किया था जो बकासुर कहलाता था?",["बकासुर","पूतना","ताड़का","मारीच"],0,"भीम ने बकासुर का वध किया था।"],
 ["द्रौपदी स्वयंवर में लक्ष्य किस प्रकार का था?",["मछली की आंख","कमल","ध्वज","दीपक"],0,"अर्जुन ने घूमती मछली की आंख पर निशाना लगाया था।"],
 ["किसने पांडवों को लाक्षागृह की योजना से सावधान किया?",["विदुर","शकुनि","कर्ण","द्रोण"],0,"विदुर ने संकेतों में पांडवों को चेतावनी दी थी।"],
 ["शिखंडी का संबंध किस पूर्वजन्म की कथा से जुड़ता है?",["अंबा","अंबिका","अंबालिका","देवयानी"],0,"शिखंडी की कथा अंबा से जुड़ी है।"],
 ["कर्ण को किस देवता का कवच-कुंडल जन्म से प्राप्त था?",["इंद्र","सूर्य","वरुण","अग्नि"],1,"कर्ण सूर्यपुत्र थे और जन्म से कवच-कुंडल धारण किए हुए थे।"],
 ["जयद्रथ का वध किसने किया?",["भीम","अर्जुन","सात्यकि","धृष्टद्युम्न"],1,"अर्जुन ने जयद्रथ का वध किया।"],
 ["द्रोणाचार्य का वध किसने किया?",["धृष्टद्युम्न","अर्जुन","भीम","सात्यकि"],0,"धृष्टद्युम्न ने द्रोणाचार्य का वध किया।"],
 ["कौरवों की माता कौन थीं?",["कुंती","गांधारी","देवकी","सत्यवती"],1,"गांधारी कौरवों की माता थीं।"],
 ["कृष्ण की बहन और अर्जुन की पत्नी कौन थीं?",["रुक्मिणी","सुभद्रा","द्रौपदी","उलूपी"],1,"सुभद्रा श्रीकृष्ण की बहन और अर्जुन की पत्नी थीं।"],
 ["युधिष्ठिर को किस नाम से भी जाना जाता है?",["धर्मराज","गदाधर","गुडाकेश","पार्थ"],0,"युधिष्ठिर को धर्मराज कहा जाता है।"],
 ["भीम का प्रमुख अस्त्र क्या था?",["धनुष","गदा","चक्र","भाला"],1,"भीम गदा युद्ध में विशेष निपुण थे।"],
 ["किसने द्यूत क्रीड़ा में पांडवों को हराया?",["शकुनि","कर्ण","दुर्योधन","दुःशासन"],0,"शकुनि ने पासों के खेल में पांडवों को हराया।"],
 ["अर्जुन का एक प्रसिद्ध नाम कौन-सा है?",["पार्थ","वृकोदर","अजातशत्रु","गंगापुत्र"],0,"पार्थ अर्जुन का एक प्रसिद्ध नाम है।"],
 ["किसने भीष्म को शरशय्या पर लिटाया?",["अर्जुन","भीम","कर्ण","दुर्योधन"],0,"अर्जुन के बाणों से भीष्म शरशय्या पर गिरे।"],
 ["कुरुक्षेत्र युद्ध में कौरव सेना का पहला सेनापति कौन था?",["कर्ण","भीष्म","द्रोण","शल्य"],1,"युद्ध के आरंभ में भीष्म कौरव सेना के सेनापति थे।"],
 ["पांडवों के वनवास की अवधि कितनी थी?",["10 वर्ष","12 वर्ष","13 वर्ष","14 वर्ष"],1,"पांडवों को 12 वर्ष वनवास और एक वर्ष अज्ञातवास मिला था।"],
 ["अज्ञातवास में अर्जुन ने कौन-सा नाम धारण किया?",["कंक","बल्लव","बृहन्नला","ग्रंथिक"],2,"अर्जुन ने बृहन्नला का रूप धारण किया था।"],
 ["विराट के यहां भीम ने कौन-सा नाम धारण किया?",["बल्लव","कंक","बृहन्नला","तंतिपाल"],0,"भीम विराट के यहां बल्लव नाम से रसोइए बने।"],
 ["किसने द्रौपदी का चीरहरण करने का प्रयास किया?",["दुःशासन","दुर्योधन","शकुनि","कर्ण"],0,"दुःशासन ने सभा में द्रौपदी का चीरहरण करने का प्रयास किया।"],
 ["कृष्ण ने युद्ध में कौन-सी प्रतिज्ञा की थी?",["अस्त्र नहीं उठाएंगे","युद्ध नहीं होगा","अर्जुन को छोड़ देंगे","हस्तिनापुर जाएंगे"],0,"कृष्ण ने युद्ध में शस्त्र न उठाने की प्रतिज्ञा की थी।"],
 ["किसे गंगापुत्र कहा जाता है?",["भीष्म","द्रोण","कर्ण","विदुर"],0,"भीष्म राजा शांतनु और गंगा के पुत्र थे।"],
 ["पांडवों में नकुल और सहदेव की माता कौन थीं?",["कुंती","माद्री","गांधारी","देवकी"],1,"नकुल और सहदेव माद्री के पुत्र थे।"],
 ["कर्ण का पालन-पोषण किसने किया?",["अधिरथ और राधा","द्रोण और कृपी","शांतनु और गंगा","वसुदेव और देवकी"],0,"कर्ण का पालन सारथी अधिरथ और राधा ने किया।"]
];

function send(ws, data){ if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data)); }
function roomView(room){
 return {type:"state",code:room.code,players:room.players.map(p=>({name:p.name,score:p.score,ready:p.ready,connected:p.ws.readyState===1})),status:room.status,round:room.round,total:room.total,question:room.current?{text:room.current[0],options:room.current[1],correctIndex:room.status==="reveal"?room.current[2]:undefined,explanation:room.status==="reveal"?room.current[3]:undefined}:null,answered:room.answered};
}
function broadcast(room){const v=roomView(room);room.players.forEach(p=>send(p.ws,v));}
function makeCode(){return Math.random().toString(36).slice(2,6).toUpperCase();}
function nextQuestion(room){
 if(room.round>=room.total){room.status="finished";room.current=null;broadcast(room);return;}
 room.round++; room.current=room.deck[room.round-1]; room.answered=[]; room.status="playing"; room.questionStarted=Date.now(); broadcast(room);
}
wss.on("connection", ws=>{
 ws.on("message", raw=>{
  let m; try{m=JSON.parse(raw)}catch{return}
  if(m.type==="create"){
   let code; do{code=makeCode()}while(rooms.has(code));
   const room={code,players:[{ws,name:String(m.name||"खिलाड़ी 1").slice(0,20),score:0,ready:false}],status:"lobby",round:0,total:10,deck:[],current:null,answered:[]};
   rooms.set(code,room);ws.room=code;ws.player=0;broadcast(room);
  } else if(m.type==="join"){
   const room=rooms.get(String(m.code||"").toUpperCase());
   if(!room){send(ws,{type:"error",message:"यह Room Code नहीं मिला। नया कोड जाँचें।"});return;}
   if(room.players.length>=2){send(ws,{type:"error",message:"इस रूम में दो खिलाड़ी पहले से हैं।"});return;}
   if(room.status!=="lobby"){send(ws,{type:"error",message:"यह गेम शुरू हो चुका है। नया रूम बनाएं।"});return;}
   room.players.push({ws,name:String(m.name||"खिलाड़ी 2").slice(0,20),score:0,ready:false});ws.room=room.code;ws.player=1;broadcast(room);
  } else if(m.type==="start"){
   const room=rooms.get(ws.room); if(!room||room.players.length!==2||ws.player!==0||room.status!=="lobby")return;
   const total=[10,20,30].includes(Number(m.total))?Number(m.total):10;
   room.total=total;room.players.forEach(p=>{p.score=0;p.ready=true});
   room.deck=[...questions].sort(()=>Math.random()-.5).slice(0,total);
   nextQuestion(room);
  } else if(m.type==="answer"){
   const room=rooms.get(ws.room); if(!room||room.status!=="playing"||room.answered.some(a=>a.player===ws.player))return;
   const idx=Number(m.index); const correct=idx===room.current[2];
   const elapsed=Date.now()-room.questionStarted;
   if(correct){
     // First correct answer wins this question; later answers are locked out.
     room.players[ws.player].score+=10;
     room.answered.push({player:ws.player,correct:true,elapsed});
     room.status="reveal";broadcast(room);
     setTimeout(()=>{if(room.status==="reveal")nextQuestion(room)},2200);
   } else {
     room.answered.push({player:ws.player,correct:false,elapsed});
     if(room.answered.length===2){
       room.status="reveal";broadcast(room);
       setTimeout(()=>{if(room.status==="reveal")nextQuestion(room)},2200);
     } else {
       broadcast(room);
       setTimeout(()=>{if(room.status==="playing"&&room.answered.length===1){room.status="reveal";broadcast(room);setTimeout(()=>{if(room.status==="reveal")nextQuestion(room)},2200)}},5000);
     }
   }
  } else if(m.type==="rematch"){
   const room=rooms.get(ws.room);if(!room||room.status!=="finished"||ws.player!==0)return;
   room.players.forEach(p=>p.score=0);room.round=0;room.status="lobby";room.current=null;room.answered=[];broadcast(room);
  }
 });
 ws.on("close",()=>{const room=rooms.get(ws.room);if(room){broadcast(room);setTimeout(()=>{if(room.players.every(p=>p.ws.readyState!==1))rooms.delete(room.code)},60000)}});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Mahabharat Gyan Yudh running on "+PORT));