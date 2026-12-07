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
# Hand traces for glowing, dark or multi-limbed subjects that defeat GrabCut.
EXTRA={
 'phoenix':dict(face=1,mouth=[100,34],body=[(7,15),(16,11),(30,14),(33,33),(40,47),(59,62),(68,53),(74,43),(70,35),(84,24),(103,17),(115,13),(106,24),(104,31),(98,36),(96,49),(113,51),(125,31),(132,15),(148,11),(153,29),(153,61),(153,94),(139,103),(126,112),(108,95),(99,113),(108,132),(91,139),(81,145),(69,148),(55,143),(42,129),(50,112),(44,98),(23,111),(10,102),(7,75)],wing=[(77,79),(94,66),(117,45),(128,21),(142,12),(151,18),(153,43),(153,91),(138,107),(125,111),(104,92),(96,104)],wingPivot=[86,82]),
 'phoenix_young':dict(face=-1,mouth=[34,48],body=[(33,38),(46,30),(62,26),(79,27),(87,37),(77,45),(86,57),(86,72),(96,61),(111,45),(128,38),(150,18),(154,48),(151,72),(140,90),(127,105),(115,113),(124,133),(143,145),(122,149),(92,138),(81,140),(74,135),(57,142),(45,140),(48,130),(58,123),(47,109),(44,92),(38,72),(42,56),(33,53)],wing=[(78,84),(95,68),(111,47),(129,38),(151,19),(153,45),(150,70),(140,87),(125,100),(111,111),(96,104)],wingPivot=[83,89]),
 'scorpion_young':dict(face=0,body=[(6,84),(16,76),(27,91),(35,73),(41,58),(51,83),(60,66),(68,87),(82,64),(84,84),(102,78),(105,60),(91,52),(86,36),(96,19),(116,13),(135,14),(150,32),(153,52),(142,70),(139,85),(151,94),(155,111),(147,134),(131,140),(130,122),(115,127),(107,144),(90,147),(72,140),(58,137),(42,135),(32,147),(18,145),(7,130)],),
 'royalscorpion':dict(face=1,body=[(7,81),(20,69),(21,54),(25,35),(43,19),(60,12),(77,15),(87,24),(90,40),(84,44),(73,30),(63,29),(48,42),(43,55),(55,63),(71,61),(78,54),(83,65),(95,61),(96,74),(107,81),(120,72),(138,76),(153,89),(152,111),(140,126),(127,124),(127,111),(112,111),(109,104),(97,114),(87,137),(70,145),(52,135),(36,120),(25,119),(12,128),(6,113)],),
 'solareagle':dict(face=1,mouth=[116,57],body=[(6,14),(20,10),(42,25),(61,48),(76,61),(88,56),(95,45),(107,44),(118,51),(120,60),(108,66),(111,75),(127,57),(138,35),(152,14),(155,43),(153,66),(143,83),(125,98),(109,105),(119,119),(130,126),(121,135),(106,123),(95,130),(84,127),(77,146),(63,151),(47,145),(42,134),(56,115),(65,98),(43,92),(27,80),(12,63),(6,38)],wing=[(89,79),(67,59),(49,34),(20,11),(7,13),(7,39),(16,63),(34,80),(58,93),(75,96)],wingPivot=[83,81]),
 'solarphoenix':dict(face=1,mouth=[113,52],body=[(6,14),(22,7),(43,20),(57,42),(76,57),(88,42),(103,39),(115,42),(121,53),(110,56),(109,67),(125,57),(136,35),(152,13),(155,45),(151,72),(141,94),(122,109),(106,112),(110,132),(101,143),(86,150),(63,150),(42,145),(28,134),(44,119),(56,106),(35,98),(19,83),(7,62)],wing=[(81,87),(55,65),(35,44),(20,14),(9,9),(7,26),(10,54),(20,77),(41,94),(62,108)],wingPivot=[83,90]),
 'darkphoenix':dict(face=1,mouth=[117,53],body=[(6,10),(27,10),(45,23),(59,42),(72,55),(90,45),(103,43),(117,48),(120,57),(108,63),(106,75),(124,60),(139,28),(151,8),(155,38),(152,61),(142,84),(125,100),(111,111),(103,123),(107,133),(94,146),(78,150),(57,148),(38,138),(25,120),(41,109),(53,103),(28,93),(14,76),(6,51)],wing=[(79,86),(55,65),(35,46),(26,16),(10,8),(7,14),(7,42),(14,64),(29,85),(51,100),(68,104)],wingPivot=[81,87])
}
DRAGONS_ONLY=set(DRAGONS)
DRAGONS.update(EXTRA)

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
    manifest[key]=dict(body=key+'-body.webp',parts=parts,face=cfg['face'] if cfg else 0,mouth=[v/160 for v in cfg['mouth']] if cfg and 'mouth' in cfg else None,method='traced' if cfg else 'segmented')
    preview.append((key,composite))
(OUT/'manifest.json').write_text(json.dumps({'version':1,'cards':manifest},indent=2)+'\n')
sheet=Image.new('RGB',(800,((len(preview)+7)//8)*114),'#27313e');draw=ImageDraw.Draw(sheet)
for i,(key,sprite) in enumerate(preview):
    x,y=(i%8)*100,(i//8)*114
    sprite.thumbnail((96,96));sheet.paste(sprite,(x+2,y),sprite);draw.text((x+3,y+97),key,fill='white')
sheet.save(OUT/'preview.jpg',quality=84)
assert len(manifest)==46 and all(k in manifest for k in DRAGONS),list(manifest)
print('Prepared',len(manifest),'original-art sprites;',len(DRAGONS),'hand-traced creatures')
