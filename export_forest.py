"""Export the fitted sklearn model for the stateless Vercel inference function."""
import json
from pathlib import Path
from sklearn.ensemble._iforest import _average_path_length
from engine import forest, mean, std

def export(tree):
    t = tree.tree_
    adjustment = _average_path_length(t.n_node_samples)
    return [[int(t.feature[i]), float(t.threshold[i]), int(t.children_left[i]), int(t.children_right[i])]
            if t.children_left[i] != -1 else [float(adjustment[i])] for i in range(t.node_count)]

model = dict(mean=mean.tolist(), std=std.tolist(),
             normalizer=float(_average_path_length([forest.max_samples_])[0]),
             trees=[export(tree) for tree in forest.estimators_])
Path("ml/forest.json").write_text(json.dumps(model, separators=(",", ":"))+"\n")
