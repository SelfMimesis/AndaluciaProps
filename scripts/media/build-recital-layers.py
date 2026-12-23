"""Prepare registered, cropped layers from the 1600 × 833 Caballé recital still."""
from pathlib import Path
import cv2 as cv
import numpy as np

root = Path(__file__).resolve().parents[2]
art = root / "public/editorial"
frame = cv.imread(str(art / "categorias/decoracion.webp"))
height, width = frame.shape[:2]
assert (width, height) == (1600, 833)
paint = cv.resize(cv.imread(str(Path(__file__).parent / "plates/recital.webp")), (width, height))
outline = [(1140,832),(1146,808),(1155,800),(1153,715),(1118,700),(1122,666),(1148,483),
           (1095,483),(1090,404),(1130,402),(1142,349),(1151,333),(1165,323),(1172,302),
           (1197,273),(1199,245),(1207,229),(1221,220),(1236,219),(1250,224),(1262,232),
           (1271,258),(1279,282),(1288,321),(1302,343),(1310,372),(1322,437),(1318,454),
           (1303,464),(1287,468),(1288,516),(1299,704),(1255,714),(1244,802),(1252,832),
           (1213,832),(1219,803),(1220,716),(1192,716),(1184,811),(1186,821),(1205,832)]
mask = np.zeros((height, width), np.uint8)
cv.fillPoly(mask, [np.array(outline)], 255)
trimap = np.zeros_like(mask)
trimap[cv.dilate(mask, np.ones((13,13), np.uint8)) > 0] = cv.GC_PR_BGD
trimap[mask > 0] = cv.GC_PR_FGD
trimap[cv.erode(mask, np.ones((11,11), np.uint8)) > 0] = cv.GC_FGD
cv.setRNGSeed(24)
cv.grabCut(frame, trimap, None, np.zeros((1,65)), np.zeros((1,65)), 3, cv.GC_INIT_WITH_MASK)
alpha = cv.GaussianBlur(((trimap & 1) * 255).astype(np.uint8), (3,3), .6)
hidden = cv.dilate(alpha, np.ones((7,7), np.uint8))
for name, pixels, opacity in [("recital-solista",frame,alpha), ("recital-fondo",paint,hidden)]:
    rgba = cv.cvtColor(pixels, cv.COLOR_BGR2BGRA)
    rgba[:, :, 3] = opacity
    rgba[opacity == 0, :3] = 0
    # Both assets share this rectangle in the original, in pixels.
    cv.imwrite(str(art / "caballe" / (name + ".webp")), rgba[208:,1080:1344], [cv.IMWRITE_WEBP_QUALITY, 96])
