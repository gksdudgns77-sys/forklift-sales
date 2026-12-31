/* 점수, 신호, 비용 계산. bsis/core.py 와 같은 결과가 나와야 한다(tests/parity). */
(function(g){
const day=s=>s?Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5:null;
const diff=(a,b)=>day(a)-day(b);
const norm=s=>String(s||'').normalize('NFKC').replace(/\(주\)|\(유\)|㈜|주식회사|유한회사|농업회사법인|농업협동조합/g,m=>m==='농업협동조합'?'농협':'').replace(/[\s()·.,&\-_/]/g,'').toLowerCase();
const SIDO=[['서울','서울'],['부산','부산'],['대구','대구'],['인천','인천'],['전남광주','전남'],['광주','광주'],['대전','대전'],['울산','울산'],['세종','세종'],['경기','경기'],['강원','강원'],['충청북','충북'],['충북','충북'],['충청남','충남'],['충남','충남'],['전라북','전북'],['전북','전북'],['전라남','전남'],['전남','전남'],['경상북','경북'],['경북','경북'],['경상남','경남'],['경남','경남'],['제주','제주']];
function region(a){a=String(a||'').trim();let sido=null;for(const [k,v] of SIDO)if(a.startsWith(k)){sido=v;break}
 const p=a.split(/\s+/);let sgg=null;if(sido==='세종')sgg='세종시';else for(const x of p.slice(1,3))if(/[시군구]$/.test(x)){sgg=x;break}if(a.startsWith('전남광주')&&['광산구','남구','동구','북구','서구'].includes(sgg))sido='광주';return{sido,sgg}}
const road=a=>{const m=String(a||'').replace(/\(.*?\)/g,'').match(/([가-힣A-Za-z0-9]+(?:로|길)(?:\d+번?길)?)\s*(\d+(?:-\d+)?)/);return m?m[1]+m[2]:null};
function hash(s){let h=0xcbf29ce484222325n;for(const b of new TextEncoder().encode(s)){h^=BigInt(b);h=h*0x100000001b3n&0xffffffffffffffffn}return h.toString(16).padStart(16,'0').slice(0,10)}
function same(a,b){if(norm(a.name)!==norm(b.name)||!norm(a.name))return false;if(a.sido&&b.sido&&a.sido!==b.sido)return false;if(a.sgg&&b.sgg&&a.sgg!==b.sgg)return false;const x=road(a.addr),y=road(b.addr);return !(x&&y&&x!==y)}
const newId=c=>'NW-'+hash([norm(c.name),c.sido||'',c.sgg||'',road(c.addr)||''].join('|'));
function classify(t,R){t=String(t||'');for(const [k,,a,b] of R.signals){if(k!=='facility'&&k!=='logistics'&&k!=='support'&&new RegExp(R.exclude).test(t))continue;if(new RegExp(a).test(t)&&new RegExp(b,'i').test(t))return k}return null}
const status=(s,today)=>s.type==='bought'?'완료':s.close?(s.close>=today?'진행 중':'마감'):'상태 미확인';
const big=s=>{s=norm(String(s||'').replace(/\s[-|]\s[^-|]{2,20}$/,'').replace(/\[.*?\]/g,'')).replace(/[^0-9a-z가-힣]/g,'');const o={};for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);o[k]=(o[k]||0)+1}return[o,Math.max(0,s.length-1)]};
function dice(a,b){const[x,n]=big(a),[y,m]=big(b);if(!n||!m)return 0;let c=0;for(const k in x)c+=Math.min(x[k],y[k]||0);return 2*c/(n+m)}
const canon=u=>String(u||'').replace(/^https?:\/\/(www\.|m\.)?/,'').replace(/#.*$/,'').replace(/[?&](utm_[^&]*|fbclid=[^&]*|from=[^&]*)/g,'').replace(/\/$/,'');
function dupSignal(a,b){if(a.url&&b.url&&canon(a.url)===canon(b.url)&&a.title===b.title)return true;if(a.no&&b.no)return a.no===b.no;if(a.type!==b.type)return false;if(a.org&&b.org&&norm(a.org)!==norm(b.org))return false;if(a.seen&&b.seen&&Math.abs(diff(a.seen,b.seen))>14)return false;return dice(a.title,b.title)>=0.7}
const pw=p=>!p?null:/디젤|경유/.test(p)&&!/→/.test(p)&&!/전동/.test(p)?'diesel':/계획/.test(p)?'plan':/전동|납산|리튬|전기/.test(p)?'elec':/디젤|경유/.test(p)?'diesel':'other';
function eff(c,m){m=m||{};const o={...c};for(const k of['ton','power','hours','staff','tel','lease','form'])if(m[k]!==undefined&&m[k]!==null&&m[k]!=='')o[k]=m[k];return o}
function score(c0,m,extra,today,R,W){m=m||{};W=W||R.weights;const c=eff(c0,m),sg=[c0.sig,...(extra||[])].filter(s=>s&&s.type&&s.type!=='none'),p=pw(c.power),f={},tn=c.ton;
 const age=s=>s.seen?diff(today,s.seen)/30.44:99,open=s=>status(s,today)==='진행 중';let I=0,T=0,P=0;
 for(const s of sg){const a=age(s),o=open(s);
  if(s.type==='electrify'){I=Math.max(I,o?1:a<=12?.8:.3);T=Math.max(T,o?1:.4);P=1}
  if(s.type==='plan'){I=Math.max(I,a<=12?.8:.3);T=Math.max(T,.4);P=Math.max(P,.6)}
  if(s.type==='bid'||s.type==='lease'){I=Math.max(I,o?1:a<=12?.4:.15);if(o)T=1;P=Math.max(P,.5)}
  if(s.type==='sale'){I=Math.max(I,a<=6?.5:.1);P=Math.max(P,.6)}
  if(s.type==='green'){I=Math.max(I,a<=12?.4:.1);P=Math.max(P,.5)}
  if(s.type==='facility'||s.type==='logistics'||s.type==='warehouse_new'){P=Math.max(P,.5);if(p==='plan')I=Math.max(I,.4);if(s.done){const d=diff(s.done,today);T=Math.max(T,d>=-90&&d<=365?.8:.1)}else T=Math.max(T,.3)}
  if(s.type==='hire'&&o)T=Math.max(T,.2)}
 if(p==='diesel')P=Math.max(P,.8);if(p==='elec'&&m.batYear&&+today.slice(0,4)-m.batYear>=5)P=Math.max(P,.8);
 if(c.lease){const d=diff(c.lease,today);if(d>=-60&&d<=180)T=1;else if(d>180&&d<=365)T=Math.max(T,.5)}
 if(m.plan){const d=diff(m.plan,today);if(d>=-30&&d<=180)T=1;else if(d>180&&d<=365)T=Math.max(T,.5)}
 if(m.intent==='있음')I=1;const bought=c0.flag==='완료'&&m.intent!=='있음';if(bought){I=0;T=0;P=0}if(m.intent==='없음'){I=0;T=0}
 const cf=m.ton||m.power;f.intent=I;f.timing=T;f.used=cf||c.use===2||tn||c.form||(p&&p!=='plan')?1:c.use===1?.5:0;f.replace=P;
 f.fit=c0.flag==='국산'?0:/클램프/.test(c.form||'')?.2:tn>=5?.2:tn>3.5?.5:tn?1:p==='elec'||p==='plan'?.7:.5;
 if(c0.flag==='농협')f.fit=Math.min(f.fit,.5);const h=c.hours;f.econ=p==='diesel'?(h?(h>=3?1:h>=2?.5:.1):.7):p==='elec'||p==='plan'?.4:.3;
 f.gov=c.big||c0.flag==='공공'?0:c.staff?(c.staff<50?1:0):.4;if(tn>=3)f.gov=Math.min(f.gov,.4);
 f.as=R.as_near.includes(c.sido)?1:R.as_mid.includes(c.sido)?.5:.2;
 const anon=/^미확인/.test(c.name);f.contact=c.tel?1:anon?0:.4;
 let total=0;const parts={};for(const k in R.weights){parts[k]=Math.round(f[k]*W[k]*10)/10;total+=f[k]*W[k]}
 let mn=99;for(const s of sg)mn=Math.min(mn,age(s));if(m.last)mn=Math.min(mn,diff(today,m.last)/30.44);
 let q=0;if(!anon)q+=10;q+=cf||c.use===2?20:c.use===1?10:0;if(tn)q+=15;if(p&&p!=='plan')q+=15;if(c.tel)q+=15;q+=mn<=6?25:mn<=12?15:0;
 total=Math.round(total*10)/10;const pr=m.blocked?0:Math.round(total*(.6+.4*q/100)*(bought?.5:1)*10)/10;
 return{parts,total,conf:q,confLabel:q>=70?'높음':q>=45?'보통':'낮음',priority:pr}}
function tco(o,years,hours,E){const H=hours*E.days,Y=years,price=o.price;let rep=0;if(o.bat){const mult=o.k==='lead'&&hours>8?2:1;const life=Math.min(o.life,o.cyc/((H*o.kwh/(o.bat*E.usable))/mult));rep=mult*o.rep*Math.max(0,Math.ceil(Y/life-1e-9)-1)+(mult-1)*o.rep}
 const r=o.r[Y===3?0:Y===5?1:2],L={buy:price,site:o.site,fin:o.loan?price*E.rate*Math.min(Y,5)/2:0,energy:H*Y*(o.fuel*E.diesel_won+o.kwh/o.eff*E.kwh_won)/1e4,maint:H*Y*o.mh/1e4+o.my*Y,bat:rep,stop:H*Y/1000*o.stop*E.stop_won/1e4,resale:-price*r};
 L.total=Object.values(L).reduce((a,b)=>a+b,0);return L}
function model(t,form,R){if(/입식|리치/.test(form||''))return{m:'2R 입식 시리즈',why:'인상높이와 가격을 판매처에 확인해야 합니다',price:null};if(!t)return{m:'톤수 확인 후 결정',why:'톤수를 먼저 물어보세요',price:null};if(/클램프/.test(form||''))return{m:'클램프 하중 계산 후 결정',why:'부착물을 달면 들 수 있는 무게가 줄어듭니다',price:null};
 const x=R.models.find(x=>t<=x.t);if(x)return{m:x.m,why:x.note,price:x.byd,row:x};return{m:t<5?'ECB40D~50D':'ECB50D 이상',why:'공개 가격과 국내 납품 사례를 확인하지 못했습니다',price:null}}
const BUY=['bid','lease','electrify','plan'],num=x=>typeof x==='number'?String(+x.toPrecision(6)):String(x);
function unfit(s,c,today){c=c||{};const o=[],t=s.type,buy=BUY.includes(t);if(t==='bought'||s.result==='완료'||(buy&&c.flag==='완료'))o.push('계약·구매 완료');if(s.cancel||(buy&&((s.title||'')+(s.text||'')).includes('취소')))o.push('취소된 공고');if((buy||t==='sale'||t==='support')&&status(s,today)==='마감')o.push('마감');if(s.domestic||(buy&&c.flag==='국산'))o.push('국내 제작 조건');if(buy&&pw(s.power)==='diesel')o.push('경유 지게차 지정');if(buy&&(s.ton||0)>=5)o.push('5톤 이상');return o}
function gradeSignal(s,c,today){const t=s.type;if(unfit(s,c,today).length)return'X';if(['bid','lease','electrify'].includes(t)&&status(s,today)==='진행 중')return'S';const f=s.seen&&diff(today,s.seen)>=0&&diff(today,s.seen)<=365;if(BUY.includes(t))return f?'A':'X';if(t==='facility'||t==='logistics')return f||(s.done&&diff(s.done,today)>=-90)?'B':'X';if(['hire','use','sale'].includes(t))return t!=='hire'||(c||{}).use!==1?'C':'D';return'D'}
function grade(c,m,extra,today){m=m||{};if(m.intent==='없음'||(c.flag==='완료'&&m.intent!=='있음'))return'X';const g=[c.sig,...(extra||[])].filter(s=>s&&s.type&&s.type!=='none').map(s=>gradeSignal(s,c,today));if(m.intent==='있음'||(m.plan&&diff(m.plan,today)>=-30)||(m.lease&&diff(m.lease,today)>=-60&&diff(m.lease,today)<=180))g.push('A');if(c.use===2||m.ton||m.power)g.push('C');return['S','A','B','C'].find(k=>g.includes(k))||'D'}
function fit(s,c,m,today,R){const z={...(c||{})};for(const k in m||{})if(m[k])z[k]=m[k];const u=unfit(s,z,today),t=s.ton||z.ton,f=s.form||z.form||'';if(u.length)return'어려움: '+u.join(', ');if(f.includes('클램프'))return'확인 필요: 클램프를 달면 들 수 있는 무게가 줄어듦';if(/입식|리치/.test(f))return'2R 입식 시리즈 검토. 인상높이 확인';if(t){const r=R.models.find(x=>x.t>=t);return r?`${r.m} 검토. 작업 조건 확인`:'확인 필요: 3.5톤이 넘음'}return z.flag==='농협'?'국내 제작 조건부터 확인':'톤수를 먼저 확인'}
function brief(s,c,m,pri,today,R){c=c||{};m=m||{};const U='미확인',g=k=>s[k]||m[k]||c[k],need=[g('ton')?num(g('ton'))+'톤':'',g('power'),g('form'),s.count?num(s.count)+'대':''].filter(Boolean).join(' '),when=s.due||(s.close&&[...BUY,'sale','support'].includes(s.type)?s.close+' 공고 마감':'')||(s.done?s.done+' 시설 완료 예정. 지게차를 살 때는 모름':'');return{name:c.name||s.org||U,region:[c.sido||s.sido,c.sgg||s.sgg].filter(Boolean).join(' ')||U,signal:(R.names[s.type]||s.type)+': '+(s.title||s.text||''),need:need||U,when:when||U,basis:s.basis||s.when||U,tel:m.tel||c.tel||s.tel||U,fit:fit(s,c,m,today,R),grade:gradeSignal(s,c,today),pri:pri===undefined?null:pri,url:s.url||c.src||''}}
function fromSignal(s,R){const c={name:s.org,sido:s.sido,sgg:s.sgg,addr:s.addr,ind:s.ind,tel:s.tel,big:s.big,use:[...BUY,'bought','hire','sale'].includes(s.type)?2:1,src:s.url,memo:s.memo,sig:{type:'none',text:R.names[s.type]||s.type},auto:true};c.id=newId(c);for(const k in c)if(c[k]===undefined||c[k]===null)delete c[k];return c}
function tier(c,m,extra,today){m=m||{};if(m.intent==='있음')return 4;if(c.flag!=='완료'&&m.intent!=='없음')for(const g of[c.sig,...(extra||[])]){if(!g||!['bid','lease','electrify','sale','facility','logistics'].includes(g.type))continue;if(status(g,today)==='진행 중'||(g.done&&diff(g.done,today)>=-90)||(g.seen&&diff(today,g.seen)>=0&&diff(today,g.seen)<=365))return 3}return c.use===2||m.ton||m.power?2:1}
function detect(head,R){const o={},z=head.map(h=>String(h??'').replace(/[\s()]/g,''));for(const k in R.columns){for(const a of R.columns[k]){const i=z.indexOf(a.replace(/[\s()]/g,''));if(i>=0){o[k]=i;break}}if(o[k]===undefined)for(const a of R.columns[k]){const i=z.findIndex(h=>h.length>1&&h.includes(a.replace(/[\s()]/g,'')));if(i>=0&&!Object.values(o).includes(i)){o[k]=i;break}}}return o}
function rows2companies(rows,R,src,today){let hi=-1,col={};for(let i=0;i<Math.min(rows.length,15);i++){const d=detect(rows[i]||[],R);if(d.name!==undefined&&d.addr!==undefined){hi=i;col=d;break}}if(hi<0)return{error:'업체명과 주소 칸을 찾지 못했습니다',list:[]};
 const get=(r,k)=>col[k]===undefined?null:(String(r[col[k]]??'').trim()||null),list=[],seen=new Map();let closed=0,dup=0,bad=0;
 for(const r of rows.slice(hi+1)){const name=get(r,'name');if(!name){bad++;continue}const st=get(r,'state');if(st&&/폐업|취소|말소|반납/.test(st)){closed++;continue}
  const addr=get(r,'addr'),g=region(addr),c={name,addr,sido:g.sido,sgg:g.sgg,ind:get(r,'ind'),tel:(get(r,'tel')||'').match(/^0\d/)&&!/^01[016789]/.test(get(r,'tel').replace(/\D/g,''))?get(r,'tel'):null,staff:+(get(r,'staff')||'').replace(/\D/g,'')||null,use:0,src};
  const dt=(get(r,'date')||'').replace(/\D/g,'').slice(0,8);if(dt.length===8)c.reg=dt.slice(0,4)+'-'+dt.slice(4,6)+'-'+dt.slice(6);
  c.sig=c.reg&&diff(today,c.reg)<=365&&diff(today,c.reg)>=0?{type:'warehouse_new',text:'최근 1년 안에 등록',seen:c.reg}:{type:'none',text:'명단 등록',when:'미확인'};if(c.sig.type!=='none')c.use=1;
  c.id=/^(FL|NW)-[0-9a-z]+$/i.test(get(r,'id')||'')?get(r,'id'):newId(c);if(seen.has(c.id)){dup++;continue}seen.set(c.id,1);for(const k in c)if(c[k]===null)delete c[k];list.push(c)}
 return{list,closed,dup,bad,col}}
function merge(base,add){const ix=new Map(),ids=new Map(base.map(c=>[c.id,c]));for(const c of base){const k=norm(c.name);(ix.get(k)||ix.set(k,[]).get(k)).push(c)}const fresh=[],hit=[];for(const a of add){const f=ids.get(a.id)||(ix.get(norm(a.name))||[]).find(c=>same(c,a));if(f){const up={};for(const k of['addr','tel','staff','ind'])if(!f[k]&&a[k])up[k]=a[k];hit.push({id:f.id,up})}else{fresh.push(a);const k=norm(a.name);(ix.get(k)||ix.set(k,[]).get(k)).push(a)}}return{fresh,hit}}
/* 내보내기. 엑셀이 식으로 읽을 수 있는 글자는 앞에 작은따옴표를 붙인다. */
const cell=v=>{v=v===null||v===undefined?'':typeof v==='object'?JSON.stringify(v):String(v);if(/^[=+\-@\t\r]/.test(v)&&!/^-?\d+(\.\d+)?$/.test(v))v="'"+v;return/[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function toCsv(rows){const h=[...new Set(rows.flatMap(r=>Object.keys(r)))];return'\ufeff'+[h.map(cell).join(','),...rows.map(r=>h.map(k=>cell(r[k])).join(','))].join('\r\n')+'\r\n'}
const KO={stage:'단계',intent:'구매 의향',ton:'톤수',hours:'하루 사용시간',count:'대수',staff:'직원 수',power:'동력',batYear:'배터리 산 연도',lease:'임대 만료일',plan:'구매 예정일',tel:'회사 전화',dept:'담당 부서',ch:'연락 방법',rej:'거절 이유',quote:'견적 금액(만원)',agree:'광고 동의',next:'다시 연락할 날',last:'마지막 연락일',max:'가장 앞선 단계',blocked:'연락 거부'};
const ko=m=>Object.fromEntries(Object.entries(KO).map(([k,n])=>[n,m[k]===true?'예':m[k]??'']));
function flatCompany(c,m,ex,today,R,W){const s=score(c,m,ex,today,R,W),g=c.sig||{};return{고유번호:c.id,업체명:c.name,시도:c.sido||'',시군구:c.sgg||'',주소:c.addr||'',업종:c.ind||'',직원수:c.staff||'',전화번호:c.tel||'',톤수:c.ton||'',동력:c.power||'',형태:c.form||'',창고면적:c.area||'','지게차 사용':c.use===2?'확인':c.use===1?'가능성':'미확인',등급:grade(c,m,ex,today),'연락 순서 점수':s.priority,'자료 신뢰도':s.confLabel,'신호 종류':g.type||'','신호 내용':g.text||'','신호 때':g.when||'','신호 확인일':g.seen||'','신호 마감':g.close||'','시설 완료일':g.done||'','임대 만료(추정)':c.lease||'',대기업:c.big?'예':'',표시:c.flag||'','공고 낸 회사':c.agency||'',관리번호:c.reg_no||'',메모:c.memo||'',출처:c.src||'','채용 출처':c.hire_src||''}}
function flatSignal(s,c,b,today){return{신호번호:s.id||'',고유번호:c?.id||s.cid||'',업체명:b.name,지역:b.region,등급:b.grade,종류:s.type,내용:s.title||s.text||'','장비·톤수':b.need,'예상 시점':b.when,'시점 근거':b.basis,'BYD 적합':b.fit,'회사 전화':b.tel,'우선순위 점수':b.pri??'',상태:status(s,today),'공고·기사 날짜':s.seen||'',마감일:s.close||'','시설 완료일':s.done||'','공고 번호':s.no||'',처음찾은날:s.found||'',메모:s.memo||'',출처:s.src||'',링크:b.url||''}}
g.Core={toCsv,ko,flatCompany,flatSignal,day,diff,norm,region,road,hash,same,newId,classify,status,dice,canon,dupSignal,pw,eff,score,tier,unfit,gradeSignal,grade,fit,brief,fromSignal,tco,model,detect,rows2companies,merge};if(typeof module!=='undefined')module.exports=g.Core;
})(typeof window!=='undefined'?window:globalThis);
