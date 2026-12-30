// Carty dev exclusion QA, 2026-12-30. No user data or live browser. Worker/UI are mocked.
// Run: node carty-v2/qa/exclusion-clauses-2026-12-30.mjs [candidate-index.html] [baseline-index.html]
// Baseline for comparisons: blob 722c93782222ef26ccc73937ac45b765d946cc28.
// Result: 6/19 -> 19/19 exclusions no-write, 7/7 positive controls unchanged,
// 48/49 previous targeted maintained (known oat milk/soda failure), 39/39 other snapshots unchanged.
// "בלי בצל" is deliberately corrected, not compared for equality. Source 0ead6f2daacccc293508cb3be0fe4aad024faa6c; no deployment.
import {readFileSync} from 'node:fs';
const oldRunner=readFileSync(new URL('./negation-joined-quantity-2026-12-25.mjs',import.meta.url),'utf8');
const {harness,check,cases,regressions}=new Function(oldRunner.slice(oldRunner.indexOf('function harness'),oldRunner.indexOf('const scores=[]'))+'\nreturn {harness,check,cases,regressions};')();
const candidate=readFileSync(process.argv[2]||new URL('../index.html',import.meta.url),'utf8');
const baseline=process.argv[3]?readFileSync(process.argv[3],'utf8'):null;
const exclusions=[
  {
    "text": "בלי עגבניות"
  },
  {
    "text": "לא רוצה שוקולד"
  },
  {
    "text": "תוסיף ביצים וחלב, בלי גבינה"
  },
  {
    "text": "בלי בצל"
  },
  {
    "text": "תוסיף ביצים וחלב בלי גבינה"
  },
  {
    "text": "תוסיף תפוחים ובלי בננות"
  },
  {
    "text": "תוסיף ביצים,ללא גבינה"
  },
  {
    "text": "אני לא צריך חלב"
  },
  {
    "text": "אני לא צריכה חלב"
  },
  {
    "text": "לא רוצים עגבניות"
  },
  {
    "text": "לא מעוניינת בספה",
    "list": "general"
  },
  {
    "text": "בלי עגבניות",
    "hybrid": true
  },
  {
    "text": "תוסיף ביצים וחלב, בלי גבינה",
    "hybrid": true,
    "accept": true,
    "proposal": {
      "action": "add",
      "requiresReview": true,
      "items": [
        {
          "name": "גבינה",
          "list": "food",
          "category": "חלב וביצים"
        }
      ],
      "corrections": []
    }
  },
  {
    "text": "לא רוצה חלב",
    "seed": [
      {
        "id": "milk",
        "name": "חלב",
        "qty": "1",
        "category": "חלב וביצים",
        "note": "keep",
        "done": true
      }
    ]
  },
  {
    "text": "בלי ספה תקציב 2500",
    "list": "general"
  },
  {
    "text": "תוסיף חלב; בלי בצל",
    "seed": [
      {
        "id": "milk",
        "name": "חלב",
        "qty": "1",
        "category": "חלב וביצים",
        "note": "keep",
        "done": true
      }
    ],
    "hybrid": true,
    "pending": {
      "id": "milk",
      "name": "חלב",
      "value": 99
    },
    "last": {
      "id": "milk",
      "name": "חלב",
      "list": "food"
    }
  },
  {
    "text": "בלי קפה",
    "list": "general",
    "hybrid": true
  },
  {
    "text": "תוסיפי בננות ו־בלי תפוחים"
  },
  {
    "text": "ללא שוקולד"
  }
];
const controls=[
  {
    "text": "לחם ללא גלוטן"
  },
  {
    "text": "קוטג׳ 5%"
  },
  {
    "text": "חלב ו־3 מלפפונים"
  },
  {
    "text": "לא קניתי חלב",
    "seed": [
      {
        "id": "milk",
        "name": "חלב",
        "qty": "1",
        "category": "חלב וביצים",
        "note": "keep",
        "done": true
      }
    ]
  },
  {
    "text": "שילמתי על מקרר 2,500",
    "list": "general",
    "seed": [
      {
        "id": "fridge",
        "name": "מקרר",
        "category": "מכשירי חשמל לבית",
        "budget": 3000,
        "price": null,
        "done": false
      }
    ]
  },
  {
    "text": "תוסיף חלב ביצים לחם"
  },
  {
    "text": "שואב אבק לא יותר מ 2500",
    "list": "general"
  }
];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const blocked=(r,t)=>same(r.food,t.list==='general'?[]:(t.seed??[]))&&same(r.general,t.list==='general'?(t.seed??[]):[])&&r.queries===0&&r.limit===null&&r.pendingPriceEdit===null&&r.lastLocalItem===null&&!r.messages.some(m=>m.includes('שגיאה:'));
const results=[];
for(const t of exclusions){
 const a=baseline?await harness(baseline).run(t):null,b=await harness(candidate).run(t);
 results.push({text:t.text,before:a?blocked(a,t):null,after:blocked(b,t)});
}
const old=[];
for(const {t,expected} of cases)old.push({text:t.text,pass:check(await harness(candidate).run(t),expected)});
const comparisons=[];
if(baseline)for(const t of [...controls,...regressions.filter(x=>x.text!=='בלי בצל')]){
 const a=await harness(baseline).run(t),b=await harness(candidate).run(t);
 comparisons.push({text:t.text,unchanged:same(a,b),error:b.messages.some(m=>m.includes('שגיאה:'))});
}
console.log(JSON.stringify({exclusions:{before:baseline?results.filter(x=>x.before).length:null,after:results.filter(x=>x.after).length,total:results.length,failures:results.filter(x=>!x.after)},previousSuite:{pass:old.filter(x=>x.pass).length,total:old.length,failures:old.filter(x=>!x.pass)},comparisons:{pass:comparisons.filter(x=>x.unchanged&&!x.error).length,total:comparisons.length,failures:comparisons.filter(x=>!x.unchanged||x.error)}},null,2));
if(results.some(x=>!x.after)||old.some(x=>!x.pass&&x.text!=='חלב שיבולת שועל וסודה')||comparisons.some(x=>!x.unchanged||x.error))process.exitCode=1;
