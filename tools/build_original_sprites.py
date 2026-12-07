"""Extract articulated transparent 2D actors from the original card pixels.
The dragon silhouettes and hinges are hand traced. Other heroes use a conservative
foreground segmentation and never replace the original art with generated art.
"""
from pathlib import Path
import json
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
REF=ROOT/'models/references'
OUT=ROOT/'models/sprites'
OUT.mkdir(parents=True,exist_ok=True)
# Coordinates on a common 160 x 160 reference grid. Wing and jaw overlap their roots.
DRAGONS={
 'dragon': dict(face=-1,mouth=[39,94],body=[(19,68),(25,51),(35,52),(46,42),(54,33),(65,29),(61,42),(77,39),(85,33),(95,31),(91,43),(106,40),(124,43),(114,58),(112,69),(110,82),(117,88),(129,72),(132,64),(153,79),(155,102),(144,119),(139,134),(134,143),(115,145),(103,140),(96,145),(80,147),(72,143),(54,148),(38,145),(40,136),(49,120),(48,109),(34,102),(27,91),(26,78)], wing=[(103,87),(118,72),(130,63),(138,68),(149,78),(155,92),(154,104),(146,116),(137,110),(128,121),(120,107),(111,104),(106,119)],wingPivot=[109,98],jaw=[(28,88),(38,90),(48,94),(65,95),(77,87),(77,100),(66,107),(45,107),(32,100)],jawPivot=[71,96]),
 'dragon_young':dict(face=-1,mouth=[27,70],body=[(23,46),(33,33),(51,25),(67,17),(80,13),(72,25),(87,19),(96,13),(84,31),(71,41),(78,45),(66,58),(65,71),(75,80),(86,90),(102,74),(107,48),(117,36),(135,39),(153,56),(155,92),(148,115),(132,106),(131,122),(149,137),(144,147),(122,143),(111,147),(93,143),(80,147),(68,140),(58,147),(38,147),(29,139),(37,125),(40,103),(36,86),(20,77),(21,60)],wing=[(89,101),(101,75),(108,48),(116,37),(131,40),(147,51),(155,62),(155,94),(144,109),(131,96),(121,105),(110,89),(100,112)],wingPivot=[92,99],jaw=[(22,65),(32,63),(49,65),(61,62),(58,73),(41,78),(22,77)],jawPivot=[55,65]),
 'dragon_adult':dict(face=-1,mouth=[31,58],body=[(7,51),(13,30),(25,23),(42,23),(55,18),(75,12),(92,9),(82,21),(101,19),(94,30),(83,43),(71,48),(68,62),(77,75),(86,83),(99,64),(103,34),(113,20),(134,19),(150,37),(154,60),(152,111),(140,101),(136,123),(149,137),(140,147),(121,144),(107,147),(96,144),(78,147),(62,144),(49,148),(32,145),(22,139),(34,127),(39,103),(34,85),(25,79),(20,60)],wing=[(87,100),(100,64),(104,35),(111,22),(130,20),(146,35),(152,50),(153,91),(147,111),(134,99),(123,109),(112,84),(104,114)],wingPivot=[95,100],jaw=[(22,57),(32,63),(43,66),(54,55),(55,67),(47,79),(35,83),(26,74)],jawPivot=[51,58]),
 'fire':dict(face=1,mouth=[121,36],body=[(6,64),(8,36),(17,22),(36,12),(54,7),(47,20),(40,39),(51,66),(62,50),(52,38),(46,26),(67,24),(59,16),(83,20),(95,16),(119,14),(132,20),(129,32),(118,40),(124,46),(120,55),(109,54),(99,48),(98,61),(107,79),(111,94),(125,73),(136,60),(153,77),(155,114),(142,113),(133,123),(119,129),(114,141),(87,146),(62,140),(45,127),(37,112),(19,119),(8,107)],wing=[(43,94),(26,68),(12,57),(9,34),(19,23),(39,12),(53,8),(44,27),(43,45),(53,64),(67,77),(67,98)],wingPivot=[58,91],jaw=[(104,38),(113,43),(123,46),(120,54),(112,54),(100,47)],jawPivot=[104,40]),
 'ice':dict(face=1,mouth=[104,42],body=[(7,65),(17,44),(25,31),(15,18),(42,25),(32,11),(61,22),(54,8),(76,20),(93,25),(105,30),(114,36),(112,44),(102,46),(109,56),(103,62),(94,57),(85,51),(82,64),(83,80),(99,92),(109,95),(127,105),(145,110),(153,123),(141,135),(115,138),(93,145),(66,143),(45,136),(26,127),(15,110),(11,88)],wing=[(60,86),(42,68),(27,52),(12,65),(7,84),(11,106),(22,124),(38,120),(39,106),(57,104)],wingPivot=[53,91],jaw=[(94,43),(104,49),(109,56),(103,62),(94,57),(86,51)],jawPivot=[91,45]),
 'thunderdragon':dict(face=1,mouth=[135,55],body=[(8,51),(18,33),(9,20),(38,20),(30,9),(57,19),(75,17),(92,10),(121,13),(148,13),(153,24),(141,30),(150,36),(143,46),(132,42),(120,40),(111,49),(127,68),(137,77),(131,88),(118,91),(103,81),(95,70),(86,65),(80,83),(90,110),(104,147),(66,148),(38,141),(22,121),(13,95)],jaw=[(108,52),(122,66),(135,77),(130,88),(118,89),(104,77),(96,66)],jawPivot=[102,58])
}
def poly(points,n):
    m=Image.new('L',(n,n));ImageDraw.Draw(m).polygon([(round(x*n/160),round(y*n/160)) for x,y in points],fill=255)
    return np.array(m)
