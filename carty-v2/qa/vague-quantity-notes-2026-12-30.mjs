// Recognized vague quantity notes on Carty dev, 2026-12-30. Synthetic storage; no real device/model.
// Usage: node carty-v2/qa/vague-quantity-notes-2026-12-30.mjs [candidate-index.html] [baseline-index.html]
// Baseline: exclusion patch blob 0ead6f2daacccc293508cb3be0fe4aad024faa6c.
// 9/32 -> 32/32 note/guard/control fixtures; 48/49 prior target cases and 19/19 exclusions maintained;
// 37/37 unaffected snapshots unchanged. "חלב ביצים קצת" is an ambiguous control, not solved note attachment.
// No production deployment. Candidate blob a2f2d5f95d949c086e4ef1d314adf7208e2094b1.
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./negation-joined-quantity-2026-12-25.mjs',import.meta.url),'utf8');
const {harness,check,cases,regressions}=new Function(source.slice(source.indexOf('function harness'),source.indexOf('const scores=[]'))+'\nreturn {harness,check,cases,regressions};')();
const candidate=readFileSync(process.argv[2]||new URL('../index.html',import.meta.url),'utf8');
const baseline=process.argv[3]?readFileSync(process.argv[3],'utf8'):null;
const fixtures=[
  {
    "t": {
      "text": "מלפפונים קצת"
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "הרבה עגבניות"
    },
    "food": [
      [
        "עגבניות",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "כמה תפוחים"
    },
    "food": [
      [
        "תפוחים",
        null,
        "כמה"
      ]
    ]
  },
  {
    "t": {
      "text": "כמה תפוחים?"
    },
    "food": []
  },
  {
    "t": {
      "text": "תוסיף לי קצת מלפפונים"
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "תוסיף מלפפונים קצת, חלב"
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ],
      [
        "חלב",
        null,
        null
      ]
    ]
  },
  {
    "t": {
      "text": "חלב; הרבה עגבניות"
    },
    "food": [
      [
        "חלב",
        null,
        null
      ],
      [
        "עגבניות",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "3 מלפפונים קצת"
    },
    "food": [
      [
        "מלפפונים",
        "3",
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "קצת קוטג׳ 5%"
    },
    "food": [
      [
        "קוטג׳ 5%",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "קצת עגבניות שרי"
    },
    "food": [
      [
        "עגבניות שרי",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים קצת",
      "hybrid": true
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "תוסיף לי הרבה עגבניות",
      "hybrid": true
    },
    "food": [
      [
        "עגבניות",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים קצת",
      "list": "general"
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים קצת",
      "seed": [
        {
          "id": "existing",
          "name": "מלפפונים",
          "qty": "2",
          "note": "מהשוק",
          "category": "ירקות ופירות",
          "done": true
        }
      ]
    },
    "food": [
      [
        "מלפפונים",
        "2",
        "מהשוק; קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים הרבה",
      "seed": [
        {
          "id": "existing",
          "name": "מלפפונים",
          "note": "מהשוק; קצת",
          "category": "ירקות ופירות",
          "done": false
        }
      ]
    },
    "food": [
      [
        "מלפפונים",
        null,
        "מהשוק; הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים קצת",
      "seed": [
        {
          "id": "existing",
          "name": "מלפפונים",
          "note": "קצת",
          "category": "ירקות ופירות",
          "done": false
        }
      ]
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "מלפפונים קצת",
      "list": "general",
      "other": [
        {
          "id": "existing",
          "name": "מלפפונים",
          "note": "מהשוק",
          "category": "ירקות ופירות",
          "done": false
        }
      ]
    },
    "food": [
      [
        "מלפפונים",
        null,
        "מהשוק; קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "קצת זזזזזז"
    },
    "food": []
  },
  {
    "t": {
      "text": "כמה זה עולה?"
    },
    "food": []
  },
  {
    "t": {
      "text": "לא רוצה מלפפונים קצת"
    },
    "food": []
  },
  {
    "t": {
      "text": "תוסיף קצת מלפפונים, בלי עגבניות"
    },
    "food": []
  },
  {
    "t": {
      "text": "חלב ביצים קצת"
    },
    "food": [
      [
        "חלב",
        null,
        null
      ],
      [
        "ביצים",
        null,
        null
      ]
    ]
  },
  {
    "t": {
      "text": "הרבה בננות"
    },
    "food": [
      [
        "בננות",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "תוסיף הרבה אגסים"
    },
    "food": [
      [
        "אגסים",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "חלב, קצת עגבניות שרי"
    },
    "food": [
      [
        "חלב",
        null,
        null
      ],
      [
        "עגבניות שרי",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "כמה בננות?"
    },
    "food": []
  },
  {
    "t": {
      "text": "קצת פסטה"
    },
    "food": [
      [
        "פסטה",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "סבון כלים קצת"
    },
    "food": [
      [
        "סבון כלים",
        null,
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "תוסיף לי 2,5 קילו תפוחים קצת"
    },
    "food": [
      [
        "תפוחים",
        "2,5 קילו",
        "קצת"
      ]
    ]
  },
  {
    "t": {
      "text": "תוסיף חלב קצת, עגבניות הרבה"
    },
    "food": [
      [
        "חלב",
        null,
        "קצת"
      ],
      [
        "עגבניות",
        null,
        "הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "הרבה מלפפונים",
      "list": "general",
      "other": [
        {
          "id": "existing",
          "name": "מלפפונים",
          "note": "קטנים; קצת",
          "category": "ירקות ופירות",
          "done": false
        }
      ]
    },
    "food": [
      [
        "מלפפונים",
        null,
        "קטנים; הרבה"
      ]
    ]
  },
  {
    "t": {
      "text": "כמה קילו עגבניות?"
    },
    "food": []
  }
];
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
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const format=r=>r.food.map(x=>[x.name,x.qty??null,x.note??null]);
const matches=(r,food)=>same(format(r),food)&&r.general.length===0&&r.queries===0&&!r.messages.some(x=>x.includes('שגיאה:'));
const blocked=(r,t)=>same(r.food,t.list==='general'?[]:(t.seed??[]))&&same(r.general,t.list==='general'?(t.seed??[]):[])&&r.queries===0&&r.limit===null&&r.pendingPriceEdit===null&&r.lastLocalItem===null&&!r.messages.some(m=>m.includes('שגיאה:'));
const notes=[];
for(const {t,food} of fixtures){
 const a=baseline?await harness(baseline).run(t):null,b=await harness(candidate).run(t);
 notes.push({text:t.text,before:a?matches(a,food):null,after:matches(b,food),actual:format(b),expected:food});
}
const old=[];
for(const {t,expected} of cases)old.push({text:t.text,pass:check(await harness(candidate).run(t),expected)});
const guards=[];
for(const t of exclusions)guards.push({text:t.text,pass:blocked(await harness(candidate).run(t),t)});
const comparisons=[];
const skip=new Set(['מלפפונים קצת','הרבה עגבניות','כמה תפוחים']);
if(baseline)for(const t of regressions.filter(x=>!skip.has(x.text))){
 const a=await harness(baseline).run(t),b=await harness(candidate).run(t);
 comparisons.push({text:t.text,unchanged:same(a,b),error:b.messages.some(m=>m.includes('שגיאה:'))});
}
console.log(JSON.stringify({notes:{before:baseline?notes.filter(x=>x.before).length:null,after:notes.filter(x=>x.after).length,total:notes.length,failures:notes.filter(x=>!x.after)},prior:{pass:old.filter(x=>x.pass).length,total:old.length,failures:old.filter(x=>!x.pass)},exclusions:{pass:guards.filter(x=>x.pass).length,total:guards.length,failures:guards.filter(x=>!x.pass)},comparisons:{pass:comparisons.filter(x=>x.unchanged&&!x.error).length,total:comparisons.length,failures:comparisons.filter(x=>!x.unchanged||x.error)}},null,2));
if(notes.some(x=>!x.after)||old.some(x=>!x.pass&&x.text!=='חלב שיבולת שועל וסודה')||guards.some(x=>!x.pass)||comparisons.some(x=>!x.unchanged||x.error))process.exitCode=1;
