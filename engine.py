import os
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from fastapi import FastAPI
from pydantic import BaseModel, Field
import json

app = FastAPI()
# Persist training distribution and deterministic forest parameters for reproducible fitting
path = 'baseline.json'
if not os.path.exists(path):
    samples = np.random.default_rng(2099).normal([60,20,8,1,35,5,4,3],[10,4,2,1,6,1,1,1],(1200,8)).clip(0)
    with open(path,'w') as f: json.dump(samples.tolist(),f)
data = pd.read_json(path)
mean, std = data.mean().values, data.std().values
forest = IsolationForest(random_state=42,n_estimators=64).fit((data.values-mean)/std)

class Event(BaseModel):
    values: list[float] = Field(min_length=8,max_length=8)

@app.post('/score')
def score(event: Event):
    z = (np.array(event.values)-mean)/std
    abnormal = -forest.score_samples([z])[0]
    return dict(score=min(.99,float(max(z)*.065 + abnormal*.5)), engine='Isolation Forest + Z')