def foreground(im):
    # GrabCut only inside the gilded border; retain largest connected foreground.
    n=im.width; bgr=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2BGR)
    m=np.full((n,n),cv2.GC_PR_BGD,np.uint8)
    d=max(8,round(n*.075));m[:d]=m[-d:]=cv2.GC_BGD;m[:,:d]=m[:,-d:]=cv2.GC_BGD
    cv2.ellipse(m,(n//2,round(n*.57)),(round(n*.40),round(n*.36)),0,0,360,cv2.GC_PR_FGD,-1)
    cv2.ellipse(m,(n//2,round(n*.58)),(round(n*.13),round(n*.15)),0,0,360,cv2.GC_FGD,-1)
    bg=np.zeros((1,65),np.float64);fg=bg.copy()
    cv2.grabCut(bgr,m,None,bg,fg,5,cv2.GC_INIT_WITH_MASK)
    a=np.where((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD),255,0).astype(np.uint8)
    num,labels,stats,_=cv2.connectedComponentsWithStats(a)
    if num>1:
        largest=1+int(np.argmax(stats[1:,cv2.CC_STAT_AREA]));a=np.where(labels==largest,255,0).astype(np.uint8)
    return a
def export(im,alpha,key,part):
    a=Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(.55*im.width/160))
    image=im.convert('RGBA');image.putalpha(a)
    image.save(OUT/(key+'-'+part+'.webp'),lossless=True,method=4)
    return image
manifest={}
preview=[]
for file in sorted(REF.glob('*.webp')):
    key=file.stem;im=Image.open(file).convert('RGB');n=im.width
    cfg=DRAGONS.get(key)
    alpha=poly(cfg['body'],n) if cfg else foreground(im)
    ratio=np.count_nonzero(alpha)/alpha.size
    if not .13<ratio<.87:
        continue
    body=alpha.copy();parts=[];composite=Image.new('RGBA',im.size)
    if cfg:
        for part in ('wing','jaw'):
            if part not in cfg:continue
            mask=np.minimum(alpha,poly(cfg[part],n))
            # Small overlap keeps hinges attached when a painted piece rotates.
            core=cv2.erode(mask,np.ones((max(3,n//40),)*2,np.uint8))
            body[core>0]=0
            piece=export(im,mask,key,part)
            parts.append(dict(name=part,src=key+'-'+part+'.webp',pivot=[v/160 for v in cfg[part+'Pivot']]))
            if part=='wing':composite.alpha_composite(piece)
    base=export(im,body,key,'body');composite.alpha_composite(base)
    if cfg and 'jaw' in cfg:composite.alpha_composite(Image.open(OUT/(key+'-jaw.webp')).convert('RGBA'))
    manifest[key]=dict(body=key+'-body.webp',parts=parts,face=cfg['face'] if cfg else 0,mouth=[v/160 for v in cfg['mouth']] if cfg else None,method='traced' if cfg else 'segmented')
    preview.append((key,composite))
(OUT/'manifest.json').write_text(json.dumps({'version':1,'cards':manifest},indent=2)+'\n')
sheet=Image.new('RGB',(800,((len(preview)+7)//8)*114),'#27313e');draw=ImageDraw.Draw(sheet)
for i,(key,sprite) in enumerate(preview):
    x,y=(i%8)*100,(i//8)*114
    sprite.thumbnail((96,96));sheet.paste(sprite,(x+2,y),sprite);draw.text((x+3,y+97),key,fill='white')
sheet.save(OUT/'preview.jpg',quality=84)
assert len(manifest)>=40 and all(k in manifest for k in DRAGONS),list(manifest)
print('Prepared',len(manifest),'original-art sprites;',len(DRAGONS),'hand-traced dragons')
