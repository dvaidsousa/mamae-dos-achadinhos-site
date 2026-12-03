(()=>{
"use strict";
const questions=[
 {key:"interests",prompt:"Que tipo de achadinho você mais gosta de encontrar?",options:["Casa e cozinha","Moda, beleza e cuidados","Infantil e família","Tecnologia e eletrônicos","De tudo um pouco"]},
 {key:"shoppingPreference",prompt:"E o que mais chama sua atenção nas ofertas?",options:["Descontos e cupons","Produtos úteis para o dia a dia","Ofertas para aproveitar na hora","Quero receber de tudo"]}
];
const msg=document.querySelector("#messages"),controls=document.querySelector("#controls"),conversation=document.querySelector("#conversation")||msg,label=document.querySelector("#label"),bar=document.querySelector("#progress"),session=crypto.randomUUID(),eventId=crypto.randomUUID(),attribution={};
let step=0,answers={},busy=false,done=false,status="loading",draft={name:"",phone:"",email:"",consent:false};
const params=new URLSearchParams(location.search);
["utm_source","utm_medium","utm_campaign","utm_content","utm_term","fbclid","campaign_id","adset_id","ad_id"].forEach(k=>{if(params.has(k))attribution[k]=params.get(k).slice(0,255)});
const track=(event_name,extra={})=>fetch("/api/journey-events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event_id:crypto.randomUUID(),session_id:session,event_name,attribution,...extra}),keepalive:true}).catch(()=>{});
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function el(tag,cls,t){const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e}
function bubble(t,user=false){
 const b=el("div","bubble"+(user?" user":""));
 b.append(el("span","bubble-text",t),el("span","stamp",new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})));
 msg.append(b);return b;
}
function reveal(anchor){
 requestAnimationFrame(()=>{
   if(conversation===msg){msg.scrollTop=msg.scrollHeight;return}
   const area=conversation.getBoundingClientRect(),rect=anchor?.getBoundingClientRect();
   const top=rect?conversation.scrollTop+rect.top-area.top-14:conversation.scrollHeight;
   const max=Math.max(0,conversation.scrollHeight-conversation.clientHeight);
   conversation.scrollTo({top:Math.max(0,Math.min(top,max)),behavior:reduced.matches?"auto":"smooth"});
 });
}
function button(t,c,fn){
 const b=el("button",c);b.type="button";
 b.append(el("span","",t));
 if(c==="reply"){const arrow=el("span","reply-arrow","›");arrow.setAttribute("aria-hidden","true");b.append(arrow)}
 b.onclick=fn;return b;
}
function progress(){label.textContent="Etapa "+Math.min(step+1,3)+" de 3";bar.style.width=Math.min(step+1,3)/3*100+"%"}
function reset(){
 msg.replaceChildren();
 bubble("Oi! Que bom ter você por aqui! 💗");
 bubble("Aqui você encontra ofertas para toda a família. O grupo é gratuito! Me conta só duas coisinhas para começar.");
 questions.slice(0,step).forEach(q=>{bubble(q.prompt);bubble(answers[q.key],true)});
}
function ask(){
 progress();controls.replaceChildren();
 const q=questions[step],anchor=bubble(q.prompt);
 track("step_view",{step_number:step+1});
 controls.append(el("p","choice-hint","Toque em uma opção para responder"));
 q.options.forEach(v=>controls.append(button(v,"reply",()=>{
   if(busy||done||questions[step]!==q)return;
   if(step===0)track("quiz_start");
   track("step_complete",{step_number:step+1,answer_key:q.key,answer_value:v});
   answers[q.key]=v;bubble(v,true);step++;
   step<2?ask():form();
 })));
 if(step)controls.append(button("← Alterar resposta","secondary",back));
 reveal(anchor);
}
function back(){
 if(busy||done)return;
 step=Math.max(0,step-1);
 delete answers[questions[step].key];reset();ask();
}
function updateStatus(){
 const note=controls.querySelector(".note"),submit=controls.querySelector('button[type="submit"]'),retry=controls.querySelector(".status-retry");
 if(!note||!submit)return;
 note.hidden=status==="live";
 note.textContent=status==="loading"?"Preparando seu acesso ao grupo…":status==="demo"?"Cadastro em demonstração. Use dados fictícios; nada será enviado.":status==="unavailable"?"Não foi possível verificar o acesso ao grupo. Tente novamente.":"";
 retry.hidden=status!=="unavailable";
 submit.disabled=busy||status==="loading"||status==="unavailable";
 if(!busy)submit.textContent=status==="demo"?"Testar cadastro":status==="loading"?"Preparando acesso…":status==="unavailable"?"Acesso indisponível":"Entrar no grupo pelo WhatsApp";
}
async function checkStatus(){
 status="loading";updateStatus();
 try{const r=await fetch("/api/status",{cache:"no-store"});if(!r.ok)throw Error();const j=await r.json();status=j.ready===true?"live":"demo"}catch{status="unavailable"}
 updateStatus();
}
function form(){
 progress();controls.replaceChildren();
 const anchor=bubble("Perfeito! 💗 Falta só seu contato para liberar o próximo passo.");
 track("form_view");
 const note=el("p","note");note.hidden=true;note.setAttribute("role","status");
 const retry=button("Tentar novamente","secondary status-retry",checkStatus);retry.hidden=true;
 controls.append(note,retry);
 const f=el("form","contact");
 f.innerHTML='<p class="form-title">Seu acesso ao grupo</p><p class="form-sub">Preencha seus dados para continuar gratuitamente.</p><label>Seu nome<input name="name" required maxlength="120" autocomplete="name" placeholder="Como podemos chamar você?"></label><label>Seu WhatsApp com DDD<input name="phone" type="tel" inputmode="tel" required maxlength="16" autocomplete="tel-national" placeholder="(11) 99999-9999"></label><details><summary>Adicionar e-mail (opcional)</summary><label>E-mail<input name="email" type="email" maxlength="254" autocomplete="email" placeholder="voce@email.com"></label></details><label class="consent"><input name="consent" type="checkbox" required><span>Concordo com o uso dos dados para o cadastro e contato sobre ofertas. Li as informações de <a href="/privacidade" target="_blank" rel="noopener">privacidade</a>.</span></label><p class="error" role="alert" hidden></p><button class="btn" type="submit">Entrar no grupo pelo WhatsApp</button>';
 const phone=f.elements.phone,err=f.querySelector(".error"),submit=f.querySelector('button[type="submit"]');
 f.elements.name.value=draft.name;phone.value=draft.phone;f.elements.email.value=draft.email;f.elements.consent.checked=draft.consent;if(draft.email)f.querySelector("details").open=true;
 function remember(){draft={name:f.elements.name.value,phone:phone.value,email:f.elements.email.value,consent:f.elements.consent.checked}}
 phone.addEventListener("input",()=>{
   let d=phone.value.replace(/\D/g,"");
   if(d.length===13&&d.startsWith("55"))d=d.slice(2);
   d=d.slice(0,11);
   phone.value=d.length>7?"("+d.slice(0,2)+") "+d.slice(2,7)+"-"+d.slice(7):d.length>2?"("+d.slice(0,2)+") "+d.slice(2):d;
 });
 f.addEventListener("input",remember);f.addEventListener("change",remember);
 f.onsubmit=async e=>{
   e.preventDefault();if(busy||done||status==="loading"||status==="unavailable")return;
   remember();const name=f.elements.name.value.trim(),digits=phone.value.replace(/\D/g,"");err.hidden=true;
   if(name.length<2){err.textContent="Informe seu nome.";err.hidden=false;f.elements.name.focus();return}
   if(!/^[1-9][0-9]9[0-9]{8}$/.test(digits)){err.textContent="Informe um celular válido com DDD.";err.hidden=false;phone.focus();return}
   if(status==="demo"){done=true;draft={name:"",phone:"",email:"",consent:false};f.reset();const a=bubble("Demonstração concluída. Nenhum dado pessoal foi enviado.");controls.replaceChildren(button("Testar novamente","reply",()=>location.reload()));reveal(a);return}
   busy=true;submit.disabled=true;submit.textContent="Enviando…";track("form_submit");
   try{
     const r=await fetch("/api/lead-conversion",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event_id:eventId,session_id:session,name,phone:"+55"+digits,email:f.elements.email.value,consent:f.elements.consent.checked,qualification:answers,attribution})});
     const j=await r.json();if(!r.ok||j.two_px?.success!==true)throw Error();
     const u=new URL(j.whatsapp_url);if(u.protocol!=="https:"||u.hostname!=="chat.whatsapp.com")throw Error();
     done=true;draft={name:"",phone:"",email:"",consent:false};f.reset();
     const a=bubble("Tudo certo! Seu cadastro foi recebido. 💗");
     controls.replaceChildren(button("Entrar no grupo","btn",()=>{track("whatsapp_redirect");location.assign(u.href)}));reveal(a);
     track("whatsapp_redirect");location.assign(u.href);
   }catch{track("form_error");err.hidden=false;err.textContent="Não foi possível confirmar o cadastro. Tente novamente."}
   finally{busy=false;if(!done)updateStatus()}
 };
 controls.append(f,button("← Alterar resposta","secondary",()=>{remember();back()}));updateStatus();reveal(anchor);
}
reset();track("page_view");ask();checkStatus();
setInterval(()=>{if(!document.hidden&&!done)track(step===2?"presence_form":"presence_quiz",step===2?{}:{step_number:step+1})},20000);
addEventListener("pagehide",()=>track("session_end"));
})();