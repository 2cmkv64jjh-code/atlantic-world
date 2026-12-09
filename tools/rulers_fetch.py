import json, urllib.request, urllib.parse
terms=[l.strip() for l in open(__file__.rsplit('/',1)[0]+'/rulers_terms.txt') if l.strip()]
vals=' '.join('"%s"@en'%t for t in terms)
q="""SELECT ?lab ?pos ?p ?pLabel ?s ?e WHERE { VALUES ?lab {%s} ?pos rdfs:label ?lab .
 ?p p:P39 ?st . ?st ps:P39 ?pos . OPTIONAL{?st pq:P580 ?s} OPTIONAL{?st pq:P582 ?e}
 SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }"""%vals
u="https://query.wikidata.org/sparql?"+urllib.parse.urlencode({'query':q,'format':'json'})
r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'AtlanticWorldGame/1.0 (research)','Accept':'application/sparql-results+json'}),timeout=120))
rows=[{k:v['value'] for k,v in b.items()} for b in r['results']['bindings']]
json.dump(rows,open('holders.json','w'),ensure_ascii=False)
from collections import Counter
print(len(rows)); print(Counter((x['lab'],x['pos'].split('/')[-1]) for x in rows))
