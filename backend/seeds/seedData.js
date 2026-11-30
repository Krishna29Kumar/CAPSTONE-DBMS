import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

// Deterministic demo population: each generated row can be recreated with `npm run seed`.
const first=['Aarav','Anaya','Arjun','Asha','Dev','Diya','Gauri','Ishaan','Kavita','Kiran','Lakshmi','Meera','Mohan','Neha','Priya','Rahul','Ravi','Sana','Sita','Vikram','Yash','Zoya'];
const last=['Patil','Pawar','Vasave','More','Chaudhari','Naik','Valvi','Shinde','Sonawane','Gavit','Deshmukh','Jadhav'];
const villages=['Koranit','Khokarwada','Dhanora','Umarde','Mandane','Sultanpur','Bhamer','Kalsadi','Chinoda','Morwad','Taloda Rural','Molkheda','Vadfali','Akkalkuwa Rural','Kathi','Dhadgaon','Roshmal','Khapar'];
const blocks=['Nandurbar','Shahada','Taloda','Akkalkuwa','Akrani'];
const vaccines=[['BCG','BCG',0,1,0],['Hepatitis B','HEPB',0,3,28],['OPV','OPV',0,4,28],['Pentavalent','PENTA',42,3,28],['Rotavirus','ROTA',42,3,28],['IPV','IPV',42,3,56],['MR (Measles-Rubella)','MR',270,2,180],['DPT Booster','DPTB',1825,2,1825],['Td/TT (pregnancy)','TD',0,2,28],['COVID-19','COVID',4380,2,84],['Typhoid','TYPH',730,1,0]];
const dateAt=(ageDays)=>new Date(Date.now()-ageDays*86400000).toISOString().slice(0,10);
const q=async(sql,args=[])=>pool.execute(sql,args);
async function main(){
 await q('SET FOREIGN_KEY_CHECKS=0'); for(const t of ['notifications','appointments','vaccination_camps','dose_records','users','members','households','villages','blocks','vaccines','districts']) await q(`DELETE FROM ${t}`); await q('SET FOREIGN_KEY_CHECKS=1');
 await q('INSERT INTO districts(id,name,code) VALUES(1,?,?)',['Nandurbar','MH-NDB']);
 const blockIds=[]; for(const name of blocks){const [r]=await q('INSERT INTO blocks(district_id,name) VALUES(1,?)',[name]);blockIds.push(r.insertId)}
 const villageIds=[]; for(let i=0;i<villages.length;i++){const [r]=await q('INSERT INTO villages(block_id,name,population) VALUES(?,?,?)',[blockIds[Math.floor(i/4)],villages[i],1400+(i*137)%1700]);villageIds.push(r.insertId)}
 const vaccineIds=[]; for(const [name,code,age,total,gap] of vaccines){const [r]=await q('INSERT INTO vaccines(name,code,recommended_age_days,total_doses,gap_days) VALUES(?,?,?,?,?)',[name,code,age,total,gap]);vaccineIds.push(r.insertId)}
 const hh=[],members=[];let memberN=0;
 for(let h=0;h<130;h++){const vid=villageIds[h%18], block=blockIds[Math.floor((h%18)/4)];const code=`NDB-${String(h+1).padStart(4,'0')}`;const size=h<40?5:4;const head=`${first[(h*3)%first.length]} ${last[(h*7)%last.length]}`;const [hr]=await q('INSERT INTO households(village_id,household_code,head_name,phone) VALUES(?,?,?,?)',[vid,code,head,`9${String(100000000+h).slice(-9)}`]);hh.push({id:hr.insertId,vid,block});
  for(let j=0;j<size;j++){if(memberN>=560)break;let age;if(j===0)age=21*365+(h%35)*280;else if(j===1)age=18*365+(h%24)*250;else if(j===2)age=(h%5===0?20:4)*365+(h%11)*30;else if(j===3)age=(h%4===0?1:12)*365+(h%10)*30;else age=60*365+(h%18)*300;const gender=(memberN%2===0?'female':'male'),rel=['head','spouse','son','daughter','parent'][j]||'other';const preg=gender==='female'&&age>=16*365&&age<45*365&&h%11===0?1:0;const [mr]=await q('INSERT INTO members(household_id,first_name,last_name,gender,date_of_birth,relationship,blood_group,pregnant) VALUES(?,?,?,?,?,?,?,?)',[hr.insertId,first[(memberN*5)%first.length],last[(memberN*9)%last.length],gender,dateAt(age),rel,['A+','B+','O+','AB+','O-'][memberN%5],preg]);members.push({id:mr.insertId,age,preg,hh:hr.insertId});memberN++;}
 }
 const pw=await bcrypt.hash('Health@2026',10), doctorIds=[];
 for(let i=0;i<5;i++){const [r]=await q('INSERT INTO users(name,email,password_hash,role,village_id,block_id,district_id) VALUES(?,?,?,\'doctor\',?,?,1)',[`Dr ${first[i]} ${last[i]}`,`doctor${i+1}@villagehealth.in`,pw,villageIds[i*3],blockIds[Math.floor(i*3/4)]]);doctorIds.push(r.insertId)}
 for(let i=0;i<5;i++)await q('INSERT INTO users(name,email,password_hash,role,block_id,district_id) VALUES(?,?,?,\'manager\',?,1)',[`Manager ${blocks[i]}`,`manager${i+1}@villagehealth.in`,pw,blockIds[i]]);
 await q('INSERT INTO users(name,email,password_hash,role,district_id) VALUES(?,?,?,\'dm\',1)',['District Officer','dm@villagehealth.in',pw]);
 for(let i=0;i<30;i++){const h=hh[i*4];await q('INSERT INTO users(name,email,password_hash,role,household_id,district_id) VALUES(?,?,?,\'user\',?,1)',[h ? (await q('SELECT head_name FROM households WHERE id=?',[h.id]))[0][0].head_name : 'Resident',`family${String(i+1).padStart(2,'0')}@villagehealth.in`,pw,h.id])}
 let doseCount=0;
 for(let i=0;i<members.length;i++){const m=members[i];if(i%11===0)continue; // ~9% deliberately zero dose
  for(let v=0;v<vaccines.length;v++){const [name,code,age,total,gap]=vaccines[v];let allowed=false;if(['BCG','HEPB','OPV','Pentavalent','Rotavirus','IPV','MR'].includes(name))allowed=m.age<=15*365;if(name==='DPT Booster')allowed=m.age>=5*365&&m.age<18*365;if(name==='Td/TT (pregnancy)')allowed=!!m.preg;if(name==='COVID-19')allowed=m.age>=12*365;if(name==='Typhoid')allowed=m.age>=2*365;if(!allowed)continue;
   const dueCount=Math.min(total,Math.max(0,Math.floor((m.age-age)/Math.max(gap,1))+1));if(dueCount===0)continue;const completed=i%7===0?Math.max(1,dueCount-1):dueCount;for(let d=1;d<=completed;d++){const given=dateAt(Math.max(0,m.age-age-(d-1)*gap));await q('INSERT IGNORE INTO dose_records(member_id,vaccine_id,dose_number,date_given,given_by,batch_no,status) VALUES(?,?,?,?,?,?,\'given\')',[m.id,vaccineIds[v],d,given,doctorIds[i%doctorIds.length],`B${v+1}-${2026}`]);doseCount++;}
  }
 }
 for(let i=0;i<18;i++)await q('INSERT INTO vaccination_camps(village_id,camp_date,organized_by,title,status) VALUES(?,DATE_ADD(CURDATE(),INTERVAL ? DAY),?,?,\'scheduled\')',[villageIds[i],i%14,doctorIds[i%5],`${villages[i]} Outreach Camp`]);
 console.log('\nDEMO LOGINS (password for all: Health@2026)'); console.table([{role:'user',email:'family01@villagehealth.in',password:'Health@2026'},{role:'doctor',email:'doctor1@villagehealth.in',password:'Health@2026'},{role:'manager',email:'manager1@villagehealth.in',password:'Health@2026'},{role:'hospital',email:'hospital@villagehealth.in',password:'Health@2026'}]);
 console.log(`Seed complete: 1 district, ${blocks.length} blocks, ${villages.length} villages, ${hh.length} households, ${members.length} members, ${doseCount} dose rows, 5 doctors, 5 managers, 1 Hospital, 30 household accounts.`);await pool.end();
}
main().catch(async e=>{console.error(e);await pool.end();process.exit(1)});
