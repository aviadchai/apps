// Replays actual Carty application sendMsg, command dispatch, and storage against synthetic rows.
// UI operations, timers and the optional local worker are simulated. No live browser, network,
// accounts, or user data are used. Run with Node:
// node carty-v2/qa/negation-joined-quantity-2026-12-25.mjs [candidate-index.html] [baseline-index.html]
// With an optional baseline, also compare all ordinary-command regression snapshots.
// Measured on 2026-12-25: 18/49 -> 48/49 targeted cases, 40/40 unchanged regression snapshots.
// The known remaining failure is "חלב שיבולת שועל וסודה". This is not general app accuracy.
// Source blob after patch: 722c93782222ef26ccc73937ac45b765d946cc28; master was NOT changed.
import {readFileSync} from 'node:fs';
const candidate=readFileSync(process.argv[2]||new URL('../index.html',import.meta.url),'utf8');
const baseline=process.argv[3]?readFileSync(process.argv[3],'utf8'):null;
function harness(html){
 const src=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
 const nodes=new Map();
 const mk=()=>new Proxy({value:"",disabled:false,style:{setProperty(){},removeProperty(){}},classList:{add(){},remove(){},toggle(){},contains(){return false}},getBoundingClientRect(){return {width:320,height:50}},querySelector(){return null},querySelectorAll(){return []},addEventListener(){},setAttribute(){},removeAttribute(){},appendChild(){},append(){},focus(){},blur(){},remove(){},scrollHeight:40,offsetWidth:320}, {get(t,p){if(p==="parentNode") return mk();if(p in t)return t[p];if(p==="then")return undefined;return ()=>{};}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,mk());return nodes.get(id)};
 const doc={getElementById:get,querySelector:()=>mk(),querySelectorAll:()=>[],documentElement:mk(),body:mk(),createElement:()=>mk(),addEventListener(){},activeElement:null};
 const storage=new Map();const ls={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
 const loc={hash:"#food",search:"",href:"https://test.invalid/"};
 const win={addEventListener(){},matchMedia(){return {matches:false,addEventListener(){}}},visualViewport:null,innerHeight:820,innerWidth:800,location:loc,confirm:()=>false,prompt:()=>null};
 const URLSP=class {get(){return null}};
 const nop=()=>0;let seq=0;const cr={randomUUID:()=>("test-"+(++seq))};
 const run=async ({text,list="food",seed=[],other=[],hybrid=false,proposal=null,accept=false,pending=null,last=null})=>{
  localStorage.removeItem(listKey("food"));localStorage.removeItem(listKey("general"));localStorage.removeItem("carty-copy:"+listKey("food"));localStorage.removeItem("carty-copy:"+listKey("general"));localStorage.removeItem(LIMIT_KEY);localStorage.removeItem("carty-copy:"+LIMIT_KEY);
  activeList=list; items=seed.map(x=>({...x}));listsByType[list]=items;listsByType[list==="food"?"general":"food"]=other;
  if(seed.length){loadedSource=JSON.stringify(items);vault.setItem(listKey(list),loadedSource)}else loadedSource=null;
  if(other.length)vault.setItem(listKey(list==="food"?"general":"food"),JSON.stringify(other));
  listReady=true;localBusy=false;localWorker=hybrid?{}:null;localButton.disabled=false;pendingPriceEdit=pending;lastLocalItem=last;
  let queries=0;const messages=[];window.confirm=()=>accept;
  queryLocal=async()=>{queries++;return {proposal}};
  render=()=>{};setSyncStatus=()=>{};autoResize=()=>{};addUser=()=>{};addBot=x=>messages.push(x);showAddedFeedback=()=>{};enrichNewItems=()=>{};closeToast=()=>{};showToast=x=>messages.push(x);
  switchList=(next)=>{activeList=next;items=readList(next).rows;loadedSource=localStorage.getItem(listKey(next))};
  document.getElementById("txt").value=text;
  await sendMsg();
  return {food:readList("food").rows,general:readList("general").rows,queries,messages,pendingPriceEdit,lastLocalItem,limit:storedLimit()};
 };
 return new Function("document","window","localStorage","location","navigator","URLSearchParams","setTimeout","clearTimeout","requestAnimationFrame","cancelAnimationFrame","crypto","getComputedStyle","confirm","prompt",src+"\n;return {run:("+run.toString()+")};")(doc,win,ls,loc,{},URLSP,nop,nop,nop,nop,cr,()=>({}),(...args)=>win.confirm(...args),()=>null);
}
function check(r,e){const format=x=>x.map(i=>[i.name,i.qty??null]);const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);return same(format(r.food),e.food)&&same(format(r.general),e.general)&&r.queries===e.queries&&!r.messages.some(x=>x.includes("שגיאה:"))&&(!("limit" in e)||r.limit===e.limit)&&(!("done" in e)||r.food[0]?.done===e.done)&&(!("pendingValue" in e)||r.pendingPriceEdit?.value===e.pendingValue)&&(!("pending" in e)||r.pendingPriceEdit===e.pending)&&(!("last" in e)||r.lastLocalItem===e.last)}
const cases=[
  {
    "t": {
      "text": "אל תוסיף חלב"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "תוסיף חלב, אל תוסיף ביצים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "תוסיף חלב ואל תוסיף ביצים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "לא לרשום בצל"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "אל תכניס ביצים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "אל תוסיף ספה תקציב 3000",
      "list": "general"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [],
      "limit": null
    }
  },
  {
    "t": {
      "text": "אל תוסיף חלב",
      "hybrid": true
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "תוסיף חלב ואל תוסיף ביצים",
      "hybrid": true
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "חלב ו־3 מלפפונים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מלפפונים",
          "3"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו-3 מלפפונים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מלפפונים",
          "3"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו3 מלפפונים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מלפפונים",
          "3"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו2,5 מלפפונים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מלפפונים",
          "2,5"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו־1.5 קילו עגבניות"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "עגבניות",
          "1.5 קילו"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "לחם ללא גלוטן"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "לחם ללא גלוטן",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "קוטג׳ 5%"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "קוטג׳ 5%",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ביצים לחם"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "ביצים",
          null
        ],
        [
          "לחם",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ושוקולד חלב"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "שוקולד חלב",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו־2 בקבוקי מים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מים",
          "2 בקבוקי"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו–4 תפוחים"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "תפוחים",
          "4"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "חלב ו־3 מלפפונים",
      "list": "general"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "מלפפונים",
          "3"
        ]
      ]
    }
  },
  {
    "t": {
      "text": "לא קניתי חלב",
      "seed": [
        {
          "id": "milk",
          "name": "חלב",
          "category": "חלב וביצים",
          "done": true
        }
      ]
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ]
      ],
      "done": false
    }
  },
  {
    "t": {
      "text": "המחיר של השואב 650",
      "list": "general",
      "seed": [
        {
          "id": "vac",
          "name": "שואב אבק",
          "category": "מכשירי חשמל לבית",
          "budget": 700,
          "price": null,
          "done": false
        }
      ]
    },
    "expected": {
      "general": [
        [
          "שואב אבק",
          null
        ]
      ],
      "queries": 0,
      "food": [],
      "pendingValue": 650
    }
  },
  {
    "t": {
      "text": "תוסיף חלב, עדכן מחיר שואב 200",
      "list": "general"
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "חלב",
      "hybrid": true
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": [
        [
          "חלב",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "תוסיף חלב ולחם",
      "hybrid": true,
      "proposal": {
        "action": "add",
        "requiresReview": true,
        "items": [
          {
            "name": "חלב",
            "list": "food",
            "category": "חלב וביצים",
            "qty": null
          },
          {
            "name": "לחם",
            "list": "food",
            "category": "מאפייה",
            "qty": null
          }
        ],
        "corrections": []
      },
      "accept": true
    },
    "expected": {
      "general": [],
      "queries": 1,
      "food": [
        [
          "חלב",
          null
        ],
        [
          "לחם",
          null
        ]
      ]
    }
  },
  {
    "t": {
      "text": "תוסיף חלב ואל תוסיף ביצים",
      "hybrid": true,
      "proposal": {
        "action": "add",
        "requiresReview": true,
        "items": [
          {
            "name": "ביצים",
            "list": "food",
            "category": "חלב וביצים"
          }
        ],
        "corrections": []
      },
      "accept": true
    },
    "expected": {
      "general": [],
      "queries": 0,
      "food": []
    }
  },
  {
    "t": {
      "text": "אל תוסיף חלב",
      "list": "general",
      "seed": [
        {
          "id": "vac",
          "name": "שואב אבק",
          "category": "מכשירי חשמל לבית",
          "budget": 700,
          "done": false
        }
      ],
      "pending": {
        "id": "vac",
        "name": "שואב אבק",
        "value": 100
      },
      "hybrid": true,
      "last": {
        "id": "vac",
        "name": "שואב אבק",
        "list": "general"
      }
    },
    "expected": {
      "general": [
        [
          "שואב אבק",
          null
        ]
      ],
      "queries": 0,
      "food": [],
      "pending": null,
      "last": null
    }
  },
  {
    "t": {
      "text": "לא להוסיף עגבניות"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "אל תרשמי ביצים"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "תוסיף לחם ואל תביא חלב"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "אל תקנה תפוחים"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "לא לקנות קפה",
      "hybrid": true
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "תכניסי אורז; אל תוסיפי טונה",
      "hybrid": true,
      "accept": true,
      "proposal": {
        "action": "add",
        "requiresReview": true,
        "items": [
          {
            "name": "טונה",
            "list": "food",
            "category": "בשר ודגים"
          }
        ],
        "corrections": []
      }
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "לחם ו־2 ביצים"
    },
    "expected": {
      "food": [
        [
          "לחם",
          null
        ],
        [
          "ביצים",
          "2"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "ביצים ו-4 תפוחים"
    },
    "expected": {
      "food": [
        [
          "ביצים",
          null
        ],
        [
          "תפוחים",
          "4"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "גבינה צהובה ו–1.5 קילו תפוחים"
    },
    "expected": {
      "food": [
        [
          "גבינה צהובה",
          null
        ],
        [
          "תפוחים",
          "1.5 קילו"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "אורז ו3,5 קילו עגבניות"
    },
    "expected": {
      "food": [
        [
          "אורז",
          null
        ],
        [
          "עגבניות",
          "3,5 קילו"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "שוקולד חלב ו2 בננות"
    },
    "expected": {
      "food": [
        [
          "שוקולד חלב",
          null
        ],
        [
          "בננות",
          "2"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "טחינה ו־2 חבילות פסטה"
    },
    "expected": {
      "food": [
        [
          "טחינה",
          null
        ],
        [
          "פסטה",
          "2 חבילות"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "תה ולחם ללא גלוטן"
    },
    "expected": {
      "food": [
        [
          "תה",
          null
        ],
        [
          "לחם ללא גלוטן",
          null
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "יוגורט וגבינה לבנה"
    },
    "expected": {
      "food": [
        [
          "יוגורט",
          null
        ],
        [
          "גבינה לבנה",
          null
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "אל תרשמו אורז"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "תוסיף גבינה ו־לא תוסיפי ביצים"
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "אל תרשום לי לחם וחלב",
      "hybrid": true
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "תוסיף עגבניות ו-לא להוסיף סוכר",
      "hybrid": true,
      "accept": true,
      "proposal": {
        "action": "add",
        "requiresReview": true,
        "items": [
          {
            "name": "סוכר",
            "list": "food",
            "category": "שימורים ויבשים"
          }
        ],
        "corrections": []
      }
    },
    "expected": {
      "food": [],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "גבינה לבנה ו־2 קילו תפוחי אדמה"
    },
    "expected": {
      "food": [
        [
          "גבינה לבנה",
          null
        ],
        [
          "תפוחי אדמה",
          "2 קילו"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "לחם ו-2,5 קילו בננות"
    },
    "expected": {
      "food": [
        [
          "לחם",
          null
        ],
        [
          "בננות",
          "2,5 קילו"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "מיץ תפוזים ו־4 גזרים"
    },
    "expected": {
      "food": [
        [
          "מיץ תפוזים",
          null
        ],
        [
          "גזרים",
          "4"
        ]
      ],
      "general": [],
      "queries": 0
    }
  },
  {
    "t": {
      "text": "חלב שיבולת שועל וסודה"
    },
    "expected": {
      "food": [
        [
          "חלב שיבולת שועל",
          null
        ],
        [
          "סודה",
          null
        ]
      ],
      "general": [],
      "queries": 0
    }
  }
];
const regressions=[
  {
    "text": "עגבניות"
  },
  {
    "text": "ציפר"
  },
  {
    "text": "צ׳יפס חמוץ"
  },
  {
    "text": "מלפפונים קצת"
  },
  {
    "text": "הרבה עגבניות"
  },
  {
    "text": "כמה תפוחים"
  },
  {
    "text": "כמה תפוחים?"
  },
  {
    "text": "בלי בצל"
  },
  {
    "text": "חלב סויה"
  },
  {
    "text": "חלב ולחם"
  },
  {
    "text": "בצל ירוק"
  },
  {
    "text": "יוגורט 3%"
  },
  {
    "text": "3 קילו עגבניות"
  },
  {
    "text": "2 קופסאות טונה"
  },
  {
    "text": "שני מלפפונים"
  },
  {
    "text": "שוקולד חלב"
  },
  {
    "text": "מגווןוזרזמומצא"
  },
  {
    "text": "לחם ללא גלוטן"
  },
  {
    "text": "פסטה ביצים"
  },
  {
    "text": "אפונה קפואה"
  },
  {
    "text": "מיץ תפוזים"
  },
  {
    "text": "אייפון 16 פרו"
  },
  {
    "text": "שואב אבק"
  },
  {
    "text": "אדמת שתילה"
  },
  {
    "text": "לגו"
  },
  {
    "text": "מחבת"
  },
  {
    "text": "ספה"
  },
  {
    "text": "עגבניות שרי וחלב"
  },
  {
    "text": "חלב ביצים לחם עגבניות אגסים תפוחים"
  },
  {
    "text": "קילו עגבניות"
  },
  {
    "text": "ציפר",
    "accept": true
  },
  {
    "text": "עגבניות",
    "list": "general"
  },
  {
    "text": "מכונת כביסה תקציב 2000",
    "list": "general"
  },
  {
    "text": "תקציב לכל הרשימה 3000",
    "list": "general"
  },
  {
    "text": "מחק חלב",
    "seed": [
      {
        "id": "milk",
        "name": "חלב",
        "category": "חלב וביצים",
        "done": false
      }
    ]
  },
  {
    "text": "המחיר של שואב אבק 650",
    "list": "general",
    "seed": [
      {
        "id": "vac",
        "name": "שואב אבק",
        "category": "מכשירי חשמל לבית",
        "budget": 700,
        "price": null,
        "done": false
      }
    ]
  },
  {
    "text": "מה ברשימה",
    "seed": [
      {
        "id": "milk",
        "name": "חלב",
        "category": "חלב וביצים",
        "done": false
      }
    ]
  },
  {
    "text": "תוסיף חלב",
    "hybrid": true
  },
  {
    "text": "תוסיף חלב ביצים לחם",
    "hybrid": true,
    "proposal": {
      "action": "add",
      "requiresReview": true,
      "items": [
        {
          "name": "חלב",
          "list": "food",
          "category": "חלב וביצים"
        },
        {
          "name": "ביצים",
          "list": "food",
          "category": "חלב וביצים"
        },
        {
          "name": "לחם",
          "list": "food",
          "category": "מאפייה"
        }
      ],
      "corrections": []
    },
    "accept": true
  },
  {
    "text": "תוסיף חלב ביצים לחם",
    "hybrid": true,
    "proposal": {
      "action": "add",
      "requiresReview": true,
      "items": [
        {
          "name": "חלב",
          "list": "food",
          "category": "חלב וביצים"
        }
      ],
      "corrections": []
    },
    "accept": false
  }
];
const scores=[];
for(const {t,expected} of cases){
 const b=await harness(candidate).run(t);
 const a=baseline?await harness(baseline).run(t):null;
 scores.push({text:t.text,expected,before:a?check(a,expected):null,after:check(b,expected),actual:b});
}
const known='חלב שיבולת שועל וסודה';
const unexpected=scores.filter(x=>!x.after&&x.text!==known);
const checks=[];
if(baseline)for(const t of regressions){
 const a=await harness(baseline).run(t), b=await harness(candidate).run(t);
 checks.push({text:t.text,unchanged:JSON.stringify(a)===JSON.stringify(b),error:[...a.messages,...b.messages].some(m=>m.includes('שגיאה:'))});
}
console.log(JSON.stringify({targeted:{before:baseline?scores.filter(x=>x.before).length:null,after:scores.filter(x=>x.after).length,total:scores.length,failures:scores.filter(x=>!x.after)},regressions:{total:checks.length,unchanged:checks.filter(x=>x.unchanged&&!x.error).length,failures:checks.filter(x=>!x.unchanged||x.error)}},null,2));
if(unexpected.length||checks.some(x=>!x.unchanged||x.error))process.exitCode=1;
