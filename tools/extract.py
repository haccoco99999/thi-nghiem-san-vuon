import re,sys
L=open('PROMPT-thi-nghiem-sinh-hoc.txt',encoding='utf8').read().split('\n')
import os
os.makedirs('src/lib/logic',exist_ok=True)
idx=[i for i,l in enumerate(L) if re.match(r'^----- .*\(src/lib/logic/.*\) -----$',l)]
idx.append(1924)
for a,b in zip(idx,idx[1:]):
    name=re.search(r'\((src/lib/logic/[^)]*)\)',L[a]).group(1)
    body=L[a+1:b]
    s=body.index('```js'); e=max(i for i,x in enumerate(body) if x.strip()=='```')
    open(name,'w',encoding='utf8').write('\n'.join(body[s+1:e])+'\n')
    print(name,e-s)
