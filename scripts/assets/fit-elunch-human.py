"""Fit the anatomical base projection to the measured source portrait.
Run after elunch-human.py. Requires local MediaPipe and NumPy.
Pass --model with the local MediaPipe face_landmarker.task file.
"""
import argparse
parser=argparse.ArgumentParser();parser.add_argument("--model",required=True);args=parser.parse_args()
import json,numpy as np,mediapipe as mp
from PIL import Image
from pathlib import Path
root=Path(__file__).resolve().parents[2];out=root/'output/elunch-musk/rebuild'
img=np.array(Image.open(out/'base-portrait.png').convert('RGB'))
options=mp.tasks.vision.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_path=args.model),num_faces=1,min_face_detection_confidence=.15,min_face_presence_confidence=.15)
with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:r=detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=img))
assert len(r.face_landmarks)==1,'Face detection failed'
p=np.array([[v.x,v.y,v.z] for v in r.face_landmarks[0]])
s=np.column_stack(((p[:,0]-.5)*3.3*800/1000,7.2+(.5-p[:,1])*3.3))
ref=json.loads((out/'source/reference-landmarks.json').read_text());target=np.array(ref['positions']).reshape(-1,3)
# Match eye separation and mid-eye height before fitting individual features.
sep=abs(s[263,0]-s[33,0]);ts=sep/(target[263,0]-target[33,0]);ty=(s[33,1]+s[263,1])/2-ts*(target[33,1]+target[263,1])/2
q=target[:,:2]*ts;q[:,1]+=ty
# Stable surface landmarks; exclude tiny near-duplicate mouth interior points.
ids=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109,1,2,4,5,6,19,94,97,98,327,326,168,195,197,33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246,263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466,61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185,70,63,105,66,107,300,293,334,296,336,50,101,118,119,280,330,347,348]
X=s[ids];delta=q[ids]-X
# Gaussian radial basis interpolation, regularized against duplicate features.
d=np.linalg.norm(X[:,None]-X[None,:],axis=2);sigma=.30;K=np.exp(-(d/sigma)**2);weights=np.linalg.solve(K+np.eye(len(X))*.006,delta)
(out/'portrait-fit.json').write_text(json.dumps({'centers':X.tolist(),'weights':weights.tolist(),'sigma':sigma,'targetScale':ts,'targetOffsetY':ty,'baseLandmarks':s.tolist(),'referenceLandmarks':q.tolist(),'source':ref},separators=(',',':')))
print('Fitted',len(ids),'anatomical controls. Eye separation',sep,'source scale',ts,'offsetY',ty)
