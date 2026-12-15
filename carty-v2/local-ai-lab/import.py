# Wikidata structured labels are CC0. https://www.wikidata.org/wiki/Wikidata:Licensing
import json
import pathlib
import subprocess
import unicodedata
import hashlib
import sys

groups={'מחשבים ואלקטרוניקה':'Q19723444 Q16338 Q3962 Q17517 Q5290 Q68 Q186819 Q155972 Q8076 Q250','רכב ואביזרים':'Q3231690','צעצועים ומשחקים':'Q131436 Q11422','מכשירי חשמל לבית':'Q212920','כלי עבודה':'Q39546 Q1327701 Q2578402','בית וריהוט':'Q14745 Q1064858 Q15026','ביגוד והנעלה':'Q11460 Q22676 Q161928','ספורט וכושר':'Q768186','ירקות ופירות':'Q3314483 Q11004','חלב וביצים':'Q10943 Q185217','מאפייה':'Q7802 Q477248','משקאות':'Q40050 Q8486 Q6097 Q147538 Q8492','ממתקים וחטיפים':'Q185583 Q195 Q749316 Q130878 Q13266 Q13276 Q5159627','שימורים ויבשים':'Q178 Q145909 Q12117 Q42527 Q427457',
'קפואים':'Q751728 Q13233','מוצרי ניקיון':'Q1974312 Q334637','כלי מטבח':'Q3773693',
'בשר ודגים':'Q10990 Q192935 Q600396','פארם וטיפוח':'Q131207','יצירה וציוד לימודי':'Q875696 Q2383811',
'בעלי חיים':'Q6648982','גינה ומרפסת':'Q1494647'}

# Review candidates before replacing the checked-in snapshot.
here = pathlib.Path(__file__).resolve().parent
cache = here / "runtime" / "wikidata"
cache.mkdir(exist_ok=True, parents=True)
exclude = {'מים אלקלינים', 'מנגו', 'כלי שרת', 'המבורגר', 'בשר עטלף', 'בשר לווייתן',
           'אנזים הגבנה', 'בשרם', 'חדקניים', 'מחשב ההנחיה של החללית אפולו', 'מכשיר טלוויזיה',
           'מכונת גילוח', 'תואם IBM', 'גלגל הריחות', 'שמן הנים', 'Jiuzhang', 'ליקר שוקולד'}

def fetch(ids):
    limit = 300 if ids == "Q3231690" else 2000
    classes = " ".join("wd:" + name for name in ids.split())
    query = ("SELECT DISTINCT ?x ?he ?en WHERE { VALUES ?kind { " + classes +
             ' } ?x wdt:P31 ?kind; rdfs:label ?he,?en. FILTER(lang(?he)="he" && lang(?en)="en") } ORDER BY ?x LIMIT ' + str(limit))
    dest = cache / (hashlib.sha256(query.encode()).hexdigest() + ".json")
    if dest.exists() and "--refresh" not in sys.argv:
        return json.loads(dest.read_bytes())
    raw = subprocess.check_output(["curl", "-fsSG", "--max-time", "55", "--retry", "1",
        "-A", "CartyV2/0.1 (https://github.com/aviadchai/apps)", "https://query.wikidata.org/sparql",
        "--data-urlencode", "format=json", "--data-urlencode", "query=" + query])
    rows = json.loads(raw)["results"]["bindings"]
    dest.write_text(json.dumps(rows))
    return rows

def clean(value):
    return " ".join(unicodedata.normalize("NFKC", value).split())

data, failures = {}, []
for cat, ids in groups.items():
    try:
        rows = fetch(ids)
    except (subprocess.CalledProcessError, ValueError, KeyError):
        failures.append(cat)
        continue
    for row in rows:
        name, en = [clean(row[k]["value"]) for k in ["he", "en"]]
        if name in exclude or (cat == "רכב ואביזרים" and " " not in name):
            continue
        if any(c in name + en for c in "<>{}|;()&") or max(len(name), len(en)) > 60 or min(len(name), len(en)) < 2:
            continue
        data.setdefault(name.casefold(), [name, en, cat, row["x"]["value"].split("/")[-1]])
    print(cat, len(rows), flush=True)
(here / "wikidata-new.json").write_text(json.dumps(list(data.values()), ensure_ascii=False, indent=1), encoding="utf8")
if failures:
    raise SystemExit("Incomplete import: " + str(failures))
